/**
 * Smart Digit Recognizer — Tesseract.js primary + TF.js MNIST fallback
 *
 * Why Tesseract over MNIST for this use case:
 *  • MNIST was trained on thin pencil digits — it systematically confuses
 *    finger-drawn strokes (e.g. thick 5 → reads as 3, 7 → 1, etc.)
 *  • Tesseract is purpose-built OCR: works on diverse handwriting, handles
 *    multi-digit numbers naturally without any segmentation logic
 *
 * Pipeline:
 *  1. Render strokes to a clean high-contrast canvas (2× the display size)
 *  2. Try Tesseract with digits-only whitelist + SINGLE_LINE mode
 *  3. If Tesseract unavailable / returns nothing → fall back to TF.js MNIST
 *     with improved preprocessing (center-of-mass, multi-variant inference)
 */

import { createWorker } from 'tesseract.js';
import * as tf from '@tensorflow/tfjs';

// ─── Tesseract worker (singleton, lazy-init) ──────────────────────────────────

let tWorker     = null;
let tWorkerInit = null;

export async function loadModel() {
  // Kick off Tesseract init (also pre-loads MNIST as background fallback)
  initTesseract();
  loadMnistModel();
}

async function initTesseract() {
  if (tWorker || tWorkerInit) return tWorkerInit;

  tWorkerInit = (async () => {
    try {
      const w = await createWorker('eng', 1, {
        // Suppress verbose progress logs
        logger: () => {},
      });
      await w.setParameters({
        // Only recognise decimal digits — much faster and more accurate
        tessedit_char_whitelist: '0123456789',
        // PSM 7 = single text line; PSM 8 = single word; 13 = raw line
        tessedit_pageseg_mode: '7',
        // Disable dictionary — we don't want word correction on numbers
        load_system_dawg: '0',
        load_freq_dawg:   '0',
      });
      tWorker = w;
      console.log('[MathMagic] Tesseract ready ✓');
      return w;
    } catch (e) {
      console.warn('[MathMagic] Tesseract init failed, using MNIST fallback:', e.message);
      return null;
    }
  })();

  return tWorkerInit;
}

export function isModelReady() {
  return tWorker !== null || mnistModel !== null;
}

// ─── TF.js MNIST fallback ─────────────────────────────────────────────────────

let mnistModel  = null;
let mnistLoading = null;
const CACHE_KEY  = 'indexeddb://mathmagic-mnist-v1';
const MNIST_URLS = [
  'https://storage.googleapis.com/tfjs-models/tfjs/mnist_transfer_cnn_v1/model.json',
  'https://storage.googleapis.com/tfjs-examples/mnist-transfer-cnn/dist/model.json',
];

async function loadMnistModel() {
  if (mnistModel || mnistLoading) return mnistLoading;
  mnistLoading = (async () => {
    try {
      mnistModel = await tf.loadLayersModel(CACHE_KEY);
      console.log('[MathMagic] MNIST loaded from IndexedDB cache ⚡');
      return mnistModel;
    } catch (_) {}
    for (const url of MNIST_URLS) {
      try {
        mnistModel = await tf.loadLayersModel(url);
        try { await mnistModel.save(CACHE_KEY); } catch (_) {}
        console.log('[MathMagic] MNIST loaded from', url);
        return mnistModel;
      } catch (e) {
        console.warn('[MathMagic] MNIST URL failed:', url, e.message);
      }
    }
    return null;
  })();
  return mnistLoading;
}

// ─── Canvas rendering helpers ─────────────────────────────────────────────────

/** Gaussian-weighted stroke smoother to remove finger jitter */
function smoothStroke(pts) {
  if (pts.length < 5) return pts;
  const W = [0.1, 0.2, 0.4, 0.2, 0.1];
  return pts.map((p, i) => {
    let sx = 0, sy = 0, sw = 0;
    W.forEach((w, j) => {
      const idx = i - 2 + j;
      if (idx >= 0 && idx < pts.length) { sx += pts[idx].x * w; sy += pts[idx].y * w; sw += w; }
    });
    return { x: sx / sw, y: sy / sw };
  });
}

/**
 * Renders smoothed strokes onto a fresh canvas.
 * @param scale  — upscale factor (2 for Tesseract, 1 for MNIST)
 * @param lw     — line width in pixels
 */
