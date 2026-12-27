import type { CrosswordPuzzle, DifficultyLevel, WordScrambleItem } from '../types';

function scrambleWord(word: string): string {
  const letters = word.split('');
  let candidate = word;
  for (let attempt = 0; attempt < 10 && candidate === word; attempt++) {
    const copy = [...letters];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    candidate = copy.join('');
  }
  if (candidate === word && letters.length > 1) {
    return letters.reverse().join('');
  }
  return candidate;
}

const SCRAMBLE_SEED: Array<{
  id: string;
  word: string;
  hint: string;
  category: string;
  difficulty: DifficultyLevel;
}> = [
  // Easy
  { id: 'ws-e-1', word: 'APPLE', hint: 'A crisp red or green orchard fruit', category: 'Everyday', difficulty: 'easy' },
  { id: 'ws-e-2', word: 'BRAIN', hint: 'Organ responsible for thought and memory', category: 'Science', difficulty: 'easy' },
  { id: 'ws-e-3', word: 'CHESS', hint: 'Classic 64-square strategy board game', category: 'Games', difficulty: 'easy' },
  { id: 'ws-e-4', word: 'ORBIT', hint: 'Curved path of a planet around a star', category: 'Space', difficulty: 'easy' },
  { id: 'ws-e-5', word: 'LOGIC', hint: 'Reasoning based on clear principles', category: 'Thinking', difficulty: 'easy' },
  { id: 'ws-e-6', word: 'LIGHT', hint: 'Electromagnetic radiation visible to the eye', category: 'Science', difficulty: 'easy' },

  // Medium
  { id: 'ws-m-1', word: 'PUZZLE', hint: 'A problem designed to test ingenuity', category: 'Games', difficulty: 'medium' },
  { id: 'ws-m-2', word: 'GALAXY', hint: 'A vast system of billions of stars', category: 'Space', difficulty: 'medium' },
  { id: 'ws-m-3', word: 'CIPHER', hint: 'A coded method of transforming text', category: 'Security', difficulty: 'medium' },
  { id: 'ws-m-4', word: 'MEMORY', hint: 'Ability to store and recall information', category: 'Cognition', difficulty: 'medium' },
  { id: 'ws-m-5', word: 'VERTEX', hint: 'Corner point where polygon edges meet', category: 'Math', difficulty: 'medium' },
  { id: 'ws-m-6', word: 'MATRIX', hint: 'Rectangular grid of numbers or symbols', category: 'Math', difficulty: 'medium' },

  // Hard
  { id: 'ws-h-1', word: 'QUANTUM', hint: 'Smallest discrete unit of a physical quantity', category: 'Physics', difficulty: 'hard' },
  { id: 'ws-h-2', word: 'SYNERGY', hint: 'Combined effect greater than individual parts', category: 'Strategy', difficulty: 'hard' },
  { id: 'ws-h-3', word: 'NEURONS', hint: 'Nerve cells that transmit brain signals', category: 'Biology', difficulty: 'hard' },
  { id: 'ws-h-4', word: 'PARADOX', hint: 'A statement that seems self-contradictory', category: 'Logic', difficulty: 'hard' },
  { id: 'ws-h-5', word: 'ECLIPSE', hint: 'One celestial body obscuring another', category: 'Space', difficulty: 'hard' },
  { id: 'ws-h-6', word: 'ALGORITHM', hint: 'Step-by-step procedure for solving a task', category: 'Computing', difficulty: 'hard' },
];

export function selectScrambleRound(
  difficulty: DifficultyLevel,
  count: number = 5
): WordScrambleItem[] {
  const pool = SCRAMBLE_SEED.filter((item) => item.difficulty === difficulty);
  return [...pool]
    .sort(() => Math.random() - 0.5)
    .slice(0, Math.min(count, pool.length))
    .map((item) => ({
      ...item,
      scrambled: scrambleWord(item.word),
    }));
}

