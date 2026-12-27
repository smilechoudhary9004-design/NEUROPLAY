import type { DifficultyLevel, LogicMystery } from '../types';

export const LOGIC_MYSTERIES: LogicMystery[] = [
  // --- EASY ---
  {
    id: 'ld-e-1',
    title: 'The Missing Keycard',
    category: 'Ownership',
    difficulty: 'easy',
    scenario:
      'Three students — Aarav, Meera, and Kabir — each own exactly one colored keycard: Cyan, Violet, or Jade.',
    clues: [
      'Aarav does not own the Cyan keycard.',
      'Meera owns the Violet keycard.',
      'Each keycard belongs to a different student.',
    ],
    question: 'Who owns the Cyan keycard?',
    options: ['Aarav', 'Meera', 'Kabir', 'Cannot be determined'],
    correctIndex: 2,
    hint: 'Meera already has Violet, and Aarav does not have Cyan.',
    explanation:
      'Meera holds Violet. Between Aarav and Kabir, Aarav cannot hold Cyan, so Aarav must hold Jade. Therefore Kabir owns the Cyan keycard.',
  },
  {
    id: 'ld-e-2',
    title: 'The Truthful Guard',
    category: 'Truth & Lie',
    difficulty: 'easy',
    scenario:
      'Two guards stand by the vault: Guard A and Guard B. One always tells the truth, and the other always lies. Guard A says: "Both of us always tell the truth."',
    clues: [
      'Exactly one guard tells the truth and exactly one lies.',
      'Guard A stated: "Both of us always tell the truth."',
    ],
    question: 'Which conclusion must be true?',
    options: [
      'Guard A is truthful and Guard B lies.',
      'Guard B is truthful and Guard A lies.',
      'Both guards tell the truth.',
      'Both guards lie.',
    ],
    correctIndex: 1,
    hint: 'A truth-teller could never make a false statement about the pair.',
    explanation:
      'Because one guard lies, the claim "both tell the truth" is false. Therefore Guard A is the liar, and Guard B must be the truth-teller.',
  },

  // --- MEDIUM ---
  {
    id: 'ld-m-1',
    title: 'The Campus Guild Roles',
    category: 'Profession',
    difficulty: 'medium',
    scenario:
      'Four friends — Riya, Dev, Sanya, and Om — hold four unique roles: Designer, Coder, Analyst, and Tester.',
    clues: [
      'Dev is the Designer.',
      'Riya is neither the Analyst nor the Tester.',
      'Om works exclusively on data charts as the Analyst.',
      'Each friend holds exactly one role.',
    ],
    question: 'Who is the Tester?',
    options: ['Riya', 'Dev', 'Sanya', 'Om'],
    correctIndex: 2,
    hint: 'Assign Dev and Om first, then see which single role remains for Riya.',
    explanation:
      'Dev is Designer and Om is Analyst. Riya cannot be Designer, Analyst, or Tester, so Riya must be the Coder. That leaves Tester for Sanya.',
  },
  {
    id: 'ld-m-2',
    title: 'Study Room Seating',
    category: 'Location',
    difficulty: 'medium',
    scenario:
      'Four rooms in a row (Room 1 to Room 4 from left to right) host Math, Physics, History, and Art clubs.',
    clues: [
      'Physics is in Room 1.',
      'Math is immediately to the left of History.',
      'Art is not adjacent to Physics.',
    ],
    question: 'Which club is in Room 4?',
    options: ['Math', 'Physics', 'History', 'Art'],
    correctIndex: 3,
    hint: 'Art cannot be in Room 2 because it is next to Room 1 (Physics).',
    explanation:
      'Physics occupies Room 1. Art cannot be in Room 2, so Room 2 and Room 3 must hold the consecutive Math–History pair (Math in 2, History in 3). Therefore Art is in Room 4.',
  },

  // --- HARD ---
  {
    id: 'ld-h-1',
    title: 'The Server Vault Theft',
    category: 'Deduction',
    difficulty: 'hard',
    scenario:
      'Exactly ONE of three suspects — Nina, Arjun, or Tariq — accessed the vault at midnight. Each gives one statement, and EXACTLY ONE statement is true.',
    clues: [
      'Nina says: "Tariq did it."',
      'Arjun says: "I did not do it."',
      'Tariq says: "I did not do it."',
    ],
    question: 'Who accessed the vault?',
    options: ['Nina', 'Arjun', 'Tariq', 'Nobody'],
    correctIndex: 1,
    hint: 'Test each suspect as the culprit and count how many of the three statements are TRUE.',
    explanation:
      'If Nina did it: Arjun TRUE, Tariq TRUE (2 true — invalid). If Tariq did it: Nina TRUE, Arjun TRUE (2 true — invalid). If Arjun did it: Nina FALSE, Arjun FALSE, Tariq TRUE (exactly 1 true!). Therefore Arjun accessed the vault.',
  },
  {
    id: 'ld-h-2',
    title: 'Three Sealed Boxes',
    category: 'Truth & Lie',
    difficulty: 'hard',
    scenario:
      'Three boxes are labeled GOLD, SILVER, and EMPTY. Every single label is guaranteed to be FALSE. One contains gold coins, one contains silver coins, and one is empty.',
    clues: [
      'All three labels are strictly wrong.',
      'You open the box labeled GOLD and verify that it is EMPTY.',
    ],
    question: 'Which box contains the GOLD coins?',
    options: ['Box labeled GOLD', 'Box labeled SILVER', 'Box labeled EMPTY', 'Cannot be determined'],
    correctIndex: 1,
    hint: 'GOLD is confirmed empty, and the box labeled SILVER cannot contain silver.',
    explanation:
      'The GOLD-labeled box holds EMPTY. That leaves the boxes labeled SILVER and EMPTY to hold gold and silver coins. Since the box labeled SILVER cannot hold silver, it must contain the GOLD coins (and EMPTY holds silver).',
  },
];

export function selectLogicMysteries(difficulty: DifficultyLevel): LogicMystery[] {
  return LOGIC_MYSTERIES.filter((m) => m.difficulty === difficulty);
}
