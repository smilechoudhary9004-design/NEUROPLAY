import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, Lightbulb, RotateCcw } from 'lucide-react';
import {
  getCrosswordForDifficulty,
  selectScrambleRound,
} from '@/src/games/data/wordQuestData';
import type {
  CrosswordClue,
  DifficultyLevel,
  GameResultSummary,
  WordQuestMode,
} from '@/src/games/types';

interface WordQuestGameProps {
  mode: WordQuestMode;
  difficulty: DifficultyLevel;
  onComplete: (summary: GameResultSummary) => void;
}

export function WordQuestGame({ mode, difficulty, onComplete }: WordQuestGameProps) {
  if (mode === 'crossword') {
    return <CrosswordMode difficulty={difficulty} onComplete={onComplete} />;
  }
  return <ScrambleMode difficulty={difficulty} onComplete={onComplete} />;
}

function ScrambleMode({
  difficulty,
  onComplete,
}: {
  difficulty: DifficultyLevel;
  onComplete: (summary: GameResultSummary) => void;
}) {
  const timePerWord = difficulty === 'easy' ? 30 : difficulty === 'medium' ? 28 : 32;
  const [items] = useState(() => selectScrambleRound(difficulty, 5));
  const [index, setIndex] = useState(0);
  const [guess, setGuess] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [feedback, setFeedback] = useState<'none' | 'correct' | 'wrong' | 'timeout'>('none');
  const [timeLeft, setTimeLeft] = useState(timePerWord);
  const [details, setDetails] = useState<NonNullable<GameResultSummary['details']>>([]);
  const startTimeRef = useRef(Date.now());

  const current = items[index];

  useEffect(() => {
    setTimeLeft(timePerWord);
    setGuess('');
    setShowHint(false);
    setFeedback('none');
  }, [index, timePerWord]);

  useEffect(() => {
    if (feedback === 'correct' || feedback === 'timeout' || !current) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setFeedback('timeout');
          setDetails((d) => [
            ...d,
            {
              prompt: `Scrambled: ${current.scrambled}`,
              userAnswer: 'Timed out',
              correctAnswer: current.word,
              isCorrect: false,
              explanation: current.hint,
            },
          ]);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [index, feedback, current]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!current || feedback === 'correct' || feedback === 'timeout') return;
    const cleaned = guess.trim().toUpperCase();
    if (!cleaned) return;
    setAttempts((prev) => prev + 1);

    if (cleaned === current.word) {
      const gained = Math.max(50, 120 + timeLeft * 2 - (showHint ? 30 : 0));
      setScore((prev) => prev + gained);
      setCorrectCount((prev) => prev + 1);
      setFeedback('correct');
      setDetails((d) => [
        ...d,
        {
          prompt: `Scrambled: ${current.scrambled}`,
          userAnswer: cleaned,
          correctAnswer: current.word,
          isCorrect: true,
          explanation: current.hint,
        },
      ]);
    } else {
      setFeedback('wrong');
    }
  };

  const handleNext = () => {
    if (index + 1 >= items.length) {
      const durationSec = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
      onComplete({
        gameId: 'word',
        mode: 'solo',
        difficulty,
        score,
        correctCount,
        totalCount: items.length,
        accuracy: Math.round((correctCount / Math.max(1, items.length)) * 100),
        durationSec,
        outcome: 'completed',
        details,
      });
      return;
    }
    setIndex((prev) => prev + 1);
  };

  if (!current) return null;

  return (
    <div className="glass-panel rounded-3xl p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#6F71A1]/20 pb-4 text-xs text-[#A39FBD]">
        <div className="flex items-center gap-3">
          <span className="font-mono tabular-nums text-[#27E6EC]">
            Word {index + 1}/{items.length}
          </span>
          <span aria-hidden="true">·</span>
          <span>{current.category}</span>
          <span aria-hidden="true">·</span>
          <span>Attempts: {attempts}</span>
        </div>
        <div className="flex items-center gap-4">
          <span>
            Score:{' '}
            <strong className="font-mono tabular-nums text-[#F1EFFA]">{score}</strong>
          </span>
          <span
            className={`inline-flex items-center gap-1 font-mono font-semibold tabular-nums ${
              timeLeft <= 6 ? 'text-rose-300' : 'text-[#27E6EC]'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            {timeLeft}s
          </span>
        </div>
      </div>

      <div className="mt-8 text-center">
        <p className="text-xs font-medium text-[#5AA5CD]">Rearrange the letters</p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          {current.scrambled.split('').map((letter, idx) => (
            <span
              key={`${current.id}-${idx}`}
              className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#9B5CF6]/45 bg-[#120C1F] font-mono text-xl font-bold text-[#F1EFFA] shadow-[0_0_16px_rgba(155,92,246,0.2)] sm:h-14 sm:w-14 sm:text-2xl"
            >
              {letter}
            </span>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowHint(true)}
          disabled={showHint}
          className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#27E6EC] transition-opacity hover:underline disabled:opacity-75"
        >
          <Lightbulb className="h-3.5 w-3.5" />
          <span>{showHint ? `Hint: ${current.hint}` : 'Reveal Hint (-30 pts)'}</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mx-auto mt-7 flex max-w-md flex-col gap-3 sm:flex-row">
        <input
          type="text"
          value={guess}
          disabled={feedback === 'correct' || feedback === 'timeout'}
          onChange={(event) => {
            setGuess(event.target.value.toUpperCase());
            if (feedback === 'wrong') setFeedback('none');
          }}
          placeholder={`Type ${current.word.length}-letter word`}
          aria-label="Unscrambled word"
          className="h-12 flex-1 rounded-xl border border-[#6F71A1]/35 bg-[#0B0714]/85 px-4 text-center font-mono text-lg tracking-widest text-[#F1EFFA] uppercase placeholder:tracking-normal placeholder:text-xs placeholder:text-[#6F6A8A] focus:border-[#27E6EC]/75 focus:outline-none"
        />
        {feedback === 'correct' || feedback === 'timeout' ? (
          <button
            type="button"
            onClick={handleNext}
            className="btn-neon-primary inline-flex h-12 items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold text-[#F1EFFA]"
          >
            <span>{index + 1 >= items.length ? 'Finish' : 'Next'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="submit"
            className="btn-neon-primary h-12 rounded-xl px-6 text-sm font-semibold text-[#F1EFFA]"
          >
            Submit
          </button>
        )}
      </form>

      {feedback === 'wrong' && (
        <p className="mt-4 text-center text-xs text-rose-300">
          Not quite right. Try rearranging the letters again!
        </p>
      )}
      {feedback === 'correct' && (
        <p className="mt-4 text-center text-sm font-medium text-[#18A387]">
          Exact match! Well solved.
        </p>
      )}
      {feedback === 'timeout' && (
        <p className="mt-4 text-center text-sm text-amber-200">
          Time is up. The answer was <strong className="font-mono text-[#27E6EC]">{current.word}</strong>.
        </p>
      )}
    </div>
  );
}

function CrosswordMode({
  difficulty,
  onComplete,
}: {
  difficulty: DifficultyLevel;
  onComplete: (summary: GameResultSummary) => void;
}) {
  const puzzle = useMemo(() => getCrosswordForDifficulty(difficulty), [difficulty]);

  const cellMap = useMemo(() => {
    const map = new Map<string, { answer: string; clueIds: string[]; number?: number }>();
    puzzle.clues.forEach((clue) => {
      for (let i = 0; i < clue.answer.length; i++) {
        const r = clue.direction === 'across' ? clue.row : clue.row + i;
        const c = clue.direction === 'across' ? clue.col + i : clue.col;
        const key = `${r}-${c}`;
        const existing = map.get(key);
        if (existing) {
          existing.clueIds.push(clue.id);
          if (i === 0 && !existing.number) existing.number = clue.number;
        } else {
          map.set(key, {
            answer: clue.answer[i],
            clueIds: [clue.id],
            number: i === 0 ? clue.number : undefined,
          });
        }
      }
    });
    return map;
  }, [puzzle]);

  const [values, setValues] = useState<Record<string, string>>({});
  const [activeClueId, setActiveClueId] = useState<string>(puzzle.clues[0].id);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [checkedStatus, setCheckedStatus] = useState<'idle' | 'incomplete' | 'errors'>('idle');
  const startedAtRef = useRef(Date.now());
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSec(Math.round((Date.now() - startedAtRef.current) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const activeClue: CrosswordClue =
    puzzle.clues.find((c) => c.id === activeClueId) ?? puzzle.clues[0];

  const activeCells = useMemo(() => {
    const set = new Set<string>();
    for (let i = 0; i < activeClue.answer.length; i++) {
      const r = activeClue.direction === 'across' ? activeClue.row : activeClue.row + i;
      const c = activeClue.direction === 'across' ? activeClue.col + i : activeClue.col;
      set.add(`${r}-${c}`);
    }
    return set;
  }, [activeClue]);

  const isClueComplete = (clue: CrosswordClue) => {
    for (let i = 0; i < clue.answer.length; i++) {
      const r = clue.direction === 'across' ? clue.row : clue.row + i;
      const c = clue.direction === 'across' ? clue.col + i : clue.col;
      if ((values[`${r}-${c}`] || '').toUpperCase() !== clue.answer[i]) return false;
    }
    return true;
  };

  const handleCellChange = (r: number, c: number, raw: string) => {
    const letter = raw.replace(/[^a-zA-Z]/g, '').slice(-1).toUpperCase();
    const key = `${r}-${c}`;
    setValues((prev) => ({ ...prev, [key]: letter }));
    setCheckedStatus('idle');

    if (letter) {
      const nextR = activeClue.direction === 'down' ? r + 1 : r;
      const nextC = activeClue.direction === 'across' ? c + 1 : c;
      const nextKey = `${nextR}-${nextC}`;
      if (cellMap.has(nextKey)) {
        inputRefs.current[nextKey]?.focus();
      }
    }
  };

  const revealHint = () => {
    for (let i = 0; i < activeClue.answer.length; i++) {
      const r = activeClue.direction === 'across' ? activeClue.row : activeClue.row + i;
      const c = activeClue.direction === 'across' ? activeClue.col + i : activeClue.col;
      const key = `${r}-${c}`;
      if ((values[key] || '').toUpperCase() !== activeClue.answer[i]) {
        setValues((prev) => ({ ...prev, [key]: activeClue.answer[i] }));
        setHintsUsed((h) => h + 1);
        return;
      }
    }
  };

  const validateCrossword = () => {
    let filled = 0;
    let correct = 0;
    cellMap.forEach((meta, key) => {
      const val = (values[key] || '').toUpperCase();
      if (val) filled += 1;
      if (val === meta.answer) correct += 1;
    });

    if (filled < cellMap.size) {
      setCheckedStatus('incomplete');
      return;
    }
    if (correct < cellMap.size) {
      setCheckedStatus('errors');
      return;
    }

    const durationSec = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
    const score = Math.max(120, 600 - Math.min(300, durationSec * 2) - hintsUsed * 35);
    onComplete({
      gameId: 'word',
      mode: 'solo',
      difficulty,
      score,
      correctCount: puzzle.clues.length,
      totalCount: puzzle.clues.length,
      accuracy: Math.max(40, 100 - hintsUsed * 10),
      durationSec,
      outcome: 'completed',
      details: puzzle.clues.map((clue) => ({
        prompt: `${clue.number} ${clue.direction === 'across' ? 'Across' : 'Down'}: ${clue.clue}`,
        userAnswer: clue.answer,
        correctAnswer: clue.answer,
        isCorrect: true,
      })),
    });
  };

  const acrossClues = puzzle.clues.filter((c) => c.direction === 'across');
  const downClues = puzzle.clues.filter((c) => c.direction === 'down');

  return (
    <div className="glass-panel rounded-3xl p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#6F71A1]/20 pb-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F1EFFA]">{puzzle.title}</h2>
          <p className="text-xs text-[#A39FBD]">
            Click a clue or cell to highlight the active word.
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#27E6EC]">
            <Clock className="h-3.5 w-3.5" />
            {elapsedSec}s
          </span>
          <button
            type="button"
            onClick={() => {
              setValues({});
              setHintsUsed(0);
              setCheckedStatus('idle');
            }}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#6F71A1]/28 px-2.5 text-[#C8C4DE] hover:border-[#27E6EC]/60 hover:text-[#27E6EC]"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Grid */}
        <div className="flex flex-col items-center lg:col-span-6">
          <div
            className="grid gap-1.5"
            style={{
              gridTemplateColumns: `repeat(${puzzle.cols}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: puzzle.rows }).map((_, r) =>
              Array.from({ length: puzzle.cols }).map((__, c) => {
                const key = `${r}-${c}`;
                const meta = cellMap.get(key);
                if (!meta) {
                  return <div key={key} className="h-11 w-11 rounded-lg bg-[#06040C]/45 sm:h-12 sm:w-12" />;
                }
                const isActive = activeCells.has(key);
                const val = values[key] || '';
                const isErrorHighlight = checkedStatus === 'errors' && val && val !== meta.answer;

                return (
                  <div key={key} className="relative h-11 w-11 sm:h-12 sm:w-12">
                    {meta.number && (
                      <span className="pointer-events-none absolute top-0.5 left-1.5 z-10 font-mono text-[9px] text-[#9C97B5]">
                        {meta.number}
                      </span>
                    )}
                    <input
                      ref={(el) => {
                        inputRefs.current[key] = el;
                      }}
                      type="text"
                      maxLength={1}
                      value={val}
                      onFocus={() => {
                        if (!meta.clueIds.includes(activeClueId)) {
                          setActiveClueId(meta.clueIds[0]);
                        }
                      }}
                      onClick={() => {
                        if (meta.clueIds.length > 1 && meta.clueIds.includes(activeClueId)) {
                          const next = meta.clueIds.find((id) => id !== activeClueId);
                          if (next) setActiveClueId(next);
                        } else {
                          setActiveClueId(meta.clueIds[0]);
                        }
                      }}
                      onChange={(event) => handleCellChange(r, c, event.target.value)}
                      aria-label={`Row ${r + 1} Column ${c + 1}`}
                      className={`h-full w-full rounded-lg border text-center font-mono text-lg font-bold uppercase focus:outline-none ${
                        isErrorHighlight
                          ? 'border-rose-400 bg-rose-500/20 text-rose-100'
                          : isActive
                            ? 'border-[#27E6EC] bg-[#1E536E]/45 text-[#F1EFFA] shadow-[0_0_12px_rgba(39,230,236,0.2)]'
                            : 'border-[#6F71A1]/40 bg-[#120C1F] text-[#E2DFEE]'
                      }`}
                    />
                  </div>
                );
              })
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={revealHint}
              className="btn-neon-secondary inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-medium text-[#F1EFFA]"
            >
              <Lightbulb className="h-3.5 w-3.5 text-[#27E6EC]" />
              <span>Hint Letter (-35 pts)</span>
            </button>
            <button
              type="button"
              onClick={validateCrossword}
              className="btn-neon-primary inline-flex h-10 items-center gap-1.5 rounded-xl px-5 text-xs font-semibold text-[#F1EFFA]"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Check Puzzle</span>
            </button>
          </div>

          {checkedStatus === 'incomplete' && (
            <p className="mt-3 text-xs text-amber-200">
              Fill every highlighted cell before checking the crossword.
            </p>
          )}
          {checkedStatus === 'errors' && (
            <p className="mt-3 text-xs text-rose-300">
              Some letters highlighted in red do not match the clues yet.
            </p>
          )}
        </div>

        {/* Clues */}
        <div className="space-y-5 lg:col-span-6">
          <div>
            <h3 className="font-display text-sm font-semibold text-[#27E6EC]">Across</h3>
            <ul className="mt-2 space-y-2">
              {acrossClues.map((clue) => {
                const active = clue.id === activeClueId;
                const solved = isClueComplete(clue);
                return (
                  <li key={clue.id}>
                    <button
                      type="button"
                      onClick={() => setActiveClueId(clue.id)}
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors ${
                        active
                          ? 'border-[#27E6EC]/65 bg-[#1A334A]/50 text-[#F1EFFA]'
                          : 'border-[#6F71A1]/20 bg-[#0B0714]/60 text-[#B5B2CE] hover:border-[#9B5CF6]/45'
                      }`}
                    >
                      <span className="font-mono text-[#27E6EC]">{clue.number}.</span>{' '}
                      <span className={solved ? 'line-through opacity-65' : ''}>{clue.clue}</span>{' '}
                      <span className="text-[#6F71A1]">({clue.answer.length})</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-[#9B5CF6]">Down</h3>
            <ul className="mt-2 space-y-2">
              {downClues.map((clue) => {
                const active = clue.id === activeClueId;
                const solved = isClueComplete(clue);
                return (
                  <li key={clue.id}>
                    <button
                      type="button"
                      onClick={() => setActiveClueId(clue.id)}
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors ${
                        active
                          ? 'border-[#9B5CF6]/65 bg-[#19112B] text-[#F1EFFA]'
                          : 'border-[#6F71A1]/20 bg-[#0B0714]/60 text-[#B5B2CE] hover:border-[#9B5CF6]/45'
                      }`}
                    >
                      <span className="font-mono text-[#9B5CF6]">{clue.number}.</span>{' '}
                      <span className={solved ? 'line-through opacity-65' : ''}>{clue.clue}</span>{' '}
                      <span className="text-[#6F71A1]">({clue.answer.length})</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
