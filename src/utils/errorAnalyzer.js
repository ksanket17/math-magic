/**
 * Rule-based error analyzer.
 * Inspects a student's answer column-by-column and identifies the type of mistake.
 * Returns a structured analysis object used by FeedbackPanel and HintModal.
 */

// Returns digits LSB-first: 123 → [3, 2, 1]
function digitsLSB(n) {
  return String(Math.abs(Math.round(n))).split('').map(Number).reverse();
}

const COL_NAMES = ['ones', 'tens', 'hundreds', 'thousands', 'ten-thousands'];

// ─── Main entry point ─────────────────────────────────────────────────────────

export function analyzeError(problem, studentAnswer) {
  const { operation, operand1, operand2, answer } = problem;

  if (studentAnswer === answer) {
    return { isCorrect: true, studentAnswer, correctAnswer: answer, details: [] };
  }

  const base = {
    isCorrect: false,
    studentAnswer,
    correctAnswer: answer,
    diff: Math.abs(studentAnswer - answer),
    errorType: 'unknown',
    details: [],
    severity: 'minor',
  };

  switch (operation) {
    case 'addition':       return analyzeAddition(problem, studentAnswer, base);
    case 'subtraction':    return analyzeSubtraction(problem, studentAnswer, base);
    case 'multiplication': return analyzeMultiplication(problem, studentAnswer, base);
    case 'division':       return analyzeDivision(problem, studentAnswer, base);
    default: return base;
  }
}

// ─── Addition ─────────────────────────────────────────────────────────────────

function analyzeAddition(problem, studentAnswer, base) {
  const { operand1, operand2 } = problem;
  const d1 = digitsLSB(operand1);
  const d2 = digitsLSB(operand2);
  const ds = digitsLSB(studentAnswer);

  const maxLen = Math.max(d1.length, d2.length);
  const details = [];
  let carry = 0;

  for (let col = 0; col < maxLen + 1; col++) {
    const a = d1[col] ?? 0;
    const b = d2[col] ?? 0;
    const sum = a + b + carry;
    const correctDigit = sum % 10;
    const nextCarry = Math.floor(sum / 10);
    const studentDigit = ds[col] ?? 0;

    if (studentDigit !== correctDigit) {
      // Detect forgot-carry: student computed without carry
      const noCarryDigit = (a + b) % 10;
      if (carry > 0 && studentDigit === noCarryDigit) {
        details.push({
          col,
          colName: COL_NAMES[col] ?? `column ${col + 1}`,
          type: 'carry_forgotten',
          message: `${COL_NAMES[col] ?? 'Column'}: ${a} + ${b} + 1\u202F(carry) = ${sum} — you forgot to add the carried 1!`,
          studentGot: studentDigit,
          shouldBe: correctDigit,
        });
      } else {
        details.push({
          col,
          colName: COL_NAMES[col] ?? `column ${col + 1}`,
          type: 'wrong_digit',
          message: `${COL_NAMES[col] ?? 'Column'}: ${a} + ${b}${carry ? ' + 1\u202F(carry)' : ''} = ${sum}${sum >= 10 ? `, write ${correctDigit}, carry 1` : ''}.`,
          studentGot: studentDigit,
          shouldBe: correctDigit,
        });
      }
    }

    carry = nextCarry;
  }

  const hasCarryError = details.some(d => d.type === 'carry_forgotten');
  return {
    ...base,
    errorType: hasCarryError ? 'carry_error' : 'calculation_error',
    details,
    severity: details.length > 1 ? 'major' : 'minor',
  };
}

// ─── Subtraction ──────────────────────────────────────────────────────────────

function analyzeSubtraction(problem, studentAnswer, base) {
  const { operand1, operand2 } = problem;
  const d1 = digitsLSB(operand1);
  const d2 = digitsLSB(operand2);
  const ds = digitsLSB(studentAnswer);

  const maxLen = Math.max(d1.length, d2.length);
  const details = [];
  let borrow = 0;

  for (let col = 0; col < maxLen; col++) {
    const orig = d1[col] ?? 0;
    let top = orig - borrow;
    const bot = d2[col] ?? 0;
    borrow = 0;

    if (top < bot) {
      borrow = 1;
      top += 10;
    }
    const correctDigit = top - bot;
    const studentDigit = ds[col] ?? 0;

    if (studentDigit !== correctDigit) {
      // Student subtracted without borrowing
      if (borrow === 1 && studentDigit === Math.abs(orig - bot)) {
        details.push({
          col,
          colName: COL_NAMES[col] ?? `column ${col + 1}`,
          type: 'borrow_forgotten',
          message: `${COL_NAMES[col] ?? 'Column'}: ${orig} < ${bot}, so borrow 10 → ${orig + 10} − ${bot} = ${correctDigit}.`,
          studentGot: studentDigit,
          shouldBe: correctDigit,
        });
      } else {
        details.push({
          col,
          colName: COL_NAMES[col] ?? `column ${col + 1}`,
          type: 'wrong_digit',
          message: `${COL_NAMES[col] ?? 'Column'}: ${top} − ${bot} = ${correctDigit}, not ${studentDigit}.`,
          studentGot: studentDigit,
          shouldBe: correctDigit,
        });
      }
    }
  }

  const hasBorrowError = details.some(d => d.type === 'borrow_forgotten');
  return {
    ...base,
    errorType: hasBorrowError ? 'borrow_error' : 'calculation_error',
    details,
    severity: details.length > 1 ? 'major' : 'minor',
  };
}

// ─── Multiplication ───────────────────────────────────────────────────────────

function analyzeMultiplication(problem, studentAnswer, base) {
  const { operand1, operand2, answer } = problem;
  const details = [];
  const pctOff = Math.abs(studentAnswer - answer) / answer;

  if (pctOff < 0.05) {
    details.push({
      type: 'close',
      message: `Very close! Double-check your final addition of the partial products.`,
    });
  } else {
    // Show partial products as hints
    const d2 = digitsLSB(operand2);
    d2.forEach((digit, i) => {
      const place = Math.pow(10, i);
      const partial = operand1 * digit;
      details.push({
        type: 'partial_product',
        message: `${operand1} × ${digit}${place > 1 ? ` (${COL_NAMES[i]} digit of ${operand2})` : ''} = ${partial}${place > 1 ? ` → ${partial * place} (shift left ${i})` : ''}`,
      });
    });
    details.push({
      type: 'total',
      message: `Add all partial products → ${answer}`,
    });
  }

  return {
    ...base,
    errorType: 'multiplication_error',
    details,
    severity: pctOff < 0.1 ? 'minor' : 'major',
  };
}

// ─── Division ─────────────────────────────────────────────────────────────────

function analyzeDivision(problem, studentAnswer, base) {
  const { operand1, operand2, answer } = problem;
  const details = [];
  const verify = operand2 * studentAnswer;

  if (verify < operand1) {
    details.push({
      type: 'too_small',
      message: `${operand2} × ${studentAnswer} = ${verify} — that's less than ${operand1}. Your answer is too small!`,
    });
  } else {
    details.push({
      type: 'too_large',
      message: `${operand2} × ${studentAnswer} = ${verify} — that's more than ${operand1}. Your answer is too big!`,
    });
  }
  details.push({
    type: 'verify',
    message: `Check: ${answer} × ${operand2} = ${operand1} ✓  →  ${operand1} ÷ ${operand2} = ${answer}`,
  });

  return {
    ...base,
    errorType: 'division_error',
    details,
    severity: 'minor',
  };
}
