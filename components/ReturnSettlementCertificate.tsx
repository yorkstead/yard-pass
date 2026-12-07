'use client';

import Link from 'next/link';
import {
  ApprovalMethod,
  CheckInStatus,
  ContractView,
  DamageView,
  EquipmentView,
  PhotoView,
} from '@/lib/domain/types';
import { formatCents } from '@/lib/domain/money';
import { formatDateTime, formatTime } from '@/lib/utils';
import { Printer, ArrowLeft, ShieldCheck } from 'lucide-react';

export interface CertificateRecord {
  id: string;
  status: CheckInStatus;
  observedAt: string;
  technicianName: string;
  returnMeterHours: number | null;
  returnFuelPercent: number | null;
  calculatedFuelCents: number;
  calculatedHourCents: number;
  calculatedDamageCents: number;
  calculatedTotalCents: number;
  damageNotes: string;
  approvalMethod: ApprovalMethod | null;
  signedBy: string | null;
  signedAt: string | null;
  decisionNote: string | null;
  snapshotHash?: string | null;
  signatureUrl?: string | null;
  photos: PhotoView[];
  damageItems: DamageView[];
}

interface ReturnSettlementCertificateProps {
  checkIn: CertificateRecord;
  contract: ContractView;
  equipment: EquipmentView;
  tenant: {
    companyName: string;
    address: string;
    gateLabel: string;
    timeZone?: string;
  };
}

