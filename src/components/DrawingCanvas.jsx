import React, {
  useRef, useState, useEffect, useCallback, forwardRef, useImperativeHandle,
} from 'react';

/**
 * DrawingCanvas — touch/mouse/stylus canvas for handwritten answers.
 *
 * Exposes via ref:
 *   .clear()        — wipe the canvas
 *   .getStrokes()   — return recorded strokes  [[ {x,y}, … ], …]
 *   .getCanvas()    — return the HTMLCanvasElement
 *   .overlayResult(isCorrect, errorDetails) — draw visual feedback on canvas
 *
 * Props:
 *   disabled    — disables drawing when true
 *   onStrokeEnd — called after each stroke completes
 */
const DrawingCanvas = forwardRef(function DrawingCanvas(
  { disabled = false, onStrokeEnd },
  ref,
) {
  const canvasRef  = useRef(null);
  const strokes    = useRef([]);          // completed strokes
  const curStroke  = useRef([]);          // in-progress points
  const isDrawing  = useRef(false);
  const lastPoint  = useRef(null);
  const raf        = useRef(null);

  // ─── Canvas sizing ──────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      // Only resize if dimensions have actually changed to avoid clearing on re-renders
      if (canvas.width !== rect.width || canvas.height !== rect.height) {
        // Save and restore image data on resize
        const img = canvas.toDataURL();
        canvas.width  = rect.width;
        canvas.height = rect.height;
        const ctx = canvas.getContext('2d');
        initCtx(ctx);
        const image = new Image();
        image.onload = () => ctx.drawImage(image, 0, 0);
        image.src = img;
      }
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();
    return () => ro.disconnect();
  }, []);

  function initCtx(ctx) {
    ctx.lineCap   = 'round';
    ctx.lineJoin  = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#1e1b4b'; // dark indigo ink
  }

  // ─── Coordinate helpers ─────────────────────────────────────────────────────
  function getPoint(e) {
    const canvas = canvasRef.current;
    const rect   = canvas.getBoundingClientRect();
    const scaleX = canvas.width  / rect.width;
    const scaleY = canvas.height / rect.height;
    const src = e.touches ? e.touches[0] : e;
    return {
      x: (src.clientX - rect.left) * scaleX,
      y: (src.clientY - rect.top)  * scaleY,
    };
  }

  // ─── Drawing ────────────────────────────────────────────────────────────────
  function startDraw(e) {
    if (disabled) return;
    e.preventDefault();
    isDrawing.current = true;
    const pt = getPoint(e);
    curStroke.current = [pt];
    lastPoint.current = pt;

    const ctx = canvasRef.current.getContext('2d');
    initCtx(ctx);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 2, 0, Math.PI * 2);
    ctx.fillStyle = '#1e1b4b';
    ctx.fill();
  }

  function continueDraw(e) {
    if (!isDrawing.current || disabled) return;
    e.preventDefault();
    const pt = getPoint(e);
    curStroke.current.push(pt);

    // Smooth with quadratic bezier
    if (raf.current) cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      initCtx(ctx);
      const pts = curStroke.current;
      if (pts.length < 2) return;

      ctx.beginPath();
      ctx.moveTo(pts[pts.length - 2].x, pts[pts.length - 2].y);
      if (pts.length >= 3) {
        const mid = {
          x: (pts[pts.length - 2].x + pts[pts.length - 1].x) / 2,
          y: (pts[pts.length - 2].y + pts[pts.length - 1].y) / 2,
        };
        ctx.quadraticCurveTo(pts[pts.length - 2].x, pts[pts.length - 2].y, mid.x, mid.y);
      } else {
        ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    });
  }

  function endDraw(e) {
    if (!isDrawing.current) return;
    e?.preventDefault();
    isDrawing.current = false;
    if (curStroke.current.length > 0) {
      strokes.current.push([...curStroke.current]);
      curStroke.current = [];
      onStrokeEnd?.(strokes.current);
    }
  }

  // ─── Imperative API ─────────────────────────────────────────────────────────
  useImperativeHandle(ref, () => ({
    clear() {
      strokes.current   = [];
      curStroke.current = [];
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    },
    getStrokes() {
      return strokes.current;
    },
    getCanvas() {
      return canvasRef.current;
    },
    /**
     * Draw feedback overlay on the canvas.
     * @param {'correct'|'wrong'} status
     * @param {Array} errorDetails  - from errorAnalyzer
     */
    overlayResult(status, errorDetails = []) {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');

      if (status === 'correct') {
        // Green checkmark pulse
        ctx.save();
        ctx.globalAlpha = 0.15;
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();

        ctx.save();
        ctx.font = `bold ${Math.min(canvas.width, canvas.height) * 0.5}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.globalAlpha = 0.25;
        ctx.fillText('✓', canvas.width / 2, canvas.height / 2);
        ctx.restore();
      } else {
        // Red tint
        ctx.save();
        ctx.globalAlpha = 0.1;
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();

        // Circle each incorrect column cluster
        errorDetails.forEach((detail) => {
          // If we have bbox data, circle the digit
          // Otherwise draw a general indicator
          ctx.save();
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 3;
          ctx.setLineDash([6, 3]);
          // Draw an animated circle around bottom-right area as a hint marker
          const r = 18;
          const cx = canvas.width  - 30 - (detail.col ?? 0) * 25;
          const cy = canvas.height - 30;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        });
      }
    },
  }));

  // ─── Render ─────────────────────────────────────────────────────────────────
  return (
    <canvas
      ref={canvasRef}
      className={[
        'w-full rounded-2xl bg-white/95 block',
        'transition-shadow duration-300',
        disabled ? 'opacity-70 cursor-not-allowed' : 'cursor-crosshair',
      ].join(' ')}
      style={{ minHeight: 140, touchAction: 'none' }}
      onMouseDown={startDraw}
      onMouseMove={continueDraw}
      onMouseUp={endDraw}
      onMouseLeave={endDraw}
      onTouchStart={startDraw}
      onTouchMove={continueDraw}
      onTouchEnd={endDraw}
    />
  );
});

export default DrawingCanvas;
