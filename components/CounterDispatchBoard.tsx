'use client';

import React, { useState } from 'react';
import { EquipmentAsset, RentalContract, ReturnCheckIn } from '@/lib/types';
import { formatRelativeTime, isToday } from '@/lib/utils';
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
} from 'lucide-react';

interface CounterDispatchBoardProps {
  contracts: RentalContract[];
  equipmentList: EquipmentAsset[];
  checkIns: ReturnCheckIn[];
  onStartWalkaround: (contractId: string) => void;
  onOpenCustomerView: (contractId: string) => void;
  onViewCertificate: (contractId: string) => void;
  onNewDropOff: () => void;
}

export function CounterDispatchBoard({
  contracts,
  equipmentList,
  checkIns,
  onStartWalkaround,
  onOpenCustomerView,
  onViewCertificate,
  onNewDropOff,
}: CounterDispatchBoardProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'at_gate' | 'out_in_field' | 'closed'>('all');

  const getEquipment = (id: string) => equipmentList.find((e) => e.id === id);
  const getCheckIn = (contractId: string) => checkIns.find((c) => c.contractId === contractId);

  // Filtered list
  const filteredContracts = contracts.filter((contract) => {
    const eq = getEquipment(contract.equipmentId);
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
    return true;
  });

  // Calculate live stats
  const atGateCount = contracts.filter((c) => c.status === 'at_gate_pending').length;
  const inFieldCount = contracts.filter((c) => c.status === 'out_in_field').length;
  const closedCount = contracts.filter((c) => c.status === 'signed_and_closed').length;
  const closedTodayCount = contracts.filter((contract) => {
    if (contract.status !== 'signed_and_closed') return false;
    const checkIn = getCheckIn(contract.id);
    return isToday(checkIn?.signedAt || contract.returnDate || checkIn?.timestamp);
  }).length;

  // Only signed, diesel returns count toward recovered diesel surcharges.
  const signedDieselReturns = checkIns.filter((checkIn) => {
    if (checkIn.status !== 'reconciled') return false;
    return getEquipment(checkIn.equipmentId)?.fuelType === 'diesel';
  });
  const totalFuelRecovered = signedDieselReturns.reduce(
    (sum, checkIn) => sum + checkIn.calculatedFuelCost,
    0
  );

  return (
    <div className="space-y-6">
      {/* Yorkstead Philosophy Value Banner */}
      <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-500/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] uppercase font-bold tracking-wider text-amber-800 dark:text-amber-300">
              The Yorkstead Gap In Equipment Rental
            </span>
            <span className="text-amber-600 dark:text-amber-400">·</span>
            <span className="text-xs text-amber-900 dark:text-amber-200 font-medium">Gate Return Hand-Off</span>
          </div>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed max-w-3xl">
            Rentals usually close out on carbon paper or memory. Disputes happen 5 days later when credit cards are charged for low diesel or track tears. <strong>YardPass</strong> puts the walkaround on the attendant&apos;s phone, calculates fuel & hour overages instantly, and texts the contractor a zero-login approval before their trailer pulls out of the gate.
          </p>
        </div>

        <div className="shrink-0 flex items-center gap-2">
          <button
            type="button"
            onClick={onNewDropOff}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-amber-400 transition-colors shadow-sm"
          >
            <Plus className="size-4" />
            Check In Arriving Machine
          </button>
        </div>
      </div>

      {/* Operational Metrics Cards (Discipline: real figures, tabular nums, no fake scorecards) */}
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
            <span className="text-xs text-slate-400">Units on contract</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
            Closed Out Today
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {closedTodayCount}
            </span>
            <span className="text-xs text-slate-400">Signed & reconciled today</span>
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
            <span className="text-xs text-slate-400">
              {signedDieselReturns.length} signed diesel return{signedDieselReturns.length === 1 ? '' : 's'}
            </span>
          </div>
        </div>
      </div>

      {/* Search Bar & Filter Tabs */}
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
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700">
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
                  </div>
                </div>

                {/* Right: Operational Status & Action Triggers */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-slate-800">
                  {/* Status Indicator (Zero-Pill discipline: unboxed text with badge for interactive CTA) */}
                  <div className="text-left sm:text-right">
                    {contract.status === 'at_gate_pending' && !checkIn && (
                      <div>
                        <span className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5 sm:justify-end">
                          <AlertCircle className="size-3.5" />
                          At Gate · Needs Walkaround
                        </span>
                        <span className="text-[11px] text-slate-400 block font-mono">
                          Arrived {formatRelativeTime(contract.arrivedAt)}
                        </span>
                      </div>
                    )}

                    {contract.status === 'at_gate_pending' && checkIn && checkIn.status === 'pending_signature' && (
                      <div>
                        <span className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5 sm:justify-end">
                          <Smartphone className="size-3.5" />
                          Link Dispatched · Awaiting Sign-Off
                        </span>
                        <span className="text-[11px] text-slate-400 block font-mono">
                          Settlement: ${(checkIn.calculatedFuelCost + checkIn.calculatedHourCost + checkIn.damageTotalCost).toFixed(2)}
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
                          Reconciled & Closed
                        </span>
                        <span className="text-[11px] text-slate-400 block font-mono">
                          Signed by {checkIn.signedBy || contract.customerName}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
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
                          Simulate Customer Phone Sign-Off
                        </button>
                        <button
                          type="button"
                          onClick={() => onStartWalkaround(contract.id)}
                          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          Edit Walkaround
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
                      <button
                        type="button"
                        onClick={() => onViewCertificate(contract.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors"
                      >
                        <FileText className="size-3.5 text-slate-500" />
                        View Return Certificate
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
