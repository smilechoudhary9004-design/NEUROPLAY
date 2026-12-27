import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, LogIn, UserPlus, Volume2, VolumeX } from 'lucide-react';
import { BRAND } from '@/src/config/brand';
import { NeuralBrainCanvas } from '@/src/components/NeuralBrainCanvas';
import { GlassShatterOverlay } from '@/src/components/GlassShatterOverlay';
import { ThemeToggle } from '@/src/components/ThemeToggle';
import { useSound } from '@/src/components/SoundContext';
import { LoginPage } from '@/src/pages/LoginPage';
import { SignUpPage } from '@/src/pages/SignUpPage';
import { Link, useRouter } from '@/src/components/Router';

interface WelcomeExperienceProps {
  initialMode?: 'welcome' | 'login' | 'signup';
}

export function WelcomeExperience({ initialMode = 'welcome' }: WelcomeExperienceProps) {
  const { navigate } = useRouter();
  const { soundEnabled, toggleSound, playClick, playGlassShatter, playNeuralActivation } = useSound();

  const [mode, setMode] = useState<'welcome' | 'login' | 'signup'>(initialMode);
  const [transition, setTransition] = useState<{
    direction: 'shatter' | 'reassemble';
    target: 'welcome' | 'login' | 'signup';
  } | null>(null);

  // Sync mode when browser hash URL changes directly
  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const startTransition = (target: 'welcome' | 'login' | 'signup') => {
    if (transition || target === mode) return;
    if (target === 'welcome') {
      playClick();
      setTransition({ direction: 'reassemble', target });
      setMode('welcome');
      navigate('/');
    } else {
      playGlassShatter();
      setTransition({ direction: 'shatter', target });
      // Swap content behind the cracking glass smoothly
      window.setTimeout(() => {
        setMode(target);
        navigate(target === 'login' ? '/login' : '/signup');
      }, 150);
    }
  };

  useEffect(() => {
    if (mode === 'welcome') {
      playNeuralActivation();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#06040C] text-[#F1EFFA]">
      {/* Moving geometric grid backdrop */}
      <div
        aria-hidden="true"
        className="geo-grid-pattern pointer-events-none absolute inset-0 opacity-35"
      />

      {/* Atmospheric layered nebula gradients */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 54% at 50% 42%, rgba(124, 58, 237, 0.24) 0%, rgba(26, 51, 74, 0.18) 44%, transparent 74%)',
        }}
      />

      {/* Minimal top utility bar */}
      <header className="relative z-30 flex h-16 w-full items-center justify-between px-5 sm:px-8">
        <div className="flex items-center gap-3">
          {mode !== 'welcome' && (
            <button
              type="button"
              onClick={() => startTransition('welcome')}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#6F71A1]/30 bg-[#120C1F]/70 px-3 text-xs font-medium text-[#D0CCE6] backdrop-blur-md transition-colors hover:border-[#27E6EC]/60 hover:text-[#27E6EC]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Welcome</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => toggleSound()}
            aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            title={soundEnabled ? 'Sound effects on' : 'Sound effects off'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#6F71A1]/30 bg-[#120C1F]/70 text-[#A39FBD] backdrop-blur-md transition-colors hover:border-[#27E6EC]/60 hover:text-[#27E6EC]"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4 text-[#27E6EC]" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <ThemeToggle />
        </div>
      </header>

      {/* Main Centered Stage */}
      <main className="relative z-20 flex flex-1 flex-col items-center justify-center px-5 pb-10 sm:px-8">
        {mode === 'welcome' && (
          <motion.section
            key="welcome-stage"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="flex w-full max-w-4xl flex-col items-center text-center"
          >
            {/* Large glowing floating 3D brain */}
            <div className="relative h-[260px] w-full max-w-[340px] sm:h-[320px] sm:max-w-[420px] lg:h-[360px] lg:max-w-[460px]">
              <NeuralBrainCanvas
                variant="hero"
                interactive
                className="h-full w-full"
              />
            </div>

            {/* Brand Display Identity */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="-mt-3 sm:-mt-5"
            >
              <h1
                className="font-display text-5xl font-extrabold tracking-[0.14em] text-[#F1EFFA] sm:text-6xl lg:text-7xl"
                style={{
                  textShadow:
                    '0 0 38px rgba(155, 92, 246, 0.45), 0 0 18px rgba(39, 230, 236, 0.25)',
                }}
              >
                {BRAND.name}
              </h1>
              <p className="mt-3 font-mono text-xs font-medium tracking-[0.26em] text-[#27E6EC] uppercase sm:text-sm">
                {BRAND.tagline}
              </p>
              <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-[#B5B2CE]">
                Enter the futuristic social brain-gaming arena. Train six cognitive skills solo or challenge friends in real-time multiplayer rooms.
              </p>
            </motion.div>

            {/* Primary Entrance Actions */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.34, ease: [0.16, 1, 0.3, 1] }}
              className="mt-8 flex w-full max-w-sm flex-col gap-3.5 sm:max-w-md sm:flex-row sm:justify-center"
            >
              <button
                type="button"
                onClick={() => startTransition('login')}
                className="btn-neon-primary inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl px-7 text-sm font-semibold tracking-wider text-[#F1EFFA] uppercase"
              >
                <LogIn className="h-4 w-4" />
                <span>Login</span>
              </button>
              <button
                type="button"
                onClick={() => startTransition('signup')}
                className="btn-neon-secondary inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl px-7 text-sm font-semibold tracking-wider text-[#F1EFFA] uppercase"
              >
                <UserPlus className="h-4 w-4 text-[#27E6EC]" />
                <span>Create Account</span>
              </button>
            </motion.div>
          </motion.section>
        )}

        {mode === 'login' && (
          <motion.div
            key="login-stage"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="w-full"
          >
            <LoginPage
              embedded
              onSwitchToSignup={() => startTransition('signup')}
              onBackToWelcome={() => startTransition('welcome')}
            />
          </motion.div>
        )}

        {mode === 'signup' && (
          <motion.div
            key="signup-stage"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="w-full"
          >
            <SignUpPage
              embedded
              onSwitchToLogin={() => startTransition('login')}
              onBackToWelcome={() => startTransition('welcome')}
            />
          </motion.div>
        )}
      </main>

      {/* Subtle legal/info footer links */}
      <footer className="relative z-20 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 px-5 pb-5 text-xs text-[#8E89A8]">
        <Link to="/about" className="transition-colors hover:text-[#27E6EC]">
          About
        </Link>
        <Link to="/terms" className="transition-colors hover:text-[#27E6EC]">
          Terms
        </Link>
        <Link to="/privacy" className="transition-colors hover:text-[#27E6EC]">
          Privacy
        </Link>
        <Link to="/contact" className="transition-colors hover:text-[#27E6EC]">
          Contact
        </Link>
      </footer>

      {/* Signature Glass Shatter / Reassemble Overlay */}
      {transition && (
        <GlassShatterOverlay
          direction={transition.direction}
          onComplete={() => setTransition(null)}
        />
      )}
    </div>
  );
}
