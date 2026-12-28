import { jsonResponse, type Env } from '../../_shared/firebaseAuth';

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

export async function onRequestGet(context: { env: Env }): Promise<Response> {
  const url = normalizeLiveKitUrl(context.env.LIVEKIT_URL);
  const apiKey = normalizeEnvValue(context.env.LIVEKIT_API_KEY);
  const apiSecret = normalizeEnvValue(context.env.LIVEKIT_API_SECRET);
  const configured = Boolean(url && apiKey && apiSecret);

  return jsonResponse({
    configured,
    serverUrl: configured ? url : null,
    missingKeys: configured
      ? []
      : [
          !url ? 'LIVEKIT_URL' : null,
          !apiKey ? 'LIVEKIT_API_KEY' : null,
          !apiSecret ? 'LIVEKIT_API_SECRET' : null,
        ].filter(Boolean),
  });
}
