import { useState } from 'react';
import {
  ArrowRight,
  Brain,
  ChevronRight,
  Gamepad2,
  Lightbulb,
  Target,
} from 'lucide-react';
import { GAME_CATEGORIES, GAME_SLOTS, type GameCategory } from '@/src/data/games';
import { BRAND } from '@/src/config/brand';
import { NeuralCanvas } from '@/src/components/NeuralCanvas';
import { GameCard } from '@/src/components/GameCard';
import { Link } from '@/src/components/Router';

const WHY_CHOOSE_FEATURES = [
  {
    index: '01',
    title: 'Improve Logical Thinking',
    description:
      'Practice breaking complex problems into clear, testable steps through structured puzzles and deduction challenges.',
    icon: Lightbulb,
    accent: '#27E6EC',
  },
  {
    index: '02',
    title: 'Boost Memory & Focus',
    description:
      'Train visual recall, working memory, and sustained concentration with distraction-free challenge layouts.',
    icon: Brain,
    accent: '#9B5CF6',
  },
  {
    index: '03',
    title: 'Challenge Your Intelligence',
    description:
      'Explore progressive difficulty tiers designed to stretch pattern recognition, spatial reasoning, and strategic planning.',
    icon: Target,
    accent: '#5AA5CD',
  },
  {
    index: '04',
    title: 'Learn While Having Fun',
    description:
      'Turn daily mental exercise into an engaging experience wrapped in responsive, atmospheric game design.',
    icon: Gamepad2,
    accent: '#18A387',
  },
] as const;

