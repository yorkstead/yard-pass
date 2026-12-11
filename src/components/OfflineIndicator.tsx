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
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-warning border border-warning-border text-warning-foreground px-3 py-2 text-xs font-semibold shadow-2xl backdrop-blur-md animate-in slide-in-from-bottom duration-200">
      <WifiOff className="size-4 shrink-0 text-warning-foreground animate-pulse" />
      <span>Yard Offline Mode — Local data active</span>
    </div>
  );
}
