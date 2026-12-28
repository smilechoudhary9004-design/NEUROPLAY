import {
  jsonResponse,
  verifyFirebaseBearerToken,
  type Env,
} from '../../_shared/firebaseAuth';
import { isRateLimited } from '../../_shared/rateLimit';

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function stringToBase64Url(input: string): string {
  return bytesToBase64Url(new TextEncoder().encode(input));
}

function normalizeEnvValue(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function normalizeLiveKitUrl(raw: string | undefined): string {
  const clean = normalizeEnvValue(raw).replace(/\/+$/, '');
  if (clean.startsWith('https://')) return `wss://${clean.slice(8)}`;
  if (clean.startsWith('http://')) return `ws://${clean.slice(7)}`;
  return clean;
}

async function signLiveKitJwt(params: {
  apiKey: string;
  apiSecret: string;
  roomName: string;
  identity: string;
  name: string;
}): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'HS256', typ: 'JWT' };
  const payload = {
    iss: params.apiKey,
    sub: params.identity,
    name: params.name,
    iat: now,
    nbf: now - 5,
    exp: now + 60 * 60 * 2,
    jti: crypto.randomUUID(),
    video: {
      room: params.roomName,
      roomJoin: true,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    },
  };

  const signingInput = `${stringToBase64Url(JSON.stringify(header))}.${stringToBase64Url(
    JSON.stringify(payload)
  )}`;

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(params.apiSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const sigBuffer = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(signingInput)
  );
  return `${signingInput}.${bytesToBase64Url(new Uint8Array(sigBuffer))}`;
}

export async function onRequestPost(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  const { request, env } = context;

  const url = normalizeLiveKitUrl(env.LIVEKIT_URL);
  const apiKey = normalizeEnvValue(env.LIVEKIT_API_KEY);
  const apiSecret = normalizeEnvValue(env.LIVEKIT_API_SECRET);
  if (!url || !apiKey || !apiSecret) {
    return jsonResponse(
      {
        error:
          'LiveKit credentials are not configured on Cloudflare. Set LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET as Pages secrets.',
      },
      503
    );
  }
  if (!url.startsWith('wss://') && !url.startsWith('ws://')) {
    return jsonResponse(
      { error: 'LIVEKIT_URL must be a valid WebSocket URL starting with wss://.' },
      500
    );
  }

  const projectId = normalizeEnvValue(env.FIREBASE_PROJECT_ID);
  if (!projectId) {
    return jsonResponse(
      {
        error: 'FIREBASE_PROJECT_ID environment variable is required to verify voice requests.',
      },
      503
    );
  }

  const callerIp = request.headers.get('CF-Connecting-IP') || 'unknown';
  if (isRateLimited(`voice:${callerIp}`, 20, 60_000)) {
    return jsonResponse({ error: 'Too many voice token requests. Please wait a minute.' }, 429);
  }

  const verifiedUser = await verifyFirebaseBearerToken(request, projectId);
  if (!verifiedUser) {
    return jsonResponse({ error: 'Authentication required to join voice chat.' }, 401);
  }

  let body: { roomName?: unknown; name?: unknown } = {};
  try {
    body = (await request.json()) as { roomName?: unknown; name?: unknown };
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const roomName = typeof body.roomName === 'string' ? body.roomName.trim() : '';
  if (!/^(group|room)-[a-zA-Z0-9_\-]{3,70}$/.test(roomName)) {
    return jsonResponse({ error: 'Invalid voice channel identifier.' }, 400);
  }

  const displayName =
    typeof body.name === 'string' && body.name.trim()
      ? body.name.trim().slice(0, 60)
      : verifiedUser.name || verifiedUser.uid.slice(0, 12);

  // Derive LiveKit identity exclusively from verified Firebase UID
  const token = await signLiveKitJwt({
    apiKey,
    apiSecret,
    roomName,
    identity: verifiedUser.uid,
    name: displayName,
  });

  return jsonResponse({
    token,
    serverUrl: url,
    roomName,
  });
}
