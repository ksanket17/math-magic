import React from 'react';

const ERROR_TYPE_LABELS = {
  carry_error:        '🔢 Carry Error',
  borrow_error:       '🔄 Borrow Error',
  calculation_error:  '🔍 Calculation Error',
  multiplication_error: '✖️ Multiplication Error',
  division_error:     '➗ Division Error',
};

/**
 * Shows correct/wrong status and column-by-column error details.
 */
export default function FeedbackPanel({ analysis, problem, onNextHint, hintLevel, maxHints }) {
  if (!analysis) return null;

  const { isCorrect, studentAnswer, correctAnswer, errorType, details, diff } = analysis;

  if (isCorrect) {
    return (
      <div className="animate-pop bg-green-50 border-2 border-green-300 rounded-2xl p-4 flex flex-col items-center gap-2">
        <div className="text-4xl">🎉</div>
        <p className="text-green-700 font-extrabold text-xl">Correct!</p>
        <p className="text-green-600 font-semibold text-sm">
          {problem.display} = {correctAnswer}
        </p>
      </div>
    );
  }

  return (
    <div className="animate-shake bg-red-50 border-2 border-red-300 rounded-2xl p-4 flex flex-col gap-3">
      {/* Status row */}
      <div className="flex items-center gap-3">
        <span className="text-3xl">❌</span>
        <div>
          <p className="text-red-700 font-extrabold text-lg">Not quite!</p>
          <p className="text-red-500 font-semibold text-sm">
            You wrote <span className="font-black">{studentAnswer}</span>
            {' '}— correct answer is{' '}
            <span className="font-black text-green-600">{correctAnswer}</span>
          </p>
        </div>
      </div>

      {/* Error type badge */}
      {errorType && errorType !== 'unknown' && (
        <div className="bg-red-100 rounded-xl px-3 py-1 self-start text-red-600 font-bold text-sm">
          {ERROR_TYPE_LABELS[errorType] ?? errorType}
        </div>
      )}

      {/* Column-by-column details */}
      {details.length > 0 && (
        <div className="flex flex-col gap-2">
          {details.slice(0, 3).map((d, i) => (
            <div key={i} className="bg-white border border-red-200 rounded-xl p-2 text-sm">
              {d.colName && (
                <span className="font-extrabold text-red-500 capitalize mr-1">
                  {d.colName}:
                </span>
              )}
              <span className="text-gray-700 font-semibold">{d.message}</span>
            </div>
          ))}
        </div>
      )}

      {/* Hint button */}
      {hintLevel < maxHints && (
        <button
          onClick={onNextHint}
          className="mt-1 self-start bg-yellow-400 hover:bg-yellow-300 text-yellow-900 font-extrabold
                     px-5 py-2 rounded-2xl text-sm transition-all active:scale-95 shadow"
        >
          💡 Give me a hint ({hintLevel}/{maxHints})
        </button>
      )}
    </div>
  );
}