export function HomePage() {
  const [activeCategory, setActiveCategory] = useState<GameCategory>('All');

  const visibleGames =
    activeCategory === 'All'
      ? GAME_SLOTS
      : GAME_SLOTS.filter((game) => game.category === activeCategory);

  return (
    <div className="relative">
      {/* A. HERO SECTION */}
      <section className="relative flex min-h-[calc(100svh-4rem)] w-full items-center overflow-hidden border-b border-[#6F71A1]/18">
        {/* Background geometric grid & volumetric light pools */}
        <div
          aria-hidden="true"
          className="geo-grid-pattern pointer-events-none absolute inset-0 opacity-45"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 38%, rgba(124, 58, 237, 0.28) 0%, rgba(18, 12, 31, 0.08) 42%, transparent 72%), radial-gradient(circle at 80% 62%, rgba(39, 230, 236, 0.14) 0%, transparent 45%), radial-gradient(circle at 18% 72%, rgba(30, 83, 110, 0.22) 0%, transparent 50%)',
          }}
        />
        <NeuralCanvas />

        {/* Subtle bottom fade into next section */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#06040C] to-transparent"
        />

        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col items-center px-5 py-20 text-center sm:px-8 lg:py-28">
          <p className="animate-soft-rise text-sm font-medium tracking-wide text-[#27E6EC]">
            {BRAND.tagline}
          </p>

          <h1
            className="animate-soft-rise mt-5 max-w-4xl font-display font-bold leading-[1.05] tracking-[-0.02em] text-[#F1EFFA]"
            style={{ fontSize: 'clamp(2.5rem, 5.6vw, 4.75rem)', animationDelay: '60ms' }}
          >
            Think Smarter.{' '}
            <span className="bg-gradient-to-r from-[#9B5CF6] via-[#5AA5CD] to-[#27E6EC] bg-clip-text text-transparent">
              Play Together.
            </span>
          </h1>

          <p
            className="animate-soft-rise mt-6 max-w-2xl text-base leading-relaxed text-[#C2BDD8] sm:text-lg"
            style={{ animationDelay: '120ms' }}
          >
            Six live brain-training games with real-time multiplayer rooms, friends,
            communities, performance tracking, and voice chat.
          </p>

          <div
            className="animate-soft-rise mt-10 flex flex-wrap items-center justify-center gap-4"
            style={{ animationDelay: '180ms' }}
          >
            <Link
              to="/games"
              className="btn-neon-primary inline-flex h-12 items-center gap-2 rounded-xl px-7 text-sm font-semibold text-[#F1EFFA] whitespace-nowrap shrink-0"
            >
              <span>Explore Games</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/signup"
              className="btn-neon-secondary inline-flex h-12 items-center gap-2 rounded-xl px-7 text-sm font-semibold text-[#F1EFFA] whitespace-nowrap shrink-0"
            >
              <span>Create Account</span>
              <ChevronRight className="h-4 w-4 text-[#27E6EC]" />
            </Link>
          </div>

          {/* Quiet horizontal discipline overview strip */}
          <dl
            className="animate-soft-rise mt-16 grid w-full max-w-3xl grid-cols-3 divide-x divide-[#6F71A1]/22 border-t border-[#6F71A1]/22 pt-7"
            style={{ animationDelay: '240ms' }}
          >
            <div className="px-3">
              <dt className="text-xs text-[#9C97B5]">Playable Games</dt>
              <dd className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#F1EFFA]">
                06
              </dd>
            </div>
            <div className="px-3">
              <dt className="text-xs text-[#9C97B5]">Play Modes</dt>
              <dd className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#27E6EC]">
                Solo + Live
              </dd>
            </div>
            <div className="px-3">
              <dt className="text-xs text-[#9C97B5]">Difficulty Tiers</dt>
              <dd className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#F1EFFA]">
                03
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* B. FEATURED GAMES SECTION */}
      <section id="featured-games" className="relative mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#5AA5CD]">
              Live Brain Arena
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#F1EFFA] sm:text-4xl">
              Enter the Challenge
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#A39FBD] sm:text-base">
              Pick any of six playable brain games to train solo right away or launch a
              private room to compete live with friends.
            </p>
          </div>

          <Link
            to="/games"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#27E6EC] transition-colors hover:text-[#F1EFFA] whitespace-nowrap shrink-0"
          >
            <span>View all games</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Interactive segmented filter bar */}
        <div
          role="tablist"
          aria-label="Filter game slots by category"
          className="mt-9 flex flex-wrap items-center gap-1.5 rounded-xl border border-[#6F71A1]/22 bg-[#120C1F]/65 p-1.5 w-fit"
        >
          {GAME_CATEGORIES.map((category) => {
            const active = activeCategory === category;
            return (
              <button
                key={category}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveCategory(category)}
                className={`rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-all duration-150 ${
                  active
                    ? 'bg-gradient-to-r from-[#7C3AED]/85 to-[#1E536E]/90 text-[#F1EFFA] shadow-[0_0_16px_rgba(124,58,237,0.3)]'
                    : 'text-[#A39FBD] hover:bg-[#19112B] hover:text-[#F1EFFA]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* 6 Game Placeholder Cards Grid */}
        <div className="mt-9 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visibleGames.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      </section>

      {/* C. WHY CHOOSE US SECTION */}
      <section className="relative border-y border-[#6F71A1]/18 bg-[#0B0714]/65">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-[#18A387]">
              Designed for Cognitive Growth
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#F1EFFA] sm:text-4xl">
              Why Choose {BRAND.name}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#A39FBD] sm:text-base">
              Built to balance focused mental training with a sleek, distraction-free gaming
              environment across every screen size.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_CHOOSE_FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.index}
                  className="glass-panel-subtle flex h-full flex-col rounded-2xl p-6 transition-colors duration-200 hover:border-[#9B5CF6]/45"
                >
                  <div className="flex items-center justify-between">
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#6F71A1]/25 bg-[#120C1F]"
                      style={{ color: feature.accent }}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-xs tabular-nums text-[#6F71A1]">
                      {feature.index}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-lg font-semibold leading-snug text-[#F1EFFA]">
                    {feature.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#A39FBD]">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* D. CALL TO ACTION SECTION */}
      <section className="relative mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
        <div
          className="glass-panel relative overflow-hidden rounded-3xl px-6 py-16 text-center sm:px-12 lg:py-20"
          style={{
            boxShadow: '0 24px 70px -28px rgba(124, 58, 237, 0.5)',
          }}
        >
          {/* Ambient glow inside CTA */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[36rem] -translate-x-1/2 rounded-full opacity-45 blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(155, 92, 246, 0.55) 0%, rgba(39, 230, 236, 0.25) 55%, transparent 75%)',
            }}
          />

          <div className="relative z-10 mx-auto max-w-2xl">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#F1EFFA] sm:text-5xl">
              Ready to Test Your Brain?
            </h2>
            <p className="mt-4 text-base text-[#C2BDD8] sm:text-lg">
              Your next mental challenge is waiting.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              <Link
                to="/games"
                className="btn-neon-primary inline-flex h-12 items-center gap-2 rounded-xl px-8 text-sm font-semibold text-[#F1EFFA] whitespace-nowrap shrink-0"
              >
                <span>Start Playing</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/about"
                className="inline-flex h-12 items-center px-4 text-sm font-medium text-[#C8C4DE] transition-colors hover:text-[#27E6EC] whitespace-nowrap shrink-0"
              >
                Learn about the platform
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
