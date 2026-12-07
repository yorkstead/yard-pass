'use client';

import { X } from 'lucide-react';

export function MethodDrawer({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-amber-500 text-slate-950 font-bold flex items-center justify-center font-mono">
              YS
            </div>
            <div>
              <h3 className="font-bold text-slate-950 dark:text-white text-lg">
                The Yorkstead Method in Equipment Rental
              </h3>
              <p className="text-xs text-slate-500">Brandon York · Denver, Colorado · yorkstead.com</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:text-slate-200 text-sm font-semibold"
          >
            ✕ Close
          </button>
        </div>

        <div className="space-y-4 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
            <h4 className="font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider text-xs">
              01. The Ignored Gap
            </h4>
            <p>
              General ERPs handle rental contracts and accounting, but the physical{' '}
              <strong>equipment drop-off at the gate</strong> still runs on carbon paper, grease
              pencils, and memory. The yard attendant checks in 6 excavators on a Friday afternoon; 5
              days later, the office bills a $280 diesel top-off and $500 track damage. Contractors
              dispute it every single week because there was no shared proof at the gate.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
            <h4 className="font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider text-xs">
              02. The Single Engine
            </h4>
            <p>
              <strong>YardPass</strong> handles just this one handoff. An attendant walks around with a
              phone, logs the hour meter, reads the fuel gauge, snaps 4 timestamped quadrant photos,
              pins any damage, and hits Send. The customer receives a zero-login link on their phone or
              signs on glass before leaving the yard.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
            <h4 className="font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider text-xs">
              03. Buy It, or Lease It to Own
            </h4>
            <p>
              YardPass is available two ways: buy it outright, or lease it to own over 12 months, where
              every payment goes toward the balance and nothing else. Either way, your yard keeps its
              customer data private.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 font-bold text-xs"
          >
            Back to YardPass
          </button>
        </div>
      </div>
    </div>
  );
}
