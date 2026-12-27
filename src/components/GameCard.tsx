import { useState } from 'react';
import { ArrowRight, Boxes, Brain, Compass, Crosshair, Layers, Sparkles } from 'lucide-react';
import type { GameDefinition } from '@/src/data/games';
import { Link } from '@/src/components/Router';

const CATEGORY_ICON_MAP = {
  'General Knowledge': Boxes,
  Mathematics: Crosshair,
  English: Layers,
  'Word Puzzle': Sparkles,
  Memory: Brain,
  'Logical Reasoning': Compass,
} as const;

interface GameCardProps {
  game: GameDefinition;
}

export function GameCard({ game }: GameCardProps) {
  const [imageError, setImageError] = useState(false);
  const Icon = CATEGORY_ICON_MAP[game.category] ?? Boxes;

  return (
    <article className="game-card-surface group relative flex h-full flex-col overflow-hidden rounded-2xl">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px opacity-40 transition-opacity duration-200 group-hover:opacity-100"
        style={{
          background: `linear-gradient(90deg, transparent, ${game.accentHex}, ${game.secondaryHex}, transparent)`,
        }}
      />

      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0A0614]">
        {!imageError ? (
          <img
            src={game.imagePath}
            alt={`${game.title} — ${game.category}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImageError(true)}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <div
            className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center"
            style={{
              background: `radial-gradient(circle at 50% 45%, ${game.secondaryHex}30, transparent 70%), linear-gradient(155deg, #120C1F 0%, #06040C 100%)`,
            }}
          >
            <Icon className="h-10 w-10" style={{ color: game.accentHex }} />
            <span className="font-display text-sm font-medium text-[#D6D3E8]">
              {game.title}
            </span>
          </div>
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0D0817] via-[#0D0817]/55 to-transparent"
        />
      </div>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center gap-2 text-xs font-medium text-[#A39FBD]">
          <span className="font-mono tabular-nums text-[#27E6EC]">{game.slotNumber}</span>
          <span aria-hidden="true" className="text-[#6F71A1]">·</span>
          <span>{game.category}</span>
        </div>

        <h3 className="mt-2 font-display text-xl font-semibold tracking-tight text-[#F1EFFA]">
          {game.title}
        </h3>

        <p className="mt-2 flex-1 text-sm leading-relaxed text-[#A39FBD]">
          {game.description}
        </p>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#6F71A1]/18 pt-4">
          <span className="text-xs text-[#8E89A8] tabular-nums">
            Solo · Multiplayer
          </span>
          <Link
            to={`/games/${game.slug}`}
            className="btn-neon-secondary inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium text-[#F1EFFA] whitespace-nowrap shrink-0"
          >
            <span>Play</span>
            <ArrowRight className="h-4 w-4 text-[#27E6EC] transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
