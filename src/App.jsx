import React, { useState, useCallback } from 'react';
import DifficultySelector from './components/DifficultySelector';
import ProblemSession from './components/ProblemSession';
import SessionResults from './components/SessionResults';
import { generateSession } from './utils/problemGenerator';
import { loadModel } from './utils/digitRecognizer';

const PROBLEM_COUNT = 5;

// Pre-load the TF.js model in the background as soon as the app mounts
loadModel();

export default function App() {
  const [screen, setScreen] = useState('setup'); // 'setup' | 'session' | 'results'
  const [difficulty, setDifficulty] = useState('easy');
  const [problems,   setProblems]   = useState([]);
  const [results,    setResults]    = useState([]);

  const startSession = useCallback((diff) => {
    setDifficulty(diff);
    setProblems(generateSession(diff, PROBLEM_COUNT));
    setResults([]);
    setScreen('session');
  }, []);

  const completeSession = useCallback((sessionResults) => {
    setResults(sessionResults);
    setScreen('results');
  }, []);

  const playAgain = useCallback(() => setScreen('setup'), []);

  return (
    <div className="min-h-screen font-kid bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-400">
      {screen === 'setup' && (
        <DifficultySelector onStart={startSession} />
      )}
      {screen === 'session' && (
        <ProblemSession
          problems={problems}
          difficulty={difficulty}
          onComplete={completeSession}
        />
      )}
      {screen === 'results' && (
        <SessionResults
          results={results}
          problems={problems}
          difficulty={difficulty}
          onPlayAgain={playAgain}
        />
      )}
    </div>
  );
}
