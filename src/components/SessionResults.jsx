import React, { useMemo } from 'react';

const OP_EMOJI = {
  addition: '+', subtraction: '−', multiplication: '×', division: '÷',
};

function StarRow({ count }) {
  return (
    <span className="flex gap-0.5 text-lg">
      {[1,2,3].map(n => (
        <span key={n} className={n <= count ? '' : 'opacity-20'}>⭐</span>
      ))}
    </span>
  );
}

export default function SessionResults({ results, problems, difficulty, onPlayAgain }) {
  const totalStars   = useMemo(() => results.reduce((s, r) => s + (r.stars ?? 0), 0), [results]);
  const maxStars     = problems.length * 3;
  const correctCount = useMemo(() => results.filter(r => r.isCorrect).length, [results]);
  const pct          = Math.round((correctCount / problems.length) * 100);

  const medal =
    pct === 100 ? '🏆' :
    pct >= 80   ? '🥇' :
    pct >= 60   ? '🥈' :
    pct >= 40   ? '🥉' : '💪';

  const msg =
    pct === 100 ? 'Perfect score! Amazing work!' :
    pct >= 80   ? 'Great job! Almost perfect!'   :
    pct >= 60   ? 'Good effort! Keep practising!' :
                  'Keep going — you\'ll get there!';

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 gap-6">
      {/* Hero */}
      <div className="text-center animate-pop">
        <div className="text-7xl mb-2">{medal}</div>
        <h2 className="text-4xl font-black text-white drop-shadow-lg">Session Complete!</h2>
        <p className="text-white/80 font-semibold mt-1">{msg}</p>
      </div>

      {/* Score card */}
      <div className="kid-card w-full max-w-md p-5 flex flex-col gap-4">
        {/* Summary */}
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="bg-green-50 rounded-2xl p-3">
            <div className="text-3xl font-black text-green-600">{correctCount}</div>
            <div className="text-xs text-green-500 font-bold mt-0.5">Correct</div>
          </div>
          <div className="bg-yellow-50 rounded-2xl p-3">
            <div className="text-3xl font-black text-yellow-500">{totalStars}</div>
            <div className="text-xs text-yellow-500 font-bold mt-0.5">Stars / {maxStars}</div>
          </div>
          <div className="bg-indigo-50 rounded-2xl p-3">
            <div className="text-3xl font-black text-indigo-600">{pct}%</div>
            <div className="text-xs text-indigo-500 font-bold mt-0.5">Score</div>
          </div>
        </div>

        {/* Star bar */}
        <div className="flex justify-center gap-1">
          {Array.from({ length: maxStars }).map((_, i) => (
            <span key={i} className={`text-xl ${i < totalStars ? '' : 'opacity-20'}`}>⭐</span>
          ))}
        </div>

        {/* Per-problem breakdown */}
        <div className="flex flex-col gap-2">
          <p className="text-gray-500 font-bold text-sm uppercase tracking-wide">Problem Breakdown</p>
          {results.map((r, i) => {
            const p = r.problem ?? problems[i];
            return (
              <div
                key={p?.id ?? i}
                className={[
                  'flex items-center gap-3 p-3 rounded-xl',
                  r.isCorrect ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200',
                ].join(' ')}
              >
                <span className="text-xl">{r.isCorrect ? '✅' : '❌'}</span>
                <div className="flex-1">
                  <span className="font-black text-gray-700">{p?.display}</span>
                  <span className="text-gray-400 font-bold"> = </span>
                  <span className={`font-black ${r.isCorrect ? 'text-green-600' : 'text-red-500'}`}>
                    {r.studentAnswer}
                  </span>
                  {!r.isCorrect && (
                    <span className="text-gray-400 text-sm font-semibold ml-1">
                      (should be {p?.answer})
                    </span>
                  )}
                </div>
                <StarRow count={r.stars ?? 0} />
              </div>
            );
          })}
        </div>
      </div>

      {/* Buttons */}
      <div className="w-full max-w-md flex flex-col gap-3">
        <button
          onClick={onPlayAgain}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-indigo-500 to-purple-500
                     text-white font-black text-xl shadow-xl active:scale-95 transition-all"
        >
          Play Again! 🎮
        </button>
        <p className="text-white/60 text-center text-sm font-semibold capitalize">
          Difficulty: {difficulty}
        </p>
      </div>
    </div>
  );
}
