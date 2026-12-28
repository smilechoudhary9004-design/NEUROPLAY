import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import express from 'express';
import dotenv from 'dotenv';
import { WebSocket, WebSocketServer } from 'ws';
import { createServer as createViteServer } from 'vite';
import {
  buildServerMatch,
  sanitizeQuestionForClient,
  type ServerMatchPayload,
} from './server/gameEngine';
import type { DifficultyLevel, GameId } from './src/games/types';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// --- LIVEKIT HS256 JWT HELPER (no extra SDK dependency required) ---
function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function createLiveKitToken(params: {
  apiKey: string;
  apiSecret: string;
  roomName: string;
  identity: string;
  name: string;
}): string {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'HS256', typ: 'JWT' };
  const payload = {
    iss: params.apiKey,
    sub: params.identity,
    name: params.name,
    iat: now,
    nbf: now - 5,
    exp: now + 60 * 60 * 2, // 2 hours
    jti: crypto.randomUUID(),
    video: {
      room: params.roomName,
      roomJoin: true,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    },
  };
  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signingInput = `${encodedHeader}.${encodedPayload}`;
  const signature = crypto
    .createHmac('sha256', params.apiSecret)
    .update(signingInput)
    .digest();
  return `${signingInput}.${base64UrlEncode(signature)}`;
}

// --- MULTIPLAYER ROOM & PRESENCE STATE (Server-Authoritative) ---
interface ConnectedClient {
  ws: WebSocket;
  uid: string;
  username: string;
  displayName: string;
  avatarId: string;
  roomCode: string | null;
}

interface RoomPlayer {
  uid: string;
  username: string;
  displayName: string;
  avatarId: string;
  ready: boolean;
  score: number;
  correctCount: number;
  memoryMoves: number;
  memoryPairsFound: number;
  memoryFinished: boolean;
  answeredIndices: Set<number>;
}

interface ServerRoom {
  roomId: string;
  roomCode: string;
  name: string;
  hostId: string;
  gameId: GameId;
  difficulty: DifficultyLevel;
  privacy: 'public' | 'private';
  maxPlayers: number;
  status: 'lobby' | 'countdown' | 'playing' | 'finished';
  players: Map<string, RoomPlayer>;
  matchPayload: ServerMatchPayload | null;
  currentQuestionIndex: number;
  questionStartedAt: number;
  questionTimer: NodeJS.Timeout | null;
  countdownTimer: NodeJS.Timeout | null;
  matchStartedAt: number;
  createdAt: number;
}

const clientsBySocket = new Map<WebSocket, ConnectedClient>();
const onlineUsers = new Map<string, { uid: string; username: string; displayName: string; avatarId: string; status: 'online' | 'in-game' }>();
const rooms = new Map<string, ServerRoom>();

const VALID_GAMES = new Set<GameId>(['gk', 'math', 'english', 'word', 'memory', 'logic']);
const VALID_DIFFICULTIES = new Set<DifficultyLevel>(['easy', 'medium', 'hard']);

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let attempt = 0; attempt < 10; attempt++) {
    code = '';
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return `NP${Date.now().toString(36).slice(-4).toUpperCase()}`;
}

function serializeRoom(room: ServerRoom) {
  return {
    roomId: room.roomId,
    roomCode: room.roomCode,
    name: room.name,
    hostId: room.hostId,
    gameId: room.gameId,
    difficulty: room.difficulty,
    privacy: room.privacy,
    maxPlayers: room.maxPlayers,
    status: room.status,
    playerCount: room.players.size,
    players: Array.from(room.players.values()).map((p) => ({
      uid: p.uid,
      username: p.username,
      displayName: p.displayName,
      avatarId: p.avatarId,
      ready: p.ready,
      score: p.score,
      correctCount: p.correctCount,
      memoryMoves: p.memoryMoves,
      memoryPairsFound: p.memoryPairsFound,
      memoryFinished: p.memoryFinished,
    })),
    createdAt: room.createdAt,
  };
}

function sendJson(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastAll(payload: unknown) {
  const serialized = JSON.stringify(payload);
  for (const client of clientsBySocket.values()) {
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(serialized);
    }
  }
}

function broadcastRoom(roomCode: string, payload: unknown) {
  const serialized = JSON.stringify(payload);
  for (const client of clientsBySocket.values()) {
    if (client.roomCode === roomCode && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(serialized);
    }
  }
}

