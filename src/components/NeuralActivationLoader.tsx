import { motion } from 'framer-motion';
import { NeuralBrainCanvas } from '@/src/components/NeuralBrainCanvas';
import type { GameId } from '@/src/games/types';

interface NeuralActivationLoaderProps {
  /** Optional game ID for themed floating neural elements */
  gameId?: GameId;
  /** Real current operation message */
  message: string;
  /** Optional real progress 0..100 (omit if indeterminate) */
  progress?: number;
  /** Show full-screen overlay instead of inline container */
  fullScreen?: boolean;
}

const GAME_THEME_TOKENS: Record<
  GameId,
  { accent: string; symbols: string[]; subtitle: string }
> = {
  gk: {
    accent: '#27E6EC',
    symbols: ['?', '★', '◎', '◈', '?', '✦'],
    subtitle: 'GK Challenge',
  },
  math: {
    accent: '#9B5CF6',
    symbols: ['+', 'π', '×', '÷', '∑', '='],
    subtitle: 'Math Mania',
  },
  english: {
    accent: '#5AA5CD',
    symbols: ['A', 'Z', '“', '”', 'E', 'W'],
    subtitle: 'English Arena',
  },
  word: {
    accent: '#18A387',
    symbols: ['N', 'E', 'U', 'R', 'O', 'Q'],
    subtitle: 'Word Quest',
  },
  memory: {
    accent: '#27E6EC',
    symbols: ['◇', '◆', '□', '■', '△', '○'],
    subtitle: 'Memory Match',
  },
  logic: {
    accent: '#A78BFA',
    symbols: ['⌖', '⌘', '⟁', '⊗', '☍', '◈'],
    subtitle: 'Logic Detective',
  },
};

export function NeuralActivationLoader({
  gameId,
  message,
  progress,
  fullScreen = false,
}: NeuralActivationLoaderProps) {
  const theme = gameId ? GAME_THEME_TOKENS[gameId] : null;
  const activationRatio =
    typeof progress === 'number' ? Math.max(0.15, Math.min(0.99, progress / 100)) : undefined;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.28 }}
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center text-center ${
        fullScreen
          ? 'fixed inset-0 z-[80] bg-[#06040C]/94 backdrop-blur-xl'
          : 'glass-panel rounded-3xl px-6 py-12'
      }`}
    >
      <div className="relative flex h-52 w-52 items-center justify-center sm:h-60 sm:w-60">
        {/* Game-specific orbiting particles */}
        {theme &&
          theme.symbols.map((sym, idx) => {
            const angleDeg = idx * 60;
            const rad = (angleDeg * Math.PI) / 180;
            const radius = 92;
            const tx = Math.cos(rad) * radius;
            const ty = Math.sin(rad) * radius;
            return (
              <motion.span
                key={`${sym}-${idx}`}
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{
                  opacity: [0.25, 0.9, 0.25],
                  scale: gameId === 'memory' ? [0.75, 1.1, 0.75] : [0.9, 1.15, 0.9],
                  y: [ty - 5, ty + 5, ty - 5],
                  x: gameId === 'word' ? [tx * 1.1, tx * 0.85, tx * 1.1] : tx,
                }}
                transition={{
                  duration: 2.6 + (idx % 3) * 0.4,
                  delay: idx * 0.18,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className={`pointer-events-none absolute font-mono text-sm font-bold select-none ${
                  gameId === 'memory'
                    ? 'flex h-7 w-7 items-center justify-center rounded-lg border border-[#27E6EC]/45 bg-[#120C1F]/80'
                    : ''
                }`}
                style={{ color: theme.accent }}
              >
                {sym}
              </motion.span>
            );
          })}

        {/* Logic Detective horizontal scan beam */}
        {gameId === 'logic' && (
          <motion.div
            aria-hidden="true"
            animate={{ y: [-76, 76, -76] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute inset-x-4 h-[2px] rounded-full opacity-75"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, #27E6EC 50%, transparent 100%)',
              boxShadow: '0 0 12px rgba(39,230,236,0.75)',
            }}
          />
        )}

        <NeuralBrainCanvas
          variant="loader"
          activation={activationRatio}
          accentHex={theme?.accent}
          className="h-full w-full"
        />
      </div>

      {theme && (
        <p className="mt-1 font-display text-xs font-semibold tracking-[0.2em] text-[#9B5CF6] uppercase">
          {theme.subtitle}
        </p>
      )}

      <p className="mt-2 font-mono text-xs font-medium tracking-[0.18em] text-[#27E6EC] uppercase sm:text-sm">
        {message}
      </p>

      {/* Real progress indicator when provided */}
      {typeof progress === 'number' && (
        <div className="mt-5 w-60 max-w-full">
          <div className="h-1.5 overflow-hidden rounded-full bg-[#6F71A1]/22">
            <motion.div
              className="h-full rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(4, Math.min(100, progress))}%` }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              style={{
                background: 'linear-gradient(90deg, #9B5CF6 0%, #27E6EC 100%)',
              }}
            />
          </div>
          <p className="mt-1.5 font-mono text-[11px] tabular-nums text-[#8E89A8]">
            {Math.round(progress)}%
          </p>
        </div>
      )}
    </motion.div>
  );
}
