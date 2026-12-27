import {
  jsonResponse,
  verifyFirebaseBearerToken,
  type Env,
} from '../../_shared/firebaseAuth';
import { isRateLimited } from '../../_shared/rateLimit';

const VALID_GAMES = new Set(['gk', 'math', 'english', 'word', 'memory', 'logic']);
const VALID_DIFFICULTIES = new Set(['easy', 'medium', 'hard']);

export async function onRequestPost(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  const { request, env } = context;
  const projectId = env.FIREBASE_PROJECT_ID?.trim();
  if (!projectId) {
    return jsonResponse({ error: 'FIREBASE_PROJECT_ID is not configured.' }, 503);
  }

  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  if (isRateLimited(`roomval:${ip}`, 40, 60_000)) {
    return jsonResponse({ error: 'Rate limit exceeded.' }, 429);
  }

  const user = await verifyFirebaseBearerToken(request, projectId);
  if (!user) {
    return jsonResponse({ error: 'Authentication required.' }, 401);
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  const action = String(body.action || '');
  if (action === 'create') {
    const name = String(body.name || '').trim().slice(0, 50);
    const gameId = String(body.gameId || '');
    const difficulty = String(body.difficulty || '');
    const privacy = body.privacy === 'private' ? 'private' : 'public';
    const maxPlayers = Math.min(8, Math.max(2, Number(body.maxPlayers) || 4));

    if (name.length < 2 || !VALID_GAMES.has(gameId) || !VALID_DIFFICULTIES.has(difficulty)) {
      return jsonResponse({ valid: false, error: 'Invalid room configuration.' }, 400);
    }

    return jsonResponse({
      valid: true,
      hostId: user.uid,
      sanitized: { name, gameId, difficulty, privacy, maxPlayers },
    });
  }

  if (action === 'host_action') {
    const roomHostId = String(body.roomHostId || '');
    if (!roomHostId || roomHostId !== user.uid) {
      return jsonResponse({ valid: false, error: 'Only the room host may perform this action.' }, 403);
    }
    return jsonResponse({ valid: true, hostId: user.uid });
  }

  return jsonResponse({ valid: false, error: 'Unsupported room action.' }, 400);
}
