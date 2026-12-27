import { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, RotateCcw } from 'lucide-react';
import {
  buildMemoryDeck,
  getPairCount,
  type ShuffledMemoryCard,
} from '@/src/games/data/memoryData';
import type { DifficultyLevel, GameResultSummary } from '@/src/games/types';

interface MemoryMatchGameProps {
  difficulty: DifficultyLevel;
  externalDeck?: ShuffledMemoryCard[] | null;
  onProgress?: (pairsFound: number, moves: number) => void;
  onComplete?: (summary: GameResultSummary) => void;
}

export function MemoryMatchGame({
  difficulty,
  externalDeck,
  onProgress,
  onComplete,
}: MemoryMatchGameProps) {
  const [deck, setDeck] = useState<ShuffledMemoryCard[]>(
    () => externalDeck ?? buildMemoryDeck(difficulty)
  );
  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [matchedPairs, setMatchedPairs] = useState<Set<string>>(() => new Set());
  const [moves, setMoves] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [locked, setLocked] = useState(false);
  const startedAtRef = useRef(Date.now());
  const completedRef = useRef(false);

  const totalPairs = useMemo(
    () => (externalDeck ? externalDeck.length / 2 : getPairCount(difficulty)),
    [externalDeck, difficulty]
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!completedRef.current) {
        setElapsedSec(Math.round((Date.now() - startedAtRef.current) / 1000));
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, []);

  const resetDeck = () => {
    setDeck(externalDeck ?? buildMemoryDeck(difficulty));
    setFlippedIds([]);
    setMatchedPairs(new Set());
    setMoves(0);
    setElapsedSec(0);
    setLocked(false);
    completedRef.current = false;
    startedAtRef.current = Date.now();
  };

  const handleFlip = (card: ShuffledMemoryCard) => {
    if (locked || flippedIds.includes(card.instanceId) || matchedPairs.has(card.pairId)) {
      return;
    }

    const nextFlipped = [...flippedIds, card.instanceId];
    setFlippedIds(nextFlipped);

    if (nextFlipped.length === 2) {
      setLocked(true);
      const nextMoves = moves + 1;
      setMoves(nextMoves);

      const first = deck.find((c) => c.instanceId === nextFlipped[0]);
      if (first && first.pairId === card.pairId) {
        const nextMatched = new Set(matchedPairs);
        nextMatched.add(card.pairId);
        setMatchedPairs(nextMatched);
        setFlippedIds([]);
        setLocked(false);

        onProgress?.(nextMatched.size, nextMoves);

        if (nextMatched.size === totalPairs && !completedRef.current) {
          completedRef.current = true;
          const durationSec = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
          const efficiencyBonus = Math.max(0, (totalPairs * 3 - nextMoves) * 18);
          const timeBonus = Math.max(0, Math.round((totalPairs * 12 - durationSec) * 4));
          const score = totalPairs * 100 + efficiencyBonus + timeBonus;
          const accuracy = Math.min(100, Math.round((totalPairs / Math.max(1, nextMoves)) * 100));

          onComplete?.({
            gameId: 'memory',
            mode: externalDeck ? 'multiplayer' : 'solo',
            difficulty,
            score,
            correctCount: totalPairs,
            totalCount: totalPairs,
            accuracy,
            durationSec,
            outcome: 'completed',
          });
        }
      } else {
        window.setTimeout(() => {
          setFlippedIds([]);
          setLocked(false);
        }, 750);
      }
    }
  };

  const gridColsClass =
    difficulty === 'easy'
      ? 'grid-cols-4'
      : difficulty === 'medium'
        ? 'grid-cols-4'
        : 'grid-cols-4 sm:grid-cols-6';

  return (
    <div className="glass-panel rounded-3xl p-5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#6F71A1]/20 pb-4">
        <div className="flex items-center gap-4 text-xs text-[#A39FBD]">
          <span>
            Pairs:{' '}
            <span className="font-mono font-semibold tabular-nums text-[#27E6EC]">
              {matchedPairs.size}/{totalPairs}
            </span>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Moves:{' '}
            <span className="font-mono font-semibold tabular-nums text-[#F1EFFA]">
              {moves}
            </span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#F1EFFA]">
            <Clock className="h-3.5 w-3.5 text-[#9B5CF6]" />
            <span>{elapsedSec}s</span>
          </span>
        </div>

        {!externalDeck && (
          <button
            type="button"
            onClick={resetDeck}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#6F71A1]/28 bg-[#120C1F] px-3 text-xs font-medium text-[#D0CCE6] hover:border-[#27E6EC]/60 hover:text-[#27E6EC]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        )}
      </div>

      <div className={`mx-auto mt-6 grid max-w-2xl gap-3 ${gridColsClass}`}>
        {deck.map((card) => {
          const isMatched = matchedPairs.has(card.pairId);
          const isRevealed = isMatched || flippedIds.includes(card.instanceId);

          return (
            <button
              key={card.instanceId}
              type="button"
              onClick={() => handleFlip(card)}
              disabled={isMatched}
              aria-label={isRevealed ? card.label : 'Hidden memory card'}
              className={`group relative flex aspect-square items-center justify-center rounded-2xl border text-center transition-all duration-200 ${
                isMatched
                  ? 'border-[#18A387]/65 bg-[#18A387]/15 shadow-[0_0_20px_rgba(24,163,135,0.2)]'
                  : isRevealed
                    ? 'border-[#27E6EC]/70 bg-[#19112B] shadow-[0_0_24px_rgba(39,230,236,0.22)]'
                    : 'border-[#6F71A1]/30 bg-gradient-to-br from-[#19112B] to-[#0B0714] hover:border-[#9B5CF6]/70 hover:-translate-y-0.5'
              }`}
            >
              {isRevealed ? (
                <div className="flex flex-col items-center gap-1">
                  <span className="text-3xl leading-none" style={{ color: card.color }}>
                    {card.symbol}
                  </span>
                  <span className="hidden text-[10px] font-medium text-[#D0CCE6] sm:block">
                    {card.label}
                  </span>
                </div>
              ) : (
                <span className="font-mono text-lg text-[#6F71A1]/70 transition-colors group-hover:text-[#9B5CF6]">
                  ?
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
