import React, { useState, useCallback } from 'react';
import ProblemCard from './ProblemCard';

export default function ProblemSession({ problems, difficulty, onComplete }) {
  const [index, setIndex]     = useState(0);
  const [results, setResults] = useState([]);

  const handleProblemDone = useCallback((result) => {
    const updated = [...results, result];
    setResults(updated);

    if (index + 1 >= problems.length) {
      onComplete(updated);
    } else {
      setIndex(i => i + 1);
    }
  }, [results, index, problems.length, onComplete]);

  const problem = problems[index];
  if (!problem) return null;

  const progress = index / problems.length;

  return (
    <div className="min-h-screen flex flex-col p-3 gap-3 max-w-2xl mx-auto">
      {/* Header row */}
      <div className="flex items-center justify-between pt-2">
        {/* Progress dots */}
        <div className="flex gap-2">
          {problems.map((_, i) => (
            <div
              key={i}
              className={[
                'w-3 h-3 rounded-full transition-all duration-300',
                i < index  ? 'bg-green-400 scale-110' :
                i === index ? 'bg-white scale-125 shadow-lg' :
                              'bg-white/30',
              ].join(' ')}
            />
          ))}
        </div>
        {/* Score */}
        <div className="bg-white/20 text-white font-extrabold px-4 py-1 rounded-full text-sm">
          {index + 1} / {problems.length}
        </div>
        {/* Difficulty badge */}
        <div className="bg-white/20 text-white font-bold px-3 py-1 rounded-full text-sm capitalize">
          {difficulty}
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-2 bg-white/20 rounded-full overflow-hidden">
        <div
          className="h-full bg-white rounded-full transition-all duration-500 ease-out"
          style={{ width: `${progress * 100}%` }}
        />
      </div>

      {/* Problem */}
      <ProblemCard
        key={problem.id}
        problem={problem}
        problemNumber={index + 1}
        onDone={handleProblemDone}
      />
    </div>
  );
}
