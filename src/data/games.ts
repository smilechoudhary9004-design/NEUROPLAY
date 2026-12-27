import type { GameId, DifficultyLevel } from '@/src/games/types';

export type GameCategory =
  | 'All'
  | 'General Knowledge'
  | 'Mathematics'
  | 'English'
  | 'Word Puzzle'
  | 'Memory'
  | 'Logical Reasoning';

export interface GameDefinition {
  id: GameId;
  slotNumber: string;
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  instructions: string[];
  category: Exclude<GameCategory, 'All'>;
  imagePath: string;
  accentHex: string;
  secondaryHex: string;
  supportsMultiplayer: boolean;
  estimatedSession: string;
  difficulties: DifficultyLevel[];
}

export const GAME_CATEGORIES: GameCategory[] = [
  'All',
  'General Knowledge',
  'Mathematics',
  'English',
  'Word Puzzle',
  'Memory',
  'Logical Reasoning',
];

export const GAMES: GameDefinition[] = [
  {
    id: 'gk',
    slotNumber: '01',
    slug: 'gk-challenge',
    title: 'GK Challenge',
    shortTitle: 'GK Challenge',
    description:
      'Indian General Knowledge quiz covering history, geography, polity, culture, science, sports, economy, and dated current affairs.',
    instructions: [
      'Choose a difficulty tier (Easy, Medium, or Hard) and optional category.',
      'Answer one question at a time before the countdown timer reaches zero.',
      'Single-player shows instant feedback; multiplayer validates scores on the server.',
    ],
    category: 'General Knowledge',
    imagePath: '/src/assets/images/game_slot_01_1798390301024.jpg',
    accentHex: '#27E6EC',
    secondaryHex: '#9B5CF6',
    supportsMultiplayer: true,
    estimatedSession: '3–6 min',
    difficulties: ['easy', 'medium', 'hard'],
  },
  {
    id: 'math',
    slotNumber: '02',
    slug: 'math-mania',
    title: 'Math Mania',
    shortTitle: 'Math Mania',
    description:
      'Fast-paced arithmetic challenge spanning addition, subtraction, multiplication, division, missing numbers, and mixed operations.',
    instructions: [
      'Solve each calculation before the countdown expires.',
      'Earn accuracy points plus speed bonuses for fast answers.',
      'Every answer is generated and verified mathematically.',
    ],
    category: 'Mathematics',
    imagePath: '/src/assets/images/game_slot_02_1798390301790.jpg',
    accentHex: '#18A387',
    secondaryHex: '#27E6EC',
    supportsMultiplayer: true,
    estimatedSession: '3–5 min',
    difficulties: ['easy', 'medium', 'hard'],
  },
  {
    id: 'english',
    slotNumber: '03',
    slug: 'english-arena',
    title: 'English Arena',
    shortTitle: 'English Arena',
    description:
      'Master grammar, vocabulary, synonyms, antonyms, correct spelling, fill-in-the-blanks, and sentence correction with full explanations.',
    instructions: [
      'Select the grammatically or semantically accurate choice.',
      'Beat the timer to earn higher round scores.',
      'Review detailed explanations on the result screen after finishing.',
    ],
    category: 'English',
    imagePath: '/src/assets/images/game_slot_03_1798390301890.jpg',
    accentHex: '#5AA5CD',
    secondaryHex: '#1E536E',
    supportsMultiplayer: true,
    estimatedSession: '3–6 min',
    difficulties: ['easy', 'medium', 'hard'],
  },
  {
    id: 'word',
    slotNumber: '04',
    slug: 'word-quest',
    title: 'Word Quest',
    shortTitle: 'Word Quest',
    description:
      'Dual-mode word puzzle featuring timed Word Scramble challenges and interactive intersecting Crossword grids.',
    instructions: [
      'Choose Word Scramble to unshuffle letters with optional hints.',
      'Choose Crossword Puzzle to click cells, highlight active words, and solve across/down clues.',
      'All modes support Easy, Medium, and Hard difficulty.',
    ],
    category: 'Word Puzzle',
    imagePath: '/src/assets/images/game_slot_04_1798390302849.jpg',
    accentHex: '#9B5CF6',
    secondaryHex: '#6F71A1',
    supportsMultiplayer: true,
    estimatedSession: '4–8 min',
    difficulties: ['easy', 'medium', 'hard'],
  },
  {
    id: 'memory',
    slotNumber: '05',
    slug: 'memory-match',
    title: 'Memory Match',
    shortTitle: 'Memory Match',
    description:
      'Neon card-flipping memory challenge with Easy (4 pairs), Medium (8 pairs), and Hard (12 pairs) concentration grids.',
    instructions: [
      'Flip two hidden cards at a time to locate matching geometric pairs.',
      'Matched pairs stay revealed; mismatched cards flip back after a brief glance.',
      'Minimize moves and completion time to reach the top score.',
    ],
    category: 'Memory',
    imagePath: '/src/assets/images/game_slot_05_1798390302784.jpg',
    accentHex: '#18A387',
    secondaryHex: '#27E6EC',
    supportsMultiplayer: true,
    estimatedSession: '2–5 min',
    difficulties: ['easy', 'medium', 'hard'],
  },
  {
    id: 'logic',
    slotNumber: '06',
    slug: 'logic-detective',
    title: 'Logic Detective',
    shortTitle: 'Logic Detective',
    description:
      'Interactive mystery deduction puzzles covering ownership, professions, truth-and-lie paradoxes, and spatial clues.',
    instructions: [
      'Read the scenario and every clue carefully before deciding.',
      'Reveal optional hints if you get stuck (hints reduce bonus points).',
      'Review the full logical proof after submitting your answer.',
    ],
    category: 'Logical Reasoning',
    imagePath: '/src/assets/images/game_slot_06_1798390303648.jpg',
    accentHex: '#9B5CF6',
    secondaryHex: '#27E6EC',
    supportsMultiplayer: true,
    estimatedSession: '4–8 min',
    difficulties: ['easy', 'medium', 'hard'],
  },
];

export function getGameById(id: GameId): GameDefinition {
  return GAMES.find((game) => game.id === id) ?? GAMES[0];
}

export function getGameBySlug(slug: string): GameDefinition | undefined {
  return GAMES.find((game) => game.slug === slug || game.id === slug);
}

// Keep alias exports for any legacy landing imports during migration
export const GAME_SLOTS = GAMES;
export type GameSlot = GameDefinition;