function renderStrokes(strokes, srcW, srcH, scale = 2, lw = 6) {
  const W = srcW * scale, H = srcH * scale;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth  = lw * scale;
  ctx.lineCap    = 'round';
  ctx.lineJoin   = 'round';

  for (const raw of strokes) {
    const pts = smoothStroke(raw);
    if (!pts.length) continue;
    ctx.beginPath();
    ctx.moveTo(pts[0].x * scale, pts[0].y * scale);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = ((pts[i].x + pts[i + 1].x) / 2) * scale;
      const my = ((pts[i].y + pts[i + 1].y) / 2) * scale;
      ctx.quadraticCurveTo(pts[i].x * scale, pts[i].y * scale, mx, my);
    }
    ctx.lineTo(pts[pts.length - 1].x * scale, pts[pts.length - 1].y * scale);
    ctx.stroke();
  }
  return c;
}

// ─── Tesseract recognition ────────────────────────────────────────────────────

async function recognizeWithTesseract(strokes, srcW, srcH) {
  if (!tWorker && tWorkerInit) await tWorkerInit;
  if (!tWorker) return null;

  // Render at 2× with comfortable stroke width for OCR
  const canvas = renderStrokes(strokes, srcW, srcH, 2, 5);

  // Add extra white border so Tesseract doesn't clip edge digits
  const padded = addPadding(canvas, 20);

  try {
    const { data } = await tWorker.recognize(padded);
    const raw  = (data.text || '').replace(/[^0-9]/g, '').trim();
    if (!raw) return null;
    const number = parseInt(raw, 10);
    return isNaN(number) ? null : {
      number,
      confidence: data.confidence / 100,
      numStr: raw,
      digits: [],
      engine: 'tesseract',
    };
  } catch (e) {
    console.error('[MathMagic] Tesseract recognize error:', e);
    return null;
  }
}

function addPadding(canvas, px) {
  const out = document.createElement('canvas');
  out.width  = canvas.width  + px * 2;
  out.height = canvas.height + px * 2;
  const ctx  = out.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(canvas, px, px);
  return out;
}

// ─── MNIST fallback recognition ───────────────────────────────────────────────

/** Vertical projection histogram → digit bounding boxes */
function projectionSegment(canvas, minGap = 4, minW = 8) {
  const { width, height } = canvas;
  const ctx  = canvas.getContext('2d');
  const data = ctx.getImageData(0, 0, width, height).data;

  const colInk = new Uint32Array(width);
  const rowInk = new Uint32Array(height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (data[(y * width + x) * 4] < 128) { colInk[x]++; rowInk[y]++; }

  let yMin = 0, yMax = height - 1;
  for (let y = 0;         y < height; y++) { if (rowInk[y] > 0) { yMin = y; break; } }
  for (let y = height - 1; y >= 0;   y--) { if (rowInk[y] > 0) { yMax = y; break; } }
  if (yMax <= yMin) return [];

  const runs = [];
  let s = null;
  for (let x = 0; x < width; x++) {
    if (colInk[x] > 0 && s === null) s = x;
    if (colInk[x] === 0 && s !== null) { runs.push([s, x - 1]); s = null; }
  }
  if (s !== null) runs.push([s, width - 1]);
  if (!runs.length) return [];

  const merged = [runs[0].slice()];
  for (let i = 1; i < runs.length; i++) {
    const last = merged[merged.length - 1];
    if (runs[i][0] - last[1] <= minGap) last[1] = runs[i][1];
    else merged.push(runs[i].slice());
  }

  return merged
    .filter(([x1, x2]) => x2 - x1 >= minW)
    .map(([x1, x2]) => ({
      x1: Math.max(0, x1 - 2), x2: Math.min(width - 1, x2 + 2),
      y1: Math.max(0, yMin - 2), y2: Math.min(height - 1, yMax + 2),
    }));
}

function bboxToTensor(srcCanvas, bbox) {
  const { x1, y1, x2, y2 } = bbox;
  const bw = x2 - x1, bh = y2 - y1;
  if (bw <= 0 || bh <= 0) return null;

  // Render digit to 20×20 (MNIST inner box) centered in 28×28
  const tmp = document.createElement('canvas');
  tmp.width = 28; tmp.height = 28;
  const ctx = tmp.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 28, 28);

  const scale = Math.min(18 / bw, 18 / bh);
  const sw = bw * scale, sh = bh * scale;
  ctx.drawImage(srcCanvas, x1, y1, bw, bh,
    Math.round((28 - sw) / 2), Math.round((28 - sh) / 2), sw, sh);

  // Center by center-of-mass (MNIST normalization)
  const d = ctx.getImageData(0, 0, 28, 28).data;
  let sx = 0, sy = 0, tot = 0;
  for (let py = 0; py < 28; py++)
    for (let px = 0; px < 28; px++) {
      const ink = 255 - d[(py * 28 + px) * 4];
      sx += px * ink; sy += py * ink; tot += ink;
    }
  const cmX = tot > 0 ? sx / tot : 14, cmY = tot > 0 ? sy / tot : 14;
  const dx = Math.round(14 - cmX), dy = Math.round(14 - cmY);

  const out = document.createElement('canvas');
  out.width = 28; out.height = 28;
  const oCtx = out.getContext('2d');
  oCtx.fillStyle = '#ffffff';
  oCtx.fillRect(0, 0, 28, 28);
  oCtx.drawImage(tmp, dx, dy);

  return tf.tidy(() => {
    let t = tf.browser.fromPixels(out, 1);
    t = tf.scalar(255).sub(t).div(tf.scalar(255));
    return t.reshape([1, 28, 28, 1]);
  });
}

