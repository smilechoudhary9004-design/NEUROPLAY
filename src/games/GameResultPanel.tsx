import { CheckCircle2, Clock, RotateCcw, Trophy, XCircle, ArrowLeft } from 'lucide-react';
import type { GameResultSummary } from '@/src/games/types';
import { getGameById } from '@/src/data/games';

interface GameResultPanelProps {
  result: GameResultSummary;
  savedToCloud: boolean;
  onRestart: () => void;
  onBack: () => void;
}

export function GameResultPanel({
  result,
  savedToCloud,
  onRestart,
  onBack,
}: GameResultPanelProps) {
  const game = getGameById(result.gameId);

  return (
    <div className="glass-panel animate-soft-rise rounded-3xl p-6 sm:p-9">
      <div className="flex flex-col items-center text-center">
        <div
          className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#27E6EC]/45 bg-[#120C1F] text-[#27E6EC]"
          style={{ boxShadow: '0 0 32px rgba(39, 230, 236, 0.2)' }}
        >
          <Trophy className="h-8 w-8" />
        </div>
        <p className="mt-4 text-xs font-medium tracking-wide text-[#27E6EC]">
          {game.title} · {result.difficulty.charAt(0).toUpperCase() + result.difficulty.slice(1)}
        </p>
        <h2 className="mt-1.5 font-display text-3xl font-bold text-[#F1EFFA]">
          Round Complete
        </h2>
        <p className="mt-2 text-xs text-[#A39FBD]">
          {savedToCloud
            ? 'Your score and history have been saved to your profile.'
            : 'Sign in with Firebase to save your scores and match history.'}
        </p>
      </div>

      {/* Stats row */}
      <dl className="mt-8 grid grid-cols-2 gap-4 border-y border-[#6F71A1]/20 py-6 sm:grid-cols-4">
        <div className="text-center">
          <dt className="text-xs text-[#8E89A8]">Score</dt>
          <dd className="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#27E6EC]">
            {result.score}
          </dd>
        </div>
        <div className="text-center">
          <dt className="text-xs text-[#8E89A8]">Accuracy</dt>
          <dd className="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#F1EFFA]">
            {result.accuracy}%
          </dd>
        </div>
        <div className="text-center">
          <dt className="text-xs text-[#8E89A8]">Correct</dt>
          <dd className="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#18A387]">
            {result.correctCount}/{result.totalCount}
          </dd>
        </div>
        <div className="text-center">
          <dt className="text-xs text-[#8E89A8]">Time</dt>
          <dd className="mt-1 inline-flex items-center gap-1 font-mono text-3xl font-semibold tabular-nums text-[#F1EFFA]">
            <Clock className="h-5 w-5 text-[#9B5CF6]" />
            <span>{result.durationSec}s</span>
          </dd>
        </div>
      </dl>

      {/* Review section */}
      {result.details && result.details.length > 0 && (
        <div className="mt-7">
          <h3 className="font-display text-base font-semibold text-[#F1EFFA]">
            Answer Review & Explanations
          </h3>
          <div className="mt-4 max-h-80 space-y-3 overflow-y-auto pr-1">
            {result.details.map((item, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[#6F71A1]/22 bg-[#0B0714]/75 p-4 text-left"
              >
                <div className="flex items-start gap-2.5">
                  {item.isCorrect ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#18A387]" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#F1EFFA]">{item.prompt}</p>
                    <p className="mt-1 text-xs text-[#A39FBD]">
                      Your answer:{' '}
                      <span className={item.isCorrect ? 'text-[#18A387]' : 'text-rose-300'}>
                        {item.userAnswer || 'Timed out'}
                      </span>
                      {!item.isCorrect && (
                        <>
                          {' · '}Correct:{' '}
                          <span className="text-[#27E6EC]">{item.correctAnswer}</span>
                        </>
                      )}
                    </p>
                    {item.explanation && (
                      <p className="mt-1.5 text-xs leading-relaxed text-[#9C97B5]">
                        {item.explanation}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onRestart}
          className="btn-neon-primary inline-flex h-11 items-center gap-2 rounded-xl px-6 text-sm font-semibold text-[#F1EFFA]"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Play Again</span>
        </button>
        <button
          type="button"
          onClick={onBack}
          className="btn-neon-secondary inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-medium text-[#F1EFFA]"
        >
          <ArrowLeft className="h-4 w-4 text-[#27E6EC]" />
          <span>Back to Games</span>
        </button>
      </div>
    </div>
  );
}
