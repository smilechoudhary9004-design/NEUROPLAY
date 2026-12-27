import { useEffect, useState } from 'react';
import { CheckCircle2, Mail, Palette, ShieldCheck, Radio, Volume2, VolumeX } from 'lucide-react';
import { useAuth } from '@/src/components/AuthContext';
import { useSound } from '@/src/components/SoundContext';
import { useToast } from '@/src/components/ToastContext';
import { ThemeToggle } from '@/src/components/ThemeToggle';
import { BRAND } from '@/src/config/brand';

export function SettingsPage() {
  const { firebaseUser, profile, resendVerification, sendResetEmail } = useAuth();
  const { soundEnabled, setSoundEnabled, playClick } = useSound();
  const { notify } = useToast();
  const [voiceStatus, setVoiceStatus] = useState<{
    loading: boolean;
    configured: boolean;
    serverUrl: string | null;
    missingKeys: string[];
  }>({ loading: true, configured: false, serverUrl: null, missingKeys: [] });

  useEffect(() => {
    let active = true;
    fetch('/api/voice/status')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setVoiceStatus({
          loading: false,
          configured: Boolean(data.configured),
          serverUrl: typeof data.serverUrl === 'string' ? data.serverUrl : null,
          missingKeys: Array.isArray(data.missingKeys) ? data.missingKeys : [],
        });
      })
      .catch(() => {
        if (!active) return;
        setVoiceStatus({ loading: false, configured: false, serverUrl: null, missingKeys: [] });
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-4xl px-5 py-10 sm:px-8">
      <h1 className="font-display text-3xl font-bold text-[#F1EFFA]">Settings</h1>
      <p className="mt-1.5 text-sm text-[#A39FBD]">
        Manage appearance, account security, email verification, and voice chat status.
      </p>

      <div className="mt-8 space-y-5">
        <section className="glass-panel rounded-2xl p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <Palette className="mt-0.5 h-5 w-5 text-[#27E6EC]" />
              <div>
                <h2 className="font-display text-base font-semibold text-[#F1EFFA]">
                  Appearance & Theme
                </h2>
                <p className="mt-1 text-xs text-[#A39FBD]">
                  Switch between Dark Mode, Light Mode, or follow your device preference. Saved automatically on this browser.
                </p>
              </div>
            </div>
            <ThemeToggle variant="segmented" />
          </div>
        </section>

        <section className="glass-panel rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              {soundEnabled ? (
                <Volume2 className="mt-0.5 h-5 w-5 text-[#27E6EC]" />
              ) : (
                <VolumeX className="mt-0.5 h-5 w-5 text-[#8E89A8]" />
              )}
              <div>
                <h2 className="font-display text-base font-semibold text-[#F1EFFA]">
                  Sound Effects
                </h2>
                <p className="mt-1 text-xs text-[#A39FBD]">
                  Optional glass shatter, neural activation, button click, and countdown sounds. Off by default.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={soundEnabled}
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playClick();
                notify(next ? 'Sound effects enabled.' : 'Sound effects muted.', 'info');
              }}
              className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition-colors ${
                soundEnabled
                  ? 'border-[#27E6EC]/70 bg-[#27E6EC]/25'
                  : 'border-[#6F71A1]/35 bg-[#0B0714]'
              }`}
            >
              <span
                className={`inline-block h-6 w-6 rounded-full transition-transform ${
                  soundEnabled
                    ? 'translate-x-7 bg-[#27E6EC] shadow-[0_0_12px_rgba(39,230,236,0.75)]'
                    : 'translate-x-1 bg-[#8E89A8]'
                }`}
              />
            </button>
          </div>
        </section>

        <section className="glass-panel rounded-2xl p-6">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 text-[#27E6EC]" />
            <div className="flex-1">
              <h2 className="font-display text-base font-semibold text-[#F1EFFA]">
                Account & Verification
              </h2>
              <p className="mt-1 text-xs text-[#A39FBD]">
                Signed in as <strong className="text-[#F1EFFA]">{firebaseUser?.email}</strong> (@{profile?.username})
              </p>
              <p className="mt-1 text-xs text-[#8E89A8]">
                Email status:{' '}
                <span className={firebaseUser?.emailVerified ? 'text-[#18A387]' : 'text-amber-300'}>
                  {firebaseUser?.emailVerified ? 'Verified' : 'Not verified yet'}
                </span>
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                {!firebaseUser?.emailVerified && (
                  <button
                    type="button"
                    onClick={async () => {
                      await resendVerification();
                      notify('Verification email sent.', 'success');
                    }}
                    className="btn-neon-secondary h-9 rounded-xl px-4 text-xs font-medium text-[#F1EFFA]"
                  >
                    Resend Verification Email
                  </button>
                )}
                {firebaseUser?.email && (
                  <button
                    type="button"
                    onClick={async () => {
                      await sendResetEmail(firebaseUser.email!);
                      notify('Password reset email sent.', 'success');
                    }}
                    className="h-9 rounded-xl border border-[#6F71A1]/32 px-4 text-xs font-medium text-[#D0CCE6] hover:border-[#27E6EC]/60"
                  >
                    Send Password Reset Email
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="glass-panel rounded-2xl p-6">
          <div className="flex items-start gap-3">
            <Radio className="mt-0.5 h-5 w-5 text-[#9B5CF6]" />
            <div>
              <h2 className="font-display text-base font-semibold text-[#F1EFFA]">
                LiveKit Voice Configuration
              </h2>
              {voiceStatus.loading ? (
                <p className="mt-1 text-xs text-[#A39FBD]">Checking voice server status…</p>
              ) : voiceStatus.configured ? (
                <p className="mt-1 flex items-center gap-1.5 text-xs text-[#18A387]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>
                    Configured on server
                    {voiceStatus.serverUrl ? ` (${voiceStatus.serverUrl})` : ''}. Voice channels are ready inside Groups and Rooms.
                  </span>
                </p>
              ) : (
                <p className="mt-1 text-xs leading-relaxed text-[#A39FBD]">
                  To enable multi-device voice chat in Groups and Rooms, set{' '}
                  <code className="font-mono text-[#27E6EC]">
                    {voiceStatus.missingKeys.length > 0
                      ? voiceStatus.missingKeys.join(', ')
                      : 'LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET'}
                  </code>{' '}
                  in your server environment variables.
                </p>
              )}
            </div>
          </div>
        </section>

        <section className="glass-panel rounded-2xl p-6">
          <div className="flex items-start gap-3">
            <Mail className="mt-0.5 h-5 w-5 text-[#18A387]" />
            <div>
              <h2 className="font-display text-base font-semibold text-[#F1EFFA]">Support</h2>
              <p className="mt-1 text-xs text-[#A39FBD]">
                Contact:{' '}
                <a href={`mailto:${BRAND.contactEmail}`} className="text-[#27E6EC] hover:underline">
                  {BRAND.contactEmail}
                </a>
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
