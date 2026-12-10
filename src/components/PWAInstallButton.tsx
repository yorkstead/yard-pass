'use client';

import React, { useState } from 'react';
import { getPublicBranding } from '@/config/branding';
import { usePWAInstall } from '@/hooks/usePWAInstall';
import { useIsMounted } from '@/hooks/useIsMounted';
import { Download, Smartphone, X, Share2, PlusSquare } from 'lucide-react';

export function PWAInstallButton() {
  const branding = getPublicBranding();
  const isMounted = useIsMounted();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // Suppress during SSR and initial hydration, and when already running standalone
  if (!isMounted || isInstalled) {
    return null;
  }

  // Chromium / Android / Desktop PWA install trigger
  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 text-[11px] font-semibold transition-all shadow-sm"
        title={`Install ${branding.appName} to Home Screen`}
      >
        <Download className="size-3 text-amber-600 dark:text-amber-400" />
        <span className="hidden sm:inline">Install App</span>
      </button>
    );
  }

  // iOS Safari flow
  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 text-[11px] font-semibold transition-all shadow-sm"
          title="Install on iPhone / iPad"
        >
          <Smartphone className="size-3 text-amber-600 dark:text-amber-400" />
          <span className="hidden sm:inline">Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
            <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="p-2 rounded-xl bg-amber-500/10 text-amber-600">
                    <Smartphone className="size-4" />
                  </span>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                      Install {branding.appName} on iOS
                    </h3>
                    <p className="text-[11px] text-slate-500">Add to iPhone or iPad Home Screen</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="size-5" />
                </button>
              </div>

              <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
                <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                  <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600 shrink-0">
                    <Share2 className="size-3.5" />
                  </span>
                  <div>
                    <strong className="text-slate-900 dark:text-white block mb-0.5">Step 1: Tap Share</strong>
                    Tap the Safari <strong>Share</strong> button at the bottom of the screen.
                  </div>
                </div>

                <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                  <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600 shrink-0">
                    <PlusSquare className="size-3.5" />
                  </span>
                  <div>
                    <strong className="text-slate-900 dark:text-white block mb-0.5">
                      Step 2: Add to Home Screen
                    </strong>
                    Scroll down and select <strong>&quot;Add to Home Screen&quot;</strong>.
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 font-bold text-xs shadow-sm hover:opacity-90"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
