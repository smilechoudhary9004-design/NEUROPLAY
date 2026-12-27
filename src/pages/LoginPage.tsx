import React, { useState } from 'react';
import { AlertCircle, ArrowRight, Loader2 } from 'lucide-react';
import { BRAND } from '@/src/config/brand';
import { useAuth } from '@/src/components/AuthContext';
import { useToast } from '@/src/components/ToastContext';
import { useSound } from '@/src/components/SoundContext';
import { NeuralBrainIcon } from '@/src/components/NeuralBrainIcon';
import { FloatingInput } from '@/src/components/FloatingInput';
import { Link, useRouter } from '@/src/components/Router';

interface LoginPageProps {
  embedded?: boolean;
  onSwitchToSignup?: () => void;
  onBackToWelcome?: () => void;
}

export function LoginPage({ embedded = false, onSwitchToSignup }: LoginPageProps) {
  const { loginWithGoogle, loginWithEmail, sendResetEmail } = useAuth();
  const { notify } = useToast();
  const { navigate } = useRouter();
  const { playClick } = useSound();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetStatus, setResetStatus] = useState<string | null>(null);

  const handleGoogle = async () => {
    playClick();
    setError(null);
    setIsGoogleLoading(true);
    try {
      await loginWithGoogle();
      notify('Signed in with Google.', 'success');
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
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setIsSubmitting(true);
    try {
      await loginWithEmail(email, password, rememberMe);
      notify('Welcome back to NEUROPLAY!', 'success');
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = async (event: React.FormEvent) => {
    event.preventDefault();
    playClick();
    setResetStatus(null);
    setError(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resetEmail.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    setIsSubmitting(true);
    try {
      await sendResetEmail(resetEmail);
      setResetStatus('Password reset link sent if an account exists for that email.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send reset email.');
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
      <div className="relative z-10 w-full max-w-md">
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
              {showReset ? 'Reset Password' : 'Welcome Back'}
            </h1>
            <p className="mt-1.5 text-sm text-[#A39FBD]">
              {showReset
                ? 'Receive a Firebase password reset link.'
                : `Sign in to enter ${BRAND.name}.`}
            </p>
          </div>

          {!showReset && (
            <>
              <button
                type="button"
                onClick={handleGoogle}
                disabled={isGoogleLoading}
                className="btn-neon-secondary mt-6 flex h-11 w-full items-center justify-center gap-2.5 rounded-xl text-sm font-semibold text-[#F1EFFA] disabled:opacity-60"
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
                <span>OR EMAIL</span>
                <span className="h-px flex-1 bg-[#6F71A1]/22" />
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <FloatingInput
                  id="login-email"
                  label="Email Address"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />

                <div>
                  <FloatingInput
                    id="login-password"
                    label="Password"
                    isPassword
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <label className="flex cursor-pointer items-center gap-2 text-[#B5B2CE]">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="h-4 w-4 rounded accent-[#9B5CF6]"
                      />
                      <span>Remember me</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setShowReset(true);
                        setError(null);
                      }}
                      className="font-medium text-[#5AA5CD] hover:text-[#27E6EC]"
                    >
                      Forgot password?
                    </button>
                  </div>
                </div>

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
                  {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <span>Login</span>}
                  {!isSubmitting && <ArrowRight className="h-4 w-4" />}
                </button>
              </form>
            </>
          )}

          {showReset && (
            <form onSubmit={handleReset} noValidate className="mt-6 space-y-4">
              <FloatingInput
                id="reset-email"
                label="Account Email"
                type="email"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
              />
              {error && (
                <p role="alert" className="text-xs text-rose-300">
                  {error}
                </p>
              )}
              {resetStatus && (
                <p role="status" className="text-xs text-[#18A387]">
                  {resetStatus}
                </p>
              )}
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-neon-primary h-11 w-full rounded-xl text-sm font-semibold text-[#F1EFFA] disabled:opacity-60"
              >
                {isSubmitting ? 'Sending...' : 'Send Reset Link'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowReset(false);
                  setError(null);
                }}
                className="h-10 w-full text-xs text-[#A39FBD] hover:text-[#F1EFFA]"
              >
                Back to Login
              </button>
            </form>
          )}

          <p className="mt-6 border-t border-[#6F71A1]/20 pt-5 text-center text-xs text-[#A39FBD]">
            Don&apos;t have an account?{' '}
            {onSwitchToSignup ? (
              <button
                type="button"
                onClick={onSwitchToSignup}
                className="font-semibold text-[#27E6EC] hover:underline"
              >
                Create Account
              </button>
            ) : (
              <Link to="/signup" className="font-semibold text-[#27E6EC] hover:text-[#F1EFFA]">
                Create Account
              </Link>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