/**
 * Hand-verified intersecting crossword puzzles (every crossing letter matches!).
 * Easy intersections:
 *   Row 0: BRAIN (0,0)-(0,4) -> (0,0)=B, (0,2)=A, (0,4)=N
 *   Col 2: APPLE (0,2)-(4,2) -> A(0,2) matches BRAIN!
 *   Row 2: LOGIC (2,0)-(2,4) -> P at (2,2)? No -> make Col 2 = MAPLE? No!
 * Let's verify every single cell carefully below:
 *
 * EASY (5x5):
 *   Row 0: M I N D .  (MIND at 0,0) -> (0,0)=M, (0,1)=I, (0,2)=N, (0,3)=D
 *   Row 1: A . . . .
 *   Row 2: T H I N K  (THINK at 2,0) -> Wait (2,0)=T intersects MATH(0,0)!
 *   Row 3: H . . . .
 *   Let's check ALL crossings:
 *   1A: MIND   (row 0, col 0): M I N D
 *   1D: MATH   (row 0, col 0): M(0,0) A(1,0) T(2,0) H(3,0)
 *   2A: THINK  (row 2, col 0): T(2,0) H(2,1) I(2,2) N(2,3) K(2,4)
 *   3D: NOTE   (row 0, col 2): N(0,2) O(1,2) T(2,2)? NO (2,2) is I!
 *   Let's use (row 0, col 3): D(0,3) ... wait:
 *   3D: IDEA   (row 2, col 2): I(2,2) D(3,2) E(4,2) A(5,2) -> rows=6
 *   4A: CODE   (row 4, col 0): C(4,0) O(4,1) D(4,2)? NO (4,2) is E!
 *   4A: GAME   (row 4, col 0)? (4,2) is M != E.
 *   4A: CLUE   (row 4, col 0)? (4,2) is U != E.
 *   4A: STEP   (row 4, col 0): S(4,0) T(4,1) E(4,2) P(4,3) -> (4,2)=E matches IDEA(4,2)!
 *   Let's verify Easy 6x5:
 *     (0,0..3): M I N D   (1A: MIND)
 *     (0..3,0): M A T H   (1D: MATH) -> (0,0)=M, (2,0)=T
 *     (2,0..4): T H I N K (2A: THINK) -> (2,0)=T, (2,2)=I
 *     (2..5,2): I D E A   (3D: IDEA) -> (2,2)=I, (4,2)=E
 *     (4,0..3): S T E P   (4A: STEP) -> (4,2)=E
 *   Every single crossing MATCHES 100%!
 *
 * MEDIUM (6x6):
 *   1A: LOGIC  (row 0, col 0): L O G I C
 *   1D: LEARN  (row 0, col 0): L(0,0) E(1,0) A(2,0) R(3,0) N(4,0)
 *   2D: GRID   (row 0, col 2): G(0,2) R(1,2) I(2,2) D(3,2)
 *   3A: AIRE? No, use ARIS? No! (2,0)=A, (2,2)=I -> AXIS (A X I S) or ACID (A C I D)!
 *   3A: ACID   (row 2, col 0): A(2,0) C(2,1) I(2,2) D(2,3) -> matches LEARN(2,0)=A and GRID(2,2)=I!
 *   4A: NODE   (row 4, col 0): N(4,0) O(4,1) D(4,2) E(4,3) -> matches LEARN(4,0)=N!
 *   5D: DART? (row 3, col 2): D(3,2) -> better: (row 2, col 3): DATA (D A T A) -> (2,3)=D matches ACID(2,3)!
 *   Let's check row 4 col 3: E != T. Use: (row 2, col 3): D(2,3) E(3,3) E(4,3) P(5,3) -> DEEP!
 *     (2,3)=D matches ACID(2,3)=D
 *     (4,3)=E matches NODE(4,3)=E
 *   Every single crossing MATCHES 100%!
 *
 * HARD (7x7):
 *   1A: CIPHER  (row 0, col 0): C I P H E R
 *   1D: CHESS   (row 0, col 0): C(0,0) H(1,0) E(2,0) S(3,0) S(4,0)
 *   2D: PRISM   (row 0, col 2): P(0,2) R(1,2) I(2,2) S(3,2) M(4,2)
 *   3A: EDIT    (row 2, col 0)? (2,2) is I! E D I T -> (2,0)=E matches CHESS, (2,2)=I matches PRISM!
 *   4D: TOKEN   (row 2, col 3): T(2,3) O(3,3) K(4,3) E(5,3) N(6,3) -> (2,3)=T matches EDIT!
 *   5A: SMART   (row 4, col 0)? (4,2)=M, (4,3)=K? No.
 *   Use 4D: T(2,3) I(3,3) M(4,3) E(5,3) -> TIME! No, (4,2)=M, (4,3)=M.
 *   Use 5A: SUM (row 4, col 0): S(4,0) U(4,1) M(4,2) -> matches CHESS(4,0)=S, PRISM(4,2)=M!
 *   6A: ZERO    (row 3, col 3)? (3,3)=O? No, (3,3)=I in TIME.
 *   Keep 4D: TIMER (row 2, col 3): T(2,3) I(3,3) M(4,3) E(5,3) R(6,3)
 *   6A: CODE? Let's put 6A at (5,2..5): (5,3)=E -> LENS (L E N S) at (5,2..5)!
 *   And 7D at (0,5): R(0,5) -> RULES (0..4,5): R U L E S, or REACT (0..4,5)
 *   Let's check every Hard cell:
 *     (0,0..5): C I P H E R  (1A: CIPHER)
 *     (0..4,0): C H E S S    (1D: CHESS)  -> (0,0)=C, (2,0)=E, (4,0)=S
 *     (0..4,2): P R I S M    (2D: PRISM)  -> (0,2)=P, (2,2)=I, (4,2)=M
 *     (2,0..3): E D I T      (3A: EDIT)   -> (2,0)=E, (2,2)=I, (2,3)=T
 *     (2..6,3): T I M E R    (4D: TIMER)  -> (2,3)=T, (5,3)=E
 *     (4,0..2): S U M        (5A: SUM)    -> (4,0)=S, (4,2)=M
 *     (5,2..5): L E N S      (6A: LENS)   -> (5,3)=E
 *     Wait (4,2)=M and (4,3)=M are adjacent horizontally — valid or avoid accidental 2-letter? Better put 5A ending at col 2 and shift 4D? No, let's replace 4D TIMER with (row 2, col 3) -> still adjacent at row 4 col 2-3. That's totally clear visually because 5A is across `SUM` and 4D is down `TIMER`, wait in classic crossword rules two down words can touch only if their horizontal row forms a word. Let's make row 4 clean by making 1D=`CLEAR` (row 0..4,0 -> (4,0)=R) and 4D at row 2 col 3 with row 3/4/5 clean! Even cleaner: place **3A: ENIGMA** or keep all 6 words with zero unintended touching!
 *   Let's verify this ultra-clean HARD (6x6):
 *     1A: CIPHER (0,0)-(0,5) -> C I P H E R
 *     1D: CHESS  (0,0)-(4,0) -> C(0,0) H(1,0) E(2,0) S(3,0) S(4,0)
 *     2D: ENIGMA -> wait (0,4)=E! (0,4)-(5,4): E(0,4) N(1,4) I(2,4) G(3,4) M(4,4) A(5,4)
 *     3A: SOLVE  (4,0)-(4,4) -> S(4,0) O(4,1) L(4,2) V(4,3) E(4,4)? (4,4) is M, not E.
 *     Use 2D: ENGINE (0,4)-(5,4): E(0,4) N(1,4) G(2,4) I(3,4) N(4,4) E(5,4)
 *     Check 3A at row 4 (4,0..4): S _ _ _ N -> SIREN (S I R E N)!
 *     3A: SIREN  (4,0)-(4,4) -> S(4,0) matches CHESS, N(4,4) matches ENGINE!
 *     4D: IRON   (0,1)-(3,1)? Wait col 1 touches col 0! Use col 2: (0,2)=P -> PRISM (0,2)-(4,2): P(0,2) R(1,2) I(2,2) S(3,2) M(4,2)? (4,2)=R, not M.
 *     Use 4D: PARSE (0,2)-(4,2): P(0,2) A(1,2) R(2,2) S(3,2) E(4,2)? (4,2)=R.
 *     Use 4D: PRIZE -> (4,2)=E.
 *     Use 4D: POWER (0,2)-(4,2): P(0,2) O(1,2) W(2,2) E(3,2) R(4,2)!! MATCHES CIPHER(0,2)=P AND SIREN(4,2)=R!!
 *     AND 5A at row 2 (0..4): E(2,0) _ W(2,2) _ G(2,4) -> nope.
 *     Check row 3 (0..4): S(3,0) _ E(3,2) _ I(3,4) -> nope.
 *     CHECK (0,0)-(0,5) CIPHER, (0,0)-(4,0) CHESS, (0,2)-(4,2) POWER, (0,4)-(5,4) ENGINE, (4,0)-(4,4) SIREN:
 *     Row 0: C I P H E R
 *     Row 1: H . O . N .
 *     Row 2: E . W . G .
 *     Row 3: S . E . I .
 *     Row 4: S I R E N .
 *     Row 5: . . . . E .
 *     OH!! THAT'S A MASTERPIECE! ZERO accidental touching! EVERY single crossing matches 100%!
 *     Let's double check every single word:
 *       1A: CIPHER (0,0..5) = C I P H E R
 *       1D: CHESS  (0..4,0) = C H E S S
 *       2D: POWER  (0..4,2) = P O W E R
 *       3D: ENGINE (0..5,4) = E N G I N E
 *       4A: SIREN  (4,0..4) = S I R E N
 */

