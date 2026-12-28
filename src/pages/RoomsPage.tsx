import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
  Check,
  Clock,
  Copy,
  Crown,
  DoorOpen,
  LogOut,
  Play,
  Plus,
  RotateCcw,
  Trophy,
  UserX,
  Users,
} from 'lucide-react';
import { GAMES, getGameById } from '@/src/data/games';
import { recordMatchResult } from '@/src/services/firestoreService';
import { MemoryMatchGame } from '@/src/games/MemoryMatchGame';
import { useAuth } from '@/src/components/AuthContext';
import { useRealtime } from '@/src/components/RealtimeContext';
import { useToast } from '@/src/components/ToastContext';
import { AvatarBadge } from '@/src/components/AvatarBadge';
import { VoiceChatPanel } from '@/src/components/VoiceChatPanel';
import { GameStartCountdown } from '@/src/components/GameStartCountdown';
import { NeuralActivationLoader } from '@/src/components/NeuralActivationLoader';
import type { DifficultyLevel, GameId } from '@/src/games/types';

export function RoomsPage() {
  const { profile, refreshProfile } = useAuth();
  const {
    connected,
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
    clearError,
    createRoom,
    joinRoom,
    leaveRoom,
    setReady,
    updateRoomConfig,
    kickPlayer,
    startMatch,
    resetRoom,
    submitAnswer,
    sendMemoryProgress,
  } = useRealtime();
  const { notify } = useToast();

  // Create form state
  const [showCreate, setShowCreate] = useState(false);
  const [roomName, setRoomName] = useState('');
  const [gameId, setGameId] = useState<GameId>('gk');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('easy');
  const [privacy, setPrivacy] = useState<'public' | 'private'>('public');
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [joinCode, setJoinCode] = useState('');

  // In-game answer state
  const [wordAnswer, setWordAnswer] = useState('');
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const savedMatchKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (lastError) {
      notify(lastError, 'error');
      clearError();
    }
  }, [lastError, clearError, notify]);

  // Reset per question
  useEffect(() => {
    setSelectedOption(null);
    setWordAnswer('');
  }, [activeQuestion?.index]);

  // Countdown tick synced to server startedAt
  useEffect(() => {
    if (!questionMeta) return;
    const tick = () => {
      const elapsed = (Date.now() - questionMeta.startedAt) / 1000;
      setTimeLeft(Math.max(0, Math.ceil(questionMeta.timeLimitSec - elapsed)));
    };
    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [questionMeta]);

  // Save multiplayer match result once to Firestore using server-authoritative matchId
  useEffect(() => {
    if (!matchComplete || !profile) return;
    const matchKey =
      matchComplete.matchId ||
      `mp_${matchComplete.roomCode}_${matchComplete.durationSec}_${matchComplete.leaderboard.length}`;
    if (savedMatchKeyRef.current === matchKey) return;
    savedMatchKeyRef.current = matchKey;

    const myEntry = matchComplete.leaderboard.find((entry) => entry.uid === profile.uid);
    if (!myEntry) return;
    const outcome: 'win' | 'loss' | 'draw' = matchComplete.isDraw
      ? 'draw'
      : matchComplete.winnerId === profile.uid
        ? 'win'
        : 'loss';
    const accuracy =
      matchComplete.totalQuestions > 0
        ? Math.round((myEntry.correctCount / matchComplete.totalQuestions) * 100)
        : 100;

    void recordMatchResult({
      uid: profile.uid,
      gameId: matchComplete.gameId,
      mode: 'multiplayer',
      difficulty: matchComplete.difficulty,
      score: myEntry.score,
      accuracy,
      durationSec: matchComplete.durationSec,
      outcome,
      roomCode: matchComplete.roomCode,
      recordId: `mh_${matchKey}_${profile.uid.slice(0, 12)}`,
    })
      .then(async (res) => {
        await refreshProfile().catch(() => {});
        if (!res.alreadySaved) {
          notify('Multiplayer match saved to your profile stats!', 'success');
        }
      })
      .catch((err) => {
        savedMatchKeyRef.current = null;
        let detail = 'Unable to save multiplayer match stats.';
        if (err instanceof Error) {
          try {
            const parsed = JSON.parse(err.message) as { error?: string };
            detail = parsed.error || err.message;
          } catch {
            detail = err.message;
          }
        }
        notify(`Multiplayer match finished, but stats were not saved: ${detail}`, 'error');
      });
  }, [matchComplete, profile, notify, refreshProfile]);

  const handleCreate = (event: React.FormEvent) => {
    event.preventDefault();
    createRoom({
      name: roomName.trim() || `${profile?.displayName || 'Player'}'s Room`,
      gameId,
      difficulty,
      privacy,
      maxPlayers,
    });
    setShowCreate(false);
    setRoomName('');
  };

  const handleJoinCode = (event: React.FormEvent) => {
    event.preventDefault();
    if (joinCode.trim().length < 4) {
      notify('Enter a valid room code.', 'error');
      return;
    }
    joinRoom(joinCode);
    setJoinCode('');
  };

  // --- ACTIVE ROOM VIEW ---
  if (activeRoom && profile) {
    const isHost = activeRoom.hostId === profile.uid;
    const myPlayer = activeRoom.players.find((p) => p.uid === profile.uid);
    const activeGameDef = getGameById(activeRoom.gameId);
    const sortedPlayers = [...activeRoom.players].sort((a, b) => b.score - a.score);

    return (
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        {/* Room Header */}
        <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5 sm:p-6">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#27E6EC]">
              <span className="font-mono font-semibold">CODE: {activeRoom.roomCode}</span>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(activeRoom.roomCode);
                  notify(`Copied code ${activeRoom.roomCode}!`, 'success');
                }}
                aria-label="Copy room code"
                className="rounded p-1 hover:bg-[#1E536E]/50"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <span aria-hidden="true" className="text-[#6F71A1]">·</span>
              <span className="capitalize text-[#A39FBD]">{activeRoom.privacy}</span>
            </div>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#F1EFFA]">
              {activeRoom.name}
            </h1>
            <p className="text-xs text-[#A39FBD]">
              {activeGameDef.title} · {activeRoom.difficulty} · {activeRoom.playerCount}/{activeRoom.maxPlayers} players
            </p>
          </div>

          <button
            type="button"
            onClick={leaveRoom}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-rose-400/35 px-4 text-xs font-medium text-rose-200 hover:bg-rose-500/15"
          >
            <LogOut className="h-4 w-4" />
            <span>Leave Room</span>
          </button>
        </div>

        {/* Synchronized Multiplayer Countdown Overlay (driven by server match:countdown) */}
        <AnimatePresence>
          {countdown !== null && (
            <GameStartCountdown
              key="mp-countdown"
              gameTitle={activeGameDef.title}
              gameId={activeRoom.gameId}
              externalCount={countdown}
            />
          )}
        </AnimatePresence>

        {/* Neural Activation Loader while server delivers first round */}
        {activeRoom.status === 'playing' &&
          !activeQuestion &&
          !(activeRoom.gameId === 'memory' && memoryDeck) && (
            <div className="mt-6">
              <NeuralActivationLoader
                gameId={activeRoom.gameId}
                message="SYNCHRONIZING PLAYERS..."
              />
            </div>
          )}

        {/* Active Match: Quiz / Word / Logic */}
        {activeRoom.status === 'playing' && activeQuestion && questionMeta && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="glass-panel rounded-3xl p-6 sm:p-8 lg:col-span-8">
              <div className="flex items-center justify-between border-b border-[#6F71A1]/20 pb-3.5 text-xs">
                <span className="font-mono text-[#27E6EC]">
                  Round {questionMeta.index + 1}/{questionMeta.total} · {activeQuestion.sublabel}
                </span>
                <span className={`inline-flex items-center gap-1 font-mono text-sm font-semibold tabular-nums ${timeLeft <= 5 ? 'text-rose-300' : 'text-[#27E6EC]'}`}>
                  <Clock className="h-4 w-4" />
                  {timeLeft}s
                </span>
              </div>

              {activeQuestion.scenario && (
                <p className="mt-5 text-sm leading-relaxed text-[#D0CCE6]">{activeQuestion.scenario}</p>
              )}
              {activeQuestion.clues && (
                <ul className="mt-3 space-y-1.5 rounded-xl border border-[#6F71A1]/22 bg-[#0B0714]/75 p-4 text-xs text-[#C8C4DE]">
                  {activeQuestion.clues.map((c, i) => (
                    <li key={i}>• {c}</li>
                  ))}
                </ul>
              )}

              <h2 className="mt-6 font-display text-xl font-bold text-[#F1EFFA] sm:text-2xl">
                {activeQuestion.prompt}
              </h2>

              {activeQuestion.type === 'text' && activeQuestion.scrambled && (
                <div className="mt-5 text-center">
                  <div className="flex flex-wrap justify-center gap-2">
                    {activeQuestion.scrambled.split('').map((l, idx) => (
                      <span
                        key={idx}
                        className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#9B5CF6]/50 bg-[#120C1F] font-mono text-lg font-bold text-[#F1EFFA]"
                      >
                        {l}
                      </span>
                    ))}
                  </div>
                  {activeQuestion.hint && (
                    <p className="mt-3 text-xs text-[#5AA5CD]">Hint: {activeQuestion.hint}</p>
                  )}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!wordAnswer.trim() || selectedOption !== null) return;
                      setSelectedOption(wordAnswer.trim());
                      submitAnswer(activeQuestion.index, wordAnswer.trim());
                    }}
                    className="mx-auto mt-5 flex max-w-sm gap-2"
                  >
                    <input
                      type="text"
                      value={wordAnswer}
                      disabled={selectedOption !== null}
                      onChange={(e) => setWordAnswer(e.target.value.toUpperCase())}
                      placeholder="Type answer"
                      className="h-11 flex-1 rounded-xl border border-[#6F71A1]/35 bg-[#0B0714] px-3 text-center font-mono text-sm uppercase text-[#F1EFFA] focus:border-[#27E6EC] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={selectedOption !== null}
                      className="btn-neon-primary h-11 rounded-xl px-5 text-xs font-semibold text-[#F1EFFA] disabled:opacity-50"
                    >
                      Send
                    </button>
                  </form>
                </div>
              )}

              {activeQuestion.type === 'mcq' && (
                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {activeQuestion.options.map((option) => {
                    const picked = selectedOption === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        disabled={selectedOption !== null}
                        onClick={() => {
                          setSelectedOption(option);
                          submitAnswer(activeQuestion.index, option);
                        }}
                        className={`min-h-[52px] rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors ${
                          picked
                            ? 'border-[#27E6EC] bg-[#1E536E]/55 text-[#F1EFFA]'
                            : 'border-[#6F71A1]/28 bg-[#0B0714]/75 text-[#E2DFEE] hover:border-[#9B5CF6]/70 disabled:opacity-60'
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              )}

              {answerFeedback && answerFeedback.questionIndex === activeQuestion.index && (
                <div
                  className={`mt-5 rounded-xl border p-3.5 text-xs ${
                    answerFeedback.isCorrect
                      ? 'border-[#18A387]/50 bg-[#18A387]/15 text-[#D1FAE5]'
                      : 'border-rose-400/45 bg-rose-500/15 text-rose-100'
                  }`}
                >
                  <p className="font-semibold">
                    {answerFeedback.isCorrect
                      ? `Correct! +${answerFeedback.pointsEarned} pts`
                      : `Incorrect. Correct answer: ${answerFeedback.correctAnswer}`}
                  </p>
                  {answerFeedback.explanation && (
                    <p className="mt-1 opacity-90">{answerFeedback.explanation}</p>
                  )}
                </div>
              )}
            </section>

            {/* Live Leaderboard */}
            <aside className="space-y-4 lg:col-span-4">
              <div className="glass-panel rounded-3xl p-5">
                <h3 className="font-display text-sm font-semibold text-[#27E6EC]">
                  Live Leaderboard
                </h3>
                <ul className="mt-3 space-y-2">
                  {sortedPlayers.map((p, idx) => (
                    <li
                      key={p.uid}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#6F71A1]/18 bg-[#0B0714]/75 px-3 py-2 text-xs"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="font-mono text-[#6F71A1]">#{idx + 1}</span>
                        <span className="truncate font-medium text-[#F1EFFA]">{p.displayName}</span>
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-[#27E6EC]">
                        {p.score}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <VoiceChatPanel roomName={`room-${activeRoom.roomCode}`} label="Room Voice" />
            </aside>
          </div>
        )}

        {/* Active Match: Memory Race */}
        {activeRoom.status === 'playing' && activeRoom.gameId === 'memory' && memoryDeck && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <MemoryMatchGame
                difficulty={activeRoom.difficulty}
                externalDeck={memoryDeck}
                onProgress={(pairs, moves) => sendMemoryProgress(pairs, moves)}
              />
            </div>
            <aside className="space-y-4 lg:col-span-4">
              <div className="glass-panel rounded-3xl p-5">
                <h3 className="font-display text-sm font-semibold text-[#27E6EC]">
                  Live Race · {memoryTimeLimit}s limit
                </h3>
                <ul className="mt-3 space-y-2">
                  {sortedPlayers.map((p) => (
                    <li key={p.uid} className="flex items-center justify-between rounded-xl bg-[#0B0714]/75 px-3 py-2 text-xs">
                      <span className="truncate text-[#F1EFFA]">{p.displayName}</span>
                      <span className="font-mono text-[#18A387]">
                        {p.memoryPairsFound} pairs · {p.score} pts
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <VoiceChatPanel roomName={`room-${activeRoom.roomCode}`} label="Room Voice" />
            </aside>
          </div>
        )}

        {/* Match Results */}
        {activeRoom.status === 'finished' && matchComplete && (
          <div className="glass-panel mt-6 rounded-3xl p-7 text-center">
            <Trophy className="mx-auto h-12 w-12 text-[#27E6EC]" />
            <h2 className="mt-3 font-display text-3xl font-bold text-[#F1EFFA]">
              {matchComplete.isDraw ? 'Match Ended in a Draw!' : 'Match Complete'}
            </h2>
            <p className="mt-1 text-xs text-[#A39FBD]">
              Server-validated results · {matchComplete.durationSec}s
            </p>
            <ul className="mx-auto mt-6 max-w-xl space-y-2.5">
              {matchComplete.leaderboard.map((entry) => (
                <li
                  key={entry.uid}
                  className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-sm ${
                    entry.rank === 1
                      ? 'border-[#27E6EC]/65 bg-[#1E536E]/35'
                      : 'border-[#6F71A1]/22 bg-[#0B0714]/75'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-bold text-[#27E6EC]">#{entry.rank}</span>
                    <AvatarBadge avatarId={entry.avatarId} size="sm" />
                    <span className="font-medium text-[#F1EFFA]">{entry.displayName}</span>
                  </div>
                  <span className="font-mono font-bold tabular-nums text-[#F1EFFA]">
                    {entry.score} pts
                  </span>
                </li>
              ))}
            </ul>
            {isHost && (
              <button
                type="button"
                onClick={resetRoom}
                className="btn-neon-primary mt-7 inline-flex h-11 items-center gap-2 rounded-xl px-6 text-sm font-semibold text-[#F1EFFA]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Return to Lobby</span>
              </button>
            )}
          </div>
        )}

        {/* Lobby */}
        {activeRoom.status === 'lobby' && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="glass-panel rounded-3xl p-6 lg:col-span-7">
              <div className="flex items-center justify-between border-b border-[#6F71A1]/18 pb-4">
                <h2 className="font-display text-lg font-semibold text-[#F1EFFA]">
                  Players ({activeRoom.playerCount}/{activeRoom.maxPlayers})
                </h2>
              </div>

              <ul className="mt-4 space-y-2.5">
                {activeRoom.players.map((p) => {
                  const playerIsHost = p.uid === activeRoom.hostId;
                  return (
                    <li
                      key={p.uid}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[#6F71A1]/22 bg-[#0B0714]/75 px-4 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <AvatarBadge avatarId={p.avatarId} size="md" onlineStatus="online" showStatus />
                        <div>
                          <p className="flex items-center gap-1.5 text-sm font-semibold text-[#F1EFFA]">
                            <span>{p.displayName}</span>
                            {playerIsHost && <Crown className="h-3.5 w-3.5 text-amber-300" />}
                          </p>
                          <p className="text-xs text-[#8E89A8]">@{p.username}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-medium ${p.ready ? 'text-[#18A387]' : 'text-[#8E89A8]'}`}>
                          {p.ready ? 'Ready' : 'Waiting'}
                        </span>
                        {isHost && p.uid !== profile.uid && (
                          <button
                            type="button"
                            onClick={() => kickPlayer(p.uid)}
                            title="Kick player"
                            className="rounded-lg p-1.5 text-[#8E89A8] hover:text-rose-300"
                          >
                            <UserX className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-6 flex flex-wrap gap-3">
                {isHost ? (
                  <button
                    type="button"
                    onClick={startMatch}
                    className="btn-neon-primary inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold text-[#F1EFFA]"
                  >
                    <Play className="h-4 w-4" />
                    <span>Start Game</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setReady(!myPlayer?.ready)}
                    className="btn-neon-secondary inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold text-[#F1EFFA]"
                  >
                    <Check className="h-4 w-4 text-[#27E6EC]" />
                    <span>{myPlayer?.ready ? 'Cancel Ready' : 'Mark Ready'}</span>
                  </button>
                )}
              </div>
            </section>

            <aside className="space-y-5 lg:col-span-5">
              <div className="glass-panel rounded-3xl p-6">
                <h2 className="font-display text-lg font-semibold text-[#F1EFFA]">Match Settings</h2>
                <div className="mt-4 space-y-4">
                  <div>
                    <label className="block text-xs text-[#A39FBD]">Selected Game</label>
                    <select
                      disabled={!isHost}
                      value={activeRoom.gameId}
                      onChange={(e) => updateRoomConfig(e.target.value as GameId, activeRoom.difficulty)}
                      className="mt-1.5 h-10 w-full rounded-xl border border-[#6F71A1]/32 bg-[#0B0714] px-3 text-xs text-[#F1EFFA] disabled:opacity-70"
                    >
                      {GAMES.map((g) => (
                        <option key={g.id} value={g.id}>{g.title}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#A39FBD]">Difficulty</label>
                    <select
                      disabled={!isHost}
                      value={activeRoom.difficulty}
                      onChange={(e) => updateRoomConfig(activeRoom.gameId, e.target.value as DifficultyLevel)}
                      className="mt-1.5 h-10 w-full rounded-xl border border-[#6F71A1]/32 bg-[#0B0714] px-3 text-xs text-[#F1EFFA] capitalize disabled:opacity-70"
                    >
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Hard</option>
                    </select>
                  </div>
                </div>
              </div>

              <VoiceChatPanel roomName={`room-${activeRoom.roomCode}`} label="Lobby Voice Chat" />
            </aside>
          </div>
        )}
      </div>
    );
  }

  // --- ROOMS BROWSER / CREATE / JOIN VIEW ---
  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#27E6EC]">
            {connected ? 'Live WebSocket Connected' : 'Connecting...'}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#F1EFFA] sm:text-4xl">
            Multiplayer Rooms
          </h1>
          <p className="mt-1.5 text-sm text-[#A39FBD]">
            Temporary gaming sessions with unique room codes, server-validated scoring, and LiveKit voice.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="btn-neon-primary inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold text-[#F1EFFA]"
        >
          <Plus className="h-4 w-4" />
          <span>Create Room</span>
        </button>
      </div>

      {/* Join by code */}
      <form onSubmit={handleJoinCode} className="glass-panel mt-6 flex flex-col gap-3 rounded-2xl p-4 sm:flex-row">
        <input
          type="text"
          value={joinCode}
          onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
          placeholder="Enter 6-character room code (e.g. A7K2PQ)"
          className="h-11 flex-1 rounded-xl border border-[#6F71A1]/32 bg-[#0B0714]/85 px-4 font-mono text-sm uppercase tracking-wider text-[#F1EFFA] focus:border-[#27E6EC] focus:outline-none"
        />
        <button
          type="submit"
          className="btn-neon-secondary h-11 rounded-xl px-6 text-sm font-semibold text-[#F1EFFA]"
        >
          Join by Code
        </button>
      </form>

      {showCreate && (
        <form onSubmit={handleCreate} className="glass-panel mt-6 rounded-3xl p-6">
          <h2 className="font-display text-lg font-semibold text-[#F1EFFA]">Create New Room</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs text-[#D0CCE6]">Room Name</label>
              <input
                type="text"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="Friday Brain Clash"
                className="mt-1.5 h-10 w-full rounded-xl border border-[#6F71A1]/32 bg-[#0B0714] px-3 text-sm text-[#F1EFFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#D0CCE6]">Game</label>
              <select
                value={gameId}
                onChange={(e) => setGameId(e.target.value as GameId)}
                className="mt-1.5 h-10 w-full rounded-xl border border-[#6F71A1]/32 bg-[#0B0714] px-3 text-sm text-[#F1EFFA]"
              >
                {GAMES.map((g) => (
                  <option key={g.id} value={g.id}>{g.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#D0CCE6]">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                className="mt-1.5 h-10 w-full rounded-xl border border-[#6F71A1]/32 bg-[#0B0714] px-3 text-sm text-[#F1EFFA]"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#D0CCE6]">Privacy</label>
              <select
                value={privacy}
                onChange={(e) => setPrivacy(e.target.value as 'public' | 'private')}
                className="mt-1.5 h-10 w-full rounded-xl border border-[#6F71A1]/32 bg-[#0B0714] px-3 text-sm text-[#F1EFFA]"
              >
                <option value="public">Public (listed in browser)</option>
                <option value="private">Private (code only)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#D0CCE6]">Max Players</label>
              <input
                type="number"
                min={2}
                max={8}
                value={maxPlayers}
                onChange={(e) => setMaxPlayers(Number(e.target.value))}
                className="mt-1.5 h-10 w-full rounded-xl border border-[#6F71A1]/32 bg-[#0B0714] px-3 text-sm text-[#F1EFFA]"
              />
            </div>
          </div>
          <div className="mt-5 flex justify-end gap-3">
            <button type="button" onClick={() => setShowCreate(false)} className="h-10 px-4 text-xs text-[#A39FBD]">
              Cancel
            </button>
            <button type="submit" className="btn-neon-primary h-10 rounded-xl px-6 text-xs font-semibold text-[#F1EFFA]">
              Launch Lobby
            </button>
          </div>
        </form>
      )}

      {/* Public Rooms Browser */}
      <section className="mt-8">
        <h2 className="font-display text-lg font-semibold text-[#F1EFFA]">
          Public Rooms ({publicRooms.length})
        </h2>
        {publicRooms.length === 0 ? (
          <div className="glass-panel-subtle mt-4 rounded-3xl py-16 text-center">
            <DoorOpen className="mx-auto h-10 w-10 text-[#6F71A1]" />
            <p className="mt-3 font-display text-lg font-semibold text-[#F1EFFA]">
              No active public rooms
            </p>
            <p className="mt-1 text-xs text-[#8E89A8]">
              Create a room and share the 6-character code with friends to start competing.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {publicRooms.map((room) => {
              const g = getGameById(room.gameId);
              return (
                <div key={room.roomCode} className="glass-panel rounded-2xl p-5">
                  <div className="flex items-center justify-between text-xs text-[#A39FBD]">
                    <span className="font-mono text-[#27E6EC]">{room.roomCode}</span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      {room.playerCount}/{room.maxPlayers}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-lg font-semibold text-[#F1EFFA]">{room.name}</h3>
                  <p className="mt-1 text-xs text-[#A39FBD]">
                    {g.title} · {room.difficulty} · {room.status}
                  </p>
                  <button
                    type="button"
                    disabled={room.status !== 'lobby'}
                    onClick={() => joinRoom(room.roomCode)}
                    className="btn-neon-secondary mt-4 h-9 w-full rounded-xl text-xs font-semibold text-[#F1EFFA] disabled:opacity-45"
                  >
                    {room.status === 'lobby' ? 'Join Room' : 'In Progress'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
