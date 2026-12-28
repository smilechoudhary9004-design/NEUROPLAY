import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/src/components/AuthContext';
import type { DifficultyLevel, GameId } from '@/src/games/types';
import type { ShuffledMemoryCard } from '@/src/games/data/memoryData';

export interface OnlinePresenceUser {
  uid: string;
  username: string;
  displayName: string;
  avatarId: string;
  status: 'online' | 'in-game';
}

export interface RoomPlayerState {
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
}

export interface MultiplayerRoom {
  roomId: string;
  roomCode: string;
  name: string;
  hostId: string;
  gameId: GameId;
  difficulty: DifficultyLevel;
  privacy: 'public' | 'private';
  maxPlayers: number;
  status: 'lobby' | 'countdown' | 'playing' | 'finished';
  playerCount: number;
  players: RoomPlayerState[];
  createdAt: number;
}

export interface ClientMatchQuestion {
  index: number;
  id: string;
  prompt: string;
  sublabel: string;
  options: string[];
  type: 'mcq' | 'text' | 'memory';
  hint?: string;
  scrambled?: string;
  clues?: string[];
  scenario?: string;
}

export interface AnswerFeedback {
  questionIndex: number;
  isCorrect: boolean;
  pointsEarned: number;
  correctAnswer: string;
  explanation?: string;
}

export interface MatchCompletePayload {
  matchId?: string;
  roomCode: string;
  gameId: GameId;
  difficulty: DifficultyLevel;
  durationSec: number;
  totalQuestions: number;
  winnerId: string | null;
  isDraw: boolean;
  leaderboard: Array<{
    rank: number;
    uid: string;
    username: string;
    displayName: string;
    avatarId: string;
    score: number;
    correctCount: number;
    memoryMoves: number;
    memoryPairsFound: number;
  }>;
  review: Array<{
    prompt: string;
    correctAnswer: string;
    explanation?: string;
  }>;
}

interface RealtimeContextValue {
  connected: boolean;
  onlineUsers: OnlinePresenceUser[];
  publicRooms: MultiplayerRoom[];
  activeRoom: MultiplayerRoom | null;
  countdown: number | null;
  activeQuestion: ClientMatchQuestion | null;
  questionMeta: { index: number; total: number; timeLimitSec: number; startedAt: number } | null;
  memoryDeck: ShuffledMemoryCard[] | null;
  memoryTimeLimit: number;
  answerFeedback: AnswerFeedback | null;
  matchComplete: MatchCompletePayload | null;
  lastError: string | null;
  clearError: () => void;
  createRoom: (params: {
    name: string;
    gameId: GameId;
    difficulty: DifficultyLevel;
    privacy: 'public' | 'private';
    maxPlayers: number;
  }) => void;
  joinRoom: (roomCode: string) => void;
  leaveRoom: () => void;
  setReady: (ready: boolean) => void;
  updateRoomConfig: (gameId: GameId, difficulty: DifficultyLevel) => void;
  kickPlayer: (targetUid: string) => void;
  startMatch: () => void;
  resetRoom: () => void;
  submitAnswer: (questionIndex: number, answer: string) => void;
  sendMemoryProgress: (pairsFound: number, moves: number) => void;
  clearMatchComplete: () => void;
}

const RealtimeContext = createContext<RealtimeContextValue>({
  connected: false,
  onlineUsers: [],
  publicRooms: [],
  activeRoom: null,
  countdown: null,
  activeQuestion: null,
  questionMeta: null,
  memoryDeck: null,
  memoryTimeLimit: 60,
  answerFeedback: null,
  matchComplete: null,
  lastError: null,
  clearError: () => {},
  createRoom: () => {},
  joinRoom: () => {},
  leaveRoom: () => {},
  setReady: () => {},
  updateRoomConfig: () => {},
  kickPlayer: () => {},
  startMatch: () => {},
  resetRoom: () => {},
  submitAnswer: () => {},
  sendMemoryProgress: () => {},
  clearMatchComplete: () => {},
});

