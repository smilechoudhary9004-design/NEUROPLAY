import React, { useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, Check, Loader2 } from 'lucide-react';
import { BRAND } from '@/src/config/brand';
import { useAuth } from '@/src/components/AuthContext';
import { useToast } from '@/src/components/ToastContext';
import { useSound } from '@/src/components/SoundContext';
import { NeuralBrainIcon } from '@/src/components/NeuralBrainIcon';
import { FloatingInput } from '@/src/components/FloatingInput';
import { Link, useRouter } from '@/src/components/Router';

interface SignUpPageProps {
  embedded?: boolean;
  onSwitchToLogin?: () => void;
  onBackToWelcome?: () => void;
}

export function SignUpPage({ embedded = false, onSwitchToLogin }: SignUpPageProps) {
  const { loginWithGoogle, signUpWithEmail } = useAuth();
  const { notify } = useToast();
  const { navigate } = useRouter();
  const { playClick } = useSound();

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const checks = useMemo(
    () => [
      { label: '8+ characters', ok: password.length >= 8 },
      { label: 'Uppercase letter', ok: /[A-Z]/.test(password) },
      { label: 'Number', ok: /\d/.test(password) },
      { label: 'Symbol', ok: /[^A-Za-z0-9]/.test(password) },
    ],
    [password]
  );

  const handleGoogle = async () => {
    playClick();
    setError(null);
    setIsGoogleLoading(true);
    try {
      await loginWithGoogle();
      notify('Account ready! Welcome to NEUROPLAY.', 'success');
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    playClick();
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(username.trim())) {
      setError('Username must be 3–20 characters (letters, numbers, or underscore).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (checks.some((c) => !c.ok)) {
      setError('Password must meet all four security requirements.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!acceptedTerms) {
      setError('Please accept the Terms & Conditions to continue.');
      return;
    }

    setIsSubmitting(true);
    try {
      await signUpWithEmail({ fullName, username, email, password });
      notify('Account created! Verification email sent.', 'success');
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className={`relative flex items-center justify-center ${
        embedded ? 'py-2' : 'min-h-[calc(100svh-4rem)] px-5 py-12 sm:px-8'
      }`}
    >
      {!embedded && (
        <div
          aria-hidden="true"
          className="geo-grid-pattern pointer-events-none absolute inset-0 opacity-30"
        />
      )}
      <div className="relative z-10 w-full max-w-lg">
        <div
          className="glass-panel rounded-3xl p-7 sm:p-9"
          style={{
            borderColor: 'rgba(155, 92, 246, 0.38)',
            boxShadow:
              '0 28px 72px -24px rgba(124, 58, 237, 0.48), 0 0 28px -12px rgba(39, 230, 236, 0.25)',
          }}
        >
          <div className="text-center">
            <NeuralBrainIcon size={58} />
            <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-[#F1EFFA] sm:text-3xl">
              Join {BRAND.name}
            </h1>
            <p className="mt-1.5 text-sm text-[#A39FBD]">
              Create your player profile to track stats, add friends, and compete live.
            </p>
          </div>

          <button
            type="button"
            onClick={handleGoogle}
            disabled={isGoogleLoading}
            className="btn-neon-secondary mt-5 flex h-11 w-full items-center justify-center gap-2.5 rounded-xl text-sm font-semibold text-[#F1EFFA] disabled:opacity-60"
          >
            {isGoogleLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#27E6EC]" />
            ) : (
              <span className="font-display font-bold text-[#27E6EC]">G</span>
            )}
            <span>Continue with Google</span>
          </button>

          <div className="my-5 flex items-center gap-3 text-[11px] text-[#8E89A8]">
            <span className="h-px flex-1 bg-[#6F71A1]/22" />
            <span>OR REGISTER WITH EMAIL</span>
            <span className="h-px flex-1 bg-[#6F71A1]/22" />
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FloatingInput
                id="su-name"
                label="Full Name"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
              <FloatingInput
                id="su-username"
                label="Username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <FloatingInput
              id="su-email"
              label="Email Address"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <div>
              <FloatingInput
                id="su-pass"
                label="Password"
                isPassword
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <ul className="mt-2 grid grid-cols-2 gap-1 text-[11px]">
                {checks.map((c) => (
                  <li
                    key={c.label}
                    className={`flex items-center gap-1 ${c.ok ? 'text-[#18A387]' : 'text-[#8E89A8]'}`}
                  >
                    <Check className="h-3 w-3" />
                    <span>{c.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <FloatingInput
              id="su-confirm"
              label="Confirm Password"
              isPassword
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />

            <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[#B5B2CE]">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded accent-[#9B5CF6]"
              />
              <span>
                I agree to the{' '}
                <Link to="/terms" className="text-[#27E6EC] hover:underline">
                  Terms &amp; Conditions
                </Link>{' '}
                and{' '}
                <Link to="/privacy" className="text-[#27E6EC] hover:underline">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-400/40 bg-rose-500/10 p-3 text-xs leading-relaxed text-rose-100"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-neon-primary flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold text-[#F1EFFA] disabled:opacity-60"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <span>Create Account</span>
              )}
              {!isSubmitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <p className="mt-6 border-t border-[#6F71A1]/20 pt-5 text-center text-xs text-[#A39FBD]">
            Already have an account?{' '}
            {onSwitchToLogin ? (
              <button
                type="button"
                onClick={onSwitchToLogin}
                className="font-semibold text-[#27E6EC] hover:underline"
              >
                Login
              </button>
            ) : (
              <Link to="/login" className="font-semibold text-[#27E6EC] hover:text-[#F1EFFA]">
                Login
              </Link>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
