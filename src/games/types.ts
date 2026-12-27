export type GameId = 'gk' | 'math' | 'english' | 'word' | 'memory' | 'logic';
export type DifficultyLevel = 'easy' | 'medium' | 'hard';
export type GameMode = 'solo' | 'multiplayer';
export type WordQuestMode = 'scramble' | 'crossword';

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  category: string;
  difficulty: DifficultyLevel;
  explanation?: string;
  date?: string;
  source?: string;
}

export interface MathQuestion {
  id: string;
  expression: string;
  operation:
    | 'Addition'
    | 'Subtraction'
    | 'Multiplication'
    | 'Division'
    | 'Missing Number'
    | 'Mixed';
  difficulty: DifficultyLevel;
  options: number[];
  answer: number;
  explanation: string;
}

export interface WordScrambleItem {
  id: string;
  word: string;
  scrambled: string;
  hint: string;
  category: string;
  difficulty: DifficultyLevel;
}

export interface CrosswordClue {
  id: string;
  number: number;
  direction: 'across' | 'down';
  row: number;
  col: number;
  answer: string;
  clue: string;
}

export interface CrosswordPuzzle {
  id: string;
  title: string;
  difficulty: DifficultyLevel;
  rows: number;
  cols: number;
  clues: CrosswordClue[];
}

export interface MemoryCardItem {
  pairId: string;
  symbol: string;
  label: string;
  color: string;
}

export interface LogicMystery {
  id: string;
  title: string;
  category:
    | 'Ownership'
    | 'Profession'
    | 'Truth & Lie'
    | 'Location'
    | 'Deduction';
  difficulty: DifficultyLevel;
  scenario: string;
  clues: string[];
  question: string;
  options: string[];
  correctIndex: number;
  hint: string;
  explanation: string;
}

export interface GameResultSummary {
  gameId: GameId;
  mode: GameMode;
  difficulty: DifficultyLevel;
  score: number;
  maxScore?: number;
  correctCount: number;
  totalCount: number;
  accuracy: number;
  durationSec: number;
  outcome: 'completed' | 'win' | 'loss' | 'draw';
  roomCode?: string;
  details?: Array<{
    prompt: string;
    userAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
    explanation?: string;
  }>;
}
