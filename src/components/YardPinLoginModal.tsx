'use client';

import React, { useState } from 'react';
import { getPublicBranding, type PublicBranding } from '@/config/branding';
import { YardProfile, UserRole } from '@/lib/types';
import { X, KeyRound, AlertCircle } from 'lucide-react';

interface YardPinLoginModalProps {
  yardProfile: YardProfile;
  targetRole: 'yard_tech' | 'counter_manager';
  useServerAuth?: boolean;
  isDemoMode?: boolean;
  branding?: PublicBranding;
  onSuccess: (role: UserRole, userName: string, token?: string) => void;
  onClose: () => void;
}

export function YardPinLoginModal({
  yardProfile,
  targetRole,
  useServerAuth = false,
  isDemoMode = false,
  branding,
  onSuccess,
  onClose,
}: YardPinLoginModalProps) {
  const activeBranding = branding ?? getPublicBranding();
  const [pin, setPin] = useState('');
  const [userName, setUserName] = useState(
    targetRole === 'yard_tech' ? 'Sample Yard Lead' : 'Sample Counter Manager'
  );
  const [errorMsg, setErrorMsg] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  const requiredPin = targetRole === 'yard_tech' ? yardProfile.techPin : yardProfile.managerPin;

  const handleDigit = (digit: string) => {
    if (pin.length < 6) {
      setPin((prev) => prev + digit);
      setErrorMsg('');
    }
  };

  const handleDelete = () => {
    setPin((prev) => prev.slice(0, -1));
    setErrorMsg('');
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = userName.trim() || 'Yard Attendant';

    if (useServerAuth) {
      setIsVerifying(true);
      setErrorMsg('');
      try {
        const res = await fetch('/api/auth/verify-pin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            yardId: yardProfile.id,
            role: targetRole,
            pin,
            userName: cleanedName,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data?.error || 'Incorrect PIN. Please check with your counter manager.');
          setPin('');
          return;
        }
        onSuccess(data.role, data.userName || cleanedName, data.token);
        onClose();
      } catch {
        setErrorMsg('Unable to reach authentication server. Please try again.');
      } finally {
        setIsVerifying(false);
      }
      return;
    }

    if (pin === requiredPin) {
      onSuccess(targetRole, cleanedName);
      onClose();
    } else {
      setErrorMsg('Incorrect PIN. Please check with your counter manager.');
      setPin('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <KeyRound className="size-4" />
            </span>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                {targetRole === 'yard_tech' ? 'Yard Tech Authentication' : 'Counter Manager Access'}
              </h3>
              <p className="text-[11px] text-slate-500">{yardProfile.name}</p>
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

        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Your Name
            </label>
            <input
              type="text"
              required
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1 text-center">
              Enter Yard {targetRole === 'yard_tech' ? 'Tech' : 'Manager'} PIN
            </label>
            <div className="flex justify-center gap-3 my-2">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className={`size-10 rounded-xl border-2 flex items-center justify-center font-mono text-lg font-bold transition-all ${
                    pin.length > idx
                      ? 'border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-transparent'
                  }`}
                >
                  {pin.length > idx ? '●' : ''}
                </div>
              ))}
            </div>

            {errorMsg && (
              <div className="flex items-center gap-1.5 text-[11px] text-red-600 dark:text-red-400 justify-center mt-1">
                <AlertCircle className="size-3.5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>

          {/* Touch-Friendly Numpad */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Clear', '0', '⌫'].map((item) => (
              <button
                type="button"
                key={item}
                disabled={isVerifying}
                onClick={() => {
                  if (item === 'Clear') setPin('');
                  else if (item === '⌫') handleDelete();
                  else handleDigit(item);
                }}
                className="py-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 font-mono text-base font-bold text-slate-800 dark:text-slate-100 active:scale-95 transition-transform disabled:opacity-50"
              >
                {item}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={pin.length < 4 || isVerifying}
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md transition-all disabled:opacity-40"
          >
            {isVerifying ? 'Verifying PIN…' : `Authenticate & Open ${activeBranding.appName}`}
          </button>

          {isDemoMode && !yardProfile.pilotModeEnabled && Boolean(requiredPin) && (
            <div className="text-center text-[10px] text-slate-400">
              Default Demo PIN: <strong className="font-mono text-slate-700 dark:text-slate-300">{requiredPin}</strong>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