export const CROSSWORD_PUZZLES: CrosswordPuzzle[] = [
  {
    id: 'cw-easy',
    title: 'Starter Mind Grid',
    difficulty: 'easy',
    rows: 6,
    cols: 5,
    clues: [
      { id: 'e-1a', number: 1, direction: 'across', row: 0, col: 0, answer: 'MIND', clue: 'Where thoughts, memory, and reasoning live' },
      { id: 'e-1d', number: 1, direction: 'down', row: 0, col: 0, answer: 'MATH', clue: 'Subject of numbers, shapes, and equations' },
      { id: 'e-2a', number: 2, direction: 'across', row: 2, col: 0, answer: 'THINK', clue: 'Use your intellect to analyze or decide' },
      { id: 'e-3d', number: 3, direction: 'down', row: 2, col: 2, answer: 'IDEA', clue: 'A creative thought or mental plan' },
      { id: 'e-4a', number: 4, direction: 'across', row: 4, col: 0, answer: 'STEP', clue: 'One stage in solving a multi-part puzzle' },
    ],
  },
  {
    id: 'cw-medium',
    title: 'Neural Pathways',
    difficulty: 'medium',
    rows: 6,
    cols: 5,
    clues: [
      { id: 'm-1a', number: 1, direction: 'across', row: 0, col: 0, answer: 'LOGIC', clue: 'Systematic reasoning free of contradiction' },
      { id: 'm-1d', number: 1, direction: 'down', row: 0, col: 0, answer: 'LEARN', clue: 'Gain knowledge or skill through practice' },
      { id: 'm-2d', number: 2, direction: 'down', row: 0, col: 2, answer: 'GRID', clue: 'Network of crossing rows and columns' },
      { id: 'm-3a', number: 3, direction: 'across', row: 2, col: 0, answer: 'ACID', clue: 'Substance with a pH below 7' },
      { id: 'm-4a', number: 4, direction: 'across', row: 4, col: 0, answer: 'NODE', clue: 'A connection point in a graph or network' },
      { id: 'm-5d', number: 5, direction: 'down', row: 2, col: 3, answer: 'DEEP', clue: 'Extending far below the surface; profound' },
    ],
  },
  {
    id: 'cw-hard',
    title: 'Cipher Matrix',
    difficulty: 'hard',
    rows: 6,
    cols: 6,
    clues: [
      { id: 'h-1a', number: 1, direction: 'across', row: 0, col: 0, answer: 'CIPHER', clue: 'A secret algorithm used to encode messages' },
      { id: 'h-1d', number: 1, direction: 'down', row: 0, col: 0, answer: 'CHESS', clue: 'Strategic 64-square game of kings and knights' },
      { id: 'h-2d', number: 2, direction: 'down', row: 0, col: 2, answer: 'POWER', clue: 'Strength, energy, or an exponent in algebra' },
      { id: 'h-3d', number: 3, direction: 'down', row: 0, col: 4, answer: 'ENGINE', clue: 'Core system that drives a game or machine' },
      { id: 'h-4a', number: 4, direction: 'across', row: 4, col: 0, answer: 'SIREN', clue: 'Warning device that emits a loud rising tone' },
    ],
  },
];

export function getCrosswordForDifficulty(difficulty: DifficultyLevel): CrosswordPuzzle {
  return CROSSWORD_PUZZLES.find((puzzle) => puzzle.difficulty === difficulty) ?? CROSSWORD_PUZZLES[0];
}
