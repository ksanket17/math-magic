# Math Magic 🧮

A production-ready, mobile-first math practice app for children featuring **handwriting recognition**, **intelligent error analysis**, and a **progressive hint system**.

## Features

| Feature | Details |
|---|---|
| **Handwriting Input** | Draw answers on a canvas (finger / stylus / mouse) |
| **OCR Recognition** | TensorFlow.js MNIST CNN — segments multi-digit numbers |
| **Smart Error Analysis** | Detects carry errors, borrow errors, column-by-column mistakes |
| **3-Level Hints** | Gentle nudge → step-by-step → full worked solution |
| **4 Operations** | Addition, Subtraction, Multiplication, Division |
| **3 Difficulty Levels** | Easy (1-digit), Medium (2-digit), Hard (3-digit carry/borrow) |
| **Star Scoring** | 3 stars first try, 2 stars second, 1 star after hints |
| **Session Results** | Per-problem breakdown with score % and star total |
| **Fallback Input** | Numeric keyboard fallback if OCR fails or is unavailable |
| **Mobile-First** | Responsive, touch-optimised, no zoom on mobile |

## Quick Start

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## Tech Stack

- **React 18** + **Vite** — fast HMR, ES module build
- **Tailwind CSS** — utility-first, kid-friendly UI
- **TensorFlow.js** — MNIST digit recognition (loads weights on first use)
- **HTML5 Canvas** — smooth Bézier-curve drawing, touch + mouse + stylus

## Architecture

```
src/
├── App.jsx                      # Screen router (setup → session → results)
├── components/
│   ├── DifficultySelector.jsx   # Welcome / difficulty picker screen
│   ├── ProblemSession.jsx       # Session wrapper, progress bar
│   ├── ProblemCard.jsx          # Per-problem controller (OCR flow + hints)
│   ├── DrawingCanvas.jsx        # Canvas drawing + imperative API (clear / overlay)
│   ├── FeedbackPanel.jsx        # Correct / wrong result + error details
│   ├── HintModal.jsx            # Progressive hint card (levels 1–3)
│   └── SessionResults.jsx       # End-of-session summary
└── utils/
    ├── problemGenerator.js      # Random problem generation, balanced sessions
    ├── digitRecognizer.js       # TF.js model load, stroke segmentation, inference
    ├── errorAnalyzer.js         # Rule-based column analysis (carry/borrow detection)
    └── hintGenerator.js         # Three-level hint text for each operation
```

## Handwriting Recognition

1. **Stroke capture** — each pen-down→pen-up is one stroke
2. **Segmentation** — strokes are clustered by horizontal proximity (gap ≤ 20 px)
3. **Pre-processing** — each cluster is cropped, padded, scaled to 28×28, inverted (MNIST expects white-on-black)
4. **Inference** — MNIST CNN from TF.js Hub; argmax of softmax gives the digit
5. **Assembly** — clusters sorted left→right, digits concatenated into the answer integer

If the model is unavailable (no network, CDN blocked) the app automatically falls back to a numeric keyboard input — the full error analysis and hint system still work.

## Error Analysis Examples

**Carry Error (Addition)**
```
  248
+ 197
-----
  335  ← student wrote (forgot carry in tens)
```
Feedback: *"Tens column: 4 + 9 + 1 (carry) = 14 — you forgot to add the carried 1!"*

**Borrow Error (Subtraction)**
```
  315
-  78
-----
  247  ← student wrote (forgot to borrow in tens)
```
Feedback: *"Tens column: 1 < 7, borrow → 11 − 7 = 4, not 4... hundreds becomes 2"*

## Performance Notes

- TF.js model is loaded once, cached in memory for the session
- Canvas uses `requestAnimationFrame` for drawing — no input lag
- All recognition runs client-side; no network required after model load
- Tailwind purges unused CSS at build time — small CSS bundle

## Browser Support

Chrome 90+, Safari 14+, Firefox 88+, Edge 90+ (all modern mobile browsers).
