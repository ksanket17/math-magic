/**
 * Generates three progressive hints for any math problem.
 * Level 1 — gentle nudge
 * Level 2 — step-by-step breakdown of the tricky part
 * Level 3 — full worked solution
 */

// Returns digits LSB-first
function digitsLSB(n) {
  return String(Math.abs(Math.round(n))).split('').map(Number).reverse();
}

const COL_NAMES = ['ones', 'tens', 'hundreds', 'thousands'];

// ─── Public API ───────────────────────────────────────────────────────────────

export function generateHints(problem, errorAnalysis) {
  switch (problem.operation) {
    case 'addition':       return additionHints(problem, errorAnalysis);
    case 'subtraction':    return subtractionHints(problem, errorAnalysis);
    case 'multiplication': return multiplicationHints(problem, errorAnalysis);
    case 'division':       return divisionHints(problem, errorAnalysis);
    default: return defaultHints(problem);
  }
}

// ─── Addition ─────────────────────────────────────────────────────────────────

function additionHints(problem, err) {
  const { operand1, operand2, answer } = problem;
  const firstErr = err?.details?.[0];
  const needsCarry = (operand1 % 10) + (operand2 % 10) >= 10;

  const hint1 = {
    level: 1, emoji: '💡', title: 'Gentle Hint',
    text: firstErr?.type === 'carry_forgotten'
      ? `One of your columns has a carry. Did you remember to add it to the next column?`
      : needsCarry
        ? `The ones column adds up to 10 or more — don't forget to carry!`
        : `Add column by column, starting from the right (ones place).`,
  };

  const hint2 = {
    level: 2, emoji: '🔍', title: 'Step-by-Step',
    text: `Let's work column by column:`,
    steps: buildAdditionSteps(operand1, operand2),
  };

  const hint3 = {
    level: 3, emoji: '📖', title: 'Full Solution',
    text: `${operand1} + ${operand2} = ${answer}`,
    steps: buildAdditionSteps(operand1, operand2),
    showFull: true,
  };

  return [hint1, hint2, hint3];
}

function buildAdditionSteps(a, b) {
  const d1 = digitsLSB(a);
  const d2 = digitsLSB(b);
  const len = Math.max(d1.length, d2.length);
  const steps = [];
  let carry = 0;

  for (let i = 0; i < len + 1; i++) {
    const x = d1[i] ?? 0;
    const y = d2[i] ?? 0;
    const sum = x + y + carry;
    const digit = sum % 10;
    const newCarry = Math.floor(sum / 10);

    if (i < len || carry > 0) {
      steps.push({
        label: COL_NAMES[i] ?? `col ${i + 1}`,
        text: `${x} + ${y}${carry ? ` + 1 (carry)` : ''} = ${sum}${sum >= 10 ? ` → write ${digit}, carry 1` : ''}`,
      });
    }
    carry = newCarry;
  }
  return steps;
}

// ─── Subtraction ──────────────────────────────────────────────────────────────

function subtractionHints(problem, err) {
  const { operand1, operand2, answer } = problem;
  const needsBorrow = (operand1 % 10) < (operand2 % 10);
  const firstErr = err?.details?.[0];

  const hint1 = {
    level: 1, emoji: '💡', title: 'Gentle Hint',
    text: firstErr?.type === 'borrow_forgotten'
      ? `When the top digit is smaller than the bottom, you need to borrow from the next column!`
      : needsBorrow
        ? `${operand1 % 10} is smaller than ${operand2 % 10} — you'll need to borrow 10 from the tens.`
        : `Subtract column by column, starting from the ones (right side).`,
  };

  const hint2 = {
    level: 2, emoji: '🔍', title: 'Step-by-Step',
    text: `Let's work through each column:`,
    steps: buildSubtractionSteps(operand1, operand2),
  };

  const hint3 = {
    level: 3, emoji: '📖', title: 'Full Solution',
    text: `${operand1} − ${operand2} = ${answer}`,
    steps: buildSubtractionSteps(operand1, operand2),
    showFull: true,
  };

  return [hint1, hint2, hint3];
}

