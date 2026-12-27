import React, { useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, Check, Eye, EyeOff, Loader2 } from 'lucide-react';
import { BRAND } from '@/src/config/brand';
import { useAuth } from '@/src/components/AuthContext';
import { useToast } from '@/src/components/ToastContext';
import { BrandMark } from '@/src/components/BrandMark';
import { Link, useRouter } from '@/src/components/Router';

export function SignUpPage() {
  const { loginWithGoogle, signUpWithEmail } = useAuth();
  const { notify } = useToast();
  const { navigate } = useRouter();

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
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
    setError(null);
    setIsGoogleLoading(true);
    try {
      await loginWithGoogle();
      notify('Account ready! Welcome to NEUROPLAY.', 'success');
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
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-[calc(100svh-4rem)] items-center justify-center px-5 py-12 sm:px-8">
      <div aria-hidden="true" className="geo-grid-pattern pointer-events-none absolute inset-0 opacity-30" />
      <div className="relative z-10 w-full max-w-lg">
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
              Join {BRAND.name}
            </h1>
            <p className="mt-2 text-sm text-[#A39FBD]">
              Create your player profile to track stats, add friends, and compete live.
            </p>
          </div>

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
            <span>OR REGISTER WITH EMAIL</span>
            <span className="h-px flex-1 bg-[#6F71A1]/22" />
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="su-name" className="block text-xs font-medium text-[#D0CCE6]">
                  Full Name
                </label>
                <input
                  id="su-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#6F71A1]/32 bg-[#0B0714]/85 px-4 text-sm text-[#F1EFFA] focus:border-[#27E6EC]/75 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="su-username" className="block text-xs font-medium text-[#D0CCE6]">
                  Username
                </label>
                <input
                  id="su-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="mind_player"
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#6F71A1]/32 bg-[#0B0714]/85 px-4 text-sm text-[#F1EFFA] focus:border-[#27E6EC]/75 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="su-email" className="block text-xs font-medium text-[#D0CCE6]">
                Email Address
              </label>
              <input
                id="su-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#6F71A1]/32 bg-[#0B0714]/85 px-4 text-sm text-[#F1EFFA] focus:border-[#27E6EC]/75 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="su-pass" className="block text-xs font-medium text-[#D0CCE6]">
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="su-pass"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="h-11 w-full rounded-xl border border-[#6F71A1]/32 bg-[#0B0714]/85 pr-11 pl-4 text-sm text-[#F1EFFA] focus:border-[#27E6EC]/75 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 p-1.5 text-[#8E89A8] hover:text-[#27E6EC]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <ul className="mt-2 grid grid-cols-2 gap-1 text-[11px]">
                {checks.map((c) => (
                  <li key={c.label} className={`flex items-center gap-1 ${c.ok ? 'text-[#18A387]' : 'text-[#8E89A8]'}`}>
                    <Check className="h-3 w-3" />
                    <span>{c.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <label htmlFor="su-confirm" className="block text-xs font-medium text-[#D0CCE6]">
                Confirm Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="su-confirm"
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat your password"
                  className="h-11 w-full rounded-xl border border-[#6F71A1]/32 bg-[#0B0714]/85 pr-11 pl-4 text-sm text-[#F1EFFA] focus:border-[#27E6EC]/75 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 p-1.5 text-[#8E89A8] hover:text-[#27E6EC]"
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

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
                  Terms & Conditions
                </Link>{' '}
                and{' '}
                <Link to="/privacy" className="text-[#27E6EC] hover:underline">
                  Privacy Policy
                </Link>.
              </span>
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
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <span>Create Account</span>}
              {!isSubmitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <p className="mt-6 border-t border-[#6F71A1]/20 pt-5 text-center text-xs text-[#A39FBD]">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[#27E6EC] hover:text-[#F1EFFA]">
              Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
