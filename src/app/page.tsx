'use client';

import React, { useState, useEffect, useCallback, useSyncExternalStore } from 'react';
import { getPublicBranding, type PublicBranding } from '@/config/branding';
import {
  RentalContract,
  ReturnCheckIn,
  EquipmentAsset,
  YardProfile,
  UserRole,
} from '@/lib/types';
import {
  DEFAULT_YARD_PROFILE,
  clearStoredWorkspace,
  loadStoredYardProfile,
  saveStoredYardProfile,
  loadStoredContracts,
  saveStoredContracts,
  loadStoredCheckIns,
  saveStoredCheckIns,
  loadStoredEquipment,
  generateRecordAuditHash,
} from '@/lib/yard-store';
import {
  INITIAL_EQUIPMENT,
  INITIAL_CONTRACTS,
  INITIAL_CHECKINS,
} from '@/lib/sample-data';
import { CounterDispatchBoard } from '@/components/CounterDispatchBoard';
import { MobileWalkaround } from '@/components/MobileWalkaround';
import { CustomerApprovalPortal } from '@/components/CustomerApprovalPortal';
import { ReturnSettlementCertificate } from '@/components/ReturnSettlementCertificate';
import { NewDropOffModal } from '@/components/NewDropOffModal';
import { YardSettingsModal } from '@/components/YardSettingsModal';
import { YardPinLoginModal } from '@/components/YardPinLoginModal';
import { PWAInstallButton } from '@/components/PWAInstallButton';
import { OfflineIndicator } from '@/components/OfflineIndicator';
import { ContactYorksteadButton } from '@/components/ContactYorksteadButton';
import {
  Smartphone,
  Moon,
  Sun,
  KeyRound,
  Plus,
  AlertCircle,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { YardPassIcon, YorksteadSystemsIcon } from '@/components/yorkstead-icons';
import { THEME_STORAGE_KEY } from '@/theme/theme-script';

type AppView = 'dispatch' | 'walkaround' | 'customer_view' | 'certificate';

interface ClientRuntimeInfo {
  appMode: 'public-demo' | 'client-demo' | 'production' | 'self-hosted';
  isDemoMode: boolean;
  demoIsolation: 'per-visitor' | 'shared' | null;
  branding: PublicBranding;
}

const subscribeToTheme = (callback: () => void) => {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class'],
  });
  window.addEventListener('storage', callback);
  return () => {
    observer.disconnect();
    window.removeEventListener('storage', callback);
  };
};
const getIsDarkSnapshot = () => document.documentElement.classList.contains('dark');
const getServerDarkSnapshot = () => false;

