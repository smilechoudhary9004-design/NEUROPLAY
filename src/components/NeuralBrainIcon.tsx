import { motion } from 'framer-motion';

interface NeuralBrainIconProps {
  size?: number;
  className?: string;
}

/**
 * Compact glowing neural brain emblem used above auth cards and welcome banners.
 */
export function NeuralBrainIcon({ size = 56, className = '' }: NeuralBrainIconProps) {
  return (
    <div
      className={`relative mx-auto flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <motion.div
        animate={{ scale: [1, 1.18, 1], opacity: [0.35, 0.72, 0.35] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute inset-0 rounded-full blur-xl"
        style={{
          background:
            'radial-gradient(circle, rgba(155,92,246,0.75) 0%, rgba(39,230,236,0.38) 55%, transparent 75%)',
        }}
      />
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        className="relative z-10 drop-shadow-[0_0_12px_rgba(39,230,236,0.45)]"
      >
        <defs>
          <linearGradient id="np-brain-grad" x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#9B5CF6" />
            <stop offset="55%" stopColor="#5AA5CD" />
            <stop offset="100%" stopColor="#27E6EC" />
          </linearGradient>
        </defs>
        {/* Left & Right metallic-glass hemisphere outlines */}
        <path
          d="M31 12C23 12 18 17 18 22C13 23 10 27 11 33C9 39 14 44 19 45C20 50 25 53 31 53V12Z"
          stroke="url(#np-brain-grad)"
          strokeWidth="2.2"
          strokeLinejoin="round"
          fill="rgba(155,92,246,0.14)"
        />
        <path
          d="M33 12C41 12 46 17 46 22C51 23 54 27 53 33C55 39 50 44 45 45C44 50 39 53 33 53V12Z"
          stroke="url(#np-brain-grad)"
          strokeWidth="2.2"
          strokeLinejoin="round"
          fill="rgba(39,230,236,0.11)"
        />
        {/* Internal neural pathways */}
        <motion.path
          d="M22 25L27 29L21 37M42 25L37 29L43 37M27 29H37M24 44L31 39M40 44L33 39"
          stroke="url(#np-brain-grad)"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={{ opacity: [0.45, 1, 0.45] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        />
        {/* Glowing synaptic nodes */}
        {[
          [22, 25],
          [27, 29],
          [21, 37],
          [42, 25],
          [37, 29],
          [43, 37],
          [32, 39],
        ].map(([cx, cy], idx) => (
          <motion.circle
            key={idx}
            cx={cx}
            cy={cy}
            r="2.2"
            fill={idx % 2 === 0 ? '#27E6EC' : '#C4B5FD'}
            animate={{ opacity: [0.4, 1, 0.4], r: [1.9, 2.5, 1.9] }}
            transition={{
              duration: 1.8,
              delay: idx * 0.2,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        ))}
      </svg>
    </div>
  );
}
