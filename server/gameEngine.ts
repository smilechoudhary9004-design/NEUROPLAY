import { GK_QUESTIONS } from '../src/games/data/gkQuestions';
import { ENGLISH_QUESTIONS } from '../src/games/data/englishQuestions';
import { generateMathRound } from '../src/games/data/mathGenerator';
import { selectScrambleRound } from '../src/games/data/wordQuestData';
import { buildMemoryDeck } from '../src/games/data/memoryData';
import { LOGIC_MYSTERIES } from '../src/games/data/logicMysteries';
import type { DifficultyLevel, GameId } from '../src/games/types';

export interface ServerMatchQuestion {
  index: number;
  id: string;
  prompt: string;
  sublabel: string;
  options: string[];
  correctAnswer: string;
  explanation?: string;
  type: 'mcq' | 'text' | 'memory';
  hint?: string;
  scrambled?: string;
  clues?: string[];
  scenario?: string;
}

export interface ServerMatchPayload {
  gameId: GameId;
  difficulty: DifficultyLevel;
  timePerQuestionSec: number;
  questions: ServerMatchQuestion[];
  memoryDeck?: ReturnType<typeof buildMemoryDeck>;
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildServerMatch(gameId: GameId, difficulty: DifficultyLevel): ServerMatchPayload {
  if (gameId === 'gk') {
    const pool = shuffle(GK_QUESTIONS.filter((q) => q.difficulty === difficulty)).slice(0, 6);
    return {
      gameId,
      difficulty,
      timePerQuestionSec: difficulty === 'easy' ? 20 : difficulty === 'medium' ? 18 : 15,
      questions: pool.map((q, index) => ({
        index,
        id: q.id,
        prompt: q.prompt,
        sublabel: q.date ? `${q.category} · ${q.date}` : q.category,
        options: q.options,
        correctAnswer: q.options[q.correctIndex],
        explanation: q.explanation,
        type: 'mcq',
      })),
    };
  }

  if (gameId === 'math') {
    const round = generateMathRound(difficulty, 6);
    return {
      gameId,
      difficulty,
      timePerQuestionSec: difficulty === 'easy' ? 18 : difficulty === 'medium' ? 16 : 20,
      questions: round.map((q, index) => ({
        index,
        id: q.id,
        prompt: q.expression,
        sublabel: q.operation,
        options: q.options.map(String),
        correctAnswer: String(q.answer),
        explanation: q.explanation,
        type: 'mcq',
      })),
    };
  }

  if (gameId === 'english') {
    const pool = shuffle(ENGLISH_QUESTIONS.filter((q) => q.difficulty === difficulty)).slice(0, 6);
    return {
      gameId,
      difficulty,
      timePerQuestionSec: difficulty === 'easy' ? 20 : difficulty === 'medium' ? 18 : 16,
      questions: pool.map((q, index) => ({
        index,
        id: q.id,
        prompt: q.prompt,
        sublabel: q.category,
        options: q.options,
        correctAnswer: q.options[q.correctIndex],
        explanation: q.explanation,
        type: 'mcq',
      })),
    };
  }

  if (gameId === 'word') {
    const round = selectScrambleRound(difficulty, 5);
    return {
      gameId,
      difficulty,
      timePerQuestionSec: difficulty === 'easy' ? 25 : difficulty === 'medium' ? 25 : 30,
      questions: round.map((item, index) => ({
        index,
        id: item.id,
        prompt: `Unscramble this ${item.word.length}-letter word`,
        sublabel: item.category,
        options: [],
        correctAnswer: item.word.toUpperCase(),
        hint: item.hint,
        scrambled: item.scrambled,
        type: 'text',
      })),
    };
  }

  if (gameId === 'logic') {
    const pool = LOGIC_MYSTERIES.filter((m) => m.difficulty === difficulty);
    return {
      gameId,
      difficulty,
      timePerQuestionSec: difficulty === 'easy' ? 45 : difficulty === 'medium' ? 50 : 60,
      questions: pool.map((m, index) => ({
        index,
        id: m.id,
        prompt: m.question,
        sublabel: `${m.category} · ${m.title}`,
        scenario: m.scenario,
        clues: m.clues,
        hint: m.hint,
        options: m.options,
        correctAnswer: m.options[m.correctIndex],
        explanation: m.explanation,
        type: 'mcq',
      })),
    };
  }

  // Memory Match multiplayer race (shared identical deck!)
  const deck = buildMemoryDeck(difficulty);
  return {
    gameId: 'memory',
    difficulty,
    timePerQuestionSec: difficulty === 'easy' ? 60 : difficulty === 'medium' ? 90 : 120,
    questions: [],
    memoryDeck: deck,
  };
}

/**
 * Strips correctAnswer and explanation before broadcasting active question to clients.
 */
export function sanitizeQuestionForClient(question: ServerMatchQuestion) {
  const { correctAnswer: _hidden, explanation: _hiddenExp, ...safe } = question;
  return safe;
}
