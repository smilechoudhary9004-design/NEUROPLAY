import { useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Lightbulb, Search, XCircle } from 'lucide-react';
import { selectLogicMysteries } from '@/src/games/data/logicMysteries';
import type { DifficultyLevel, GameResultSummary } from '@/src/games/types';

interface LogicDetectiveGameProps {
  difficulty: DifficultyLevel;
  onComplete: (summary: GameResultSummary) => void;
}

export function LogicDetectiveGame({ difficulty, onComplete }: LogicDetectiveGameProps) {
  const [mysteries] = useState(() => selectLogicMysteries(difficulty));
  const [index, setIndex] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [hintShown, setHintShown] = useState(false);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [details, setDetails] = useState<NonNullable<GameResultSummary['details']>>([]);
  const startRef = useRef(Date.now());

  const current = mysteries[index];

  const handleChoose = (optIdx: number) => {
    if (selectedIdx !== null || !current) return;
    setSelectedIdx(optIdx);
    const isCorrect = optIdx === current.correctIndex;
    const gained = isCorrect ? (hintShown ? 120 : 180) : 0;
    setScore((prev) => prev + gained);
    if (isCorrect) setCorrectCount((prev) => prev + 1);

    setDetails((prev) => [
      ...prev,
      {
        prompt: `${current.title}: ${current.question}`,
        userAnswer: current.options[optIdx],
        correctAnswer: current.options[current.correctIndex],
        isCorrect,
        explanation: current.explanation,
      },
    ]);
  };

  const handleNext = () => {
    if (index + 1 >= mysteries.length) {
      const durationSec = Math.max(1, Math.round((Date.now() - startRef.current) / 1000));
      onComplete({
        gameId: 'logic',
        mode: 'solo',
        difficulty,
        score,
        correctCount,
        totalCount: mysteries.length,
        accuracy: Math.round((correctCount / Math.max(1, mysteries.length)) * 100),
        durationSec,
        outcome: 'completed',
        details,
      });
      return;
    }
    setIndex((prev) => prev + 1);
    setSelectedIdx(null);
    setHintShown(false);
  };

  if (!current) return null;

  return (
    <div className="glass-panel rounded-3xl p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#6F71A1]/20 pb-4 text-xs text-[#A39FBD]">
        <div className="flex items-center gap-2.5">
          <Search className="h-4 w-4 text-[#27E6EC]" />
          <span className="font-mono text-[#27E6EC]">
            Case {index + 1}/{mysteries.length}
          </span>
          <span aria-hidden="true">·</span>
          <span>{current.category}</span>
        </div>
        <span>
          Score: <strong className="font-mono tabular-nums text-[#F1EFFA]">{score}</strong>
        </span>
      </div>

      <h2 className="mt-6 font-display text-2xl font-bold text-[#F1EFFA]">{current.title}</h2>
      <p className="mt-2.5 text-sm leading-relaxed text-[#D0CCE6] sm:text-base">
        {current.scenario}
      </p>

      {/* Clues */}
      <div className="mt-6 rounded-2xl border border-[#6F71A1]/24 bg-[#0B0714]/75 p-5">
        <h3 className="text-xs font-semibold tracking-wide text-[#5AA5CD]">Evidence Clues</h3>
        <ul className="mt-3 space-y-2.5 text-sm text-[#C8C4DE]">
          {current.clues.map((clue, i) => (
            <li key={i} className="flex items-start gap-2.5">
              <span className="font-mono text-xs text-[#27E6EC] mt-0.5">0{i + 1}.</span>
              <span>{clue}</span>
            </li>
          ))}
        </ul>

        <div className="mt-4 border-t border-[#6F71A1]/18 pt-3.5">
          {!hintShown ? (
            <button
              type="button"
              onClick={() => setHintShown(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#27E6EC] hover:underline"
            >
              <Lightbulb className="h-3.5 w-3.5" />
              <span>Reveal detective hint (-60 pts)</span>
            </button>
          ) : (
            <p className="text-xs text-[#5AA5CD]">
              <strong className="text-[#27E6EC]">Hint:</strong> {current.hint}
            </p>
          )}
        </div>
      </div>

      <p className="mt-6 font-display text-lg font-semibold text-[#F1EFFA]">
        {current.question}
      </p>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {current.options.map((option, optIdx) => {
          const isPicked = selectedIdx === optIdx;
          const isRight = optIdx === current.correctIndex;
          let stateClass =
            'border-[#6F71A1]/28 bg-[#0B0714]/70 text-[#E2DFEE] hover:border-[#9B5CF6]/70 hover:bg-[#19112B]';
          if (selectedIdx !== null) {
            if (isRight) stateClass = 'border-[#18A387] bg-[#18A387]/18 text-[#ECFDF5]';
            else if (isPicked) stateClass = 'border-rose-400 bg-rose-500/18 text-rose-100';
            else stateClass = 'border-[#6F71A1]/18 bg-[#0B0714]/40 text-[#8E89A8]';
          }

          return (
            <button
              key={optIdx}
              type="button"
              disabled={selectedIdx !== null}
              onClick={() => handleChoose(optIdx)}
              className={`flex min-h-[52px] items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors ${stateClass}`}
            >
              <span>{option}</span>
              {selectedIdx !== null && isRight && <CheckCircle2 className="h-4 w-4 text-[#18A387]" />}
              {selectedIdx !== null && isPicked && !isRight && <XCircle className="h-4 w-4 text-rose-400" />}
            </button>
          );
        })}
      </div>

      {selectedIdx !== null && (
        <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#6F71A1]/24 bg-[#0B0714]/80 p-4 sm:flex-row sm:items-center">
          <div>
            <p
              className={`text-sm font-semibold ${
                selectedIdx === current.correctIndex ? 'text-[#18A387]' : 'text-rose-300'
              }`}
            >
              {selectedIdx === current.correctIndex ? 'Case solved!' : 'Incorrect deduction.'}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#B5B2CE]">{current.explanation}</p>
          </div>
          <button
            type="button"
            onClick={handleNext}
            className="btn-neon-primary inline-flex h-10 shrink-0 items-center gap-2 rounded-xl px-5 text-xs font-semibold text-[#F1EFFA]"
          >
            <span>{index + 1 >= mysteries.length ? 'View Results' : 'Next Case'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
