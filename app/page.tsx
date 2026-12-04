'use client';

import React, { useState } from 'react';
import {
  INITIAL_EQUIPMENT,
  INITIAL_CONTRACTS,
  INITIAL_CHECKINS,
} from '@/lib/sample-data';
import { RentalContract, ReturnCheckIn, EquipmentAsset } from '@/lib/types';
import { CounterDispatchBoard } from '@/components/CounterDispatchBoard';
import { MobileWalkaround } from '@/components/MobileWalkaround';
import { CustomerApprovalPortal } from '@/components/CustomerApprovalPortal';
import { ReturnSettlementCertificate } from '@/components/ReturnSettlementCertificate';
import { NewDropOffModal } from '@/components/NewDropOffModal';
import {
  Truck,
  FileCheck2,
  Smartphone,
  Info,
  Moon,
  Sun,
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
  Plus,
} from 'lucide-react';

type AppView = 'dispatch' | 'walkaround' | 'customer_view' | 'certificate';

export default function Page() {
  const [equipmentList] = useState<EquipmentAsset[]>(INITIAL_EQUIPMENT);
  const [contracts, setContracts] = useState<RentalContract[]>(INITIAL_CONTRACTS);
  const [checkIns, setCheckIns] = useState<ReturnCheckIn[]>(INITIAL_CHECKINS);

  // Active view & context
  const [currentView, setCurrentView] = useState<AppView>('dispatch');
  const [activeContractId, setActiveContractId] = useState<string>('rc-10482'); // Dave Miller / Bobcat E35
  const [isNewDropOffModalOpen, setIsNewDropOffModalOpen] = useState(false);
  const [isMethodModalOpen, setIsMethodModalOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);

  const toggleDarkMode = () => {
    setIsDarkMode((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      return next;
    });
  };

  const activeContract = contracts.find((c) => c.id === activeContractId) || contracts[0];
  const activeEquipment = equipmentList.find((e) => e.id === activeContract?.equipmentId) || equipmentList[0];
  const activeCheckIn = checkIns.find((c) => c.contractId === activeContract?.id);

  // Handlers
  const canEditWalkaround = (contractId: string) => {
    const contract = contracts.find((c) => c.id === contractId);
    if (!contract || contract.status === 'signed_and_closed') return false;
    const checkIn = checkIns.find((c) => c.contractId === contractId);
    return checkIn?.status !== 'reconciled';
  };

  const handleStartWalkaround = (contractId: string) => {
    if (!canEditWalkaround(contractId)) return;
    setActiveContractId(contractId);
    setCurrentView('walkaround');
  };

  // The walkaround tab must never open a signed record. If the current test
  // target is already closed, fall back to the next return that can be edited.
  const openWalkaroundView = () => {
    const preferred =
      contracts.find((c) => c.id === activeContractId && canEditWalkaround(c.id)) ||
      contracts.find((c) => c.status === 'at_gate_pending' && canEditWalkaround(c.id)) ||
      contracts.find((c) => c.status === 'out_in_field' && canEditWalkaround(c.id)) ||
      contracts.find((c) => canEditWalkaround(c.id));

    if (preferred) {
      setActiveContractId(preferred.id);
      setCurrentView('walkaround');
    }
  };

  const handleOpenCustomerView = (contractId: string) => {
    setActiveContractId(contractId);
    setCurrentView('customer_view');
  };

  const handleViewCertificate = (contractId: string) => {
    setActiveContractId(contractId);
    setCurrentView('certificate');
  };

  const handleWalkaroundComplete = (newCheckIn: ReturnCheckIn) => {
    // A signed record is immutable. Never let a second walkaround overwrite it.
    const existingCheckIn = checkIns.find((c) => c.contractId === newCheckIn.contractId);
    const existingContract = contracts.find((c) => c.id === newCheckIn.contractId);
    if (
      existingCheckIn?.status === 'reconciled' ||
      existingContract?.status === 'signed_and_closed'
    ) {
      return;
    }

    setCheckIns((prev) => {
      const filtered = prev.filter((c) => c.contractId !== newCheckIn.contractId);
      return [...filtered, newCheckIn];
    });

    // Update contract status
    setContracts((prev) =>
      prev.map((c) =>
        c.id === newCheckIn.contractId
          ? {
              ...c,
              checkInId: newCheckIn.id,
              status: newCheckIn.status === 'reconciled' ? 'signed_and_closed' : 'at_gate_pending',
              returnDate:
                newCheckIn.status === 'reconciled' ? newCheckIn.timestamp : c.returnDate,
            }
          : c
      )
    );

    // If customer link dispatch was chosen, transition to Customer Approval preview
    if (newCheckIn.approvalMethod === 'customer_phone_link') {
      setCurrentView('customer_view');
    } else {
      setCurrentView('certificate');
    }
  };

  const handleCustomerSignComplete = (signatureDataUrl: string, signeeName: string) => {
    if (!activeCheckIn || activeCheckIn.status === 'reconciled') return;

    const updatedCheckIn: ReturnCheckIn = {
      ...activeCheckIn,
      customerSignature: signatureDataUrl,
      signedBy: signeeName,
      signedAt: new Date().toISOString(),
      status: 'reconciled',
    };

    setCheckIns((prev) =>
      prev.map((c) => (c.id === updatedCheckIn.id ? updatedCheckIn : c))
    );

    setContracts((prev) =>
      prev.map((c) =>
        c.id === activeContract.id
          ? {
              ...c,
              status: 'signed_and_closed',
              returnDate: activeCheckIn.timestamp,
            }
          : c
      )
    );
  };

  const handleAddContract = (newContract: RentalContract) => {
    setContracts((prev) => [newContract, ...prev]);
    setActiveContractId(newContract.id);
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans antialiased transition-colors duration-200">
      {/* 
        TOP BAR CONTRACT:
        Zone 1: Single text wordmark
        Zone 2: 4-5 concise single-line links
        Zone 3: 1 primary action
      */}
      <header className="no-print sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Wordmark */}
          <button
            type="button"
            onClick={() => setCurrentView('dispatch')}
            className="flex items-center gap-2.5 text-lg font-black tracking-tight text-slate-950 dark:text-white whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity"
          >
            <span className="size-8 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center font-mono font-bold text-sm">
              YP
            </span>
            <span>YardPass</span>
          </button>

          {/* Zone 2: 4-5 Concise Single-Line Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-600 dark:text-slate-400">
            <button
              type="button"
              onClick={() => setCurrentView('dispatch')}
              className={`hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                currentView === 'dispatch' ? 'text-amber-600 dark:text-amber-400' : ''
              }`}
            >
              Gate Queue
            </button>
            <button
              type="button"
              onClick={openWalkaroundView}
              className={`hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                currentView === 'walkaround' ? 'text-amber-600 dark:text-amber-400' : ''
              }`}
            >
              Mobile Walkaround
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveContractId(contracts.find((c) => c.status === 'at_gate_pending')?.id || contracts[0].id);
                setCurrentView('customer_view');
              }}
              className={`hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                currentView === 'customer_view' ? 'text-amber-600 dark:text-amber-400' : ''
              }`}
            >
              Customer Phone Portal
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveContractId('rc-10450'); // Tyler Vance compactor (reconciled)
                setCurrentView('certificate');
              }}
              className={`hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                currentView === 'certificate' ? 'text-amber-600 dark:text-amber-400' : ''
              }`}
            >
              Settlement PDF
            </button>
            <button
              type="button"
              onClick={() => setIsMethodModalOpen(true)}
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 text-slate-500"
            >
              Yorkstead Method
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action + Theme Toggle */}
          <div className="flex items-center gap-3 shrink-0">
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
              onClick={() => setIsNewDropOffModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-950 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-bold hover:bg-slate-800 dark:hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 shadow-sm"
            >
              <Plus className="size-3.5" />
              <span>Gate Drop-Off</span>
            </button>
          </div>
        </div>

        {/* View Switcher Bar for Seamless Interactive Demonstration */}
        <div className="bg-slate-50 dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800/80 px-4 py-2">
          <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1 text-[11px] text-slate-500">
              <span className="font-semibold text-slate-700 dark:text-slate-300">Active Test Target:</span>
              <span className="font-mono text-amber-700 dark:text-amber-400 font-bold">
                {activeEquipment.name} ({activeContract.company})
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCurrentView('dispatch')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                  currentView === 'dispatch'
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                1. Yard Counter Queue
              </button>
              <button
                type="button"
                onClick={openWalkaroundView}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                  currentView === 'walkaround'
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                2. Attendant Walkaround
              </button>
              <button
                type="button"
                onClick={() => setCurrentView('customer_view')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                  currentView === 'customer_view'
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                3. Customer Phone Link
              </button>
              <button
                type="button"
                onClick={() => setCurrentView('certificate')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                  currentView === 'certificate'
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                4. Settlement PDF
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="py-6 sm:py-8">
        {/* VIEW 1: Dispatch Board */}
        {currentView === 'dispatch' && (
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <CounterDispatchBoard
              contracts={contracts}
              equipmentList={equipmentList}
              checkIns={checkIns}
              onStartWalkaround={handleStartWalkaround}
              onOpenCustomerView={handleOpenCustomerView}
              onViewCertificate={handleViewCertificate}
              onNewDropOff={() => setIsNewDropOffModalOpen(true)}
            />
          </div>
        )}

        {/* VIEW 2: Mobile Yard Walkaround */}
        {currentView === 'walkaround' && (
          <MobileWalkaround
            key={activeContract.id}
            contract={activeContract}
            equipment={activeEquipment}
            existingCheckIn={activeCheckIn}
            onComplete={handleWalkaroundComplete}
            onCancel={() => setCurrentView('dispatch')}
          />
        )}

        {/* VIEW 3: Customer Zero-Login View */}
        {currentView === 'customer_view' && (
          <div>
            {activeCheckIn ? (
              <CustomerApprovalPortal
                key={activeContract.id}
                checkIn={activeCheckIn}
                contract={activeContract}
                equipment={activeEquipment}
                onSignComplete={handleCustomerSignComplete}
                onViewSettlement={() => setCurrentView('certificate')}
                onBackToYardCounter={() => setCurrentView('dispatch')}
              />
            ) : (
              <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
                <div className="size-12 rounded-full bg-amber-500/10 text-amber-600 flex items-center justify-center mx-auto">
                  <Smartphone className="size-6" />
                </div>
                <h2 className="text-lg font-bold">No Inspection Record Yet for This Unit</h2>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Before a contractor can sign off on their phone, the yard attendant completes the 90-second photo and meter walkaround at the gate.
                </p>
                <button
                  type="button"
                  onClick={() => setCurrentView('walkaround')}
                  className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 font-bold text-xs"
                >
                  Start Walkaround for {activeEquipment.name}
                </button>
              </div>
            )}
          </div>
        )}

        {/* VIEW 4: Return Settlement Certificate */}
        {currentView === 'certificate' && (
          <div>
            {activeCheckIn ? (
              <ReturnSettlementCertificate
                key={activeContract.id}
                checkIn={activeCheckIn}
                contract={activeContract}
                equipment={activeEquipment}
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
                    setActiveContractId('rc-10450');
                    setCurrentView('certificate');
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
                >
                  Load Sample Reconciled Compactor Certificate
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* New Drop-Off Modal */}
      {isNewDropOffModalOpen && (
        <NewDropOffModal
          equipmentList={equipmentList}
          onAddContract={handleAddContract}
          onClose={() => setIsNewDropOffModalOpen(false)}
        />
      )}

      {/* Yorkstead Systems Method & Philosophy Drawer Modal */}
      {isMethodModalOpen && (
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
                  <p className="text-xs text-slate-500">
                    Brandon York · Denver, Colorado · yorkstead.com
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsMethodModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 text-sm font-semibold"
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
                  General ERPs handle rental contracts and accounting, but the physical <strong>equipment drop-off at the gate</strong> still runs on carbon paper, grease pencils, and memory. The yard attendant checks in 6 excavators on a Friday afternoon; 5 days later, the office bills a $280 diesel top-off and $500 track damage. Contractors dispute it every single week because there was no shared proof at the gate.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                <h4 className="font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider text-xs">
                  02. The Single Engine
                </h4>
                <p>
                  <strong>YardPass</strong> handles just this one handoff. An attendant walks around with a phone, logs the hour meter, slides the fuel gauge, snaps 4 timestamped quadrant photos, pins any damage, and hits Send. The customer receives a zero-login link on their phone or signs on glass before leaving the yard.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                <h4 className="font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider text-xs">
                  03. Buy Once, Own It (Zero SaaS Rent)
                </h4>
                <p>
                  Like <strong>Estate Closeout</strong>, <strong>TicketWrap</strong>, and <strong>Rework Flow</strong>, YardPass is licensed directly to equipment yards. The yard owns their system, keeps their customer data private, and stops paying $45/seat monthly software rent for a bloated ERP just to verify diesel and track gouges.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsMethodModalOpen(false)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 font-bold text-xs"
              >
                Back to YardPass Demo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
