import React, { useState } from 'react';
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import { BRAND } from '@/src/config/brand';
import { useAuth } from '@/src/components/AuthContext';
import { useToast } from '@/src/components/ToastContext';
import { BrandMark } from '@/src/components/BrandMark';
import { Link, useRouter } from '@/src/components/Router';

export function LoginPage() {
  const { loginWithGoogle, loginWithEmail, sendResetEmail } = useAuth();
  const { notify } = useToast();
  const { navigate } = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetStatus, setResetStatus] = useState<string | null>(null);

  const handleGoogle = async () => {
    setError(null);
    setIsGoogleLoading(true);
    try {
      await loginWithGoogle();
      notify('Signed in with Google.', 'success');
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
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
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = async (event: React.FormEvent) => {
    event.preventDefault();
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
    <div className="relative flex min-h-[calc(100svh-4rem)] items-center justify-center px-5 py-12 sm:px-8">
      <div aria-hidden="true" className="geo-grid-pattern pointer-events-none absolute inset-0 opacity-30" />
      <div className="relative z-10 w-full max-w-md">
        <div
          className="glass-panel rounded-3xl p-7 sm:p-9"
          style={{
            borderColor: 'rgba(155, 92, 246, 0.36)',
            boxShadow: '0 24px 64px -24px rgba(124, 58, 237, 0.45)',
          }}
        >
          <div className="text-center">
            <Link to="/" className="inline-block">
              <BrandMark />
            </Link>
            <h1 className="mt-6 font-display text-2xl font-bold tracking-tight text-[#F1EFFA] sm:text-3xl">
              {showReset ? 'Reset Password' : 'Welcome Back'}
            </h1>
            <p className="mt-2 text-sm text-[#A39FBD]">
              {showReset
                ? 'Receive a Firebase password reset link.'
                : `Sign in to play ${BRAND.name} multiplayer matches.`}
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
                <div>
                  <label htmlFor="login-email" className="block text-xs font-medium text-[#D0CCE6]">
                    Email Address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#6F71A1]/32 bg-[#0B0714]/85 px-4 text-sm text-[#F1EFFA] placeholder:text-[#6F6A8A] focus:border-[#27E6EC]/75 focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="login-password" className="block text-xs font-medium text-[#D0CCE6]">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setShowReset(true);
                        setError(null);
                      }}
                      className="text-xs font-medium text-[#5AA5CD] hover:text-[#27E6EC]"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative mt-1.5">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="h-11 w-full rounded-xl border border-[#6F71A1]/32 bg-[#0B0714]/85 pr-11 pl-4 text-sm text-[#F1EFFA] placeholder:text-[#6F6A8A] focus:border-[#27E6EC]/75 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1.5 text-[#8E89A8] hover:text-[#27E6EC]"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#B5B2CE]">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#9B5CF6]"
                  />
                  <span>Remember me on this device</span>
                </label>

                {error && (
                  <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-400/40 bg-rose-500/10 p-3 text-xs leading-relaxed text-rose-100">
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
              <div>
                <label htmlFor="reset-email" className="block text-xs font-medium text-[#D0CCE6]">
                  Account Email
                </label>
                <input
                  id="reset-email"
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#6F71A1]/32 bg-[#0B0714]/85 px-4 text-sm text-[#F1EFFA] focus:border-[#27E6EC]/75 focus:outline-none"
                />
              </div>
              {error && (
                <p role="alert" className="text-xs text-rose-300">{error}</p>
              )}
              {resetStatus && (
                <p role="status" className="text-xs text-[#18A387]">{resetStatus}</p>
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
            <Link to="/signup" className="font-semibold text-[#27E6EC] hover:text-[#F1EFFA]">
              Sign Up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
