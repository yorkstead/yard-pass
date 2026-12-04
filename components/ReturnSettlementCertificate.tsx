'use client';

import React from 'react';
import { ReturnCheckIn, RentalContract, EquipmentAsset } from '@/lib/types';
import { formatDateTime, formatTime } from '@/lib/utils';
import { Printer, ArrowLeft, ShieldCheck, CheckCircle2, Download, Building2, Phone, Calendar } from 'lucide-react';

interface ReturnSettlementCertificateProps {
  checkIn: ReturnCheckIn;
  contract: RentalContract;
  equipment: EquipmentAsset;
  onBack: () => void;
}

export function ReturnSettlementCertificate({
  checkIn,
  contract,
  equipment,
  onBack,
}: ReturnSettlementCertificateProps) {
  const handlePrint = () => {
    window.print();
  };

  const totalSurcharge = checkIn.calculatedFuelCost + checkIn.calculatedHourCost + checkIn.damageTotalCost;
  const isSigned = checkIn.status === 'reconciled' && Boolean(checkIn.customerSignature);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      {/* Top Controls (Hidden during browser printing) */}
      <div className="no-print mb-6 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shadow-sm"
        >
          <ArrowLeft className="size-4" />
          Back to Yard Queue
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-bold hover:bg-slate-800 transition-colors shadow-md"
          >
            <Printer className="size-4" />
            {isSigned ? 'Print / Save Official PDF' : 'Print / Save Pending Record'}
          </button>
        </div>
      </div>

      {/* The Printable Certificate Document */}
      <div className="rounded-3xl border border-slate-200 bg-white p-8 sm:p-12 text-slate-900 shadow-xl print:border-none print:shadow-none print:p-0">
        {/* Certificate Header */}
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
              Front Range Equipment Rentals · Gate 1 Receiving · 12840 W Colfax Ave, Lakewood, CO
            </p>
          </div>

          <div className="sm:text-right font-mono text-xs text-slate-600 shrink-0">
            <div>
              Certificate ID: <strong className="text-slate-950 font-bold">{checkIn.id.toUpperCase()}</strong>
            </div>
            <div>
              Date/Time: <strong className="text-slate-950">{formatDateTime(checkIn.signedAt || checkIn.timestamp)}</strong>
            </div>
            <div>
              Status:{' '}
              <strong
                className={`uppercase font-bold ${
                  isSigned ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {isSigned ? 'Reconciled & Closed' : 'Pending Customer Signature'}
              </strong>
            </div>
          </div>
        </div>

        {/* Customer & Machine Info Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-6 border-b border-slate-200 text-xs">
          {/* Customer Column */}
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

          {/* Machine Column */}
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
            <div className="text-slate-500 text-[11px]">
              Yard Attendant: {checkIn.techName}
            </div>
          </div>
        </div>

        {/* Audit Metrics Table */}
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
                <td className="p-3">{checkIn.returnMeterHours.toFixed(1)} hrs</td>
                <td className="p-3">
                  {checkIn.calculatedHourOverage > 0
                    ? `+${checkIn.calculatedHourOverage} hrs over contract`
                    : `Within ${contract.maxContractHours} hr allowance`}
                </td>
                <td className="p-3 text-right font-bold">
                  ${checkIn.calculatedHourCost.toFixed(2)}
                </td>
              </tr>
              <tr>
                <td className="p-3 font-sans font-medium">
                  {equipment.fuelType === 'diesel' ? 'Diesel' : 'Unleaded'} Fuel Tank
                </td>
                <td className="p-3">
                  {contract.outgoingFuelPercent}%{contract.outgoingFuelPercent === 100 ? ' (Full)' : ''}
                </td>
                <td className="p-3">{checkIn.returnFuelPercent}% ({((equipment.fuelTankCapacityGallons * checkIn.returnFuelPercent) / 100).toFixed(1)} Gal)</td>
                <td className="p-3">
                  {checkIn.calculatedFuelDeficitGallons > 0
                    ? `${checkIn.calculatedFuelDeficitGallons} Gal refill needed`
                    : 'No refill needed'}
                </td>
                <td className="p-3 text-right font-bold">
                  ${checkIn.calculatedFuelCost.toFixed(2)}
                </td>
              </tr>
              {checkIn.damageAnnotations.map((item) => (
                <tr key={item.id} className="bg-orange-50/50">
                  <td className="p-3 font-sans font-medium text-orange-950">
                    Discrepancy: {item.title} ({item.viewAngle} view)
                  </td>
                  <td className="p-3 text-slate-400">Pass (Pre-rental clean)</td>
                  <td className="p-3 text-orange-900">{item.severity.replace('_', ' ')}</td>
                  <td className="p-3 font-sans text-slate-600">{item.notes || 'Documented shop repair'}</td>
                  <td className="p-3 text-right font-bold text-orange-950">
                    ${item.estimatedCost.toFixed(2)}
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
                  ${totalSurcharge.toFixed(2)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* 4-Quadrant Timestamped Photo Proof */}
        <div className="py-6 border-b border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">
              Timestamped Walkaround Photographic Proof
            </span>
            <span className="text-[10px] font-mono text-slate-500">
              Return photo record · Timestamped
            </span>
          </div>

          <div className="grid grid-cols-4 gap-3">
            {checkIn.photos.map((photo) => {
              const photoPins = checkIn.damageAnnotations.filter(
                (annotation) => annotation.viewAngle === photo.viewAngle
              );
              return (
                <div key={photo.viewAngle} className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                  <div className="relative">
                    {photo.url ? (
                      <img
                        src={photo.url}
                        alt={photo.label}
                        className="aspect-square object-cover w-full"
                      />
                    ) : (
                      <div className="aspect-square w-full flex items-center justify-center bg-slate-100 text-[9px] text-slate-400 text-center px-2">
                        No photo captured
                      </div>
                    )}

                    {/* Damage pins recorded on this return */}
                    <div className="absolute inset-0 pointer-events-none">
                      {photoPins.map((pin) => (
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
                    <div className="font-mono text-slate-400 text-[9px]">
                      {photo.timestamp ? formatTime(photo.timestamp) : 'No timestamp'}
                    </div>
                    {photoPins.length > 0 && (
                      <div className="text-[9px] text-orange-700 mt-0.5">
                        {photoPins.length} damage pin{photoPins.length === 1 ? '' : 's'}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Dual Signatures */}
        <div className="pt-6 grid grid-cols-1 sm:grid-cols-2 gap-8">
          {/* Yard Attendant */}
          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3 text-xs">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
              Yard Attendant Certification
            </span>
            <p className="text-slate-600 text-[11px] leading-relaxed">
              I have physically inspected the equipment, verified hour meter, fuel float level, and confirmed all photographic angles.
            </p>
            <div className="pt-2 border-t border-slate-200 font-mono">
              <div className="font-bold text-slate-900">{checkIn.techName}</div>
              <div className="text-[10px] text-slate-500">Yard Lead & Receiver</div>
            </div>
          </div>

          {/* Customer / Contractor Signature */}
          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3 text-xs">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
              Authorized Contractor Acceptance
            </span>
            {checkIn.customerSignature ? (
              <div className="space-y-2">
                <img
                  src={checkIn.customerSignature}
                  alt="Customer Signature"
                  className="h-14 w-auto object-contain border-b border-slate-300 pb-1"
                />
                <div className="font-mono text-[11px]">
                  <div className="font-bold text-slate-900">{checkIn.signedBy || contract.customerName}</div>
                  <div className="text-[10px] text-slate-500">
                    Timestamp: {formatDateTime(checkIn.signedAt || checkIn.timestamp)} (Method: {checkIn.approvalMethod === 'customer_phone_link' ? 'Client Mobile Web Link' : 'On-Glass Tablet'})
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-16 flex items-center justify-center text-slate-400 italic">
                Pending customer authorization
              </div>
            )}
          </div>
        </div>

        {/* Footer Guarantee */}
        <div className="mt-8 pt-4 border-t border-slate-100 text-center text-[10px] text-slate-400 font-mono">
          Powered by YardPass Systems · Licensed to Front Range Equipment Rentals · All rights reserved
        </div>
      </div>
    </div>
  );
}