function broadcastPublicRooms() {
  const publicRooms = Array.from(rooms.values())
    .filter((r) => r.privacy === 'public' && r.status !== 'finished')
    .map(serializeRoom);
  broadcastAll({ type: 'rooms:list', rooms: publicRooms });
}

function broadcastPresence() {
  broadcastAll({
    type: 'presence:update',
    onlineUsers: Array.from(onlineUsers.values()),
  });
}

function clearRoomTimers(room: ServerRoom) {
  if (room.questionTimer) {
    clearTimeout(room.questionTimer);
    room.questionTimer = null;
  }
  if (room.countdownTimer) {
    clearTimeout(room.countdownTimer);
    room.countdownTimer = null;
  }
}

function finishMatch(room: ServerRoom) {
  clearRoomTimers(room);
  room.status = 'finished';

  const leaderboard = Array.from(room.players.values())
    .sort((a, b) => b.score - a.score || b.correctCount - a.correctCount)
    .map((p, rank) => ({
      rank: rank + 1,
      uid: p.uid,
      username: p.username,
      displayName: p.displayName,
      avatarId: p.avatarId,
      score: p.score,
      correctCount: p.correctCount,
      memoryMoves: p.memoryMoves,
      memoryPairsFound: p.memoryPairsFound,
    }));

  const topScore = leaderboard[0]?.score ?? 0;
  const topPlayers = leaderboard.filter((entry) => entry.score === topScore);
  const isDraw = leaderboard.length > 1 && topPlayers.length > 1;
  const winnerId = isDraw ? null : leaderboard[0]?.uid ?? null;
  const durationSec = Math.max(1, Math.round((Date.now() - room.matchStartedAt) / 1000));

  for (const player of room.players.values()) {
    const presence = onlineUsers.get(player.uid);
    if (presence) presence.status = 'online';
  }
  broadcastPresence();

  const matchId = `mp_${room.roomCode}_${room.matchStartedAt.toString(36)}`;
  broadcastRoom(room.roomCode, {
    type: 'match:complete',
    matchId,
    roomCode: room.roomCode,
    gameId: room.gameId,
    difficulty: room.difficulty,
    durationSec,
    totalQuestions: room.matchPayload?.questions.length ?? 0,
    winnerId,
    isDraw,
    leaderboard,
    review:
      room.matchPayload?.questions.map((q) => ({
        prompt: q.prompt,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
      })) ?? [],
  });
  broadcastRoom(room.roomCode, { type: 'room:updated', room: serializeRoom(room) });
  broadcastPublicRooms();
}

function emitNextQuestion(room: ServerRoom) {
  if (!room.matchPayload) return;
  const { questions, timePerQuestionSec } = room.matchPayload;

  if (room.currentQuestionIndex >= questions.length) {
    finishMatch(room);
    return;
  }

  const question = questions[room.currentQuestionIndex];
  room.questionStartedAt = Date.now();

  broadcastRoom(room.roomCode, {
    type: 'match:question',
    roomCode: room.roomCode,
    questionIndex: room.currentQuestionIndex,
    totalQuestions: questions.length,
    timeLimitSec: timePerQuestionSec,
    startedAt: room.questionStartedAt,
    question: sanitizeQuestionForClient(question),
    room: serializeRoom(room),
  });

  room.questionTimer = setTimeout(() => {
    room.currentQuestionIndex += 1;
    emitNextQuestion(room);
  }, (timePerQuestionSec + 1) * 1000);
}

