/**
 * Generates math problems for the practice session.
 * Each problem has a unique id, operands, correct answer, and display string.
 */

const OPERATIONS = ['addition', 'subtraction', 'multiplication', 'division'];

const RANGES = {
  easy:   { min: 1,   max: 9   },
  medium: { min: 10,  max: 99  },
  hard:   { min: 100, max: 999 },
};

const OP_SYMBOLS = {
  addition:       '+',
  subtraction:    '−',
  multiplication: '×',
  division:       '÷',
};

function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

export function generateProblem(difficulty = 'easy', operation = null) {
  const op = operation ?? OPERATIONS[rand(0, OPERATIONS.length - 1)];
  const { min, max } = RANGES[difficulty];

  let a, b, answer;

  switch (op) {
    case 'addition':
      a = rand(min, max);
      b = rand(min, max);
      answer = a + b;
      break;

    case 'subtraction':
      // Ensure non-negative result
      a = rand(min, max);
      b = rand(min, a);
      answer = a - b;
      break;

    case 'multiplication':
      // Keep multiplication manageable
      if (difficulty === 'easy') {
        a = rand(1, 9); b = rand(1, 9);
      } else if (difficulty === 'medium') {
        a = rand(2, 12); b = rand(2, 12);
      } else {
        a = rand(2, 25); b = rand(2, 25);
      }
      answer = a * b;
      break;

    case 'division': {
      // Build a problem guaranteed to divide evenly
      const divisorRange = difficulty === 'easy' ? [1,9] : difficulty === 'medium' ? [2,12] : [2,20];
      const quotientRange = difficulty === 'easy' ? [1,9] : difficulty === 'medium' ? [2,12] : [2,20];
      b = rand(...divisorRange);
      answer = rand(...quotientRange);
      a = b * answer;
      break;
    }

    default:
      a = rand(min, max); b = rand(min, max); answer = a + b;
  }

  return {
    id: uid(),
    operation: op,
    operand1: a,
    operand2: b,
    answer,
    symbol: OP_SYMBOLS[op],
    display: `${a} ${OP_SYMBOLS[op]} ${b}`,
    difficulty,
  };
}

/**
 * Generates a balanced session: one of each operation, then shuffled extras.
 */
export function generateSession(difficulty = 'easy', count = 5) {
  const problems = [];
  // Ensure every op appears at least once if count >= 4
  const ops = [...OPERATIONS];
  for (let i = 0; i < count; i++) {
    const op = ops[i % ops.length];
    problems.push(generateProblem(difficulty, op));
  }
  // Shuffle
  for (let i = problems.length - 1; i > 0; i--) {
    const j = rand(0, i);
    [problems[i], problems[j]] = [problems[j], problems[i]];
  }
  return problems;
}
