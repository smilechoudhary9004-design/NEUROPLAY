import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, XCircle } from 'lucide-react';
import type { DifficultyLevel, GameId, GameResultSummary } from '@/src/games/types';

export interface UnifiedQuizItem {
  id: string;
  prompt: string;
  categoryLabel: string;
  options: string[];
  correctAnswer: string;
  explanation?: string;
  date?: string;
  source?: string;
}

interface QuizGameProps {
  gameId: GameId;
  difficulty: DifficultyLevel;
  items: UnifiedQuizItem[];
  timePerQuestionSec: number;
  onComplete: (summary: GameResultSummary) => void;
}

/**
 * Reusable timed multiple-choice engine powering GK Challenge, Math Mania, and English Arena.
 */
export function QuizGame({
  gameId,
  difficulty,
  items,
  timePerQuestionSec,
  onComplete,
}: QuizGameProps) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(timePerQuestionSec);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [details, setDetails] = useState<NonNullable<GameResultSummary['details']>>([]);
  const startTimeRef = useRef(Date.now());
  const questionStartRef = useRef(Date.now());

  const current = items[index];

  useEffect(() => {
    setTimeLeft(timePerQuestionSec);
    questionStartRef.current = Date.now();
  }, [index, timePerQuestionSec]);

  useEffect(() => {
    if (selected !== null || !current) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          handleSelect('');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [index, selected, current]);

  const handleSelect = (option: string) => {
    if (selected !== null || !current) return;
    setSelected(option);

    const isCorrect = option === current.correctAnswer;
    const elapsedSec = Math.max(0, (Date.now() - questionStartRef.current) / 1000);
    const speedBonus = isCorrect
      ? Math.round(Math.max(0, 1 - elapsedSec / timePerQuestionSec) * 50)
      : 0;
    const gained = isCorrect ? 100 + speedBonus : 0;

    setScore((prev) => prev + gained);
    if (isCorrect) setCorrectCount((prev) => prev + 1);

    setDetails((prev) => [
      ...prev,
      {
        prompt: current.prompt,
        userAnswer: option || 'Timed out',
        correctAnswer: current.correctAnswer,
        isCorrect,
        explanation: current.explanation,
      },
    ]);
  };

  const handleNext = () => {
    if (index + 1 >= items.length) {
      const durationSec = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
      const accuracy = Math.round((correctCount / Math.max(1, items.length)) * 100);
      onComplete({
        gameId,
        mode: 'solo',
        difficulty,
        score,
        correctCount,
        totalCount: items.length,
        accuracy,
        durationSec,
        outcome: 'completed',
        details,
      });
      return;
    }
    setIndex((prev) => prev + 1);
    setSelected(null);
  };

  if (!current) return null;

  const progressPct = ((index + 1) / items.length) * 100;
  const timerPct = (timeLeft / timePerQuestionSec) * 100;

  return (
    <div className="glass-panel rounded-3xl p-6 sm:p-8">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#6F71A1]/20 pb-4">
        <div className="flex items-center gap-3 text-xs text-[#A39FBD]">
          <span className="font-mono tabular-nums text-[#27E6EC]">
            Q {index + 1}/{items.length}
          </span>
          <span aria-hidden="true">·</span>
          <span>{current.categoryLabel}</span>
          {current.date && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#5AA5CD]">{current.date}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-5">
          <div className="text-xs text-[#A39FBD]">
            Score:{' '}
            <span className="font-mono text-sm font-semibold tabular-nums text-[#F1EFFA]">
              {score}
            </span>
          </div>
          <div
            className={`inline-flex items-center gap-1.5 font-mono text-sm font-semibold tabular-nums ${
              timeLeft <= 5 ? 'text-rose-300' : 'text-[#27E6EC]'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>{timeLeft}s</span>
          </div>
        </div>
      </div>

      {/* Timer bar */}
      <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#19112B]">
        <div
          className="h-full rounded-full transition-all duration-500 ease-linear"
          style={{
            width: `${timerPct}%`,
            background:
              timeLeft <= 5
                ? '#FB7185'
                : 'linear-gradient(90deg, #9B5CF6, #27E6EC)',
          }}
        />
      </div>

      {/* Question */}
      <div className="mt-7">
        <h2
          className={`font-display font-bold leading-snug text-[#F1EFFA] ${
            gameId === 'math' ? 'text-center text-3xl sm:text-5xl py-4 font-mono' : 'text-xl sm:text-2xl'
          }`}
        >
          {current.prompt}
        </h2>
        {current.source && (
          <p className="mt-2 text-xs text-[#8E89A8]">Source: {current.source}</p>
        )}
      </div>

      {/* Options */}
      <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {current.options.map((option, optIdx) => {
          const isPicked = selected === option;
          const isRight = option === current.correctAnswer;
          let stateClass =
            'border-[#6F71A1]/28 bg-[#0B0714]/75 text-[#E2DFEE] hover:border-[#27E6EC]/65 hover:bg-[#19112B]/80';

          if (selected !== null) {
            if (isRight) {
              stateClass = 'border-[#18A387] bg-[#18A387]/18 text-[#ECFDF5]';
            } else if (isPicked && !isRight) {
              stateClass = 'border-rose-400 bg-rose-500/18 text-rose-100';
            } else {
              stateClass = 'border-[#6F71A1]/18 bg-[#0B0714]/45 text-[#8E89A8]';
            }
          }

          return (
            <button
              key={`${current.id}-${optIdx}`}
              type="button"
              disabled={selected !== null}
              onClick={() => handleSelect(option)}
              className={`flex min-h-[56px] items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-all duration-150 disabled:cursor-default ${stateClass}`}
            >
              <span className="flex items-center gap-3">
                <span className="font-mono text-xs text-[#6F71A1]">
                  {String.fromCharCode(65 + optIdx)}
                </span>
                <span>{option}</span>
              </span>
              {selected !== null && isRight && (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#18A387]" />
              )}
              {selected !== null && isPicked && !isRight && (
                <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* Instant Feedback & Next */}
      {selected !== null && (
        <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#6F71A1]/22 bg-[#0B0714]/75 p-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p
              className={`text-sm font-semibold ${
                selected === current.correctAnswer ? 'text-[#18A387]' : 'text-rose-300'
              }`}
            >
              {selected === current.correctAnswer
                ? 'Correct answer!'
                : selected === ''
                  ? 'Time expired.'
                  : 'Incorrect answer.'}
            </p>
            {current.explanation && (
              <p className="mt-1 text-xs leading-relaxed text-[#B5B2CE]">
                {current.explanation}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleNext}
            className="btn-neon-primary inline-flex h-10 shrink-0 items-center gap-2 rounded-xl px-5 text-xs font-semibold text-[#F1EFFA]"
          >
            <span>{index + 1 >= items.length ? 'View Results' : 'Next Question'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Overall progress */}
      <div className="mt-6 flex items-center justify-between gap-4 text-xs text-[#8E89A8]">
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-[#19112B]">
          <div
            className="h-full rounded-full bg-[#9B5CF6]/80 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <span className="font-mono tabular-nums">{Math.round(progressPct)}%</span>
      </div>
    </div>
  );
}
