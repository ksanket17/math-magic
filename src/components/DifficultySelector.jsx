import React, { useState } from 'react';

const DIFFICULTIES = [
  {
    id: 'easy',
    label: 'Easy',
    emoji: '🌱',
    desc: 'Single-digit numbers',
    color: 'from-green-400 to-emerald-500',
    bg: 'bg-green-50',
    ring: 'ring-green-400',
    textColor: 'text-green-700',
  },
  {
    id: 'medium',
    label: 'Medium',
    emoji: '🚀',
    desc: '2-digit numbers',
    color: 'from-yellow-400 to-orange-400',
    bg: 'bg-yellow-50',
    ring: 'ring-yellow-400',
    textColor: 'text-yellow-700',
  },
  {
    id: 'hard',
    label: 'Hard',
    emoji: '🔥',
    desc: '3-digit with carry/borrow',
    color: 'from-red-400 to-pink-500',
    bg: 'bg-red-50',
    ring: 'ring-red-400',
    textColor: 'text-red-700',
  },
];

export default function DifficultySelector({ onStart }) {
  const [selected, setSelected] = useState('easy');

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 gap-8">
      {/* Title */}
      <div className="text-center animate-pop">
        <div className="text-6xl mb-2">🧮</div>
        <h1 className="text-5xl font-black text-white drop-shadow-lg">Math Magic!</h1>
        <p className="text-white/80 text-xl mt-2 font-semibold">Write your answers — we'll check them!</p>
      </div>

      {/* Difficulty cards */}
      <div className="w-full max-w-md flex flex-col gap-4">
        {DIFFICULTIES.map((d) => (
          <button
            key={d.id}
            onClick={() => setSelected(d.id)}
            className={[
              'flex items-center gap-4 p-4 rounded-2xl border-4 transition-all duration-150',
              'active:scale-95 select-none text-left w-full',
              selected === d.id
                ? `${d.bg} ${d.ring} ring-4 shadow-xl scale-105`
                : 'bg-white/90 border-transparent shadow-md',
            ].join(' ')}
          >
            <span className="text-4xl">{d.emoji}</span>
            <div>
              <div className={`font-extrabold text-xl ${selected === d.id ? d.textColor : 'text-gray-800'}`}>
                {d.label}
              </div>
              <div className="text-sm text-gray-500 font-semibold">{d.desc}</div>
            </div>
            {selected === d.id && (
              <span className="ml-auto text-2xl">✅</span>
            )}
          </button>
        ))}
      </div>

      {/* Start button */}
      <button
        onClick={() => onStart(selected)}
        className={[
          'px-12 py-4 rounded-3xl text-white font-black text-2xl shadow-2xl',
          'transition-all duration-150 active:scale-95',
          'bg-gradient-to-r',
          DIFFICULTIES.find(d => d.id === selected)?.color ?? 'from-indigo-500 to-purple-500',
        ].join(' ')}
      >
        Let's Go! 🎯
      </button>

      <p className="text-white/60 text-sm font-semibold">5 problems per session</p>
    </div>
  );
}
