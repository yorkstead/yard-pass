'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Moon, Sun } from 'lucide-react';
import { MethodDrawer } from './MethodDrawer';

export function StaffHeader({
  displayName,
  role,
  yardName,
}: {
  displayName: string;
  role: string;
  yardName: string;
}) {
  const router = useRouter();
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [isMethodOpen, setIsMethodOpen] = useState(false);

  const toggleDarkMode = () => {
    setIsDarkMode((previous) => {
      const next = !previous;
      if (next) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      return next;
    });
  };

  const signOut = async () => {
    setSigningOut(true);
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  return (
    <header className="no-print sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        <div className="flex items-center gap-2.5 shrink-0">
          <span className="size-8 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center font-mono font-bold text-sm">
            YP
          </span>
          <div className="leading-tight">
            <div className="text-lg font-black tracking-tight text-slate-950 dark:text-white">YardPass</div>
            <div className="text-[10px] text-slate-500">{yardName}</div>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setIsMethodOpen(true)}
            className="hidden md:inline-flex text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            Yorkstead Method
          </button>

          <div className="hidden sm:block text-right">
            <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">{displayName}</div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">{role}</div>
          </div>

          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label="Toggle dark mode"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            {isDarkMode ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>

          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
          >
            {signingOut ? 'Signing out...' : 'Sign out'}
          </button>
        </div>
      </div>

      {isMethodOpen && <MethodDrawer onClose={() => setIsMethodOpen(false)} />}
    </header>
  );
}
