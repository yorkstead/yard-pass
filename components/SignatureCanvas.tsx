'use client';

import React, { useRef, useState, useEffect } from 'react';
import { RotateCcw, Check, PenTool } from 'lucide-react';

interface SignatureCanvasProps {
  onSave: (dataUrl: string) => void;
  onClear?: () => void;
  initialSignature?: string;
  signeeName?: string;
  /** The one-tap demo signature only exists outside pilot mode. */
  demoMode?: boolean;
}

export function SignatureCanvas({
  onSave,
  onClear,
  initialSignature,
  signeeName,
  demoMode = false,
}: SignatureCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hasDrawnRef = useRef(Boolean(initialSignature));
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(Boolean(initialSignature));
  const [lastPoint, setLastPoint] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle high DPI displays
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;

    // If initial signature exists, draw it
    if (initialSignature && initialSignature.startsWith('data:image')) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, rect.width, rect.height);
      };
      img.src = initialSignature;
    }
  }, [initialSignature]);

  const getCoordinates = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();

    if ('touches' in e && e.touches.length > 0) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top,
      };
    } else if ('clientX' in e) {
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    }
    return { x: 0, y: 0 };
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    isDrawingRef.current = true;
    setIsDrawing(true);
    const coords = getCoordinates(e);
    lastPointRef.current = coords;
    setLastPoint(coords);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    // Refs, not state: a fast drag must not lose its first strokes.
    if (!isDrawingRef.current || !lastPointRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const coords = getCoordinates(e);

    ctx.beginPath();
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(coords.x, coords.y);
    ctx.stroke();

    lastPointRef.current = coords;
    setLastPoint(coords);
    hasDrawnRef.current = true;
    setHasDrawn(true);
  };

  const stopDrawing = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    setIsDrawing(false);
    lastPointRef.current = null;
    setLastPoint(null);
    const canvas = canvasRef.current;
    if (canvas && hasDrawnRef.current) {
      onSave(canvas.toDataURL('image/png'));
    }
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    hasDrawnRef.current = false;
    setHasDrawn(false);
    onClear?.();
  };

  const handleApplyPresetSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;

    // Smooth signature simulation curve
    ctx.beginPath();
    ctx.moveTo(30, rect.height * 0.65);
    ctx.bezierCurveTo(70, rect.height * 0.2, 110, rect.height * 0.8, 150, rect.height * 0.5);
    ctx.bezierCurveTo(180, rect.height * 0.3, 210, rect.height * 0.7, 260, rect.height * 0.45);
    ctx.bezierCurveTo(280, rect.height * 0.35, 300, rect.height * 0.6, 330, rect.height * 0.55);
    ctx.stroke();

    hasDrawnRef.current = true;
    setHasDrawn(true);
    onSave(canvas.toDataURL('image/png'));
  };

  return (
    <div className="space-y-3">
      <div className="relative rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 overflow-hidden shadow-inner">
        <canvas
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
          className="w-full h-36 touch-none cursor-crosshair block"
        />

        {/* Signature guideline line */}
        <div className="pointer-events-none absolute bottom-7 left-6 right-6 flex items-center justify-between border-b border-slate-300 dark:border-slate-700 pb-1 text-[11px] font-mono text-slate-400">
          <span>Sign above the line</span>
          <span>{signeeName ? `Signee: ${signeeName}` : 'Authorized Representative'}</span>
        </div>

        {!hasDrawn && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 text-slate-400 dark:text-slate-500 text-xs">
            <PenTool className="size-4" />
            <span>Draw signature with finger or mouse</span>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 text-xs">
        <button
          type="button"
          onClick={handleClear}
          disabled={!hasDrawn}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
        >
          <RotateCcw className="size-3.5" />
          Clear Pad
        </button>

        {demoMode && (
          <button
            type="button"
            onClick={handleApplyPresetSignature}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-700 font-medium transition-colors"
          >
            <Check className="size-3.5 text-amber-600 dark:text-amber-400" />
            Fill Fast Demo Sign-Off
          </button>
        )}
      </div>
    </div>
  );
}