function startMatch(room: ServerRoom) {
  clearRoomTimers(room);
  room.status = 'countdown';
  room.matchPayload = buildServerMatch(room.gameId, room.difficulty);
  room.currentQuestionIndex = 0;

  for (const player of room.players.values()) {
    player.score = 0;
    player.correctCount = 0;
    player.memoryMoves = 0;
    player.memoryPairsFound = 0;
    player.memoryFinished = false;
    player.answeredIndices.clear();
    const presence = onlineUsers.get(player.uid);
    if (presence) presence.status = 'in-game';
  }
  broadcastPresence();

  let remaining = 3;
  broadcastRoom(room.roomCode, {
    type: 'match:countdown',
    roomCode: room.roomCode,
    seconds: remaining,
    room: serializeRoom(room),
  });

  room.countdownTimer = setInterval(() => {
    remaining -= 1;
    if (remaining > 0) {
      broadcastRoom(room.roomCode, {
        type: 'match:countdown',
        roomCode: room.roomCode,
        seconds: remaining,
        room: serializeRoom(room),
      });
    } else {
      if (room.countdownTimer) {
        clearInterval(room.countdownTimer);
        room.countdownTimer = null;
      }
      // Broadcast synchronized PLAY! beat before revealing the first round
      broadcastRoom(room.roomCode, {
        type: 'match:countdown',
        roomCode: room.roomCode,
        seconds: 0,
        room: serializeRoom(room),
      });

      room.questionTimer = setTimeout(() => {
        room.status = 'playing';
        room.matchStartedAt = Date.now();

        if (room.gameId === 'memory' && room.matchPayload?.memoryDeck) {
          const limitSec = room.matchPayload.timePerQuestionSec;
          broadcastRoom(room.roomCode, {
            type: 'match:memory_start',
            roomCode: room.roomCode,
            deck: room.matchPayload.memoryDeck,
            timeLimitSec: limitSec,
            room: serializeRoom(room),
          });
          room.questionTimer = setTimeout(() => {
            finishMatch(room);
          }, limitSec * 1000);
        } else {
          emitNextQuestion(room);
        }
        broadcastPublicRooms();
      }, 550);
    }
  }, 1000);
}

