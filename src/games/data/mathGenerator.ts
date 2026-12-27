import type { DifficultyLevel, MathQuestion } from '../types';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function buildOptions(answer: number, spread: number): number[] {
  const set = new Set<number>([answer]);
  while (set.size < 4) {
    const delta = randInt(1, spread) * (Math.random() < 0.5 ? -1 : 1);
    const candidate = answer + delta;
    if (candidate !== answer) {
      set.add(candidate);
    }
  }
  return Array.from(set).sort(() => Math.random() - 0.5);
}

export function generateMathQuestion(
  difficulty: DifficultyLevel,
  index: number
): MathQuestion {
  const opIndex = index % 6;

  if (difficulty === 'easy') {
    if (opIndex === 0) {
      const a = randInt(6, 28);
      const b = randInt(4, 24);
      const answer = a + b;
      return {
        id: `math-e-${index}-${a}-${b}`,
        expression: `${a} + ${b} = ?`,
        operation: 'Addition',
        difficulty,
        options: buildOptions(answer, 6),
        answer,
        explanation: `${a} + ${b} = ${answer}.`,
      };
    }
    if (opIndex === 1) {
      const a = randInt(18, 45);
      const b = randInt(4, a - 2);
      const answer = a - b;
      return {
        id: `math-e-${index}-${a}-${b}`,
        expression: `${a} − ${b} = ?`,
        operation: 'Subtraction',
        difficulty,
        options: buildOptions(answer, 6),
        answer,
        explanation: `${a} − ${b} = ${answer}.`,
      };
    }
    if (opIndex === 2) {
      const a = randInt(3, 12);
      const b = randInt(2, 9);
      const answer = a * b;
      return {
        id: `math-e-${index}-${a}-${b}`,
        expression: `${a} × ${b} = ?`,
        operation: 'Multiplication',
        difficulty,
        options: buildOptions(answer, 8),
        answer,
        explanation: `${a} × ${b} = ${answer}.`,
      };
    }
    if (opIndex === 3) {
      const divisor = randInt(2, 9);
      const quotient = randInt(3, 12);
      const dividend = divisor * quotient;
      return {
        id: `math-e-${index}-${dividend}-${divisor}`,
        expression: `${dividend} ÷ ${divisor} = ?`,
        operation: 'Division',
        difficulty,
        options: buildOptions(quotient, 5),
        answer: quotient,
        explanation: `${divisor} × ${quotient} = ${dividend}, so ${dividend} ÷ ${divisor} = ${quotient}.`,
      };
    }
    if (opIndex === 4) {
      const a = randInt(5, 19);
      const missing = randInt(4, 15);
      const sum = a + missing;
      return {
        id: `math-e-${index}-m-${a}-${sum}`,
        expression: `${a} + ? = ${sum}`,
        operation: 'Missing Number',
        difficulty,
        options: buildOptions(missing, 5),
        answer: missing,
        explanation: `${sum} − ${a} = ${missing}.`,
      };
    }
    const a = randInt(3, 9);
    const b = randInt(2, 6);
    const c = randInt(2, 10);
    const answer = a + b * c;
    return {
      id: `math-e-${index}-mx-${a}-${b}-${c}`,
      expression: `${a} + ${b} × ${c} = ?`,
      operation: 'Mixed',
      difficulty,
      options: buildOptions(answer, 8),
      answer,
      explanation: `Multiply first: ${b} × ${c} = ${b * c}, then add ${a} = ${answer}.`,
    };
  }

  if (difficulty === 'medium') {
    if (opIndex === 0) {
      const a = randInt(45, 180);
      const b = randInt(35, 145);
      const answer = a + b;
      return {
        id: `math-m-${index}-${a}-${b}`,
        expression: `${a} + ${b} = ?`,
        operation: 'Addition',
        difficulty,
        options: buildOptions(answer, 14),
        answer,
        explanation: `${a} + ${b} = ${answer}.`,
      };
    }
    if (opIndex === 1) {
      const a = randInt(120, 290);
      const b = randInt(45, 115);
      const answer = a - b;
      return {
        id: `math-m-${index}-${a}-${b}`,
        expression: `${a} − ${b} = ?`,
        operation: 'Subtraction',
        difficulty,
        options: buildOptions(answer, 14),
        answer,
        explanation: `${a} − ${b} = ${answer}.`,
      };
    }
    if (opIndex === 2) {
      const a = randInt(11, 24);
      const b = randInt(6, 14);
      const answer = a * b;
      return {
        id: `math-m-${index}-${a}-${b}`,
        expression: `${a} × ${b} = ?`,
        operation: 'Multiplication',
        difficulty,
        options: buildOptions(answer, 18),
        answer,
        explanation: `${a} × ${b} = ${answer}.`,
      };
    }
    if (opIndex === 3) {
      const divisor = randInt(6, 16);
      const quotient = randInt(8, 22);
      const dividend = divisor * quotient;
      return {
        id: `math-m-${index}-${dividend}-${divisor}`,
        expression: `${dividend} ÷ ${divisor} = ?`,
        operation: 'Division',
        difficulty,
        options: buildOptions(quotient, 6),
        answer: quotient,
        explanation: `${dividend} ÷ ${divisor} = ${quotient}.`,
      };
    }
    if (opIndex === 4) {
      const factor = randInt(6, 14);
      const missing = randInt(5, 15);
      const product = factor * missing;
      return {
        id: `math-m-${index}-m-${factor}-${product}`,
        expression: `${factor} × ? = ${product}`,
        operation: 'Missing Number',
        difficulty,
        options: buildOptions(missing, 5),
        answer: missing,
        explanation: `${product} ÷ ${factor} = ${missing}.`,
      };
    }
    const a = randInt(4, 12);
    const b = randInt(3, 10);
    const c = randInt(3, 9);
    const answer = (a + b) * c;
    return {
      id: `math-m-${index}-mx-${a}-${b}-${c}`,
      expression: `(${a} + ${b}) × ${c} = ?`,
      operation: 'Mixed',
      difficulty,
      options: buildOptions(answer, 16),
      answer,
      explanation: `Parentheses first: ${a + b} × ${c} = ${answer}.`,
    };
  }

  // HARD
  if (opIndex === 0) {
    const a = randInt(240, 680);
    const b = randInt(190, 520);
    const c = randInt(40, 140);
    const answer = a + b - c;
    return {
      id: `math-h-${index}-${a}-${b}-${c}`,
      expression: `${a} + ${b} − ${c} = ?`,
      operation: 'Addition',
      difficulty,
      options: buildOptions(answer, 24),
      answer,
      explanation: `${a} + ${b} = ${a + b}; ${a + b} − ${c} = ${answer}.`,
    };
  }
  if (opIndex === 1) {
    const a = randInt(420, 950);
    const b = randInt(125, 390);
    const answer = a - b;
    return {
      id: `math-h-${index}-${a}-${b}`,
      expression: `${a} − ${b} = ?`,
      operation: 'Subtraction',
      difficulty,
      options: buildOptions(answer, 25),
      answer,
      explanation: `${a} − ${b} = ${answer}.`,
    };
  }
  if (opIndex === 2) {
    const a = randInt(16, 32);
    const b = randInt(12, 24);
    const answer = a * b;
    return {
      id: `math-h-${index}-${a}-${b}`,
      expression: `${a} × ${b} = ?`,
      operation: 'Multiplication',
      difficulty,
      options: buildOptions(answer, 28),
      answer,
      explanation: `${a} × ${b} = ${answer}.`,
    };
  }
  if (opIndex === 3) {
    const divisor = randInt(12, 25);
    const quotient = randInt(14, 34);
    const dividend = divisor * quotient;
    return {
      id: `math-h-${index}-${dividend}-${divisor}`,
      expression: `${dividend} ÷ ${divisor} = ?`,
      operation: 'Division',
      difficulty,
      options: buildOptions(quotient, 7),
      answer: quotient,
      explanation: `${dividend} ÷ ${divisor} = ${quotient}.`,
    };
  }
  if (opIndex === 4) {
    const missing = randInt(7, 18);
    const b = randInt(4, 9);
    const c = randInt(12, 48);
    const total = missing * b + c;
    return {
      id: `math-h-${index}-m-${b}-${c}-${total}`,
      expression: `? × ${b} + ${c} = ${total}`,
      operation: 'Missing Number',
      difficulty,
      options: buildOptions(missing, 5),
      answer: missing,
      explanation: `Subtract ${c}: ${total - c}. Divide by ${b}: ${missing}.`,
    };
  }
  const a = randInt(8, 18);
  const b = randInt(4, 11);
  const d = randInt(2, 6);
  const e = d * randInt(4, 12);
  const answer = a * b - e / d;
  return {
    id: `math-h-${index}-mx-${a}-${b}-${e}-${d}`,
    expression: `${a} × ${b} − ${e} ÷ ${d} = ?`,
    operation: 'Mixed',
    difficulty,
    options: buildOptions(answer, 16),
    answer,
    explanation: `${a} × ${b} = ${a * b}, ${e} ÷ ${d} = ${e / d}, so ${a * b} − ${e / d} = ${answer}.`,
  };
}

export function generateMathRound(
  difficulty: DifficultyLevel,
  count: number = 8
): MathQuestion[] {
  return Array.from({ length: count }, (_, idx) => generateMathQuestion(difficulty, idx));
}
