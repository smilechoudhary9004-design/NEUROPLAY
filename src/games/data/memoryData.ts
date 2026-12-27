import type { DifficultyLevel, MemoryCardItem } from '../types';

export const MEMORY_SYMBOLS: MemoryCardItem[] = [
  { pairId: 'prism', symbol: '◆', label: 'Prism', color: '#9B5CF6' },
  { pairId: 'orbit', symbol: '◎', label: 'Orbit', color: '#27E6EC' },
  { pairId: 'hex', symbol: '⬡', label: 'Hexagon', color: '#18A387' },
  { pairId: 'star', symbol: '✦', label: 'Nova', color: '#5AA5CD' },
  { pairId: 'pulse', symbol: '◈', label: 'Pulse', color: '#A78BFA' },
  { pairId: 'delta', symbol: '△', label: 'Delta', color: '#2DD4BF' },
  { pairId: 'ring', symbol: '○', label: 'Halo', color: '#60A5FA' },
  { pairId: 'cross', symbol: '✚', label: 'Vector', color: '#34D399' },
  { pairId: 'diamond', symbol: '◇', label: 'Shard', color: '#C084FC' },
  { pairId: 'spark', symbol: '✧', label: 'Spark', color: '#22D3EE' },
  { pairId: 'core', symbol: '⬢', label: 'Core', color: '#818CF8' },
  { pairId: 'gate', symbol: '⊞', label: 'Matrix', color: '#38BDF8' },
];

export interface ShuffledMemoryCard extends MemoryCardItem {
  instanceId: string;
}

export function getPairCount(difficulty: DifficultyLevel): number {
  if (difficulty === 'easy') return 4;
  if (difficulty === 'medium') return 8;
  return 12;
}

export function buildMemoryDeck(difficulty: DifficultyLevel): ShuffledMemoryCard[] {
  const pairs = getPairCount(difficulty);
  const selected = MEMORY_SYMBOLS.slice(0, pairs);
  const deck: ShuffledMemoryCard[] = [];
  selected.forEach((item) => {
    deck.push({ ...item, instanceId: `${item.pairId}-a` });
    deck.push({ ...item, instanceId: `${item.pairId}-b` });
  });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