function buildSubtractionSteps(a, b) {
  const d1 = digitsLSB(a);
  const d2 = digitsLSB(b);
  const len = Math.max(d1.length, d2.length);
  const steps = [];
  let borrow = 0;

  for (let i = 0; i < len; i++) {
    const orig = d1[i] ?? 0;
    let top = orig - borrow;
    const bot = d2[i] ?? 0;
    borrow = 0;

    if (top < bot) {
      borrow = 1;
      top += 10;
    }
    const diff = top - bot;
    steps.push({
      label: COL_NAMES[i] ?? `col ${i + 1}`,
      text: borrow === 1 || (orig !== top)
        ? `${orig} < ${bot}, borrow → ${orig + 10} − ${bot} = ${diff}`
        : `${top} − ${bot} = ${diff}`,
    });
  }
  return steps;
}

// ─── Multiplication ───────────────────────────────────────────────────────────

function multiplicationHints(problem, err) {
  const { operand1, operand2, answer } = problem;
  const d2 = digitsLSB(operand2);

  const hint1 = {
    level: 1, emoji: '💡', title: 'Gentle Hint',
    text: d2.length > 1
      ? `Break ${operand2} into its digits and multiply ${operand1} by each one separately.`
      : `What is ${operand1} groups of ${operand2}? Count them up!`,
  };

  const partials = d2.map((digit, i) => ({
    digit, place: Math.pow(10, i),
    partial: operand1 * digit,
    shifted: operand1 * digit * Math.pow(10, i),
  }));

  const hint2 = {
    level: 2, emoji: '🔍', title: 'Partial Products',
    text: `Multiply ${operand1} by each digit of ${operand2}:`,
    steps: partials.map(p => ({
      label: `× ${p.digit}${p.place > 1 ? ` (${COL_NAMES[Math.log10(p.place)]} digit)` : ''}`,
      text: `${operand1} × ${p.digit} = ${p.partial}${p.place > 1 ? ` → ${p.shifted} (add ${Math.log10(p.place)} zero${Math.log10(p.place) > 1 ? 's' : ''})` : ''}`,
    })),
  };

  const hint3 = {
    level: 3, emoji: '📖', title: 'Full Solution',
    text: `${operand1} × ${operand2} = ${answer}`,
    steps: [
      ...partials.map(p => ({
        label: `Step ${partials.indexOf(p) + 1}`,
        text: `${operand1} × ${p.digit} = ${p.partial}${p.place > 1 ? ` → ${p.shifted}` : ''}`,
      })),
      { label: 'Total', text: `${partials.map(p => p.shifted).join(' + ')} = ${answer}` },
    ],
    showFull: true,
  };

  return [hint1, hint2, hint3];
}

// ─── Division ─────────────────────────────────────────────────────────────────

function divisionHints(problem, err) {
  const { operand1, operand2, answer } = problem;

  const hint1 = {
    level: 1, emoji: '💡', title: 'Gentle Hint',
    text: `Ask yourself: how many times does ${operand2} go into ${operand1}?`,
  };

  const mid = Math.max(1, Math.floor(answer / 2));
  const hint2 = {
    level: 2, emoji: '🔍', title: 'Try Multiplying Back',
    text: `Division is the opposite of multiplication. Try: ${operand2} × ? = ${operand1}`,
    steps: [
      { label: 'Try', text: `${operand2} × ${mid} = ${operand2 * mid}${operand2 * mid < operand1 ? ' (too small)' : ' (too big)'}` },
      { label: 'Try', text: `${operand2} × ${answer - 1 > 0 ? answer - 1 : answer + 1} = ${operand2 * (answer - 1 > 0 ? answer - 1 : answer + 1)} — getting closer!` },
    ],
  };

  const hint3 = {
    level: 3, emoji: '📖', title: 'Full Solution',
    text: `${operand1} ÷ ${operand2} = ${answer}`,
    steps: [
      { label: 'Question', text: `${operand1} ÷ ${operand2} = ?` },
      { label: 'Think', text: `${operand2} × ${answer} = ${operand1}` },
      { label: 'Answer', text: `${operand1} ÷ ${operand2} = ${answer} ✓` },
    ],
    showFull: true,
  };

  return [hint1, hint2, hint3];
}

// ─── Fallback ─────────────────────────────────────────────────────────────────

function defaultHints(problem) {
  const { operand1, operand2, answer, symbol } = problem;
  return [
    { level: 1, emoji: '💡', title: 'Hint', text: `Try again carefully!` },
    { level: 2, emoji: '🔍', title: 'Hint', text: `${operand1} ${symbol} ${operand2} — think step by step.` },
    { level: 3, emoji: '📖', title: 'Answer', text: `The answer is ${answer}.`, showFull: true },
  ];
}
