import React from 'react';

/**
 * Displays a progressive hint as an inline card (not a modal overlay).
 * Levels: 1 = gentle nudge, 2 = step-by-step, 3 = full solution.
 */
export default function HintModal({ hint, onClose }) {
  if (!hint) return null;

  const levelColors = {
    1: { bg: 'bg-yellow-50', border: 'border-yellow-300', title: 'text-yellow-700', step: 'bg-yellow-100 text-yellow-800' },
    2: { bg: 'bg-orange-50', border: 'border-orange-300', title: 'text-orange-700', step: 'bg-orange-100 text-orange-800' },
    3: { bg: 'bg-purple-50', border: 'border-purple-300', title: 'text-purple-700', step: 'bg-purple-100 text-purple-800' },
  };
  const c = levelColors[hint.level] ?? levelColors[1];

  return (
    <div className={`animate-pop ${c.bg} border-2 ${c.border} rounded-2xl p-4 flex flex-col gap-3`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{hint.emoji}</span>
          <span className={`font-extrabold text-lg ${c.title}`}>{hint.title}</span>
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${c.step}`}>
            Hint {hint.level}
          </span>
        </div>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 font-extrabold text-xl leading-none"
          aria-label="Close hint"
        >
          ×
        </button>
      </div>

      {/* Main hint text */}
      <p className={`font-semibold text-base ${c.title}`}>{hint.text}</p>

      {/* Step-by-step breakdown */}
      {hint.steps?.length > 0 && (
        <div className="flex flex-col gap-1.5">
          {hint.steps.map((step, i) => (
            <div key={i} className={`rounded-xl px-3 py-2 text-sm font-semibold ${c.step}`}>
              <span className="font-extrabold capitalize mr-1">{step.label}:</span>
              {step.text}
            </div>
          ))}
        </div>
      )}

      {/* Full solution callout */}
      {hint.showFull && (
        <div className="bg-white/80 border border-gray-200 rounded-xl p-3 text-center">
          <p className="text-xs text-gray-500 font-bold uppercase tracking-wide mb-1">Full Answer</p>
          <p className={`text-xl font-black ${c.title}`}>{hint.text}</p>
        </div>
      )}
    </div>
  );
}
