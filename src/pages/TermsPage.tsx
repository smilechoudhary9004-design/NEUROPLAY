import { BRAND } from '@/src/config/brand';

const TERMS_SECTIONS = [
  {
    id: 'acceptance',
    number: '01',
    title: 'Acceptance of Terms',
    paragraphs: [
      `By accessing or using ${BRAND.name}, you agree to be bound by these Terms & Conditions. If you do not agree with any part of these terms, please discontinue use of the platform.`,
      'These terms apply to all visitors, registered players, group members, room hosts, and project evaluators interacting with the website.',
    ],
  },
  {
    id: 'accounts',
    number: '02',
    title: 'User Accounts',
    paragraphs: [
      `${BRAND.name} uses Firebase Authentication (Google Sign-In and Email/Password when enabled) for persistent player accounts. You are responsible for providing accurate profile information and keeping your credentials secure.`,
      'Do not impersonate other players, use offensive usernames, or share access to your account with others.',
    ],
  },
  {
    id: 'gaming-rules',
    number: '03',
    title: 'Gaming Rules',
    paragraphs: [
      'Players must compete fairly across all six games (GK Challenge, Math Mania, English Arena, Word Quest, Memory Match, and Logic Detective).',
      'Multiplayer matches use server-authoritative timers and scoring. Any attempt to tamper with score submissions, exploit bugs, or automate answers is prohibited.',
    ],
  },
  {
    id: 'multiplayer-conduct',
    number: '04',
    title: 'Multiplayer Conduct',
    paragraphs: [
      'Treat fellow players with respect inside friends lists, groups, and match rooms. Harassment, hate speech, threats, repeated spamming of invites, or intentionally disrupting lobbies is not permitted.',
      'Room hosts and group administrators may remove members who disrupt gameplay or violate community norms.',
    ],
  },
  {
    id: 'voice-chat-rules',
    number: '05',
    title: 'Voice Chat Rules',
    paragraphs: [
      'When LiveKit voice chat is configured on the server, audio channels are provided solely for friendly game coordination and community conversation.',
      'Do not broadcast abusive language, excessive background noise, unauthorized recordings, or private information of others. Mute your microphone when not speaking and respect others’ privacy.',
    ],
  },
  {
    id: 'prohibited',
    number: '06',
    title: 'Prohibited Activities',
    paragraphs: [
      'You may not attempt unauthorized access to other users’ private data, probe or overwhelm the WebSocket or API endpoints, inject malicious scripts, scrape player profiles, or use the platform for any unlawful purpose.',
    ],
  },
  {
    id: 'ip',
    number: '07',
    title: 'Intellectual Property',
    paragraphs: [
      `The ${BRAND.name} name, interface designs, copy, graphics, game modules, and source code presented on this platform are owned by the project creator or used with appropriate permission.`,
      'You may evaluate the platform for personal or academic review, but you may not republish or redistribute its assets as your own without permission.',
    ],
  },
  {
    id: 'liability',
    number: '08',
    title: 'Limitation of Liability',
    paragraphs: [
      `${BRAND.name} is offered on an "as is" and "as available" basis without warranties of uninterrupted uptime, error-free software, or specific cognitive outcomes.`,
      'To the fullest extent permitted by law, the project creator is not liable for direct or indirect damages arising from your use of, or inability to use, this platform.',
    ],
  },
  {
    id: 'changes',
    number: '09',
    title: 'Changes to Terms',
    paragraphs: [
      'These Terms & Conditions may be updated as features, rules, or third-party integrations evolve. Continued use of the platform after updates are posted indicates your acceptance of the revised terms.',
    ],
  },
  {
    id: 'contact',
    number: '10',
    title: 'Contact Information',
    paragraphs: [
      `If you have questions about these Terms & Conditions, please contact us at ${BRAND.contactEmail}.`,
    ],
  },
] as const;

export function TermsPage() {
  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 lg:py-20">
      <header className="max-w-3xl border-b border-[#6F71A1]/20 pb-8">
        <p className="text-xs font-medium tracking-wide text-[#27E6EC]">
          Legal Documentation
        </p>
        <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-[#F1EFFA] sm:text-5xl">
          Terms & Conditions
        </h1>
        <p className="mt-4 text-sm text-[#A39FBD]">
          Effective for the current {BRAND.name} platform release. Last updated December 2026.
        </p>
      </header>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Sticky table of contents */}
        <aside className="lg:col-span-4">
          <nav
            aria-label="Terms sections"
            className="glass-panel-subtle rounded-2xl p-5 lg:sticky lg:top-24"
          >
            <p className="text-xs font-semibold text-[#F1EFFA]">Contents</p>
            <ul className="mt-3 space-y-1 text-sm">
              {TERMS_SECTIONS.map((section) => (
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

        {/* Readable prose column */}
        <article className="space-y-10 lg:col-span-8">
          {TERMS_SECTIONS.map((section) => (
            <section
              key={section.id}
              id={section.id}
              className="scroll-mt-24 border-b border-[#6F71A1]/15 pb-8 last:border-b-0"
            >
              <p className="font-mono text-xs tabular-nums text-[#5AA5CD]">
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
