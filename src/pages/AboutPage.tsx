import { ArrowRight, Brain, Compass, Eye, Layers, Sparkles } from 'lucide-react';
import { BRAND } from '@/src/config/brand';
import { Link } from '@/src/components/Router';

const EXPECTATIONS = [
  {
    index: '01',
    title: 'Six Playable Brain Games',
    description:
      'GK Challenge, Math Mania, English Arena, Word Quest (Scramble & Crossword), Memory Match, and Logic Detective—all playable solo or in multiplayer rooms.',
    icon: Layers,
    accent: '#27E6EC',
  },
  {
    index: '02',
    title: 'Real-Time Multiplayer & Rooms',
    description:
      'Create public or private rooms with 6-character invite codes, ready-up lobbies, synchronized countdowns, server-scored matches, and live leaderboards.',
    icon: Eye,
    accent: '#9B5CF6',
  },
  {
    index: '03',
    title: 'Friends, Groups & Voice Chat',
    description:
      'Build lasting study communities, manage friend lists with live presence, and talk in real time via WebRTC/LiveKit voice rooms when configured.',
    icon: Compass,
    accent: '#5AA5CD',
  },
  {
    index: '04',
    title: 'Verified Progress & Stats',
    description:
      'Track real scores, win rates, streaks, match history, and achievements stored securely in your personal profile.',
    icon: Sparkles,
    accent: '#18A387',
  },
] as const;

export function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 lg:py-20">
      {/* Intro */}
      <header className="max-w-3xl">
        <p className="text-xs font-medium tracking-wide text-[#27E6EC]">
          About {BRAND.name}
        </p>
        <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-[#F1EFFA] sm:text-5xl">
          Social Multiplayer Brain Gaming
        </h1>
        <p className="mt-5 text-base leading-relaxed text-[#C2BDD8] sm:text-lg">
          {BRAND.name} is a futuristic social multiplayer brain gaming platform developed as
          a university major project. It combines purposeful mental training with live
          competition, communities, and clean distraction-free design.
        </p>
      </header>

      {/* What is NEUROPLAY */}
      <section className="glass-panel mt-12 rounded-3xl p-7 sm:p-10">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-start">
          <div className="md:col-span-4">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#27E6EC]/35 bg-[#120C1F] text-[#27E6EC]">
              <Brain className="h-5 w-5" />
            </div>
            <h2 className="mt-4 font-display text-2xl font-bold text-[#F1EFFA]">
              What is {BRAND.name}?
            </h2>
          </div>
          <div className="space-y-4 text-sm leading-relaxed text-[#C2BDD8] sm:text-base md:col-span-8">
            <p>
              {BRAND.name} brings six interactive cognitive games together inside one
              responsive web platform: General Knowledge, Mathematics, English, Word Quest,
              Memory Match, and Logic Detective. Every game includes Easy, Medium, and Hard
              tiers along with timers, scoring, and post-match explanations.
            </p>
            <p>
              Beyond solo play, signed-in players can connect via Firebase Authentication,
              add friends, form persistent groups, spin up multiplayer rooms powered by a
              server-authoritative WebSocket engine, and enable real-time voice communication
              through LiveKit.
            </p>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="glass-panel-subtle rounded-2xl p-7 sm:p-8">
          <p className="font-mono text-xs text-[#9B5CF6]">01</p>
          <h2 className="mt-2 font-display text-2xl font-semibold text-[#F1EFFA]">
            Our Mission
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#B5B2CE] sm:text-base">
            To combine genuine entertainment with purposeful cognitive development—making
            logical thinking, memory practice, and problem-solving social and rewarding.
          </p>
        </div>

        <div className="glass-panel-subtle rounded-2xl p-7 sm:p-8">
          <p className="font-mono text-xs text-[#27E6EC]">02</p>
          <h2 className="mt-2 font-display text-2xl font-semibold text-[#F1EFFA]">
            Our Vision
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#B5B2CE] sm:text-base">
            To provide a polished, transparent learning arena where students, friends, and
            casual gamers challenge one another while tracking measurable growth over time.
          </p>
        </div>
      </section>

      {/* Why Brain Teaser Games */}
      <section className="mt-16 border-t border-[#6F71A1]/20 pt-14">
        <div className="max-w-3xl">
          <h2 className="font-display text-3xl font-bold tracking-tight text-[#F1EFFA]">
            Why Brain Teaser Games?
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-[#B5B2CE] sm:text-base">
            Passive screen time rarely asks the mind to plan ahead, verify assumptions, or
            hold details in working memory. Well-designed puzzles turn those exact skills
            into play—encouraging players to recognize patterns, test hypotheses, adapt
            strategies after mistakes, and stay attentive through structured problem-solving.
          </p>
        </div>
      </section>

      {/* What Users Can Expect */}
      <section className="mt-14">
        <h2 className="font-display text-3xl font-bold tracking-tight text-[#F1EFFA]">
          What Users Can Expect
        </h2>
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
          {EXPECTATIONS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.index}
                className="glass-panel-subtle rounded-2xl p-6 sm:p-7"
              >
                <div className="flex items-center justify-between">
                  <Icon className="h-5 w-5" style={{ color: item.accent }} />
                  <span className="font-mono text-xs tabular-nums text-[#6F71A1]">
                    {item.index}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-[#F1EFFA]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#A39FBD]">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* CTA */}
      <div className="mt-14 flex flex-wrap items-center justify-between gap-6 border-t border-[#6F71A1]/20 pt-10">
        <div>
          <p className="font-display text-xl font-semibold text-[#F1EFFA]">
            Ready to jump into a challenge?
          </p>
          <p className="mt-1 text-sm text-[#A39FBD]">
            Launch any of the six games solo or invite friends to a live room.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/games"
            className="btn-neon-primary inline-flex h-11 items-center gap-2 rounded-xl px-6 text-sm font-semibold text-[#F1EFFA]"
          >
            <span>Explore Games</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/contact"
            className="btn-neon-secondary inline-flex h-11 items-center rounded-xl px-5 text-sm font-medium text-[#F1EFFA]"
          >
            Contact Us
          </Link>
        </div>
      </div>
    </div>
  );
}
