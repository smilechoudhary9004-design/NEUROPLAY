import { BRAND } from '@/src/config/brand';

const PRIVACY_SECTIONS = [
  {
    id: 'collect',
    number: '01',
    title: 'Information We Collect',
    paragraphs: [
      `${BRAND.name} uses Firebase Authentication and Cloud Firestore to support registered accounts, social features, and gameplay stats. Guests can browse public pages and play solo games without signing in.`,
      'When you create an account, we store your email address (private user record), display name, unique username, optional bio, chosen geometric avatar preset, online status, friendships, group memberships, game statistics, match history, and notifications.',
    ],
  },
  {
    id: 'firestore',
    number: '02',
    title: 'Data Storage & Firestore Collections',
    paragraphs: [
      'Account and social records are stored in Cloud Firestore collections including users (private email and account settings), publicProfiles (display name, username, bio, avatar, online status), friendRequests, friendships, groups, groupInvitations, gameStats, matchHistory, and notifications.',
      'Firestore security rules restrict private email records to their owner and enforce participant-based access controls on friend requests, friendships, groups, and notifications.',
    ],
  },
  {
    id: 'realtime',
    number: '03',
    title: 'Real-Time Multiplayer Data',
    paragraphs: [
      'Live presence, public/private room lobbies, active countdowns, and multiplayer match leaderboards are coordinated in memory over a WebSocket connection (/ws) on the platform server.',
      'Temporary room states and live round answers live in server memory while a room is active and are cleared when rooms empty or the server restarts. Completed match summaries are saved to Firestore when players are signed in.',
    ],
  },
  {
    id: 'voice',
    number: '04',
    title: 'Voice Chat (LiveKit / WebRTC)',
    paragraphs: [
      'Voice chat channels inside Groups and Rooms use LiveKit over WebRTC only when LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET are configured on the server. When those variables are not configured, voice chat remains disabled and no audio is transmitted.',
      `${BRAND.name} does not record, store, or archive voice chat audio on its own servers. When LiveKit is configured, live audio streams are processed through the configured LiveKit instance under that deployment's privacy policies.`,
    ],
  },
  {
    id: 'use',
    number: '05',
    title: 'How We Use Information',
    paragraphs: [
      'Collected data is used exclusively to authenticate your account, show your player profile to friends and opponents, manage group and room memberships, calculate stats and achievements, and deliver in-app notifications.',
      'We do not sell personal data or use your gameplay records for third-party advertising.',
    ],
  },
  {
    id: 'security',
    number: '06',
    title: 'Account Security',
    paragraphs: [
      'Authentication tokens and password handling are managed directly by Firebase Authentication; NEUROPLAY never stores plaintext passwords in Firestore or its server code.',
      'Remember to sign out on shared computers and keep your account credentials confidential.',
    ],
  },
  {
    id: 'cookies',
    number: '07',
    title: 'Browser Storage & Fonts',
    paragraphs: [
      'Firebase Authentication uses browser persistence (local or session storage depending on your "Remember me" choice) to keep you signed in across reloads. Navigation uses client-side URL hash routing.',
      'This site loads display and body typefaces from Google Fonts. We do not embed advertising trackers or third-party behavioral analytics scripts.',
    ],
  },
  {
    id: 'rights',
    number: '08',
    title: 'User Controls & Inquiries',
    paragraphs: [
      'You can edit your display name, username, bio, and avatar directly on your Profile page, remove friends, leave groups, and delete individual notifications inside the app.',
      `For account removal or privacy inquiries, please contact ${BRAND.contactEmail}.`,
    ],
  },
  {
    id: 'updates',
    number: '09',
    title: 'Policy Updates',
    paragraphs: [
      'This Privacy Policy may be updated as features or infrastructure change. Please review this page periodically for accurate disclosures of how platform data is handled.',
    ],
  },
  {
    id: 'contact',
    number: '10',
    title: 'Contact Information',
    paragraphs: [
      `For questions or concerns regarding privacy on ${BRAND.name}, please email ${BRAND.contactEmail}.`,
    ],
  },
] as const;

export function PrivacyPage() {
  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 lg:py-20">
      <header className="max-w-3xl border-b border-[#6F71A1]/20 pb-8">
        <p className="text-xs font-medium tracking-wide text-[#18A387]">
          Privacy & Transparency
        </p>
        <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-[#F1EFFA] sm:text-5xl">
          Privacy Policy
        </h1>
        <p className="mt-4 text-sm text-[#A39FBD]">
          Honest disclosure of how {BRAND.name} handles data in its current release. Last
          updated December 2026.
        </p>
      </header>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <aside className="lg:col-span-4">
          <nav
            aria-label="Privacy policy sections"
            className="glass-panel-subtle rounded-2xl p-5 lg:sticky lg:top-24"
          >
            <p className="text-xs font-semibold text-[#F1EFFA]">Contents</p>
            <ul className="mt-3 space-y-1 text-sm">
              {PRIVACY_SECTIONS.map((section) => (
                <li key={section.id}>
                  <button
                    type="button"
                    onClick={() => scrollToSection(section.id)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[#A39FBD] transition-colors hover:bg-[#19112B] hover:text-[#27E6EC]"
                  >
                    <span className="font-mono text-xs tabular-nums text-[#6F71A1]">
                      {section.number}
                    </span>
                    <span className="truncate">{section.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <article className="space-y-10 lg:col-span-8">
          {PRIVACY_SECTIONS.map((section) => (
            <section
              key={section.id}
              id={section.id}
              className="scroll-mt-24 border-b border-[#6F71A1]/15 pb-8 last:border-b-0"
            >
              <p className="font-mono text-xs tabular-nums text-[#18A387]">
                {section.number}
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-semibold text-[#F1EFFA]">
                {section.title}
              </h2>
              <div className="mt-3 max-w-[68ch] space-y-3 text-sm leading-[1.7] text-[#C2BDD8] sm:text-base">
                {section.paragraphs.map((text, index) => (
                  <p key={index}>
                    {text.includes(BRAND.contactEmail) ? (
                      <>
                        {text.split(BRAND.contactEmail)[0]}
                        <a
                          href={`mailto:${BRAND.contactEmail}`}
                          className="text-[#27E6EC] underline-offset-4 hover:underline"
                        >
                          {BRAND.contactEmail}
                        </a>
                        {text.split(BRAND.contactEmail)[1]}
                      </>
                    ) : (
                      text
                    )}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </article>
      </div>
    </div>
  );
}