function removeClientFromRoom(client: ConnectedClient) {
  if (!client.roomCode) return;
  const room = rooms.get(client.roomCode);
  const previousCode = client.roomCode;
  client.roomCode = null;
  if (!room) return;

  room.players.delete(client.uid);
  const presence = onlineUsers.get(client.uid);
  if (presence) presence.status = 'online';

  if (room.players.size === 0) {
    clearRoomTimers(room);
    rooms.delete(previousCode);
  } else {
    if (room.hostId === client.uid) {
      const nextHost = room.players.values().next().value;
      if (nextHost) room.hostId = nextHost.uid;
    }
    broadcastRoom(previousCode, { type: 'room:updated', room: serializeRoom(room) });
  }
  broadcastPublicRooms();
  broadcastPresence();
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size, onlineUsers: onlineUsers.size });
  });

  app.get('/api/rooms', (_req, res) => {
    const list = Array.from(rooms.values())
      .filter((r) => r.privacy === 'public' && r.status !== 'finished')
      .map(serializeRoom);
    res.json({ rooms: list });
  });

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

  function readLiveKitConfig() {
    const rawUrl = process.env.LIVEKIT_URL ?? '';
    const rawKey = process.env.LIVEKIT_API_KEY ?? '';
    const rawSecret = process.env.LIVEKIT_API_SECRET ?? '';
    const url = normalizeLiveKitUrl(rawUrl);
    const apiKey = normalizeEnvValue(rawKey);
    const apiSecret = normalizeEnvValue(rawSecret);
    return {
      url,
      apiKey,
      apiSecret,
      configured: Boolean(url && apiKey && apiSecret),
      urlStartsWithWs: url.startsWith('wss://') || url.startsWith('ws://'),
      urlHadQuotesOrSlash: rawUrl !== url,
      keyHadWhitespaceOrQuotes: rawKey !== apiKey,
      secretHadWhitespaceOrQuotes: rawSecret !== apiSecret,
      keyLooksLikeLiveKit: apiKey.startsWith('API'),
    };
  }

  app.get('/api/voice/status', (_req, res) => {
    const lk = readLiveKitConfig();
    res.json({
      configured: lk.configured,
      serverUrl: lk.configured ? lk.url : null,
      missingKeys: lk.configured
        ? []
        : [
            !lk.url ? 'LIVEKIT_URL' : null,
            !lk.apiKey ? 'LIVEKIT_API_KEY' : null,
            !lk.apiSecret ? 'LIVEKIT_API_SECRET' : null,
          ].filter(Boolean),
    });
  });

  // Cached Google public JWKs for Firebase ID token verification
  let cachedJwks: { keys: Array<{ kid: string; kty: string; n: string; e: string }>; expiresAt: number } | null = null;
  const serverProjectId = process.env.FIREBASE_PROJECT_ID?.trim() || '';
  const clientProjectId = process.env.VITE_FIREBASE_PROJECT_ID?.trim() || '';
  const resolvedProjectId = serverProjectId || clientProjectId;
  if (serverProjectId && clientProjectId && serverProjectId !== clientProjectId) {
    console.warn(
      `[NEUROPLAY] Firebase project mismatch: FIREBASE_PROJECT_ID (${serverProjectId}) !== VITE_FIREBASE_PROJECT_ID (${clientProjectId}).`
    );
  }
  if (!resolvedProjectId) {
    console.warn(
      '[NEUROPLAY] FIREBASE_PROJECT_ID is not set. Authenticated backend routes will reject tokens until configured.'
    );
  }

  app.get('/api/config/status', (_req, res) => {
    const requiredClientVars = [
      'VITE_FIREBASE_API_KEY',
      'VITE_FIREBASE_AUTH_DOMAIN',
      'VITE_FIREBASE_PROJECT_ID',
      'VITE_FIREBASE_STORAGE_BUCKET',
      'VITE_FIREBASE_MESSAGING_SENDER_ID',
      'VITE_FIREBASE_APP_ID',
    ];
    const missingClientVars = requiredClientVars.filter((key) => !process.env[key]?.trim());
    res.json({
      firebaseProjectIdSet: Boolean(serverProjectId),
      firebaseProjectId: resolvedProjectId || null,
      viteFirebaseProjectId: clientProjectId || null,
      projectIdsMatch:
        Boolean(serverProjectId && clientProjectId) && serverProjectId === clientProjectId,
      missingClientVars,
      missingServerVars: serverProjectId ? [] : ['FIREBASE_PROJECT_ID'],
      hasDatabaseUrl: Boolean(process.env.VITE_FIREBASE_DATABASE_URL?.trim()),
    });
  });

  async function verifyFirebaseIdTokenNode(authHeader: string | undefined): Promise<string | null> {
    if (!resolvedProjectId || !authHeader || !authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7).trim();
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    try {
      const [rawH, rawP, rawS] = parts;
      const header = JSON.parse(Buffer.from(rawH, 'base64url').toString('utf-8')) as { alg?: string; kid?: string };
      const payload = JSON.parse(Buffer.from(rawP, 'base64url').toString('utf-8')) as {
        iss?: string;
        aud?: string;
        sub?: string;
        exp?: number;
        iat?: number;
      };
      const nowSec = Math.floor(Date.now() / 1000);
      if (header.alg !== 'RS256' || !header.kid) return null;
      if (!payload.sub || payload.aud !== resolvedProjectId) return null;
      if (payload.iss !== `https://securetoken.google.com/${resolvedProjectId}`) return null;
      if (typeof payload.exp !== 'number' || payload.exp <= nowSec) return null;
      if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) return null;

      if (!cachedJwks || cachedJwks.expiresAt <= Date.now()) {
        const jwkRes = await fetch(
          'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
        );
        if (!jwkRes.ok) return null;
        const jwkData = (await jwkRes.json()) as {
          keys?: Array<{ kid: string; kty: string; n: string; e: string }>;
        };
        cachedJwks = {
          keys: Array.isArray(jwkData.keys) ? jwkData.keys : [],
          expiresAt: Date.now() + 60 * 60 * 1000,
        };
      }
      const jwk = cachedJwks.keys.find((k) => k.kid === header.kid);
      if (!jwk) return null;

      const publicKey = crypto.createPublicKey({ key: jwk as crypto.JsonWebKey, format: 'jwk' });
      const verifier = crypto.createVerify('RSA-SHA256');
      verifier.update(`${rawH}.${rawP}`);
      verifier.end();
      const valid = verifier.verify(publicKey, Buffer.from(rawS, 'base64url'));
      return valid ? payload.sub : null;
    } catch {
      return null;
    }
  }

  const voiceRateBuckets = new Map<string, { count: number; resetAt: number }>();
  function isVoiceRateLimited(key: string): boolean {
    const now = Date.now();
    const entry = voiceRateBuckets.get(key);
    if (!entry || entry.resetAt <= now) {
      voiceRateBuckets.set(key, { count: 1, resetAt: now + 60_000 });
      return false;
    }
    entry.count += 1;
    return entry.count > 20;
  }

  app.post('/api/voice/token', async (req, res) => {
    const { url, apiKey, apiSecret, configured, urlStartsWithWs } = readLiveKitConfig();

    if (!configured) {
      res.status(503).json({
        error:
          'LiveKit credentials are not configured on the server. Set LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET.',
      });
      return;
    }
    if (!urlStartsWithWs) {
      res.status(500).json({
        error: 'LIVEKIT_URL must be a valid WebSocket URL starting with wss://.',
      });
      return;
    }

    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isVoiceRateLimited(clientIp)) {
      res.status(429).json({ error: 'Too many voice token requests. Please wait a minute.' });
      return;
    }

    const verifiedUid = await verifyFirebaseIdTokenNode(req.headers.authorization);
    if (!verifiedUid) {
      res.status(401).json({ error: 'Authentication required to join voice chat.' });
      return;
    }

    const { roomName, name } = req.body ?? {};
    if (
      typeof roomName !== 'string' ||
      !/^(group|room)-[a-zA-Z0-9_\-]{3,70}$/.test(roomName)
    ) {
      res.status(400).json({ error: 'Invalid voice channel identifier.' });
      return;
    }

    if (roomName.startsWith('room-')) {
      const code = roomName.slice(5).toUpperCase();
      const active = rooms.get(code);
      if (active && !active.players.has(verifiedUid)) {
        res.status(403).json({ error: 'Join this multiplayer room before entering its voice chat.' });
        return;
      }
    }

    const token = createLiveKitToken({
      apiKey,
      apiSecret,
      roomName,
      identity: verifiedUid,
      name: typeof name === 'string' && name.trim() ? name.trim().slice(0, 60) : verifiedUid.slice(0, 12),
    });

    res.json({ token, serverUrl: url, roomName });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 32 * 1024 });

  wss.on('connection', (ws) => {
    ws.on('message', async (raw) => {
      let msg: Record<string, any>;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }

      const type = String(msg.type || '');

      if (type === 'auth:identify') {
        const rawIdToken = typeof msg.idToken === 'string' ? msg.idToken.trim() : '';
        const verifiedUid = await verifyFirebaseIdTokenNode(
          rawIdToken ? `Bearer ${rawIdToken}` : undefined
        );
        if (!verifiedUid) {
          sendJson(ws, {
            type: 'error',
            message: 'Sign-in verification failed for multiplayer connection.',
          });
          ws.close(4001, 'Unauthorized');
          return;
        }
        const username = String(msg.username || 'player').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 24) || 'player';
        const displayName = String(msg.displayName || username).trim().slice(0, 80);
        const avatarId = String(msg.avatarId || 'violet-prism').replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 40) || 'violet-prism';

        const client: ConnectedClient = {
          ws,
          uid: verifiedUid,
          username,
          displayName,
          avatarId,
          roomCode: null,
        };
        clientsBySocket.set(ws, client);
        onlineUsers.set(verifiedUid, { uid: verifiedUid, username, displayName, avatarId, status: 'online' });
        broadcastPresence();
        sendJson(ws, {
          type: 'rooms:list',
          rooms: Array.from(rooms.values())
            .filter((r) => r.privacy === 'public' && r.status !== 'finished')
            .map(serializeRoom),
        });
        return;
      }

      const client = clientsBySocket.get(ws);
      if (!client) {
        sendJson(ws, { type: 'error', message: 'Please identify before performing room actions.' });
        return;
      }

      if (type === 'room:create') {
        removeClientFromRoom(client);
        const name = String(msg.name || `${client.displayName}'s Room`).trim().slice(0, 50);
        const gameId: GameId = VALID_GAMES.has(msg.gameId) ? msg.gameId : 'gk';
        const difficulty: DifficultyLevel = VALID_DIFFICULTIES.has(msg.difficulty)
          ? msg.difficulty
          : 'easy';
        const privacy: 'public' | 'private' = msg.privacy === 'private' ? 'private' : 'public';
        const maxPlayers = Math.min(8, Math.max(2, Number(msg.maxPlayers) || 4));
        const roomCode = generateRoomCode();

        const room: ServerRoom = {
          roomId: crypto.randomUUID(),
          roomCode,
          name,
          hostId: client.uid,
          gameId,
          difficulty,
          privacy,
          maxPlayers,
          status: 'lobby',
          players: new Map(),
          matchPayload: null,
          currentQuestionIndex: 0,
          questionStartedAt: 0,
          questionTimer: null,
          countdownTimer: null,
          matchStartedAt: 0,
          createdAt: Date.now(),
        };

        room.players.set(client.uid, {
          uid: client.uid,
          username: client.username,
          displayName: client.displayName,
          avatarId: client.avatarId,
          ready: true,
          score: 0,
          correctCount: 0,
          memoryMoves: 0,
          memoryPairsFound: 0,
          memoryFinished: false,
          answeredIndices: new Set(),
        });

        rooms.set(roomCode, room);
        client.roomCode = roomCode;
        sendJson(ws, { type: 'room:joined', room: serializeRoom(room) });
        broadcastPublicRooms();
        return;
      }

      if (type === 'room:join') {
        const roomCode = String(msg.roomCode || '').trim().toUpperCase();
        const room = rooms.get(roomCode);
        if (!room) {
          sendJson(ws, { type: 'error', message: `Room "${roomCode}" was not found.` });
          return;
        }
        if (room.status !== 'lobby' && !room.players.has(client.uid)) {
          sendJson(ws, { type: 'error', message: 'This match is already in progress.' });
          return;
        }
        if (!room.players.has(client.uid) && room.players.size >= room.maxPlayers) {
          sendJson(ws, { type: 'error', message: 'This room is already full.' });
          return;
        }

        if (client.roomCode && client.roomCode !== roomCode) {
          removeClientFromRoom(client);
        }

        client.roomCode = roomCode;
        if (!room.players.has(client.uid)) {
          room.players.set(client.uid, {
            uid: client.uid,
            username: client.username,
            displayName: client.displayName,
            avatarId: client.avatarId,
            ready: false,
            score: 0,
            correctCount: 0,
            memoryMoves: 0,
            memoryPairsFound: 0,
            memoryFinished: false,
            answeredIndices: new Set(),
          });
        }

        sendJson(ws, { type: 'room:joined', room: serializeRoom(room) });
        broadcastRoom(roomCode, { type: 'room:updated', room: serializeRoom(room) });
        broadcastPublicRooms();
        return;
      }

      if (type === 'room:leave') {
        removeClientFromRoom(client);
        sendJson(ws, { type: 'room:left' });
        return;
      }

      if (type === 'room:ready') {
        const room = client.roomCode ? rooms.get(client.roomCode) : null;
        if (!room || room.status !== 'lobby') return;
        const player = room.players.get(client.uid);
        if (!player) return;
        player.ready = Boolean(msg.ready);
        broadcastRoom(room.roomCode, { type: 'room:updated', room: serializeRoom(room) });
        return;
      }

      if (type === 'room:update_config') {
        const room = client.roomCode ? rooms.get(client.roomCode) : null;
        if (!room || room.status !== 'lobby' || room.hostId !== client.uid) return;
        if (VALID_GAMES.has(msg.gameId)) room.gameId = msg.gameId;
        if (VALID_DIFFICULTIES.has(msg.difficulty)) room.difficulty = msg.difficulty;
        broadcastRoom(room.roomCode, { type: 'room:updated', room: serializeRoom(room) });
        broadcastPublicRooms();
        return;
      }

      if (type === 'room:kick') {
        const room = client.roomCode ? rooms.get(client.roomCode) : null;
        const targetUid = String(msg.targetUid || '');
        if (!room || room.hostId !== client.uid || !targetUid || targetUid === client.uid) return;
        room.players.delete(targetUid);
        for (const other of clientsBySocket.values()) {
          if (other.uid === targetUid && other.roomCode === room.roomCode) {
            other.roomCode = null;
            sendJson(other.ws, { type: 'room:kicked', roomCode: room.roomCode });
          }
        }
        broadcastRoom(room.roomCode, { type: 'room:updated', room: serializeRoom(room) });
        broadcastPublicRooms();
        return;
      }

      if (type === 'room:start') {
        const room = client.roomCode ? rooms.get(client.roomCode) : null;
        if (!room || room.hostId !== client.uid || room.status !== 'lobby') return;
        startMatch(room);
        return;
      }

      if (type === 'room:reset') {
        const room = client.roomCode ? rooms.get(client.roomCode) : null;
        if (!room || room.hostId !== client.uid) return;
        clearRoomTimers(room);
        room.status = 'lobby';
        room.matchPayload = null;
        for (const p of room.players.values()) {
          p.ready = p.uid === room.hostId;
          p.score = 0;
          p.correctCount = 0;
          p.memoryMoves = 0;
          p.memoryPairsFound = 0;
          p.memoryFinished = false;
          p.answeredIndices.clear();
        }
        broadcastRoom(room.roomCode, { type: 'room:updated', room: serializeRoom(room) });
        broadcastPublicRooms();
        return;
      }

      if (type === 'match:answer') {
        const room = client.roomCode ? rooms.get(client.roomCode) : null;
        if (!room || room.status !== 'playing' || !room.matchPayload) return;
        const player = room.players.get(client.uid);
        if (!player) return;

        const qIndex = Number(msg.questionIndex);
        if (qIndex !== room.currentQuestionIndex || player.answeredIndices.has(qIndex)) return;

        const question = room.matchPayload.questions[qIndex];
        if (!question) return;

        player.answeredIndices.add(qIndex);
        const submitted = String(msg.answer || '').trim();
        const isCorrect =
          question.type === 'text'
            ? submitted.toUpperCase() === question.correctAnswer.toUpperCase()
            : submitted === question.correctAnswer;

        const elapsedSec = Math.max(0, (Date.now() - room.questionStartedAt) / 1000);
        const limitSec = room.matchPayload.timePerQuestionSec;
        let pointsEarned = 0;
        if (isCorrect) {
          const speedRatio = Math.max(0, 1 - elapsedSec / limitSec);
          pointsEarned = Math.round(100 + speedRatio * 50);
          player.score += pointsEarned;
          player.correctCount += 1;
        }

        sendJson(ws, {
          type: 'match:answer_result',
          questionIndex: qIndex,
          isCorrect,
          pointsEarned,
          correctAnswer: question.correctAnswer,
          explanation: question.explanation,
        });

        broadcastRoom(room.roomCode, { type: 'room:updated', room: serializeRoom(room) });

        // Advance early once everyone has answered
        const everyoneAnswered = Array.from(room.players.values()).every((p) =>
          p.answeredIndices.has(qIndex)
        );
        if (everyoneAnswered) {
          clearRoomTimers(room);
          room.questionTimer = setTimeout(() => {
            room.currentQuestionIndex += 1;
            emitNextQuestion(room);
          }, 900);
        }
        return;
      }

      if (type === 'match:memory_progress') {
        const room = client.roomCode ? rooms.get(client.roomCode) : null;
        if (!room || room.status !== 'playing' || room.gameId !== 'memory' || !room.matchPayload?.memoryDeck) return;
        const player = room.players.get(client.uid);
        if (!player || player.memoryFinished) return;

        const totalPairs = room.matchPayload.memoryDeck.length / 2;
        const rawPairs = Number(msg.pairsFound);
        const rawMoves = Number(msg.moves);
        if (!Number.isFinite(rawPairs) || !Number.isFinite(rawMoves)) return;
        const pairsFound = Math.min(totalPairs, Math.max(0, Math.floor(rawPairs)));
        const moves = Math.min(500, Math.max(pairsFound, Math.floor(rawMoves)));
        player.memoryPairsFound = pairsFound;
        player.memoryMoves = moves;
        player.correctCount = pairsFound;

        const efficiencyBonus = Math.max(0, (totalPairs * 3 - moves) * 12);
        player.score = pairsFound * 100 + efficiencyBonus;

        if (pairsFound >= totalPairs) {
          player.memoryFinished = true;
          const elapsedSec = Math.max(1, (Date.now() - room.matchStartedAt) / 1000);
          const timeBonus = Math.max(0, Math.round((room.matchPayload.timePerQuestionSec - elapsedSec) * 3));
          player.score += timeBonus;
        }

        broadcastRoom(room.roomCode, { type: 'room:updated', room: serializeRoom(room) });

        const allDone = Array.from(room.players.values()).every((p) => p.memoryFinished);
        if (allDone) {
          finishMatch(room);
        }
      }
    });

    ws.on('close', () => {
      const client = clientsBySocket.get(ws);
      if (client) {
        removeClientFromRoom(client);
        clientsBySocket.delete(ws);
        const stillConnected = Array.from(clientsBySocket.values()).some(
          (c) => c.uid === client.uid
        );
        if (!stillConnected) {
          onlineUsers.delete(client.uid);
          broadcastPresence();
        }
      }
    });
  });

  // Mount Vite dev middlewares or serve built static files
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`NEUROPLAY server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start NEUROPLAY server:', err);
  process.exit(1);
});
