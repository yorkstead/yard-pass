'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ContractView, EquipmentView } from '@/lib/domain/types';
import { formatCents } from '@/lib/domain/money';
import { formatRelativeTime, isToday } from '@/lib/utils';
import {
  Truck,
  Fuel,
  AlertCircle,
  Search,
  Plus,
  FileText,
  Smartphone,
  ChevronRight,
  ShieldCheck,
  Calendar,
} from 'lucide-react';

interface CounterDispatchBoardProps {
  contracts: ContractView[];
  equipmentList: EquipmentView[];
  gateLabel: string;
  timeZone?: string;
  onNewDropOff?: () => void;
}

export function CounterDispatchBoard({
  contracts,
  equipmentList,
  gateLabel,
  timeZone,
  onNewDropOff,
}: CounterDispatchBoardProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'at_gate' | 'out_in_field' | 'closed'>('all');

  const getEquipment = (id: string) => equipmentList.find((equipment) => equipment.id === id);

  const filteredContracts = contracts.filter((contract) => {
    const equipment = getEquipment(contract.equipmentId);
    const needle = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !needle ||
      contract.customerName.toLowerCase().includes(needle) ||
      contract.company.toLowerCase().includes(needle) ||
      contract.contractNumber.toLowerCase().includes(needle) ||
      (equipment?.name.toLowerCase().includes(needle) ?? false) ||
      (equipment?.unitNumber.toLowerCase().includes(needle) ?? false);

    if (!matchesSearch) return false;
    if (statusFilter === 'at_gate') return contract.status === 'at_gate_pending';
    if (statusFilter === 'out_in_field') return contract.status === 'out_in_field';
    if (statusFilter === 'closed')
      return contract.status === 'signed_and_closed' || contract.status === 'disputed';
    return true;
  });

  const atGateCount = contracts.filter((contract) => contract.status === 'at_gate_pending').length;
  const inFieldCount = contracts.filter((contract) => contract.status === 'out_in_field').length;
  const closedCount = contracts.filter((contract) => contract.status === 'signed_and_closed').length;
  const closedTodayCount = contracts.filter(
    (contract) =>
      contract.status === 'signed_and_closed' &&
      isToday(contract.checkIn?.signedAt ?? contract.returnedAt ?? undefined, timeZone)
  ).length;

  // Only signed diesel returns count toward recovered diesel surcharges.
  const signedDieselReturns = contracts.filter((contract) => {
    if (contract.checkIn?.status !== 'signed') return false;
    return getEquipment(contract.equipmentId)?.fuelType === 'diesel';
  });
  const totalFuelRecovered = signedDieselReturns.reduce(
    (sum, contract) => sum + (contract.checkIn?.calculatedFuelCents ?? 0),
    0
  );

  return (
    <div className="space-y-6">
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
            Rentals usually close out on carbon paper or memory. <strong>YardPass</strong> puts the
            walkaround on the attendant&apos;s phone, calculates fuel and hour overages on the server,
            and gets the contractor&apos;s approval before their trailer pulls out of the gate.
          </p>
        </div>

        {onNewDropOff && (
          <button
            type="button"
            onClick={onNewDropOff}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-amber-400 transition-colors shadow-sm"
          >
            <Plus className="size-4" />
            Check In Arriving Machine
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="At Gate For Drop-Off" value={String(atGateCount)} hint="Needs walkaround" tone="amber" />
        <MetricCard label="Active Out in Field" value={String(inFieldCount)} hint="Units on contract" />
        <MetricCard
          label="Closed Out Today"
          value={String(closedTodayCount)}
          hint="Signed & reconciled today"
          tone="emerald"
        />
        <MetricCard
          label="Diesel Surcharges Recovered"
          value={formatCents(totalFuelRecovered)}
          hint={`${signedDieselReturns.length} signed diesel return${signedDieselReturns.length === 1 ? '' : 's'}`}
        />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-3 size-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by contractor, machine model, unit #, or VIN..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700">
          <FilterButton active={statusFilter === 'all'} onClick={() => setStatusFilter('all')}>
            All ({contracts.length})
          </FilterButton>
          <FilterButton active={statusFilter === 'at_gate'} onClick={() => setStatusFilter('at_gate')}>
            At Gate ({atGateCount})
          </FilterButton>
          <FilterButton
            active={statusFilter === 'out_in_field'}
            onClick={() => setStatusFilter('out_in_field')}
          >
            In Field ({inFieldCount})
          </FilterButton>
          <FilterButton active={statusFilter === 'closed'} onClick={() => setStatusFilter('closed')}>
            Reconciled ({closedCount})
          </FilterButton>
        </div>
      </div>

      <div className="space-y-3">
        {filteredContracts.length === 0 ? (
          <div className="p-12 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-400 text-xs">
            No equipment rentals matched your filter criteria.
          </div>
        ) : (
          filteredContracts.map((contract) => {
            const equipment = getEquipment(contract.equipmentId);
            if (!equipment) return null;
            const checkIn = contract.checkIn;

            return (
              <div
                key={contract.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  {equipment.previewImagePath ? (
                    <img
                      src={equipment.previewImagePath}
                      alt={equipment.name}
                      className="size-16 sm:size-20 rounded-2xl object-cover border border-slate-200 dark:border-slate-800 shrink-0"
                    />
                  ) : (
                    <div className="size-16 sm:size-20 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 shrink-0" />
                  )}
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
                      <span className="font-semibold text-slate-700 dark:text-slate-300">{contract.company}</span>
                      <span>·</span>
                      <span>{contract.customerName}</span>
                    </div>

                    <div className="text-[11px] text-slate-400 pt-0.5">
                      Checkout Meter:{' '}
                      <strong className="font-mono text-slate-600 dark:text-slate-300">
                        {contract.outgoingMeterHours.toFixed(1)} hrs
                      </strong>{' '}
                      · Due: {contract.dueDate}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-slate-800">
                  <div className="text-left sm:text-right">
                    {contract.status === 'at_gate_pending' && !checkIn && (
                      <div>
                        <span className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5 sm:justify-end">
                          <AlertCircle className="size-3.5" />
                          At Gate · Needs Walkaround
                        </span>
                        <span className="text-[11px] text-slate-400 block font-mono">
                          Arrived {formatRelativeTime(contract.arrivedAt ?? undefined, timeZone)}
                        </span>
                      </div>
                    )}

                    {contract.status === 'at_gate_pending' && checkIn?.status === 'pending_signature' && (
                      <div>
                        <span className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5 sm:justify-end">
                          <Smartphone className="size-3.5" />
                          Link Dispatched · Awaiting Sign-Off
                        </span>
                        <span className="text-[11px] text-slate-400 block font-mono">
                          Settlement: {formatCents(checkIn.calculatedTotalCents)}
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

                    {contract.status === 'disputed' && checkIn && (
                      <div>
                        <span className="text-xs font-bold text-orange-600 dark:text-orange-400 flex items-center gap-1.5 sm:justify-end">
                          <AlertCircle className="size-3.5" />
                          Disputed by Customer
                        </span>
                        <span className="text-[11px] text-slate-400 block font-mono">
                          {checkIn.decisionNote || 'Note on file'}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {contract.status === 'at_gate_pending' && !checkIn && (
                      <Link
                        href={`/walkaround/${contract.id}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-md shadow-amber-500/20 transition-all"
                      >
                        Start Gate Walkaround
                        <ChevronRight className="size-3.5" />
                      </Link>
                    )}

                    {checkIn?.status === 'pending_signature' && (
                      <Link
                        href={`/walkaround/${contract.id}`}
                        className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        Edit Walkaround
                      </Link>
                    )}

                    {contract.status === 'out_in_field' && (
                      <Link
                        href={`/walkaround/${contract.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors"
                      >
                        Early Return Check-In
                      </Link>
                    )}

                    {checkIn && (checkIn.status === 'signed' || checkIn.status === 'disputed') && (
                      <Link
                        href={`/certificates/${checkIn.id}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors"
                      >
                        <FileText className="size-3.5 text-slate-500" />
                        View Return Certificate
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
        <Calendar className="size-3" />
        All times shown in the yard time zone. {gateLabel}.
      </p>
    </div>
  );
}

function MetricCard({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  tone?: 'amber' | 'emerald';
}) {
  const valueClass =
    tone === 'amber'
      ? 'text-amber-600 dark:text-amber-400'
      : tone === 'emerald'
      ? 'text-emerald-600 dark:text-emerald-400'
      : 'text-slate-900 dark:text-slate-100';

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
      <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">{label}</div>
      <div className="mt-1 flex items-baseline justify-between gap-2">
        <span className={`text-2xl sm:text-3xl font-mono font-bold tabular-nums ${valueClass}`}>{value}</span>
        <span className="text-[11px] text-slate-400 text-right">{hint}</span>
      </div>
    </div>
  );
}

function FilterButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
        active
          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
      }`}
    >
      {children}
    </button>
  );
}