async function inferMnistDigit(srcCanvas, bbox) {
  if (!mnistModel) return { digit: -1, confidence: 0 };
  const expand = px => ({
    x1: Math.max(0, bbox.x1 - px), x2: bbox.x2 + px,
    y1: Math.max(0, bbox.y1 - px), y2: bbox.y2 + px,
  });
  const variants = [bboxToTensor(srcCanvas, bbox), bboxToTensor(srcCanvas, expand(3))].filter(Boolean);
  let best = -1, bestConf = 0;
  for (const t of variants) {
    try {
      const probs = await mnistModel.predict(t).data();
      probs.forEach((p, i) => { if (p > bestConf) { bestConf = p; best = i; } });
    } finally { t.dispose(); }
  }
  return { digit: best, confidence: bestConf };
}

async function recognizeWithMnist(strokes, srcW, srcH) {
  if (!mnistModel) await loadMnistModel();
  if (!mnistModel) return null;

  // Render thin strokes for MNIST (match training distribution)
  const canvas  = renderStrokes(strokes, srcW, srcH, 1, 2);
  const bboxes  = projectionSegment(canvas);
  if (!bboxes.length) return null;

  const results = [];
  for (const bbox of bboxes) {
    const res = await inferMnistDigit(canvas, bbox);
    if (res.digit >= 0) results.push({ ...res, bbox });
  }
  if (!results.length) return null;
  results.sort((a, b) => a.bbox.x1 - b.bbox.x1);

  const numStr = results.map(r => r.digit).join('');
  const number = parseInt(numStr, 10);
  const confidence = results.reduce((s, r) => s + r.confidence, 0) / results.length;
  return isNaN(number) ? null : { number, confidence, digits: results, numStr, engine: 'mnist' };
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Recognise a handwritten number from the canvas.
 * Tries Tesseract first; falls back to MNIST CNN if unavailable.
 */
export async function recognizeNumber(canvas, strokes) {
  if (!strokes?.length) return { number: null, confidence: 0, digits: [] };

  // Kick off both engines in parallel; Tesseract is primary
  if (!tWorker) initTesseract();
  if (!mnistModel) loadMnistModel();

  const W = canvas?.width  || 400;
  const H = canvas?.height || 160;

  // Primary: Tesseract
  const tesseractResult = await recognizeWithTesseract(strokes, W, H);
  if (tesseractResult?.number != null) return tesseractResult;

  // Fallback: MNIST
  const mnistResult = await recognizeWithMnist(strokes, W, H);
  if (mnistResult?.number != null) return mnistResult;

  return { number: null, confidence: 0, digits: [], error: 'model_unavailable' };
}
