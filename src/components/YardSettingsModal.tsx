'use client';

import React, { useState } from 'react';
import { YardProfile } from '@/lib/types';
import {
  X,
  Settings,
  Fuel,
  DollarSign,
  Lock,
  Building,
  Phone,
  Mail,
  MapPin,
  ShieldAlert,
  Check,
  RotateCcw,
} from 'lucide-react';

interface YardSettingsModalProps {
  currentProfile: YardProfile;
  isDemoMode?: boolean;
  onSave: (updated: YardProfile) => void;
  onClose: () => void;
}

export function YardSettingsModal({
  currentProfile,
  isDemoMode = false,
  onSave,
  onClose,
}: YardSettingsModalProps) {
  const [profile, setProfile] = useState<YardProfile>({ ...currentProfile });
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(profile);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 700);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Settings className="size-5" />
            </span>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-lg">
                Yard Branding & Rate Rules
              </h3>
              <p className="text-xs text-slate-500">
                Configure your yard rates, phone PINs, and return disclaimers
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="size-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 text-xs">
          {/* Section 1: Yard Business Branding */}
          <div className="space-y-3">
            <h4 className="font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
              <Building className="size-3.5 text-amber-500" />
              1. Yard Identity & Receipt Branding
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-medium mb-1">
                  Yard Business Name
                </label>
                <input
                  type="text"
                  required
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-semibold"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-medium mb-1">
                  Yard Dispatch Phone
                </label>
                <input
                  type="tel"
                  required
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-medium mb-1">
                  Physical Yard Address
                </label>
                <input
                  type="text"
                  required
                  value={profile.address}
                  onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-medium mb-1">
                  Counter / Billing Email
                </label>
                <input
                  type="email"
                  required
                  value={profile.email}
                  onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Rate Rules */}
          <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <h4 className="font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
              <Fuel className="size-3.5 text-amber-500" />
              2. Surcharge & Fuel Rate Rules
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1">
                  Diesel Pump Rate ($/gal)
                </label>
                <div className="relative">
                  <span className="absolute left-2.5 top-2 text-slate-400">$</span>
                  <input
                    type="number"
                    step="0.10"
                    min="1"
                    required
                    value={profile.dieselPricePerGallon}
                    onChange={(e) =>
                      setProfile({ ...profile, dieselPricePerGallon: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full pl-6 pr-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold text-slate-900 dark:text-slate-100"
                  />
                </div>
                <span className="text-[10px] text-slate-400 mt-1 block">Default: $7.50 / gal</span>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1">
                  Unleaded Pump Rate ($/gal)
                </label>
                <div className="relative">
                  <span className="absolute left-2.5 top-2 text-slate-400">$</span>
                  <input
                    type="number"
                    step="0.10"
                    min="1"
                    required
                    value={profile.unleadedPricePerGallon}
                    onChange={(e) =>
                      setProfile({ ...profile, unleadedPricePerGallon: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full pl-6 pr-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold text-slate-900 dark:text-slate-100"
                  />
                </div>
                <span className="text-[10px] text-slate-400 mt-1 block">Small tools & pumps</span>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1">
                  Default Overtime ($/hr)
                </label>
                <div className="relative">
                  <span className="absolute left-2.5 top-2 text-slate-400">$</span>
                  <input
                    type="number"
                    step="5"
                    min="10"
                    required
                    value={profile.defaultOvertimeHourlyRate}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        defaultOvertimeHourlyRate: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full pl-6 pr-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold text-slate-900 dark:text-slate-100"
                  />
                </div>
                <span className="text-[10px] text-slate-400 mt-1 block">Beyond 8 hrs / day</span>
              </div>
            </div>
          </div>

          {/* Section 3: Return Terms Disclaimer */}
          <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <h4 className="font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider text-[11px]">
              3. Customer Return Sign-Off Disclaimer
            </h4>
            <textarea
              rows={2}
              required
              value={profile.returnDisclaimer}
              onChange={(e) => setProfile({ ...profile, returnDisclaimer: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs"
            />
            <span className="text-[10px] text-slate-400 block">
              Displayed immediately above customer digital signature pad on phone sign-off.
            </span>
          </div>

          {/* Section 4: PIN Security & Pilot Mode Gate */}
          <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <h4 className="font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
              <Lock className="size-3.5 text-amber-500" />
              4. Yard Access PINs & Pilot Gate
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-medium mb-1">
                  Yard Tech Quick PIN (Mobile Phone Access)
                </label>
                <input
                  type="text"
                  maxLength={6}
                  required
                  disabled={isDemoMode}
                  value={profile.techPin}
                  onChange={(e) => setProfile({ ...profile, techPin: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono text-sm tracking-widest font-bold disabled:opacity-60"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Techs enter this on their phone in the yard to launch walkaround.
                </span>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-medium mb-1">
                  Counter Manager PIN
                </label>
                <input
                  type="password"
                  maxLength={6}
                  required
                  disabled={isDemoMode}
                  value={profile.managerPin}
                  onChange={(e) => setProfile({ ...profile, managerPin: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono text-sm tracking-widest font-bold disabled:opacity-60"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Unlocks rate rules, CSV exports, and ERP reconciliation.
                </span>
              </div>
            </div>

            {/* Pilot Mode Switch */}
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-300 dark:border-amber-800/70 flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <div className="font-bold text-amber-900 dark:text-amber-200 text-xs flex items-center gap-1.5">
                  <ShieldAlert className="size-4" />
                  Pilot Production Mode
                </div>
                <p className="text-[11px] text-amber-800 dark:text-amber-300/90 leading-relaxed">
                  When enabled, all public demo buttons, role-switchers, and test auto-fillers are hidden. Yard techs must authenticate via their PIN, and customer links open strictly into the locked sign-off view.
                </p>
              </div>

              <label className={`relative inline-flex items-center shrink-0 mt-1 ${isDemoMode ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
                <input
                  type="checkbox"
                  disabled={isDemoMode}
                  checked={profile.pilotModeEnabled}
                  onChange={(e) => setProfile({ ...profile, pilotModeEnabled: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500" />
              </label>
            </div>
            {isDemoMode && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Access PINs and Pilot Gate are locked in demo mode so visitors cannot lock themselves out.
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 font-bold hover:bg-slate-800 dark:hover:bg-amber-400 transition-colors shadow-md"
            >
              {savedSuccess ? <Check className="size-4" /> : null}
              {savedSuccess ? 'Rules Updated!' : 'Save Yard Configuration'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
