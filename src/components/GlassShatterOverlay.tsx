import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '@/src/components/ThemeContext';

interface GlassShard {
  id: number;
  polygon: string;
  tx: number;
  ty: number;
  rotZ: number;
  rotX: number;
  rotY: number;
  delay: number;
  tint: 'violet' | 'cyan' | 'clear';
}

// 16 interlocking Voronoi-like shards tiling 100% of the viewport cleanly
const GLASS_SHARDS: GlassShard[] = [
  { id: 0, polygon: '0% 0%, 28% 0%, 22% 24%, 0% 30%', tx: -110, ty: -95, rotZ: -16, rotX: 28, rotY: -34, delay: 0.04, tint: 'violet' },
  { id: 1, polygon: '28% 0%, 54% 0%, 48% 22%, 22% 24%', tx: -35, ty: -120, rotZ: -9, rotX: 38, rotY: -12, delay: 0.02, tint: 'cyan' },
  { id: 2, polygon: '54% 0%, 80% 0%, 74% 25%, 48% 22%', tx: 48, ty: -115, rotZ: 11, rotX: 34, rotY: 18, delay: 0.03, tint: 'clear' },
  { id: 3, polygon: '80% 0%, 100% 0%, 100% 32%, 74% 25%', tx: 115, ty: -90, rotZ: 18, rotX: 24, rotY: 36, delay: 0.05, tint: 'violet' },

  { id: 4, polygon: '0% 30%, 22% 24%, 26% 52%, 0% 58%', tx: -135, ty: -18, rotZ: -14, rotX: 12, rotY: -44, delay: 0.03, tint: 'cyan' },
  { id: 5, polygon: '22% 24%, 48% 22%, 50% 48%, 26% 52%', tx: -58, ty: -42, rotZ: -20, rotX: -28, rotY: -22, delay: 0.0, tint: 'violet' },
  { id: 6, polygon: '48% 22%, 74% 25%, 72% 52%, 50% 48%', tx: 56, ty: -38, rotZ: 19, rotX: -24, rotY: 26, delay: 0.0, tint: 'cyan' },
  { id: 7, polygon: '74% 25%, 100% 32%, 100% 60%, 72% 52%', tx: 132, ty: -12, rotZ: 15, rotX: 16, rotY: 42, delay: 0.03, tint: 'clear' },

  { id: 8, polygon: '0% 58%, 26% 52%, 23% 78%, 0% 76%', tx: -128, ty: 42, rotZ: 12, rotX: -22, rotY: -38, delay: 0.04, tint: 'clear' },
  { id: 9, polygon: '26% 52%, 50% 48%, 47% 76%, 23% 78%', tx: -52, ty: 54, rotZ: -17, rotX: 30, rotY: -20, delay: 0.01, tint: 'cyan' },
  { id: 10, polygon: '50% 48%, 72% 52%, 77% 78%, 47% 76%', tx: 54, ty: 58, rotZ: 16, rotX: 28, rotY: 22, delay: 0.01, tint: 'violet' },
  { id: 11, polygon: '72% 52%, 100% 60%, 100% 78%, 77% 78%', tx: 126, ty: 40, rotZ: -13, rotX: -18, rotY: 40, delay: 0.04, tint: 'cyan' },

  { id: 12, polygon: '0% 76%, 23% 78%, 28% 100%, 0% 100%', tx: -102, ty: 108, rotZ: -19, rotX: -32, rotY: -28, delay: 0.05, tint: 'violet' },
  { id: 13, polygon: '23% 78%, 47% 76%, 54% 100%, 28% 100%', tx: -34, ty: 124, rotZ: 10, rotX: -38, rotY: -12, delay: 0.03, tint: 'clear' },
  { id: 14, polygon: '47% 76%, 77% 78%, 80% 100%, 54% 100%', tx: 42, ty: 122, rotZ: -12, rotX: -36, rotY: 16, delay: 0.03, tint: 'cyan' },
  { id: 15, polygon: '77% 78%, 100% 78%, 100% 100%, 80% 100%', tx: 108, ty: 104, rotZ: 18, rotX: -30, rotY: 32, delay: 0.05, tint: 'violet' },
];

interface GlassShatterOverlayProps {
  direction: 'shatter' | 'reassemble';
  onComplete: () => void;
}

