'use client';

import React from 'react';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { useIsMounted } from '@/hooks/useIsMounted';
import { WifiOff } from 'lucide-react';

export function OfflineIndicator() {
  const isMounted = useIsMounted();
  const isOnline = useOnlineStatus();

  if (!isMounted || isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-slate-900/95 border border-amber-500/40 text-amber-400 px-3 py-2 text-xs font-semibold shadow-2xl backdrop-blur-md animate-in slide-in-from-bottom duration-200">
      <WifiOff className="size-4 shrink-0 text-amber-500 animate-pulse" />
      <span>Yard Offline Mode — Local data active</span>
    </div>
  );
}
