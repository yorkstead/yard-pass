'use client';

import React, { useState } from 'react';
import { EquipmentAsset, RentalContract, ReturnCheckIn, YardProfile } from '@/lib/types';
import { generateCloseoutCsv } from '@/lib/yard-store';
import {
  Truck,
  Clock,
  Fuel,
  CheckCircle2,
  AlertCircle,
  Search,
  Plus,
  FileText,
  Smartphone,
  ChevronRight,
  ShieldCheck,
  Building2,
  Calendar,
  Sparkles,
  Download,
  Settings,
  Lock,
  Check,
  ExternalLink,
} from 'lucide-react';

interface CounterDispatchBoardProps {
  contracts: RentalContract[];
  equipmentList: EquipmentAsset[];
  checkIns: ReturnCheckIn[];
  yardProfile: YardProfile;
  onStartWalkaround: (contractId: string) => void;
  onOpenCustomerView: (contractId: string) => void;
  onViewCertificate: (contractId: string) => void;
  onNewDropOff: () => void;
  onOpenSettings: () => void;
  onReconcileInErp: (checkInId: string, erpRef: string) => void;
}

export function CounterDispatchBoard({
  contracts,
  equipmentList,
  checkIns,
  yardProfile,
  onStartWalkaround,
  onOpenCustomerView,
  onViewCertificate,
  onNewDropOff,
  onOpenSettings,
  onReconcileInErp,
}: CounterDispatchBoardProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'at_gate' | 'out_in_field' | 'closed' | 'needs_erp'>('all');
  const [reconcilingCheckInId, setReconcilingCheckInId] = useState<string | null>(null);
  const [erpRefInput, setErpRefInput] = useState('');

  const getEquipment = (id: string) => equipmentList.find((e) => e.id === id);
  const getCheckIn = (contractId: string) => checkIns.find((c) => c.contractId === contractId);

  // Filtered list
  const filteredContracts = contracts.filter((contract) => {
    const eq = getEquipment(contract.equipmentId);
    const chk = getCheckIn(contract.id);
    const matchesSearch =
      contract.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contract.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contract.contractNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (eq?.name.toLowerCase().includes(searchTerm.toLowerCase()) ?? false) ||
      (eq?.unitNumber.toLowerCase().includes(searchTerm.toLowerCase()) ?? false);

    if (!matchesSearch) return false;

    if (statusFilter === 'at_gate') return contract.status === 'at_gate_pending';
    if (statusFilter === 'out_in_field') return contract.status === 'out_in_field';
    if (statusFilter === 'closed') return contract.status === 'signed_and_closed';
    if (statusFilter === 'needs_erp') return contract.status === 'signed_and_closed' && (!chk || !chk.reconciledInErp);
    return true;
  });

  // Calculate live stats
  const atGateCount = contracts.filter((c) => c.status === 'at_gate_pending').length;
  const inFieldCount = contracts.filter((c) => c.status === 'out_in_field').length;
  const closedCount = contracts.filter((c) => c.status === 'signed_and_closed').length;
  const pendingErpCount = checkIns.filter((c) => c.status === 'reconciled' && !c.reconciledInErp).length;

  const totalFuelRecovered = checkIns.reduce((sum, c) => sum + c.calculatedFuelCost, 0);

  const handleExportCsv = () => {
    const csvContent = generateCloseoutCsv(checkIns, contracts, equipmentList);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `yardpass-closeouts-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSaveErpReconcile = (checkInId: string) => {
    if (!erpRefInput.trim()) return;
    onReconcileInErp(checkInId, erpRefInput.trim());
    setReconcilingCheckInId(null);
    setErpRefInput('');
  };

  return (
    <div className="space-y-6">
      {/* Yard Header Banner */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] uppercase font-bold tracking-wider text-amber-600 dark:text-amber-400">
              Active Yard Workspace
            </span>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <span className="text-xs text-slate-500 font-medium">Diesel: ${yardProfile.dieselPricePerGallon.toFixed(2)}/gal · OT: ${yardProfile.defaultOvertimeHourlyRate}/hr</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-950 dark:text-white">
            {yardProfile.name}
          </h2>
          <p className="text-xs text-slate-500">
            {yardProfile.address} · Phone: <strong className="font-mono text-slate-700 dark:text-slate-300">{yardProfile.phone}</strong>
          </p>
        </div>

        <div className="shrink-0 flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors shadow-sm"
          >
            <Download className="size-3.5 text-slate-500" />
            Export PoR / QB CSV
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Settings className="size-3.5 text-amber-500" />
            Yard Rules & Rates
          </button>
          <button
            type="button"
            onClick={onNewDropOff}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-bold hover:bg-slate-800 dark:hover:bg-amber-400 transition-colors shadow-sm"
          >
            <Plus className="size-4" />
            Check In Machine
          </button>
        </div>
      </div>

      {/* Operational Metrics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
            At Gate For Drop-Off
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-mono font-bold text-amber-600 dark:text-amber-400 tabular-nums">
              {atGateCount}
            </span>
            <span className="text-xs text-slate-400">Needs walkaround</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
            Active Out in Field
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {inFieldCount}
            </span>
            <span className="text-xs text-slate-400">On active rental</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
            Closed Out Today
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {closedCount}
            </span>
            <span className="text-xs text-slate-400">Signed & locked</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
            Diesel Surcharges Recovered
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              ${totalFuelRecovered.toFixed(2)}
            </span>
            <span className="text-xs text-slate-400">@{yardProfile.dieselPricePerGallon.toFixed(2)}/gal</span>
          </div>
        </div>
      </div>

      {/* Search Bar & Filter Segmented Control */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-3 size-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by contractor, machine model, unit #, or VIN..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        {/* Filter Segmented Control */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              statusFilter === 'all'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            All ({contracts.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('at_gate')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              statusFilter === 'at_gate'
                ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 font-bold shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            At Gate ({atGateCount})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('out_in_field')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              statusFilter === 'out_in_field'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            In Field ({inFieldCount})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('closed')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              statusFilter === 'closed'
                ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 font-bold shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Reconciled ({closedCount})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('needs_erp')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              statusFilter === 'needs_erp'
                ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Needs ERP Post ({pendingErpCount})
          </button>
        </div>
      </div>

      {/* Equipment Rental Contracts List */}
      <div className="space-y-3">
        {filteredContracts.length === 0 ? (
          <div className="p-12 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-400 text-xs">
            No equipment rentals matched your filter criteria.
          </div>
        ) : (
          filteredContracts.map((contract) => {
            const equipment = getEquipment(contract.equipmentId);
            const checkIn = getCheckIn(contract.id);

            if (!equipment) return null;

            return (
              <div
                key={contract.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                {/* Left: Machine & Contractor */}
                <div className="flex items-start gap-4">
                  <img
                    src={equipment.previewImage}
                    alt={equipment.name}
                    className="size-16 sm:size-20 rounded-2xl object-cover border border-slate-200 dark:border-slate-800 shrink-0"
                  />
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                      <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                        {equipment.unitNumber}
                      </span>
                      <span className="text-slate-300 dark:text-slate-700">·</span>
                      <span className="font-mono text-slate-500">VIN: {equipment.serialNumber}</span>
                      <span className="text-slate-300 dark:text-slate-700">·</span>
                      <span className="font-mono text-slate-500">{contract.contractNumber}</span>
                    </div>

                    <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                      {equipment.name}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {contract.company}
                      </span>
                      <span>·</span>
                      <span>{contract.customerName} ({contract.phone})</span>
                    </div>

                    <div className="text-[11px] text-slate-400 pt-0.5">
                      Checkout Meter: <strong className="font-mono text-slate-600 dark:text-slate-300">{contract.outgoingMeterHours.toFixed(1)} hrs</strong> · Due: {contract.dueDate}
                    </div>

                    {/* ERP Reconciliation Tag if posted */}
                    {checkIn?.reconciledInErp && (
                      <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[10px] font-mono mt-1">
                        <CheckCircle2 className="size-3 text-emerald-600" />
                        <span>Posted to ERP (Ref: {checkIn.erpReferenceNumber || 'Reconciled'})</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right: Operational Status & Action Triggers */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-slate-800">
                  {/* Status Indicator */}
                  <div className="text-left sm:text-right">
                    {contract.status === 'at_gate_pending' && !checkIn && (
                      <div>
                        <span className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5 sm:justify-end">
                          <AlertCircle className="size-3.5" />
                          At Gate · Needs Walkaround
                        </span>
                        <span className="text-[11px] text-slate-400 block font-mono">Arrived 14m ago</span>
                      </div>
                    )}

                    {contract.status === 'at_gate_pending' && checkIn && checkIn.status === 'pending_signature' && (
                      <div>
                        <span className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5 sm:justify-end">
                          <Smartphone className="size-3.5" />
                          Link Dispatched · Awaiting Sign-Off
                        </span>
                        <span className="text-[11px] text-slate-400 block font-mono">
                          Settlement: ${(checkIn.calculatedFuelCost + checkIn.calculatedHourCost).toFixed(2)}
                        </span>
                      </div>
                    )}

                    {contract.status === 'out_in_field' && (
                      <div>
                        <span className="text-xs font-medium text-slate-500 flex items-center gap-1.5 sm:justify-end">
                          <Truck className="size-3.5 text-blue-500" />
                          In Field (Active Job Site)
                        </span>
                        <span className="text-[11px] text-slate-400 block">Due {contract.dueDate}</span>
                      </div>
                    )}

                    {contract.status === 'signed_and_closed' && checkIn && (
                      <div>
                        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 sm:justify-end">
                          <ShieldCheck className="size-3.5" />
                          Locked & Reconciled
                        </span>
                        <span className="text-[11px] text-slate-400 block font-mono">
                          Hash: {checkIn.auditHash ? checkIn.auditHash.slice(0, 14) : 'VALIDATED'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    {contract.status === 'at_gate_pending' && !checkIn && (
                      <button
                        type="button"
                        onClick={() => onStartWalkaround(contract.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-md shadow-amber-500/20 transition-all"
                      >
                        Start Gate Walkaround
                        <ChevronRight className="size-3.5" />
                      </button>
                    )}

                    {checkIn && checkIn.status === 'pending_signature' && (
                      <>
                        <button
                          type="button"
                          onClick={() => onOpenCustomerView(contract.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:bg-amber-100 transition-colors"
                        >
                          <Smartphone className="size-3.5 text-amber-600" />
                          Customer Sign Screen
                        </button>
                        <button
                          type="button"
                          onClick={() => onStartWalkaround(contract.id)}
                          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          Edit
                        </button>
                      </>
                    )}

                    {contract.status === 'out_in_field' && (
                      <button
                        type="button"
                        onClick={() => onStartWalkaround(contract.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors"
                      >
                        Early Return Check-In
                      </button>
                    )}

                    {contract.status === 'signed_and_closed' && checkIn && (
                      <>
                        {!checkIn.reconciledInErp ? (
                          <button
                            type="button"
                            onClick={() => {
                              setReconcilingCheckInId(checkIn.id);
                              setErpRefInput(`INV-${contract.contractNumber.slice(-5)}`);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 text-xs font-bold hover:bg-amber-500/20 transition-colors"
                          >
                            <Check className="size-3.5" />
                            Post to Point of Rental / QB
                          </button>
                        ) : null}

                        <button
                          type="button"
                          onClick={() => onViewCertificate(contract.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors"
                        >
                          <FileText className="size-3.5 text-slate-500" />
                          View Receipt
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal for ERP Invoice Reference Posting */}
      {reconcilingCheckInId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600">
                  <CheckCircle2 className="size-5" />
                </span>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                    Reconcile in Point of Rental / QuickBooks
                  </h3>
                  <p className="text-[11px] text-slate-500">Attach billing invoice or contract reference</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReconcilingCheckInId(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                Enter the ERP invoice number, Point of Rental contract update ID, or QuickBooks billing reference. This marks the return as fully processed in your main counter accounting system.
              </p>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Point of Rental / QuickBooks Reference Number
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. POR-49201 or QB-INV-8812"
                  value={erpRefInput}
                  onChange={(e) => setErpRefInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-sm text-slate-900 dark:text-slate-100 font-bold"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setReconcilingCheckInId(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveErpReconcile(reconcilingCheckInId)}
                  className="px-5 py-2 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-500 transition-colors"
                >
                  Confirm Reconciled
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
