import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { AvatarBadge } from '@/src/components/AvatarBadge';
import { NeuralBrainIcon } from '@/src/components/NeuralBrainIcon';
import type { PublicProfile } from '@/src/services/firestoreService';

interface WelcomeBackBannerProps {
  profile: PublicProfile;
  isNewAccount?: boolean;
  onDone: () => void;
}

/**
 * Smooth post-authentication transition banner greeting the user before revealing the Dashboard.
 */
export function WelcomeBackBanner({
  profile,
  isNewAccount = false,
  onDone,
}: WelcomeBackBannerProps) {
  useEffect(() => {
    const timer = window.setTimeout(onDone, 1700);
    return () => window.clearTimeout(timer);
  }, [onDone]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      onClick={onDone}
      className="fixed inset-0 z-[88] flex flex-col items-center justify-center bg-[#06040C]/92 px-5 text-center backdrop-blur-2xl"
    >
      <motion.div
        initial={{ scale: 0.88, y: 16, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="glass-panel flex flex-col items-center rounded-3xl px-10 py-9"
      >
        <NeuralBrainIcon size={46} />
        <div className="mt-4">
          <AvatarBadge avatarId={profile.avatarId} size="lg" onlineStatus="online" showStatus />
        </div>
        <p className="mt-4 font-mono text-[11px] font-medium tracking-[0.22em] text-[#27E6EC] uppercase">
          {isNewAccount ? 'Neural Profile Created' : 'Welcome Back'}
        </p>
        <h2 className="mt-1.5 font-display text-2xl font-bold text-[#F1EFFA] sm:text-3xl">
          {profile.displayName}
        </h2>
        <p className="mt-1 text-xs text-[#A39FBD]">@{profile.username}</p>
      </motion.div>
    </motion.div>
  );
}
