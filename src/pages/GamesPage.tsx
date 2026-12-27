import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { GAME_CATEGORIES, GAMES, type GameCategory } from '@/src/data/games';
import { GameCard } from '@/src/components/GameCard';

export function GamesPage() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<GameCategory>('All');

  const filteredGames = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return GAMES.filter((game) => {
      if (category !== 'All' && game.category !== category) return false;
      if (normalizedQuery) {
        const haystack = `${game.title} ${game.description} ${game.category}`.toLowerCase();
        return haystack.includes(normalizedQuery);
      }
      return true;
    });
  }, [query, category]);

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:py-14">
      <div className="max-w-3xl">
        <p className="text-xs font-medium tracking-wide text-[#27E6EC]">
          Six Playable Brain Games
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#F1EFFA] sm:text-5xl">
          Enter the Challenge
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#B5B2CE] sm:text-base">
          Play any game solo across Easy, Medium, and Hard difficulty, or launch a live
          multiplayer room to compete with friends in real time.
        </p>
      </div>

      <div className="mt-8 flex flex-col gap-4 border-b border-[#6F71A1]/20 pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8E89A8]"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search games or categories..."
            aria-label="Search games"
            className="h-11 w-full rounded-xl border border-[#6F71A1]/28 bg-[#120C1F]/80 pr-10 pl-10 text-sm text-[#F1EFFA] placeholder:text-[#7D7896] focus:border-[#27E6EC]/70 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-[#8E89A8] hover:text-[#F1EFFA]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div role="tablist" aria-label="Category filter" className="flex flex-wrap items-center gap-1.5">
          {GAME_CATEGORIES.map((item) => {
            const active = category === item;
            return (
              <button
                key={item}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setCategory(item)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'border-[#27E6EC]/60 bg-[#1A334A]/60 text-[#F1EFFA]'
                    : 'border-[#6F71A1]/20 bg-transparent text-[#A39FBD] hover:border-[#9B5CF6]/45 hover:text-[#F1EFFA]'
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>
      </div>

      {filteredGames.length > 0 ? (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredGames.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      ) : (
        <div className="glass-panel-subtle mt-10 flex flex-col items-center justify-center rounded-2xl px-6 py-16 text-center">
          <p className="font-display text-xl font-semibold text-[#F1EFFA]">
            No matching games found
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('All');
            }}
            className="btn-neon-secondary mt-5 rounded-lg px-5 py-2.5 text-sm font-medium text-[#F1EFFA]"
          >
            Reset filters
          </button>
        </div>
      )}
    </div>
  );
}