export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const { profile, firebaseUser } = useAuth();
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);

  const [connected, setConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<OnlinePresenceUser[]>([]);
  const [publicRooms, setPublicRooms] = useState<MultiplayerRoom[]>([]);
  const [activeRoom, setActiveRoom] = useState<MultiplayerRoom | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [activeQuestion, setActiveQuestion] = useState<ClientMatchQuestion | null>(null);
  const [questionMeta, setQuestionMeta] = useState<{
    index: number;
    total: number;
    timeLimitSec: number;
    startedAt: number;
  } | null>(null);
  const [memoryDeck, setMemoryDeck] = useState<ShuffledMemoryCard[] | null>(null);
  const [memoryTimeLimit, setMemoryTimeLimit] = useState(60);
  const [answerFeedback, setAnswerFeedback] = useState<AnswerFeedback | null>(null);
  const [matchComplete, setMatchComplete] = useState<MatchCompletePayload | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);

  const send = useCallback((payload: Record<string, unknown>) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  }, []);

  useEffect(() => {
    if (!profile?.uid || !firebaseUser) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setConnected(false);
      setActiveRoom(null);
      return;
    }

    let disposed = false;

    const connect = () => {
      if (disposed) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const socket = new WebSocket(`${protocol}//${window.location.host}/ws`);
      wsRef.current = socket;

      socket.onopen = async () => {
        if (disposed) return;
        try {
          const idToken = await firebaseUser.getIdToken();
          if (disposed || socket.readyState !== WebSocket.OPEN) return;
          setConnected(true);
          socket.send(
            JSON.stringify({
              type: 'auth:identify',
              idToken,
              username: profile.username,
              displayName: profile.displayName,
              avatarId: profile.avatarId,
            })
          );
        } catch {
          socket.close();
        }
      };

      socket.onmessage = (event) => {
        let msg: any;
        try {
          msg = JSON.parse(event.data);
        } catch {
          return;
        }

        switch (msg.type) {
          case 'presence:update':
            setOnlineUsers(msg.onlineUsers || []);
            break;
          case 'rooms:list':
            setPublicRooms(msg.rooms || []);
            break;
          case 'room:joined':
            setActiveRoom(msg.room);
            setCountdown(null);
            setActiveQuestion(null);
            setMemoryDeck(null);
            setMatchComplete(null);
            setAnswerFeedback(null);
            setLastError(null);
            break;
          case 'room:updated':
            setActiveRoom(msg.room);
            if (msg.room?.status === 'lobby') {
              setCountdown(null);
              setActiveQuestion(null);
              setMemoryDeck(null);
              setAnswerFeedback(null);
            }
            break;
          case 'room:left':
          case 'room:kicked':
            setActiveRoom(null);
            setCountdown(null);
            setActiveQuestion(null);
            setMemoryDeck(null);
            setMatchComplete(null);
            if (msg.type === 'room:kicked') {
              setLastError('You were removed from the room by the host.');
            }
            break;
          case 'match:countdown':
            setCountdown(msg.seconds);
            setActiveQuestion(null);
            setMemoryDeck(null);
            setMatchComplete(null);
            setAnswerFeedback(null);
            if (msg.room) setActiveRoom(msg.room);
            break;
          case 'match:question':
            setCountdown(null);
            setActiveQuestion(msg.question);
            setAnswerFeedback(null);
            setQuestionMeta({
              index: msg.questionIndex,
              total: msg.totalQuestions,
              timeLimitSec: msg.timeLimitSec,
              startedAt: msg.startedAt,
            });
            if (msg.room) setActiveRoom(msg.room);
            break;
          case 'match:memory_start':
            setCountdown(null);
            setMemoryDeck(msg.deck);
            setMemoryTimeLimit(msg.timeLimitSec || 60);
            if (msg.room) setActiveRoom(msg.room);
            break;
          case 'match:answer_result':
            setAnswerFeedback({
              questionIndex: msg.questionIndex,
              isCorrect: msg.isCorrect,
              pointsEarned: msg.pointsEarned,
              correctAnswer: msg.correctAnswer,
              explanation: msg.explanation,
            });
            break;
          case 'match:complete':
            setCountdown(null);
            setActiveQuestion(null);
            setMemoryDeck(null);
            setMatchComplete(msg);
            break;
          case 'error':
            setLastError(msg.message || 'Multiplayer error.');
            break;
        }
      };

      socket.onclose = () => {
        setConnected(false);
        if (!disposed) {
          reconnectTimerRef.current = window.setTimeout(connect, 2500);
        }
      };
    };

    connect();

    return () => {
      disposed = true;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (wsRef.current) wsRef.current.close();
    };
  }, [firebaseUser, profile?.uid, profile?.username, profile?.displayName, profile?.avatarId]);

  return (
    <RealtimeContext.Provider
      value={{
        connected,
        onlineUsers,
        publicRooms,
        activeRoom,
        countdown,
        activeQuestion,
        questionMeta,
        memoryDeck,
        memoryTimeLimit,
        answerFeedback,
        matchComplete,
        lastError,
        clearError: () => setLastError(null),
        createRoom: (params) => send({ type: 'room:create', ...params }),
        joinRoom: (roomCode) => send({ type: 'room:join', roomCode: roomCode.trim().toUpperCase() }),
        leaveRoom: () => send({ type: 'room:leave' }),
        setReady: (ready) => send({ type: 'room:ready', ready }),
        updateRoomConfig: (gameId, difficulty) => send({ type: 'room:update_config', gameId, difficulty }),
        kickPlayer: (targetUid) => send({ type: 'room:kick', targetUid }),
        startMatch: () => send({ type: 'room:start' }),
        resetRoom: () => send({ type: 'room:reset' }),
        submitAnswer: (questionIndex, answer) => send({ type: 'match:answer', questionIndex, answer }),
        sendMemoryProgress: (pairsFound, moves) => send({ type: 'match:memory_progress', pairsFound, moves }),
        clearMatchComplete: () => setMatchComplete(null),
      }}
    >
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime() {
  return useContext(RealtimeContext);
}
