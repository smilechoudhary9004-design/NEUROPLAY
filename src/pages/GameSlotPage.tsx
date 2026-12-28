import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { ArrowLeft, Play, Users } from 'lucide-react';
import { getGameBySlug } from '@/src/data/games';
import { GK_CATEGORIES, selectGkRound } from '@/src/games/data/gkQuestions';
import { generateMathRound } from '@/src/games/data/mathGenerator';
import { selectEnglishRound } from '@/src/games/data/englishQuestions';
import { QuizGame, type UnifiedQuizItem } from '@/src/games/QuizGame';
import { WordQuestGame } from '@/src/games/WordQuestGame';
import { MemoryMatchGame } from '@/src/games/MemoryMatchGame';
import { LogicDetectiveGame } from '@/src/games/LogicDetectiveGame';
import { GameResultPanel } from '@/src/games/GameResultPanel';
import { NeuralActivationLoader } from '@/src/components/NeuralActivationLoader';
import { GameStartCountdown } from '@/src/components/GameStartCountdown';
import { recordMatchResult } from '@/src/services/firestoreService';
import { useAuth } from '@/src/components/AuthContext';
import { useRealtime } from '@/src/components/RealtimeContext';
import { useSound } from '@/src/components/SoundContext';
import { useToast } from '@/src/components/ToastContext';
import { Link, useRouter } from '@/src/components/Router';
import type {
  DifficultyLevel,
  GameResultSummary,
  WordQuestMode,
} from '@/src/games/types';

interface GameSlotPageProps {
  slug: string;
}

