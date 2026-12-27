import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { NeuralBrainCanvas } from '@/src/components/NeuralBrainCanvas';
import { useSound } from '@/src/components/SoundContext';
import type { GameId } from '@/src/games/types';

interface GameStartCountdownProps {
  /** Game title displayed above the countdown */
  gameTitle: string;
  gameId: GameId;
  /** Optional server-driven count (for synchronized multiplayer). Omit for solo. */
  externalCount?: number | null;
  /** Called once the solo countdown finishes after "PLAY!" */
  onComplete?: () => void;
}

export function GameStartCountdown({
  gameTitle,
  gameId,
  externalCount,
  onComplete,
}: GameStartCountdownProps) {
  const { playCountdownTick, playNeuralActivation } = useSound();
  const [soloStep, setSoloStep] = useState<number | 'GO'>(3);
  const completedRef = useRef(false);

  const isMultiplayer = externalCount !== undefined;
  const displayStep: number | 'GO' = isMultiplayer
    ? externalCount && externalCount > 0
      ? externalCount
      : 'GO'
    : soloStep;

  useEffect(() => {
    playNeuralActivation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Play subtle tick / chord on each beat
  useEffect(() => {
    if (displayStep === 'GO') {
      playCountdownTick(true);
    } else if (typeof displayStep === 'number' && displayStep > 0) {
      playCountdownTick(false);
    }
  }, [displayStep, playCountdownTick]);

  // Solo self-advancing 3 -> 2 -> 1 -> PLAY! timer
  useEffect(() => {
    if (isMultiplayer || completedRef.current) return;
    const t2 = window.setTimeout(() => setSoloStep(2), 750);
    const t1 = window.setTimeout(() => setSoloStep(1), 1500);
    const tGo = window.setTimeout(() => setSoloStep('GO'), 2250);
    const tDone = window.setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete?.();
      }
    }, 2800);
    return () => {
      window.clearTimeout(t2);
      window.clearTimeout(t1);
      window.clearTimeout(tGo);
      window.clearTimeout(tDone);
    };
  }, [isMultiplayer, onComplete]);

  const activation =
    displayStep === 3 ? 0.38 : displayStep === 2 ? 0.65 : displayStep === 1 ? 0.9 : 1;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.08 }}
      transition={{ duration: 0.35 }}
      data-game={gameId}
      className="fixed inset-0 z-[85] flex flex-col items-center justify-center bg-[#06040C]/95 px-5 text-center backdrop-blur-2xl"
    >
      {/* Expanding energy wave per beat */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`wave-${displayStep}`}
          initial={{ scale: 0.35, opacity: 0.7 }}
          animate={{ scale: 2.3, opacity: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.72, ease: 'easeOut' }}
          aria-hidden="true"
          className="pointer-events-none absolute h-56 w-56 rounded-full border-2"
          style={{
            borderColor: displayStep === 'GO' ? '#27E6EC' : '#9B5CF6',
            boxShadow:
              displayStep === 'GO'
                ? '0 0 40px rgba(39,230,236,0.55)'
                : '0 0 32px rgba(155,92,246,0.45)',
          }}
        />
      </AnimatePresence>

      <div className="relative flex h-60 w-60 items-center justify-center sm:h-72 sm:w-72">
        <NeuralBrainCanvas
          variant="loader"
          activation={activation}
          className="h-full w-full opacity-85"
        />

        {/* Center dramatic countdown */}
        <AnimatePresence mode="wait">
          <motion.span
            key={String(displayStep)}
            initial={{ scale: 0.45, opacity: 0, filter: 'blur(8px)' }}
            animate={{ scale: 1, opacity: 1, filter: 'blur(0px)' }}
            exit={{ scale: 1.45, opacity: 0, filter: 'blur(6px)' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className={`absolute font-display font-extrabold tracking-wider select-none ${
              displayStep === 'GO'
                ? 'text-5xl text-[#27E6EC] sm:text-6xl'
                : 'font-mono text-8xl tabular-nums text-[#F1EFFA]'
            }`}
            style={{
              textShadow:
                displayStep === 'GO'
                  ? '0 0 42px rgba(39,230,236,0.85), 0 0 18px rgba(155,92,246,0.65)'
                  : '0 0 34px rgba(155,92,246,0.75)',
            }}
          >
            {displayStep === 'GO' ? 'PLAY!' : displayStep}
          </motion.span>
        </AnimatePresence>
      </div>

      <p className="mt-2 font-display text-lg font-semibold text-[#F1EFFA]">{gameTitle}</p>
      <p className="mt-1 font-mono text-xs tracking-[0.2em] text-[#27E6EC] uppercase">
        {isMultiplayer ? 'Synchronized Match Launch' : 'Neural Engine Ready'}
      </p>
    </motion.div>
  );
}
