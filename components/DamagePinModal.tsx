'use client';

import { useState } from 'react';
import { DamageSeverity } from '@/lib/domain/types';
import { X, AlertTriangle, ShieldAlert, DollarSign } from 'lucide-react';

export interface DamagePinDraft {
  viewAngle: 'front' | 'cab' | 'tracks' | 'rear';
  xPercent: number;
  yPercent: number;
  severity: DamageSeverity;
  title: string;
  notes: string;
  estimatedCostCents: number;
}

interface DamagePinModalProps {
  viewAngle: 'front' | 'cab' | 'tracks' | 'rear';
  clickPosition: { x: number; y: number };
  photoId?: string | null;
  onSave: (annotation: DamagePinDraft) => void;
  onClose: () => void;
}

export function DamagePinModal({
  viewAngle,
  clickPosition,
  onSave,
  onClose,
}: DamagePinModalProps) {
  const [title, setTitle] = useState('');
  const [severity, setSeverity] = useState<DamageSeverity>('repair_needed');
  const [notes, setNotes] = useState('');
  const [estimatedCost, setEstimatedCost] = useState('150');

  const presetTitles = [
    'Deep Track Tread Cut / Gouge',
    'Bent Bucket Cutting Edge / Tooth',
    'Hydraulic Fitting Oil Weep',
    'Boom Paint Scrape & Dent',
    'Broken Mirror / Light Housing',
    'Missing Pin / Safety Latch',
  ];

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;

    onSave({
      viewAngle,
      xPercent: clickPosition.x,
      yPercent: clickPosition.y,
      severity,
      title: title.trim(),
      notes: notes.trim(),
      estimatedCostCents: Math.max(0, Math.round((parseFloat(estimatedCost) || 0) * 100)),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="size-4" />
            </span>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
                Pin Damage / Wear Item
              </h3>
              <p className="text-xs text-slate-500">Angle: {viewAngle.toUpperCase()} quadrant</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="size-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Issue or Discrepancy
            </label>
            <input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Gouge in rubber track tread"
              required
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {presetTitles.map((preset) => (
                <button
                  type="button"
                  key={preset}
                  onClick={() => setTitle(preset)}
                  className="px-2 py-0.5 rounded text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-amber-50 dark:bg-amber-950/40 hover:text-amber-700 dark:hover:text-amber-300 border border-slate-200 dark:border-slate-700 transition-colors"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setSeverity('minor_wear')}
              className={`p-2 rounded-xl border text-xs text-left transition-all ${
                severity === 'minor_wear'
                  ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300 font-semibold'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              <div className="text-[11px] uppercase tracking-wide">Minor Wear</div>
              <div className="text-[10px] opacity-75">Notice only</div>
            </button>
            <button
              type="button"
              onClick={() => setSeverity('repair_needed')}
              className={`p-2 rounded-xl border text-xs text-left transition-all ${
                severity === 'repair_needed'
                  ? 'border-orange-500 bg-orange-500/10 text-orange-700 dark:text-orange-300 font-semibold'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              <div className="text-[11px] uppercase tracking-wide">Repair Bill</div>
              <div className="text-[10px] opacity-75">Shop service</div>
            </button>
            <button
              type="button"
              onClick={() => setSeverity('safety_critical')}
              className={`p-2 rounded-xl border text-xs text-left transition-all ${
                severity === 'safety_critical'
                  ? 'border-red-500 bg-red-500/10 text-red-700 dark:text-red-300 font-semibold'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              <div className="text-[11px] uppercase tracking-wide flex items-center gap-1">
                <ShieldAlert className="size-3" /> Critical
              </div>
              <div className="text-[10px] opacity-75">Red tag unit</div>
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Estimated Shop Repair Cost ($)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-slate-400 text-xs">
                <DollarSign className="size-3.5" />
              </span>
              <input
                type="number"
                min="0"
                step="25"
                value={estimatedCost}
                onChange={(event) => setEstimatedCost(event.target.value)}
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Technician Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="e.g. Customer acknowledged rock struck bucket during trench backfill."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!title.trim()}
              className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 font-medium text-xs hover:bg-slate-800 dark:hover:bg-amber-400 disabled:opacity-40"
            >
              Pin to Inspection Photo
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
