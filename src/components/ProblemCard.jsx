import React, { useRef, useState, useCallback, useEffect } from 'react';
import DrawingCanvas from './DrawingCanvas';
import FeedbackPanel from './FeedbackPanel';
import HintModal from './HintModal';
import { recognizeNumber, isModelReady } from '../utils/digitRecognizer';
import { analyzeError } from '../utils/errorAnalyzer';
import { generateHints } from '../utils/hintGenerator';

const OP_COLORS = {
  addition:       'text-blue-600',
  subtraction:    'text-red-500',
  multiplication: 'text-purple-600',
  division:       'text-green-600',
};

const OP_BG = {
  addition:       'from-blue-400 to-cyan-400',
  subtraction:    'from-red-400 to-rose-400',
  multiplication: 'from-purple-400 to-violet-500',
  division:       'from-green-400 to-emerald-500',
};

export default function ProblemCard({ problem, problemNumber, onDone }) {
  const canvasRef      = useRef(null);
  const [phase, setPhase]         = useState('idle');        // idle | recognizing | feedback | done
  const [recognizedNum, setRecognized]   = useState(null);
  const [confidence, setConfidence]      = useState(null);
  const [manualInput, setManual]         = useState('');
  const [useManual, setUseManual]        = useState(false);
  const [analysis, setAnalysis]          = useState(null);
  const [hints, setHints]                = useState([]);
  const [hintLevel, setHintLevel]        = useState(0);
  const [hasStrokes, setHasStrokes]      = useState(false);
  const [modelAvail, setModelAvail]      = useState(true);
  const [attempts, setAttempts]          = useState(0);
  const [stars, setStars]                = useState(null);
  const [editingReading, setEditReading] = useState(false);  // inline correction

  // Pre-check model availability
  useEffect(() => {
    const id = setInterval(() => {
      if (isModelReady()) {
        setModelAvail(true);
        clearInterval(id);
      }
    }, 500);
    // After 10s (IndexedDB cache is fast; remote needs more time), fall back to manual
    const timeout = setTimeout(() => {
      if (!isModelReady()) {
        setModelAvail(false);
        setUseManual(true);
      }
      clearInterval(id);
    }, 10000);
    return () => { clearInterval(id); clearTimeout(timeout); };
  }, []);

  const handleStrokeEnd = useCallback((strokes) => {
    setHasStrokes(strokes.length > 0);
  }, []);

  // ─── Submit answer ──────────────────────────────────────────────────────────
  const handleCheck = useCallback(async () => {
    if (phase === 'feedback') {
      // Already showing result — clear and retry
      canvasRef.current?.clear();
      setPhase('idle');
      setHasStrokes(false);
      setManual('');
      setAnalysis(null);
      setHintLevel(0);
      setHints([]);
      setRecognized(null);
      setConfidence(null);
      setEditReading(false);
      return;
    }

    let studentAnswer = null;

    if (useManual || !hasStrokes) {
      // Use manual input
      const parsed = parseInt(manualInput.trim(), 10);
      if (isNaN(parsed)) return; // nothing to submit
      studentAnswer = parsed;
    } else {
      // Run OCR
      setPhase('recognizing');
      try {
        const canvas  = canvasRef.current?.getCanvas();
        const strokes = canvasRef.current?.getStrokes() ?? [];
        const result  = await recognizeNumber(canvas, strokes);

        if (result.error === 'model_unavailable' || result.number === null) {
          setUseManual(true);
          setPhase('idle');
          return;
        }
        studentAnswer = result.number;
        setRecognized(result.number);
        setConfidence(result.confidence);

        // Low confidence (< 60%) — pause and let user confirm/correct
        if (result.confidence < 0.6) {
          setManual(String(result.number));
          setEditReading(true);
          setPhase('idle');
          return;
        }
      } catch (err) {
        console.error(err);
        setUseManual(true);
        setPhase('idle');
        return;
      }
    }

    // Evaluate
    const att = attempts + 1;
    setAttempts(att);
    const result = analyzeError(problem, studentAnswer);
    setAnalysis(result);

    // Overlay visual on canvas
    canvasRef.current?.overlayResult(
      result.isCorrect ? 'correct' : 'wrong',
      result.details ?? [],
    );

    if (result.isCorrect) {
      // Stars: 3 for first try, 2 for second, 1 for third+
      setStars(att === 1 ? 3 : att === 2 ? 2 : 1);
      setPhase('done');
    } else {
      // Generate hints lazily
      setHints(generateHints(problem, result));
      setPhase('feedback');
    }
  }, [phase, useManual, hasStrokes, manualInput, problem, attempts]);

  // ─── Next problem ───────────────────────────────────────────────────────────
  const handleNext = useCallback(() => {
    onDone({
      problem,
      isCorrect: analysis?.isCorrect ?? false,
      studentAnswer: analysis?.studentAnswer,
      attempts,
      stars: stars ?? 0,
      hintsUsed: hintLevel,
    });
  }, [onDone, problem, analysis, attempts, stars, hintLevel]);

  // ─── Hint flow ──────────────────────────────────────────────────────────────
  const showNextHint = useCallback(() => {
    setHintLevel(l => Math.min(l + 1, hints.length));
  }, [hints.length]);

  const currentHint = hintLevel > 0 ? hints[hintLevel - 1] : null;

  // ─── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="flex-1 flex flex-col gap-3 animate-pop">
      {/* Problem display card */}
      <div className="kid-card p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-gray-400 font-bold text-sm">Problem {problemNumber}</span>
          <span className={`font-black text-sm px-3 py-1 rounded-full text-white bg-gradient-to-r ${OP_BG[problem.operation]}`}>
            {problem.operation}
          </span>
        </div>

        {/* The math problem — BIG */}
        <div className="text-center py-3">
          <span className={`font-black text-5xl md:text-6xl ${OP_COLORS[problem.operation]}`}>
            {problem.display}
          </span>
          <span className="font-black text-5xl md:text-6xl text-gray-300"> = ?</span>
        </div>

        {/* Recognized number preview */}
        {phase === 'recognizing' && (
          <div className="text-center mt-2 text-indigo-400 font-bold text-sm animate-pulse2">
            🔍 Reading your writing…
          </div>
        )}
        {recognizedNum !== null && phase !== 'idle' && !useManual && !editingReading && (
          <div className="flex items-center justify-center gap-2 mt-2">
            <span className="text-gray-500 text-sm font-semibold">I read:</span>
            <span className="font-black text-xl text-indigo-600">{recognizedNum}</span>
            {confidence !== null && (
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                confidence > 0.85 ? 'bg-green-100 text-green-600'
                : confidence > 0.6 ? 'bg-yellow-100 text-yellow-600'
                : 'bg-red-100 text-red-500'}`}>
                {Math.round(confidence * 100)}%
              </span>
            )}
            <button
              onClick={() => { setEditReading(true); setManual(String(recognizedNum)); }}
              className="text-xs text-gray-400 hover:text-red-400 underline transition-colors"
            >
              wrong?
            </button>
          </div>
        )}
        {/* Inline correction when confidence is low or user says wrong */}
        {editingReading && recognizedNum !== null && (
          <div className="flex items-center gap-2 mt-2 animate-pop">
            <span className="text-orange-500 text-sm font-bold">Correct it:</span>
            <input
              type="number" inputMode="numeric" pattern="[0-9]*"
              value={manualInput}
              onChange={e => setManual(e.target.value)}
              autoFocus
              className="w-28 border-2 border-orange-300 rounded-xl px-3 py-1.5 text-xl
                         font-black text-center focus:outline-none focus:border-orange-500"
            />
            <button
              onClick={() => { setUseManual(true); setEditReading(false); }}
              className="bg-orange-400 text-white font-extrabold px-3 py-1.5 rounded-xl
                         text-sm active:scale-95 transition-all"
            >
              Use this
            </button>
          </div>
        )}
      </div>

      {/* Canvas area */}
      <div className="kid-card p-3 flex flex-col gap-2">
        <div className="flex items-center justify-between mb-1">
          <p className="text-gray-500 font-bold text-sm">✏️ Write your answer below</p>
          {hasStrokes && phase !== 'done' && (
            <button
              onClick={() => {
                canvasRef.current?.clear();
                setHasStrokes(false);
                setRecognized(null);
                setConfidence(null);
                setEditReading(false);
                setManual('');
              }}
              className="text-xs text-gray-400 hover:text-red-400 font-bold transition-colors"
            >
              🗑️ Clear
            </button>
          )}
        </div>

        <DrawingCanvas
          ref={canvasRef}
          disabled={phase === 'done' || phase === 'recognizing'}
          onStrokeEnd={handleStrokeEnd}
        />

        {/* Manual / fallback input */}
        {(useManual || !modelAvail) && (
          <div className="flex items-center gap-2 mt-1">
            <span className="text-gray-500 text-sm font-semibold">Type answer:</span>
            <input
              type="number"
              inputMode="numeric"
              pattern="[0-9]*"
              value={manualInput}
              onChange={e => setManual(e.target.value)}
              disabled={phase === 'done'}
              className="flex-1 border-2 border-indigo-200 rounded-xl px-3 py-2 text-xl font-black text-center
                         focus:outline-none focus:border-indigo-400 disabled:opacity-50"
              placeholder="?"
            />
            {!modelAvail && (
              <span className="text-xs text-gray-400 font-semibold">
                (OCR unavailable)
              </span>
            )}
          </div>
        )}

        {/* Toggle to manual if model available */}
        {modelAvail && !useManual && phase !== 'done' && (
          <button
            onClick={() => setUseManual(true)}
            className="text-xs text-gray-400 hover:text-indigo-500 font-semibold self-center mt-0.5 transition-colors"
          >
            Can't read my writing? Type instead
          </button>
        )}
      </div>

      {/* Feedback */}
      {(phase === 'feedback' || phase === 'done') && analysis && (
        <FeedbackPanel
          analysis={analysis}
          problem={problem}
          onNextHint={showNextHint}
          hintLevel={hintLevel}
          maxHints={hints.length}
        />
      )}

      {/* Hints */}
      {currentHint && (
        <HintModal
          hint={currentHint}
          onClose={() => setHintLevel(l => l - 1)}
        />
      )}

      {/* Stars display on correct */}
      {phase === 'done' && stars !== null && (
        <div className="kid-card p-4 flex flex-col items-center gap-2 animate-celebrate">
          <div className="flex gap-1 text-3xl">
            {[1,2,3].map(n => (
              <span key={n} className={n <= stars ? '' : 'opacity-25'}>⭐</span>
            ))}
          </div>
          <p className="text-gray-600 font-bold text-sm">
            {stars === 3 ? 'Perfect! First try!' : stars === 2 ? 'Great job!' : 'You got it!'}
          </p>
        </div>
      )}

      {/* Action button */}
      <button
        onClick={phase === 'done' ? handleNext : handleCheck}
        disabled={
          phase === 'recognizing' ||
          (phase === 'idle' && !hasStrokes && !manualInput.trim())
        }
        className={[
          'w-full py-4 rounded-2xl font-black text-xl text-white shadow-xl transition-all',
          'active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed',
          phase === 'done'
            ? 'bg-gradient-to-r from-green-400 to-emerald-500'
            : phase === 'feedback'
              ? 'bg-gradient-to-r from-orange-400 to-amber-400'
              : 'bg-gradient-to-r from-indigo-500 to-purple-500',
        ].join(' ')}
      >
        {phase === 'done'       ? 'Next Problem →'  :
         phase === 'feedback'   ? '🔄 Try Again'    :
         phase === 'recognizing'? 'Reading…'         :
                                  'Check Answer ✓'}
      </button>
    </div>
  );
}