export function GlassShatterOverlay({ direction, onComplete }: GlassShatterOverlayProps) {
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme === 'light';
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    const durationMs = reducedMotion ? 260 : direction === 'shatter' ? 820 : 620;
    const timer = window.setTimeout(onComplete, durationMs);
    return () => window.clearTimeout(timer);
  }, [direction, onComplete, reducedMotion]);

  if (reducedMotion) {
    return (
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0.85, 0] }}
        transition={{ duration: 0.25 }}
        className="pointer-events-none fixed inset-0 z-[90]"
        style={{
          background: isLight
            ? 'rgba(244, 245, 250, 0.82)'
            : 'rgba(10, 6, 22, 0.82)',
        }}
      />
    );
  }

  const shardsToRender =
    typeof window !== 'undefined' && window.innerWidth < 640
      ? GLASS_SHARDS.filter((_, i) => i % 2 === 0 || i === 5 || i === 6 || i === 9 || i === 10)
      : GLASS_SHARDS;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[90] overflow-hidden"
      style={{ perspective: '1100px' }}
    >
      {/* Initial center fracture flash */}
      <motion.div
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{
          opacity: direction === 'shatter' ? [0, 0.85, 0] : [0, 0.45, 0],
          scale: direction === 'shatter' ? [0.5, 1.35, 1.9] : [1.8, 1.0, 0.6],
        }}
        transition={{ duration: 0.48, ease: 'easeOut' }}
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(39,230,236,0.45) 0%, rgba(155,92,246,0.28) 24%, transparent 56%)',
        }}
      />

      {/* Glowing crack web SVG briefly flashing right before shards fly */}
      {direction === 'shatter' && (
        <motion.svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0] }}
          transition={{ duration: 0.42, times: [0, 0.25, 1] }}
          className="absolute inset-0 h-full w-full"
        >
          <g stroke={isLight ? '#0891B2' : '#27E6EC'} strokeWidth="0.28" fill="none">
            <path d="M50 48 L22 24 L0 30 M50 48 L74 25 L100 32 M50 48 L26 52 L0 58 M50 48 L72 52 L100 60" />
            <path d="M50 48 L48 22 L54 0 M50 48 L47 76 L54 100 M26 52 L23 78 L28 100 M72 52 L77 78 L80 100" />
          </g>
          <g stroke={isLight ? '#7C3AED' : '#C4B5FD'} strokeWidth="0.16" fill="none">
            <path d="M22 24 L28 0 M74 25 L80 0 M48 22 L22 24 M74 25 L48 22 M23 78 L0 76 M77 78 L100 78" />
          </g>
        </motion.svg>
      )}

      {/* Translucent glass shards with neon reflections */}
      {shardsToRender.map((shard) => {
        const bgStyle =
          shard.tint === 'cyan'
            ? isLight
              ? 'linear-gradient(135deg, rgba(224,242,254,0.72), rgba(255,255,255,0.45) 55%, rgba(165,243,252,0.4))'
              : 'linear-gradient(135deg, rgba(39,230,236,0.22), rgba(20,14,38,0.68) 55%, rgba(155,92,246,0.18))'
            : shard.tint === 'violet'
              ? isLight
                ? 'linear-gradient(135deg, rgba(237,233,254,0.76), rgba(255,255,255,0.5) 55%, rgba(196,181,253,0.4))'
                : 'linear-gradient(135deg, rgba(155,92,246,0.28), rgba(14,9,28,0.72) 55%, rgba(39,230,236,0.16))'
              : isLight
                ? 'linear-gradient(135deg, rgba(255,255,255,0.72), rgba(241,245,249,0.45))'
                : 'linear-gradient(135deg, rgba(255,255,255,0.12), rgba(12,8,24,0.64))';

        const edgeGlow =
          shard.tint === 'cyan'
            ? 'inset 0 0 22px rgba(39,230,236,0.42)'
            : 'inset 0 0 22px rgba(155,92,246,0.42)';

        const from =
          direction === 'shatter'
            ? { x: 0, y: 0, rotateX: 0, rotateY: 0, rotateZ: 0, scale: 1, opacity: 0.96, filter: 'blur(0px)' }
            : {
                x: `${shard.tx * 0.45}vw`,
                y: `${shard.ty * 0.45}vh`,
                rotateX: shard.rotX * 0.7,
                rotateY: shard.rotY * 0.7,
                rotateZ: shard.rotZ * 0.8,
                scale: 0.86,
                opacity: 0,
                filter: 'blur(6px)',
              };

        const to =
          direction === 'shatter'
            ? {
                x: `${shard.tx * 0.58}vw`,
                y: `${shard.ty * 0.58}vh`,
                rotateX: shard.rotX,
                rotateY: shard.rotY,
                rotateZ: shard.rotZ,
                scale: 0.82,
                opacity: 0,
                filter: 'blur(6px)',
              }
            : { x: 0, y: 0, rotateX: 0, rotateY: 0, rotateZ: 0, scale: 1, opacity: 0, filter: 'blur(0px)' };

        return (
          <motion.div
            key={shard.id}
            initial={from}
            animate={to}
            transition={{
              duration: direction === 'shatter' ? 0.72 : 0.56,
              delay: shard.delay,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="absolute inset-0 will-change-transform"
            style={{
              clipPath: `polygon(${shard.polygon})`,
              background: bgStyle,
              boxShadow: edgeGlow,
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              transformOrigin: '50% 50%',
            }}
          />
        );
      })}
    </div>
  );
}
