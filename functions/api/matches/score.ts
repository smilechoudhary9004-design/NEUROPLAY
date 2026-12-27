import {
  jsonResponse,
  verifyFirebaseBearerToken,
  type Env,
} from '../../_shared/firebaseAuth';
import { isRateLimited } from '../../_shared/rateLimit';

const MAX_POINTS_PER_QUESTION = 150;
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
  if (isRateLimited(`score:${ip}`, 30, 60_000)) {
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

  const gameId = String(body.gameId || '');
  const difficulty = String(body.difficulty || '');
  const totalQuestions = Math.max(1, Math.min(30, Number(body.totalQuestions) || 1));
  const correctCount = Math.max(0, Math.min(totalQuestions, Number(body.correctCount) || 0));
  const claimedScore = Math.max(0, Number(body.score) || 0);
  const durationSec = Math.max(1, Math.min(86400, Math.round(Number(body.durationSec) || 1)));

  if (!VALID_GAMES.has(gameId) || !VALID_DIFFICULTIES.has(difficulty)) {
    return jsonResponse({ valid: false, error: 'Invalid gameId or difficulty.' }, 400);
  }

  const maxAllowedScore =
    gameId === 'memory'
      ? totalQuestions * 100 + totalQuestions * 3 * 12 + 300
      : correctCount * MAX_POINTS_PER_QUESTION;

  if (claimedScore > maxAllowedScore) {
    return jsonResponse(
      {
        valid: false,
        error: 'Submitted score exceeds maximum possible bounds for this match.',
        maxAllowedScore,
      },
      422
    );
  }

  const accuracy = Math.round((correctCount / totalQuestions) * 100);
  return jsonResponse({
    valid: true,
    uid: user.uid,
    verified: {
      gameId,
      difficulty,
      score: Math.round(claimedScore),
      accuracy,
      durationSec,
    },
  });
}