export function GameSlotPage({ slug }: GameSlotPageProps) {
  const game = getGameBySlug(slug);
  const { profile, refreshProfile } = useAuth();
  const { createRoom } = useRealtime();
  const { playClick, playNeuralActivation } = useSound();
  const { notify } = useToast();
  const { navigate } = useRouter();

  const [difficulty, setDifficulty] = useState<DifficultyLevel>('easy');
  const [gkCategory, setGkCategory] = useState<string>('All Categories');
  const [wordMode, setWordMode] = useState<WordQuestMode>('scramble');
  const [phase, setPhase] = useState<'setup' | 'loading' | 'countdown' | 'playing' | 'result'>('setup');
  const [loadProgress, setLoadProgress] = useState(0);
  const [loadMessage, setLoadMessage] = useState('INITIALIZING GAME ENGINE...');
  const [roundKey, setRoundKey] = useState(0);
  const [result, setResult] = useState<GameResultSummary | null>(null);
  const [savedToCloud, setSavedToCloud] = useState(false);
  const currentRoundIdRef = useRef<string>(`solo_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`);
  const savedRoundIdsRef = useRef<Set<string>>(new Set());

  // Brief real-stage neural initialization before countdown starts
  useEffect(() => {
    if (phase !== 'loading') return;
    setLoadProgress(25);
    setLoadMessage('INITIALIZING GAME ENGINE...');
    playNeuralActivation();
    const t1 = window.setTimeout(() => {
      setLoadProgress(68);
      setLoadMessage('PREPARING YOUR CHALLENGE...');
    }, 340);
    const t2 = window.setTimeout(() => {
      setLoadProgress(92);
      setLoadMessage('GETTING YOUR BRAIN READY...');
    }, 680);
    const t3 = window.setTimeout(() => {
      setPhase('countdown');
    }, 980);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const quizItems: UnifiedQuizItem[] = useMemo(() => {
    if (!game || (phase !== 'playing' && phase !== 'countdown')) return [];
    if (game.id === 'gk') {
      return selectGkRound(difficulty, gkCategory, 6).map((q) => ({
        id: q.id,
        prompt: q.prompt,
        categoryLabel: q.category,
        options: q.options,
        correctAnswer: q.options[q.correctIndex],
        explanation: q.explanation,
        date: q.date,
        source: q.source,
      }));
    }
    if (game.id === 'math') {
      return generateMathRound(difficulty, 8).map((q) => ({
        id: q.id,
        prompt: q.expression,
        categoryLabel: q.operation,
        options: q.options.map(String),
        correctAnswer: String(q.answer),
        explanation: q.explanation,
      }));
    }
    if (game.id === 'english') {
      return selectEnglishRound(difficulty, 6).map((q) => ({
        id: q.id,
        prompt: q.prompt,
        categoryLabel: q.category,
        options: q.options,
        correctAnswer: q.options[q.correctIndex],
        explanation: q.explanation,
      }));
    }
    return [];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.id, difficulty, gkCategory, phase, roundKey]);

  if (!game) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-24 text-center">
        <h1 className="font-display text-3xl font-bold text-[#F1EFFA]">Game not found</h1>
        <Link
          to="/games"
          className="btn-neon-primary mt-6 inline-flex h-11 items-center gap-2 rounded-xl px-6 text-sm font-semibold text-[#F1EFFA]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Games</span>
        </Link>
      </div>
    );
  }

  const handleComplete = async (summary: GameResultSummary) => {
    setResult(summary);
    setPhase('result');
    const roundId = currentRoundIdRef.current;
    if (profile?.uid) {
      if (savedRoundIdsRef.current.has(roundId)) {
        return;
      }
      savedRoundIdsRef.current.add(roundId);
      setSavedToCloud(false);
      try {
        const res = await recordMatchResult({
          uid: profile.uid,
          gameId: summary.gameId,
          mode: 'solo',
          difficulty: summary.difficulty,
          score: summary.score,
          accuracy: summary.accuracy,
          durationSec: summary.durationSec,
          outcome: 'completed',
          recordId: `mh_${roundId}_${profile.uid.slice(0, 12)}`,
        });
        await refreshProfile().catch(() => {});
        setSavedToCloud(true);
        if (!res.alreadySaved) {
          notify(`Saved ${summary.score} pts to your ${game.title} stats.`, 'success');
        }
      } catch (err) {
        savedRoundIdsRef.current.delete(roundId);
        setSavedToCloud(false);
        let detail = 'Saving stats failed.';
        if (err instanceof Error) {
          try {
            const parsed = JSON.parse(err.message) as { error?: string };
            detail = parsed.error || err.message;
          } catch {
            detail = err.message;
          }
        }
        notify(`Round finished, but stats were not saved: ${detail}`, 'error');
      }
    } else {
      setSavedToCloud(false);
    }
  };

  const handleStartSolo = () => {
    playClick();
    currentRoundIdRef.current = `solo_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    setSavedToCloud(false);
    setResult(null);
    setRoundKey((k) => k + 1);
    setPhase('loading');
  };

  const handleStartMultiplayer = () => {
    if (!profile) {
      notify('Please sign in first to create a multiplayer room.', 'info');
      navigate('/login');
      return;
    }
    createRoom({
      name: `${game.shortTitle} Match`,
      gameId: game.id,
      difficulty,
      privacy: 'public',
      maxPlayers: 4,
    });
    navigate('/rooms');
  };

  const timeLimit =
    game.id === 'math'
      ? difficulty === 'easy'
        ? 18
        : difficulty === 'medium'
          ? 16
          : 20
      : difficulty === 'easy'
        ? 22
        : difficulty === 'medium'
          ? 18
          : 15;

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8 lg:py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/games"
          className="inline-flex items-center gap-2 text-sm text-[#A39FBD] transition-colors hover:text-[#27E6EC]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Games</span>
        </Link>
        <span className="font-mono text-xs text-[#6F71A1]">
          {game.slotNumber} · {game.category}
        </span>
      </div>

      {phase === 'setup' && (
        <div className="glass-panel mt-6 overflow-hidden rounded-3xl">
          <div className="grid grid-cols-1 md:grid-cols-12">
            <div className="relative min-h-[240px] md:col-span-5">
              <img
                src={game.imagePath}
                alt={game.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0714] via-[#0B0714]/25 to-transparent md:bg-gradient-to-r" />
            </div>

            <div className="p-6 sm:p-8 md:col-span-7">
              <h1 className="font-display text-3xl font-bold text-[#F1EFFA] sm:text-4xl">
                {game.title}
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-[#B5B2CE]">
                {game.description}
              </p>

              {/* Instructions */}
              <ul className="mt-5 space-y-1.5 text-xs text-[#A39FBD]">
                {game.instructions.map((step, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="font-mono text-[#27E6EC]">0{i + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>

              {/* Difficulty selector */}
              <div className="mt-6">
                <p className="text-xs font-medium text-[#D0CCE6]">Difficulty</p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(['easy', 'medium', 'hard'] as DifficultyLevel[]).map((level) => {
                    const active = difficulty === level;
                    return (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setDifficulty(level)}
                        className={`h-10 rounded-xl border text-xs font-semibold capitalize transition-colors ${
                          active
                            ? 'border-[#27E6EC]/70 bg-[#1A334A]/65 text-[#F1EFFA]'
                            : 'border-[#6F71A1]/25 bg-[#0B0714]/70 text-[#A39FBD] hover:border-[#9B5CF6]/55'
                        }`}
                      >
                        {level}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* GK optional category selector */}
              {game.id === 'gk' && (
                <div className="mt-5">
                  <label htmlFor="gk-cat" className="block text-xs font-medium text-[#D0CCE6]">
                    Question Category
                  </label>
                  <select
                    id="gk-cat"
                    value={gkCategory}
                    onChange={(event) => setGkCategory(event.target.value)}
                    className="mt-2 h-10 w-full rounded-xl border border-[#6F71A1]/32 bg-[#0B0714]/90 px-3 text-xs text-[#F1EFFA] focus:border-[#27E6EC] focus:outline-none"
                  >
                    {GK_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Word Quest mode selector */}
              {game.id === 'word' && (
                <div className="mt-5">
                  <p className="text-xs font-medium text-[#D0CCE6]">Puzzle Mode</p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setWordMode('scramble')}
                      className={`h-10 rounded-xl border text-xs font-semibold transition-colors ${
                        wordMode === 'scramble'
                          ? 'border-[#9B5CF6]/80 bg-[#7C3AED]/30 text-[#F1EFFA]'
                          : 'border-[#6F71A1]/25 bg-[#0B0714]/70 text-[#A39FBD]'
                      }`}
                    >
                      Word Scramble
                    </button>
                    <button
                      type="button"
                      onClick={() => setWordMode('crossword')}
                      className={`h-10 rounded-xl border text-xs font-semibold transition-colors ${
                        wordMode === 'crossword'
                          ? 'border-[#27E6EC]/80 bg-[#1E536E]/45 text-[#F1EFFA]'
                          : 'border-[#6F71A1]/25 bg-[#0B0714]/70 text-[#A39FBD]'
                      }`}
                    >
                      Crossword Puzzle
                    </button>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleStartSolo}
                  className="btn-neon-primary inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold text-[#F1EFFA]"
                >
                  <Play className="h-4 w-4" />
                  <span>Play Single Player</span>
                </button>
                <button
                  type="button"
                  onClick={handleStartMultiplayer}
                  className="btn-neon-secondary inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-[#F1EFFA]"
                >
                  <Users className="h-4 w-4 text-[#27E6EC]" />
                  <span>Multiplayer Room</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {phase === 'playing' && (
        <div className="mt-6">
          {(game.id === 'gk' || game.id === 'math' || game.id === 'english') && (
            <QuizGame
              key={roundKey}
              gameId={game.id}
              difficulty={difficulty}
              items={quizItems}
              timePerQuestionSec={timeLimit}
              onComplete={handleComplete}
            />
          )}
          {game.id === 'word' && (
            <WordQuestGame
              key={`${roundKey}-${wordMode}`}
              mode={wordMode}
              difficulty={difficulty}
              onComplete={handleComplete}
            />
          )}
          {game.id === 'memory' && (
            <MemoryMatchGame
              key={roundKey}
              difficulty={difficulty}
              onComplete={handleComplete}
            />
          )}
          {game.id === 'logic' && (
            <LogicDetectiveGame
              key={roundKey}
              difficulty={difficulty}
              onComplete={handleComplete}
            />
          )}
        </div>
      )}

      <AnimatePresence>
        {phase === 'loading' && (
          <NeuralActivationLoader
            key="solo-loader"
            fullScreen
            gameId={game.id}
            message={loadMessage}
            progress={loadProgress}
          />
        )}
        {phase === 'countdown' && (
          <GameStartCountdown
            key="solo-countdown"
            gameTitle={game.title}
            gameId={game.id}
            onComplete={() => setPhase('playing')}
          />
        )}
      </AnimatePresence>

      {phase === 'result' && result && (
        <div className="mt-6">
          <GameResultPanel
            result={result}
            savedToCloud={savedToCloud}
            onRestart={handleStartSolo}
            onBack={() => navigate('/games')}
          />
        </div>
      )}
    </div>
  );
}