export function ReturnSettlementCertificate({
  checkIn,
  contract,
  equipment,
  tenant,
}: ReturnSettlementCertificateProps) {
  const timeZone = tenant.timeZone;
  const isSigned = checkIn.status === 'signed';
  const isDisputed = checkIn.status === 'disputed';

  const statusLabel = isSigned
    ? 'Reconciled & Closed'
    : isDisputed
    ? 'Disputed by Customer'
    : 'Pending Customer Signature';

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="no-print mb-6 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shadow-sm"
        >
          <ArrowLeft className="size-4" />
          Back to gate queue
        </Link>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-bold hover:bg-slate-800 dark:hover:bg-amber-400 transition-colors shadow-md"
        >
          <Printer className="size-4" />
          {isSigned ? 'Print / Save Official PDF' : 'Print / Save Pending Record'}
        </button>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-8 sm:p-12 text-slate-900 shadow-xl print:border-none print:shadow-none print:p-0">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 border-b-2 border-slate-900 pb-6">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-slate-500 mb-1">
              <span>YardPass Return Closeout</span>
              <span>·</span>
              <span>Form YP-88</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight text-slate-950 uppercase">
              Equipment Return & Settlement Certificate
            </h1>
            <p className="text-xs text-slate-600 mt-1">
              {tenant.companyName}
              {tenant.address ? ` · ${tenant.address}` : ''} · {tenant.gateLabel}
            </p>
          </div>

          <div className="sm:text-right font-mono text-xs text-slate-600 shrink-0">
            <div>
              Certificate ID: <strong className="text-slate-950 font-bold">{checkIn.id.toUpperCase()}</strong>
            </div>
            <div>
              Date/Time:{' '}
              <strong className="text-slate-950">
                {formatDateTime(checkIn.signedAt ?? checkIn.observedAt, timeZone)}
              </strong>
            </div>
            <div>
              Status:{' '}
              <strong
                className={`uppercase font-bold ${
                  isSigned ? 'text-emerald-700' : isDisputed ? 'text-orange-700' : 'text-amber-700'
                }`}
              >
                {statusLabel}
              </strong>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-6 border-b border-slate-200 text-xs">
          <div className="space-y-1.5">
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">
              Contractor & Rental Agreement
            </span>
            <div className="text-sm font-bold text-slate-900">{contract.company}</div>
            <div className="text-slate-600">Authorized Agent: {contract.customerName}</div>
            <div className="text-slate-600">Phone: {contract.phone} · Email: {contract.email}</div>
            <div className="font-mono text-slate-600">
              Rental Agreement #: <strong className="text-slate-900">{contract.contractNumber}</strong>
            </div>
            <div className="text-slate-500 text-[11px]">
              Checkout: {contract.checkoutDate} → Due: {contract.dueDate}
            </div>
          </div>

          <div className="space-y-1.5 md:border-l md:border-slate-200 md:pl-6">
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">
              Machinery & Identification
            </span>
            <div className="text-sm font-bold text-slate-900">{equipment.name}</div>
            <div className="font-mono text-slate-600">
              Yard Unit #: <strong className="text-slate-900">{equipment.unitNumber}</strong>
            </div>
            <div className="font-mono text-slate-600">Serial/VIN: {equipment.serialNumber}</div>
            <div className="text-slate-600">
              Engine/Fuel: {equipment.fuelTankCapacityGallons} Gal {equipment.fuelType.toUpperCase()}
            </div>
            <div className="text-slate-500 text-[11px]">Yard Attendant: {checkIn.technicianName}</div>
          </div>
        </div>

        <div className="py-6 border-b border-slate-200 space-y-3">
          <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">
            Usage, Meter & Fuel Audit
          </span>

          <table className="w-full text-xs text-left border border-slate-200 rounded-xl overflow-hidden">
            <thead className="bg-slate-50 font-mono text-[11px] text-slate-600 uppercase border-b border-slate-200">
              <tr>
                <th className="p-3">Inspection Point</th>
                <th className="p-3">Checkout Outgoing</th>
                <th className="p-3">Gate Return Reality</th>
                <th className="p-3">Delta / Billable Usage</th>
                <th className="p-3 text-right">Settlement Line ($)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono text-slate-800">
              <tr>
                <td className="p-3 font-sans font-medium">Machine Hours</td>
                <td className="p-3">{contract.outgoingMeterHours.toFixed(1)} hrs</td>
                <td className="p-3">{checkIn.returnMeterHours?.toFixed(1) ?? '—'} hrs</td>
                <td className="p-3">
                  {checkIn.calculatedHourCents > 0
                    ? `+${(checkIn.calculatedHourCents / (equipment.hourRateCentsPerHour || 1)).toFixed(1)} hrs over contract`
                    : `Within ${contract.maxContractHours} hr allowance`}
                </td>
                <td className="p-3 text-right font-bold">{formatCents(checkIn.calculatedHourCents)}</td>
              </tr>
              <tr>
                <td className="p-3 font-sans font-medium">
                  {equipment.fuelType === 'diesel' ? 'Diesel' : 'Unleaded'} Fuel Tank
                </td>
                <td className="p-3">
                  {contract.outgoingFuelPercent}%
                  {contract.outgoingFuelPercent === 100 ? ' (Full)' : ''}
                </td>
                <td className="p-3">
                  {checkIn.returnFuelPercent ?? '—'}% (
                  {(
                    (equipment.fuelTankCapacityGallons * (checkIn.returnFuelPercent ?? 0)) /
                    100
                  ).toFixed(1)}{' '}
                  Gal)
                </td>
                <td className="p-3">
                  {checkIn.calculatedFuelCents > 0
                    ? 'Refill to the checkout level'
                    : 'No refill needed'}
                </td>
                <td className="p-3 text-right font-bold">{formatCents(checkIn.calculatedFuelCents)}</td>
              </tr>
              {checkIn.damageItems.map((item) => (
                <tr key={item.id} className="bg-orange-50/50">
                  <td className="p-3 font-sans font-medium text-orange-950">
                    Discrepancy: {item.title} ({item.viewAngle} view)
                  </td>
                  <td className="p-3 text-slate-400">Pass (pre-rental clean)</td>
                  <td className="p-3 text-orange-900">{item.severity.replace('_', ' ')}</td>
                  <td className="p-3 font-sans text-slate-600">{item.notes || 'Documented shop repair'}</td>
                  <td className="p-3 text-right font-bold text-orange-950">
                    {formatCents(item.estimatedCostCents)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-100 font-mono font-bold text-slate-950 border-t-2 border-slate-300">
              <tr>
                <td colSpan={4} className="p-3 text-right uppercase tracking-wider font-sans text-xs">
                  Total Closeout Settlement Surcharges:
                </td>
                <td className="p-3 text-right text-base text-slate-950">
                  {formatCents(checkIn.calculatedTotalCents)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="py-6 border-b border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">
              Timestamped Walkaround Photographic Record
            </span>
            <span className="text-[10px] font-mono text-slate-500">Captured for this return</span>
          </div>

          <div className="grid grid-cols-4 gap-3">
            {checkIn.photos.map((photo) => (
              <CertificatePhoto key={photo.id} photo={photo} damageItems={checkIn.damageItems} />
            ))}
          </div>
        </div>

        <div className="pt-6 grid grid-cols-1 sm:grid-cols-2 gap-8">
          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3 text-xs">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
              Yard Attendant Certification
            </span>
            <p className="text-slate-600 text-[11px] leading-relaxed">
              I have physically inspected the equipment, verified the hour meter, read the fuel level and
              photographed all four angles for this return.
            </p>
            <div className="pt-2 border-t border-slate-200 font-mono">
              <div className="font-bold text-slate-900">{checkIn.technicianName}</div>
              <div className="text-[10px] text-slate-500">Yard Lead & Receiver</div>
            </div>
          </div>

          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3 text-xs">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
              Authorized Contractor Acceptance
            </span>
            {checkIn.signedBy ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="size-4 text-emerald-600" />
                  <div className="font-mono text-[11px]">
                    <div className="font-bold text-slate-900">{checkIn.signedBy}</div>
                    <div className="text-[10px] text-slate-500">
                      Timestamp: {formatDateTime(checkIn.signedAt ?? checkIn.observedAt, timeZone)} (
                      Method:{' '}
                      {checkIn.approvalMethod === 'tech_on_glass'
                        ? 'On-Glass Tablet'
                        : 'Client Mobile Web Link'}
                      )
                    </div>
                  </div>
                </div>

                {checkIn.signatureUrl && (
                  <div className="pt-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={checkIn.signatureUrl}
                      alt="Customer signature"
                      className="h-12 w-auto border-b border-slate-300 pb-1"
                    />
                  </div>
                )}
                {checkIn.decisionNote && (
                  <p className="text-[11px] text-slate-600">Customer note: {checkIn.decisionNote}</p>
                )}
                {checkIn.snapshotHash && (
                  <p className="font-mono text-[9px] text-slate-400 break-all">
                    Record hash: {checkIn.snapshotHash}
                  </p>
                )}
              </div>
            ) : (
              <div className="h-16 flex items-center justify-center text-slate-400 italic">
                Pending customer authorization
              </div>
            )}
          </div>
        </div>

        <div className="mt-8 pt-4 border-t border-slate-100 text-center text-[10px] text-slate-400 font-mono">
          Powered by YardPass Systems · {tenant.companyName}
        </div>
      </div>
    </div>
  );
}

function CertificatePhoto({ photo, damageItems }: { photo: PhotoView; damageItems: DamageView[] }) {
  const pins = damageItems.filter((item) => item.viewAngle === photo.viewAngle);

  return (
    <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
      <div className="relative">
        {photo.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo.url} alt={photo.label} className="aspect-square object-cover w-full" />
        ) : (
          <div className="aspect-square w-full flex items-center justify-center bg-slate-100 text-[9px] text-slate-400 text-center px-2">
            No photo captured
          </div>
        )}

        <div className="absolute inset-0 pointer-events-none">
          {pins.map((pin) => (
            <span
              key={pin.id}
              title={pin.title}
              style={{ left: `${pin.xPercent}%`, top: `${pin.yPercent}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 size-4 rounded-full flex items-center justify-center text-white text-[8px] font-bold shadow border border-white ${
                pin.severity === 'safety_critical'
                  ? 'bg-red-600'
                  : pin.severity === 'repair_needed'
                  ? 'bg-orange-600'
                  : 'bg-amber-500 text-slate-950'
              }`}
            >
              !
            </span>
          ))}
        </div>
      </div>
      <div className="p-2 text-[10px] bg-slate-50">
        <div className="font-semibold text-slate-800 truncate">{photo.label}</div>
        <div className="font-mono text-slate-400 text-[9px]">{formatTime(photo.capturedAt)}</div>
        {pins.length > 0 && (
          <div className="text-[9px] text-orange-700 mt-0.5">
            {pins.length} damage pin{pins.length === 1 ? '' : 's'}
          </div>
        )}
      </div>
    </div>
  );
}