export default function Page() {
  const [yardProfile, setYardProfile] = useState<YardProfile>(DEFAULT_YARD_PROFILE);
  const [equipmentList, setEquipmentList] = useState<EquipmentAsset[]>(INITIAL_EQUIPMENT);
  const [contracts, setContracts] = useState<RentalContract[]>(INITIAL_CONTRACTS);
  const [checkIns, setCheckIns] = useState<ReturnCheckIn[]>(INITIAL_CHECKINS);

  // Server persistence mode (activated automatically when Neon Postgres is configured)
  const [dbMode, setDbMode] = useState(false);
  // Bearer session token kept strictly in React memory (never localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Active view & context
  const [currentView, setCurrentView] = useState<AppView>('dispatch');
  const [activeContractId, setActiveContractId] = useState<string>('rc-10482');

  // Role & PIN Auth
  const [userRole, setUserRole] = useState<UserRole>('yard_tech');
  const [userName, setUserName] = useState<string>('Sample Yard Lead');
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [pinTargetRole, setPinTargetRole] = useState<'yard_tech' | 'counter_manager'>('yard_tech');

  // Modals & theme
  const [isNewDropOffModalOpen, setIsNewDropOffModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [isResettingDemo, setIsResettingDemo] = useState(false);
  const isDarkMode = useSyncExternalStore(
    subscribeToTheme,
    getIsDarkSnapshot,
    getServerDarkSnapshot,
  );
  const [runtimeInfo, setRuntimeInfo] = useState<ClientRuntimeInfo>(() => ({
    appMode: 'public-demo',
    isDemoMode: false,
    demoIsolation: null,
    branding: getPublicBranding(),
  }));

  const fetchWorkspaceFromServer = useCallback(async (tokenOverride?: string | null) => {
    try {
      const headers: HeadersInit = {};
      const tokenToUse = tokenOverride ?? authToken;
      if (tokenToUse) {
        headers.Authorization = `Bearer ${tokenToUse}`;
      }
      const res = await fetch('/api/workspace', { headers, cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (!data?.configured) return;

      setDbMode(true);
      if (data.yardProfile) setYardProfile(data.yardProfile);
      if (Array.isArray(data.equipmentList)) setEquipmentList(data.equipmentList);
      if (Array.isArray(data.contracts)) {
        setContracts(data.contracts);
        if (data.contracts.length > 0) {
          setActiveContractId((prev) =>
            data.contracts.some((c: RentalContract) => c.id === prev) ? prev : data.contracts[0].id
          );
        }
      }
      if (Array.isArray(data.checkIns)) setCheckIns(data.checkIns);
    } catch {
      // Fallback to localStorage workspace when server DB is not yet provisioned
    }
  }, [authToken]);

  useEffect(() => {
    let active = true;
    const initWorkspace = async () => {
      let resolvedRuntime: ClientRuntimeInfo = {
        appMode: 'public-demo',
        isDemoMode: true,
        demoIsolation: 'per-visitor',
        branding: getPublicBranding(),
      };

      try {
        const runtimeRes = await fetch('/api/runtime', { cache: 'no-store' });
        if (runtimeRes.ok) {
          const runtimeData = await runtimeRes.json();
          resolvedRuntime = {
            appMode: runtimeData.appMode || 'public-demo',
            isDemoMode: Boolean(runtimeData.isDemoMode),
            demoIsolation: runtimeData.demoIsolation ?? null,
            branding: runtimeData.branding || getPublicBranding(),
          };
        }
      } catch {
        // Use default public branding if runtime endpoint is temporarily unreachable
      }

      if (!active) return;
      setRuntimeInfo(resolvedRuntime);

      if (resolvedRuntime.isDemoMode) {
        try {
          await fetch('/api/demo/session', { method: 'POST', cache: 'no-store' });
        } catch {
          // Ignore network/DB-unconfigured errors; workspace fetch below handles fallback
        }
      }

      try {
        const res = await fetch('/api/workspace', { cache: 'no-store' });
        if (!active) return;
        if (res.ok) {
          const data = await res.json();
          if (data?.configured) {
            setDbMode(true);
            if (data.yardProfile) {
              setYardProfile(data.yardProfile);
              if (data.yardProfile.pilotModeEnabled) {
                setUserRole('yard_tech');
                setUserName('Sample Yard Lead');
              }
            }
            if (Array.isArray(data.equipmentList)) setEquipmentList(data.equipmentList);
            if (Array.isArray(data.contracts)) {
              setContracts(data.contracts);
              if (data.contracts.length > 0) {
                setActiveContractId((prev) =>
                  data.contracts.some((c: RentalContract) => c.id === prev) ? prev : data.contracts[0].id
                );
              }
            }
            if (Array.isArray(data.checkIns)) setCheckIns(data.checkIns);
            return;
          }
        } else if (!resolvedRuntime.isDemoMode) {
          const errData = await res.json().catch(() => null);
          setActionError(errData?.error || 'Unable to load yard workspace from server.');
          return;
        }
      } catch {
        if (!resolvedRuntime.isDemoMode) {
          setActionError('Unable to reach yard workspace server.');
          return;
        }
      }

      if (!active || !resolvedRuntime.isDemoMode) return;

      const localProfile = loadStoredYardProfile();
      const localEquipment = loadStoredEquipment();
      const localContracts = loadStoredContracts();
      const localCheckIns = loadStoredCheckIns();

      setYardProfile(localProfile);
      setEquipmentList(localEquipment);
      setContracts(localContracts);
      setCheckIns(localCheckIns);
      if (localProfile.pilotModeEnabled) {
        setUserRole('yard_tech');
        setUserName('Sample Yard Lead');
      }
    };
    void initWorkspace();
    return () => {
      active = false;
    };
  }, []);

  const buildAuthHeaders = (): HeadersInit => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }
    return headers;
  };

  // Save changes to persistent storage (Neon Postgres when configured, else localStorage)
  const updateYardProfile = async (updated: YardProfile) => {
    setActionError(null);
    if (dbMode) {
      try {
        const res = await fetch('/api/yard', {
          method: 'PUT',
          headers: buildAuthHeaders(),
          body: JSON.stringify(updated),
        });
        const data = await res.json();
        if (!res.ok) {
          if (res.status === 401 || res.status === 403) {
            setPinTargetRole('counter_manager');
            setIsPinModalOpen(true);
          }
          setActionError(data?.error || 'Could not save yard settings.');
          return;
        }
        if (data.yardProfile) {
          setYardProfile(data.yardProfile);
        }
      } catch {
        setActionError('Network error while saving yard settings.');
      }
      return;
    }

    setYardProfile(updated);
    saveStoredYardProfile(updated);
  };

  const updateContractsLocal = (updated: RentalContract[]) => {
    setContracts(updated);
    saveStoredContracts(updated);
  };

  const updateCheckInsLocal = (updated: ReturnCheckIn[]) => {
    setCheckIns(updated);
    saveStoredCheckIns(updated);
  };

  const toggleDarkMode = () => {
    const next = !isDarkMode;
    const root = document.documentElement;
    root.classList.toggle('dark', next);
    root.dataset.theme = next ? 'dark' : 'light';
    root.style.colorScheme = next ? 'dark' : 'light';
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  };

  const activeContract = contracts.find((c) => c.id === activeContractId) || contracts[0];
  const activeEquipment = equipmentList.find((e) => e.id === activeContract?.equipmentId) || equipmentList[0];
  const activeCheckIn = checkIns.find((c) => c.contractId === activeContract?.id);

  // Handlers
  const handleStartWalkaround = (contractId: string) => {
    setActionError(null);
    setActiveContractId(contractId);
    setCurrentView('walkaround');
  };

  const handleOpenCustomerView = (contractId: string) => {
    setActionError(null);
    setActiveContractId(contractId);
    setCurrentView('customer_view');
  };

  const handleViewCertificate = (contractId: string) => {
    setActionError(null);
    setActiveContractId(contractId);
    setCurrentView('certificate');
  };

  const handleWalkaroundComplete = async (newCheckIn: ReturnCheckIn) => {
    setActionError(null);
    const payload = {
      ...newCheckIn,
      yardId: yardProfile.id,
      techName: userName || newCheckIn.techName,
    };

    if (dbMode) {
      try {
        const res = await fetch('/api/checkins', {
          method: 'POST',
          headers: buildAuthHeaders(),
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          if (res.status === 401 || res.status === 403) {
            setPinTargetRole('yard_tech');
            setIsPinModalOpen(true);
          }
          setActionError(data?.error || 'Could not save return walkaround.');
          return;
        }

        const savedCheckIn: ReturnCheckIn = data.checkIn;
        setCheckIns((prev) => [
          ...prev.filter((c) => c.contractId !== savedCheckIn.contractId),
          savedCheckIn,
        ]);
        setContracts((prev) =>
          prev.map((c) =>
            c.id === savedCheckIn.contractId
              ? {
                  ...c,
                  checkInId: savedCheckIn.id,
                  status: (savedCheckIn.status === 'reconciled'
                    ? 'signed_and_closed'
                    : 'at_gate_pending') as RentalContract['status'],
                }
              : c
          )
        );

        if (savedCheckIn.approvalMethod === 'customer_phone_link') {
          setCurrentView('customer_view');
        } else {
          setCurrentView('certificate');
        }
      } catch {
        setActionError('Network error while saving return walkaround.');
      }
      return;
    }

    const newCheckInsList = [
      ...checkIns.filter((c) => c.contractId !== payload.contractId),
      payload,
    ];
    updateCheckInsLocal(newCheckInsList);

    const updatedContracts = contracts.map((c) =>
      c.id === payload.contractId
        ? {
            ...c,
            checkInId: payload.id,
            status: (payload.status === 'reconciled' ? 'signed_and_closed' : 'at_gate_pending') as RentalContract['status'],
          }
        : c
    );
    updateContractsLocal(updatedContracts);

    if (payload.approvalMethod === 'customer_phone_link') {
      setCurrentView('customer_view');
    } else {
      setCurrentView('certificate');
    }
  };

  const handleCustomerSignComplete = async (signatureDataUrl: string, signeeName: string) => {
    if (!activeCheckIn) return;
    setActionError(null);

    if (dbMode) {
      try {
        const res = await fetch(`/api/checkins/${encodeURIComponent(activeCheckIn.id)}/sign`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            accessToken: activeCheckIn.accessToken,
            signeeName,
            signatureDataUrl,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setActionError(data?.error || 'Could not record customer sign-off.');
          return;
        }

        const lockedCheckIn: ReturnCheckIn = data.checkIn;
        setCheckIns((prev) => prev.map((c) => (c.id === lockedCheckIn.id ? lockedCheckIn : c)));
        setContracts((prev) =>
          prev.map((c) =>
            c.id === activeContract.id
              ? { ...c, status: 'signed_and_closed' as RentalContract['status'] }
              : c
          )
        );
      } catch {
        setActionError('Network error while locking signed closeout record.');
      }
      return;
    }

    const baseCheckIn: ReturnCheckIn = {
      ...activeCheckIn,
      customerSignature: signatureDataUrl,
      signedBy: signeeName,
      signedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
      status: 'reconciled',
      isLocked: true,
      lockedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
    };

    const auditHash = await generateRecordAuditHash(baseCheckIn);
    const lockedCheckIn: ReturnCheckIn = {
      ...baseCheckIn,
      auditHash,
    };

    const newCheckInsList = checkIns.map((c) => (c.id === lockedCheckIn.id ? lockedCheckIn : c));
    updateCheckInsLocal(newCheckInsList);

    const updatedContracts = contracts.map((c) =>
      c.id === activeContract.id
        ? {
            ...c,
            status: 'signed_and_closed' as RentalContract['status'],
          }
        : c
    );
    updateContractsLocal(updatedContracts);
  };

  const handleReconcileInErp = async (checkInId: string, erpRef: string) => {
    setActionError(null);
    if (dbMode) {
      try {
        const res = await fetch(`/api/checkins/${encodeURIComponent(checkInId)}/reconcile`, {
          method: 'POST',
          headers: buildAuthHeaders(),
          body: JSON.stringify({
            erpReferenceNumber: erpRef,
            reconciledBy: userName,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          if (res.status === 401 || res.status === 403) {
            setPinTargetRole('counter_manager');
            setIsPinModalOpen(true);
          }
          setActionError(data?.error || 'Could not reconcile ticket.');
          return;
        }
        const updatedCheckIn: ReturnCheckIn = data.checkIn;
        setCheckIns((prev) => prev.map((c) => (c.id === updatedCheckIn.id ? updatedCheckIn : c)));
      } catch {
        setActionError('Network error while posting ERP reconciliation.');
      }
      return;
    }

    const updatedList = checkIns.map((c) =>
      c.id === checkInId
        ? {
            ...c,
            reconciledInErp: true,
            erpReferenceNumber: erpRef,
            reconciledBy: userName,
            reconciledInErpAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
          }
        : c
    );
    updateCheckInsLocal(updatedList);
  };

  const handleAddContract = async (newContract: RentalContract) => {
    setActionError(null);
    const contractWithYard = { ...newContract, yardId: yardProfile.id };

    if (dbMode) {
      try {
        const res = await fetch('/api/contracts', {
          method: 'POST',
          headers: buildAuthHeaders(),
          body: JSON.stringify(contractWithYard),
        });
        const data = await res.json();
        if (!res.ok) {
          if (res.status === 401 || res.status === 403) {
            setPinTargetRole('yard_tech');
            setIsPinModalOpen(true);
          }
          setActionError(data?.error || 'Could not log arriving drop-off.');
          return;
        }
        const created: RentalContract = data.contract;
        setContracts((prev) => [created, ...prev]);
        setActiveContractId(created.id);
      } catch {
        setActionError('Network error while logging drop-off.');
      }
      return;
    }

    const updatedContracts = [contractWithYard, ...contracts];
    updateContractsLocal(updatedContracts);
    setActiveContractId(newContract.id);
  };

  const handleResetDemo = async () => {
    if (!runtimeInfo.isDemoMode) return;
    setActionError(null);
    setIsResettingDemo(true);
    try {
      if (dbMode) {
        const res = await fetch('/api/demo/reset', { method: 'POST' });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          setActionError(data?.error || 'Unable to reset the demo right now.');
          return;
        }
      }

      clearStoredWorkspace();
      setAuthToken(null);
      setUserRole('yard_tech');
      setUserName('Sample Yard Lead');
      setCurrentView('dispatch');
      setIsResetConfirmOpen(false);

      if (dbMode) {
        await fetchWorkspaceFromServer(null);
      } else {
        setYardProfile(DEFAULT_YARD_PROFILE);
        setEquipmentList(INITIAL_EQUIPMENT);
        setContracts(INITIAL_CONTRACTS);
        setCheckIns(INITIAL_CHECKINS);
        setActiveContractId(INITIAL_CONTRACTS[0]?.id || 'rc-10482');
      }
    } catch {
      setActionError('Network error while resetting demo.');
    } finally {
      setIsResettingDemo(false);
    }
  };

  const handlePinSuccess = (role: UserRole, authenticatedName: string, token?: string) => {
    setActionError(null);
    setUserRole(role);
    setUserName(authenticatedName);
    if (token) {
      setAuthToken(token);
      if (dbMode && role === 'counter_manager') {
        void fetchWorkspaceFromServer(token);
      }
    }
    if (role === 'yard_tech') {
      setCurrentView('walkaround');
    } else {
      setCurrentView('dispatch');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground font-sans antialiased">
      <header className="no-print sticky top-0 z-40 w-full bg-background/95 backdrop-blur-md text-foreground border-b border-border">
        {/* Tier 1: Top Demo Controls Bar */}
        <div className="bg-surface px-4 py-1.5 border-b border-border text-xs">
          <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {yardProfile.pilotModeEnabled || !runtimeInfo.isDemoMode ? (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-warning border border-warning-border text-warning-foreground font-mono text-[10px] font-bold uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-warning-foreground" />
                  {runtimeInfo.appMode === 'self-hosted' ? 'Self-Hosted Active' : 'Production Active'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-warning border border-warning-border text-warning-foreground font-mono text-[10px] font-bold uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-warning-foreground" />
                  Mode: {runtimeInfo.demoIsolation === 'shared' ? 'client-demo' : 'public-demo'}
                </span>
              )}
              <span className="text-muted-foreground hidden sm:inline">
                Fictional demo data • 0 real PII
              </span>
              <span className="text-muted-foreground hidden md:inline">
                • Logged in: <strong className="text-foreground">{userName}</strong>
              </span>
            </div>

            {runtimeInfo.isDemoMode && !yardProfile.pilotModeEnabled ? (
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex flex-wrap items-center rounded-lg bg-card p-0.5 border border-border">
                  <button
                    type="button"
                    onClick={() => setCurrentView('dispatch')}
                    className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                      currentView === 'dispatch'
                        ? 'bg-primary text-primary-foreground font-semibold'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    1. Yard Queue
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentView('walkaround')}
                    className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                      currentView === 'walkaround'
                        ? 'bg-primary text-primary-foreground font-semibold'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    2. Walkaround
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentView('customer_view')}
                    className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                      currentView === 'customer_view'
                        ? 'bg-primary text-primary-foreground font-semibold'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    3. Driver Link
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentView('certificate')}
                    className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                      currentView === 'certificate'
                        ? 'bg-primary text-primary-foreground font-semibold'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    4. Receipt PDF
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setIsResetConfirmOpen(true)}
                  className="px-2.5 py-1 rounded-md bg-card hover:bg-accent text-foreground border border-border transition flex items-center gap-1 font-medium cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Demo</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPinTargetRole(userRole === 'yard_tech' ? 'counter_manager' : 'yard_tech');
                    setIsPinModalOpen(true);
                  }}
                  className="text-[11px] text-primary-text hover:underline flex items-center gap-1"
                >
                  <KeyRound className="size-3" />
                  Switch to {userRole === 'yard_tech' ? 'Counter Dispatch' : 'Yard Tech Mode'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Tier 2: Main Branding & Navigation Top Bar */}
        <div className="mx-auto max-w-7xl px-4 py-3 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setCurrentView('dispatch')}
            className="flex items-center gap-3 text-left hover:opacity-90 transition-opacity"
          >
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-8 rounded-sm shrink-0 bg-primary" aria-hidden="true" />
              <YardPassIcon size={38} className="shrink-0" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-foreground text-base sm:text-lg tracking-tight">
                  {yardProfile.name}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded font-medium bg-surface text-muted-foreground border border-border hidden sm:inline-block">
                  Equipment Rental
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {runtimeInfo.branding.appName} • Equipment Return &amp; Settlement
              </p>
            </div>
          </button>

          <nav className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setCurrentView('dispatch')}
              className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition whitespace-nowrap ${
                currentView === 'dispatch'
                  ? 'bg-primary-soft text-primary-text border border-primary/25 font-semibold'
                  : 'text-muted-foreground hover:text-foreground hover:bg-accent'
              }`}
            >
              Gate Queue
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveContractId(contracts.find((c) => c.status === 'at_gate_pending')?.id || contracts[0]?.id || 'rc-10482');
                setCurrentView('walkaround');
              }}
              className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition whitespace-nowrap ${
                currentView === 'walkaround'
                  ? 'bg-primary-soft text-primary-text border border-primary/25 font-semibold'
                  : 'text-muted-foreground hover:text-foreground hover:bg-accent'
              }`}
            >
              Walkaround
            </button>
            <button
              type="button"
              onClick={() => {
                const targetId = contracts.find((c) => c.status === 'at_gate_pending')?.id || contracts[0]?.id;
                if (targetId) setActiveContractId(targetId);
                setCurrentView('customer_view');
              }}
              className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition whitespace-nowrap ${
                currentView === 'customer_view'
                  ? 'bg-primary-soft text-primary-text border border-primary/25 font-semibold'
                  : 'text-muted-foreground hover:text-foreground hover:bg-accent'
              }`}
            >
              Phone Link
            </button>
            <button
              type="button"
              onClick={() => {
                const closedId = contracts.find((c) => c.status === 'signed_and_closed')?.id || contracts[0]?.id;
                if (closedId) setActiveContractId(closedId);
                setCurrentView('certificate');
              }}
              className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition whitespace-nowrap ${
                currentView === 'certificate'
                  ? 'bg-primary-soft text-primary-text border border-primary/25 font-semibold'
                  : 'text-muted-foreground hover:text-foreground hover:bg-accent'
              }`}
            >
              Settlement PDF
            </button>
            <button
              type="button"
              onClick={() => setIsSettingsModalOpen(true)}
              className="px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-accent transition whitespace-nowrap"
            >
              Yard Rules
            </button>

            <PWAInstallButton />

            <button
              type="button"
              onClick={() => {
                setPinTargetRole(userRole === 'yard_tech' ? 'counter_manager' : 'yard_tech');
                setIsPinModalOpen(true);
              }}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-border bg-card text-xs font-mono font-medium hover:bg-accent transition-colors"
            >
              <KeyRound className="size-3 text-primary-text" />
              <span>{userRole === 'yard_tech' ? 'Tech PIN' : 'Manager'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsNewDropOffModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-primary text-primary-foreground text-xs sm:text-sm font-semibold hover:bg-primary/90 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>Gate Drop-Off</span>
            </button>

            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label="Toggle color theme"
              title={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-card text-foreground transition-colors hover:bg-accent cursor-pointer"
            >
              {isDarkMode ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
          </nav>
        </div>

        {/* Tier 3: Compliance Subheader Strip */}
        <div className="bg-surface/80 border-t border-border px-4 py-1.5 text-center text-[11px] text-muted-foreground flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-primary-text shrink-0" />
          <span>
            Equipment Return Record Only — fictional demo yard data. Not payment processing, ERP posting, or legal advice.
          </span>
        </div>
      </header>

      {/* Inline Action Error Banner */}
      {actionError && (
        <div className="no-print mx-auto max-w-7xl px-4 sm:px-6 pt-4">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-xs text-red-700 dark:text-red-300">
            <div className="flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0" />
              <span>{actionError}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/40"
              aria-label="Dismiss error"
            >
              <X className="size-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <main className="flex-1 py-6 sm:py-8">
        {currentView === 'dispatch' && (
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <CounterDispatchBoard
              contracts={contracts}
              equipmentList={equipmentList}
              checkIns={checkIns}
              yardProfile={yardProfile}
              onStartWalkaround={handleStartWalkaround}
              onOpenCustomerView={handleOpenCustomerView}
              onViewCertificate={handleViewCertificate}
              onNewDropOff={() => setIsNewDropOffModalOpen(true)}
              onOpenSettings={() => setIsSettingsModalOpen(true)}
              onReconcileInErp={handleReconcileInErp}
            />
          </div>
        )}

        {currentView === 'walkaround' && activeContract && activeEquipment && (
          <MobileWalkaround
            contract={activeContract}
            equipment={activeEquipment}
            yardProfile={yardProfile}
            isDemoMode={runtimeInfo.isDemoMode}
            authToken={authToken}
            onComplete={handleWalkaroundComplete}
            onCancel={() => setCurrentView('dispatch')}
          />
        )}

        {currentView === 'customer_view' && activeContract && activeEquipment && (
          <div>
            {activeCheckIn ? (
              <CustomerApprovalPortal
                checkIn={activeCheckIn}
                contract={activeContract}
                equipment={activeEquipment}
                yardProfile={yardProfile}
                branding={runtimeInfo.branding}
                isDemoMode={runtimeInfo.isDemoMode}
                onSignComplete={handleCustomerSignComplete}
                onViewSettlement={() => setCurrentView('certificate')}
                onBackToYardCounter={() => setCurrentView('dispatch')}
              />
            ) : (
              <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
                <div className="size-12 rounded-full bg-primary-soft text-primary-text flex items-center justify-center mx-auto">
                  <Smartphone className="size-6" />
                </div>
                <h2 className="text-lg font-bold">No Walkaround Record Dispatched Yet</h2>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Before a contractor can sign off on their phone, the yard attendant completes the 90-second photo and meter walkaround at the gate.
                </p>
                <button
                  type="button"
                  onClick={() => setCurrentView('walkaround')}
                  className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs"
                >
                  Start Walkaround for {activeEquipment?.name || 'Selected Unit'}
                </button>
              </div>
            )}
          </div>
        )}

        {currentView === 'certificate' && activeContract && activeEquipment && (
          <div>
            {activeCheckIn ? (
              <ReturnSettlementCertificate
                checkIn={activeCheckIn}
                contract={activeContract}
                equipment={activeEquipment}
                yardProfile={yardProfile}
                branding={runtimeInfo.branding}
                onBack={() => setCurrentView('dispatch')}
              />
            ) : (
              <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
                <h2 className="text-lg font-bold">Settlement Certificate Awaiting Inspection</h2>
                <p className="text-xs text-slate-500">
                  Select a closed machine (like the Mikasa Compactor) or complete a walkaround to generate an official certificate.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const closedContract = contracts.find((c) => c.status === 'signed_and_closed');
                    if (closedContract) {
                      setActiveContractId(closedContract.id);
                      setCurrentView('certificate');
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
                >
                  Load Sample Reconciled Certificate
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {isNewDropOffModalOpen && (
        <NewDropOffModal
          equipmentList={equipmentList}
          onAddContract={handleAddContract}
          onClose={() => setIsNewDropOffModalOpen(false)}
        />
      )}

      {isSettingsModalOpen && (
        <YardSettingsModal
          currentProfile={yardProfile}
          isDemoMode={runtimeInfo.isDemoMode}
          onSave={updateYardProfile}
          onClose={() => setIsSettingsModalOpen(false)}
        />
      )}

      {isPinModalOpen && (
        <YardPinLoginModal
          yardProfile={yardProfile}
          targetRole={pinTargetRole}
          useServerAuth={dbMode}
          isDemoMode={runtimeInfo.isDemoMode}
          branding={runtimeInfo.branding}
          onSuccess={handlePinSuccess}
          onClose={() => setIsPinModalOpen(false)}
        />
      )}

      {isResetConfirmOpen && runtimeInfo.isDemoMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Reset Demo Workspace?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {runtimeInfo.demoIsolation === 'shared'
                ? 'This resets the shared demo yard back to its initial sample fleet, contracts, and check-ins.'
                : 'This clears your changes and starts over. Other visitors are not affected.'}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isResettingDemo}
                onClick={() => setIsResetConfirmOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isResettingDemo}
                onClick={handleResetDemo}
                className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold disabled:opacity-50"
              >
                {isResettingDemo ? 'Resetting…' : 'Confirm Reset'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PWA Network Offline Toast */}
      <OfflineIndicator />
      {runtimeInfo.isDemoMode && <ContactYorksteadButton />}

      <footer className="no-print w-full border-t border-border bg-surface/60 py-4 px-4">
        <div
          className={`mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground ${
            runtimeInfo.isDemoMode ? 'pb-12 sm:pb-0 sm:pr-44' : ''
          }`}
        >
          <div className="flex items-center gap-2.5">
            <YorksteadSystemsIcon size={24} className="shrink-0" />
            <span>Built by Yorkstead Systems</span>
          </div>
          <span>{yardProfile.name} · {yardProfile.address}</span>
        </div>
      </footer>
    </div>
  );
}
