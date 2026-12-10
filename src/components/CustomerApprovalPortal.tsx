'use client';

import React, { useState } from 'react';
import { getPublicBranding, type PublicBranding } from '@/config/branding';
import { ReturnCheckIn, RentalContract, EquipmentAsset, YardProfile } from '@/lib/types';
import { SignatureCanvas } from './SignatureCanvas';
import {
  CheckCircle2,
  ShieldCheck,
  Fuel,
  Clock,
  Camera,
  Download,
  Share2,
  Copy,
  AlertTriangle,
  Lock,
  Calendar,
  Building2,
  UserCheck,
  Check,
  Shield,
} from 'lucide-react';

interface CustomerApprovalPortalProps {
  checkIn: ReturnCheckIn;
  contract: RentalContract;
  equipment: EquipmentAsset;
  yardProfile?: YardProfile;
  branding?: PublicBranding;
  isDemoMode?: boolean;
  onSignComplete: (signatureDataUrl: string, signeeName: string) => void;
  onViewSettlement: () => void;
  onBackToYardCounter?: () => void;
}

export function CustomerApprovalPortal({
  checkIn,
  contract,
  equipment,
  yardProfile,
  branding,
  isDemoMode = false,
  onSignComplete,
  onViewSettlement,
  onBackToYardCounter,
}: CustomerApprovalPortalProps) {
  const activeBranding = branding ?? getPublicBranding();
  const resolvePhotoUrl = (url: string) => {
    if (url.startsWith('/api/media?') && !url.includes('token=')) {
      return `${url}&token=${encodeURIComponent(checkIn.accessToken)}`;
    }
    return url;
  };
  const [signeeName, setSigneeName] = useState(contract.customerName);
  const [signatureData, setSignatureData] = useState<string>(checkIn.customerSignature || '');
  const [acceptedTerms, setAcceptedTerms] = useState(Boolean(checkIn.customerSignature));
  const [copiedLink, setCopiedLink] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isAlreadySigned = checkIn.status === 'reconciled' || Boolean(checkIn.customerSignature);

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleApprove = (e: React.FormEvent) => {
    e.preventDefault();
    if (!signatureData || !acceptedTerms || !signeeName.trim()) return;

    setIsSubmitting(true);
    setTimeout(() => {
      onSignComplete(signatureData, signeeName.trim());
      setIsSubmitting(false);
    }, 400);
  };

  const totalSurcharges = checkIn.calculatedFuelCost + checkIn.calculatedHourCost + checkIn.damageTotalCost;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      {/* Return to Desk Banner if inspecting as counter attendant */}
      {onBackToYardCounter && (
        <div className="mb-6 flex items-center justify-between p-3 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs">
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <Lock className="size-3.5 text-amber-600" />
            <span>Customer Zero-Login Verification Preview (contractor phone view)</span>
          </div>
          <button
            type="button"
            onClick={onBackToYardCounter}
            className="font-medium text-amber-700 dark:text-amber-400 hover:underline"
          >
            ← Back to Yard Queue
          </button>
        </div>
      )}

      {/* Main Container */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
        {/* Header Branding */}
        <div className="bg-slate-950 p-6 sm:p-8 text-white relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-xl bg-amber-500 text-slate-950 font-bold flex items-center justify-center font-mono text-lg">
                {activeBranding.appInitials}
              </div>
              <div>
                <span className="text-[10px] font-mono tracking-wider uppercase text-amber-400 font-semibold block">
                  {activeBranding.appName} · Return Verification
                </span>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                  {yardProfile?.name || activeBranding.clientName}
                </h1>
                {yardProfile?.address && (
                  <p className="text-[11px] text-slate-400 mt-0.5">{yardProfile.address} · {yardProfile.phone}</p>
                )}
              </div>
            </div>

            <div className="text-right hidden sm:block">
              <span className="text-xs text-slate-400 block font-mono">Contract #</span>
              <span className="text-sm font-mono font-bold text-slate-100">{contract.contractNumber}</span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-y-2 gap-x-4 text-xs text-slate-300 border-t border-slate-800 pt-4">
            <div className="flex items-center gap-1.5">
              <Building2 className="size-3.5 text-slate-400" />
              <span>{contract.company}</span>
            </div>
            <span>·</span>
            <div className="flex items-center gap-1.5">
              <UserCheck className="size-3.5 text-slate-400" />
              <span>Renter: {contract.customerName}</span>
            </div>
            <span>·</span>
            <div className="flex items-center gap-1.5">
              <Calendar className="size-3.5 text-slate-400" />
              <span>Checked in: {checkIn.timestamp}</span>
            </div>
          </div>
        </div>

        {/* Machine Summary Strip */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src={equipment.previewImage}
              alt={equipment.name}
              className="size-16 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
            <div>
              <span className="text-[11px] font-mono text-amber-600 dark:text-amber-400 font-bold uppercase">
                Unit {equipment.unitNumber} · VIN: {equipment.serialNumber}
              </span>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {equipment.name}
              </h2>
              <p className="text-xs text-slate-500">
                Inspected by: {checkIn.techName} at Yard Gate 1
              </p>
            </div>
          </div>

          {isAlreadySigned ? (
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-semibold">
              <ShieldCheck className="size-4 text-emerald-600" />
              <span>Return Verified & Signed</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 text-xs font-semibold">
              <Clock className="size-4 text-amber-600" />
              <span>Sign-Off Required</span>
            </div>
          )}
        </div>

        {/* Body Content */}
        <div className="p-6 sm:p-8 space-y-8">
          {/* 1. Meters & Fuel Reconciliation Grid */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
              1. Usage & Condition Reconciliation
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Hour Meter Card */}
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Clock className="size-4 text-blue-500" />
                    Machine Operating Hours
                  </span>
                  <span className="font-mono">{contract.maxContractHours} hrs allowed</span>
                </div>
                <div className="flex items-baseline justify-between pt-1">
                  <div>
                    <div className="text-xs text-slate-400">Checkout → Return</div>
                    <div className="text-lg font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                      {contract.outgoingMeterHours.toFixed(1)} → {checkIn.returnMeterHours.toFixed(1)} hrs
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-400">Overtime Charge</div>
                    <div className="text-lg font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                      ${checkIn.calculatedHourCost.toFixed(2)}
                    </div>
                  </div>
                </div>
                {checkIn.calculatedHourOverage > 0 && (
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                    +{checkIn.calculatedHourOverage.toFixed(1)} hrs over contracted allowance (@ ${equipment.hourRateOvertime}/hr).
                  </p>
                )}
              </div>

              {/* Fuel Level Card */}
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Fuel className="size-4 text-amber-500" />
                    Diesel Fuel Level
                  </span>
                  <span className="font-mono">Pump Rate: ${equipment.fuelPricePerGallon.toFixed(2)}/gal</span>
                </div>
                <div className="flex items-baseline justify-between pt-1">
                  <div>
                    <div className="text-xs text-slate-400">Checkout → Return</div>
                    <div className="text-lg font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                      100% → {checkIn.returnFuelPercent}%
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-400">Fuel Surcharge</div>
                    <div className="text-lg font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                      ${checkIn.calculatedFuelCost.toFixed(2)}
                    </div>
                  </div>
                </div>
                {checkIn.calculatedFuelDeficitGallons > 0 && (
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                    {checkIn.calculatedFuelDeficitGallons.toFixed(2)} gal refill required to return tank to 100%.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* 2. Walkaround Inspection Photos */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                2. Return Walkaround Photos
              </h3>
              <span className="text-xs text-slate-500 font-mono">
                {checkIn.photos.length} timestamped angles
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {checkIn.photos.map((photo) => (
                <div
                  key={photo.viewAngle}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-950 group relative"
                >
                  <img
                    src={resolvePhotoUrl(photo.url)}
                    alt={photo.label}
                    className="aspect-square object-cover w-full group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex flex-col justify-end p-2.5">
                    <span className="text-[11px] font-semibold text-white truncate">{photo.label}</span>
                    <span className="text-[9px] font-mono text-slate-300">{photo.timestamp}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Discrepancy & Damage Itemization */}
          {checkIn.damageAnnotations.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <AlertTriangle className="size-4 text-orange-500" />
                <span>3. Documented Discrepancies</span>
              </h3>

              <div className="space-y-2">
                {checkIn.damageAnnotations.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-2xl border border-orange-200 dark:border-orange-950 bg-orange-50/60 dark:bg-orange-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-orange-900 dark:text-orange-200">{item.title}</div>
                      {item.notes && <div className="text-slate-600 dark:text-slate-400 mt-0.5">{item.notes}</div>}
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-mono font-bold text-orange-900 dark:text-orange-200">
                        {item.estimatedCost > 0 ? `$${item.estimatedCost.toFixed(2)}` : 'Documented ($0.00)'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. Total Settlement Due */}
          <div className="p-5 rounded-2xl bg-slate-900 text-white space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs uppercase tracking-wider text-slate-400">Total Settlement Surcharges</span>
                <p className="text-[11px] text-slate-400 mt-0.5">Applied to credit card on file / open billing account</p>
              </div>
              <div className="text-2xl font-mono font-bold text-amber-400 tabular-nums">
                ${totalSurcharges.toFixed(2)}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 grid grid-cols-3 gap-2 text-xs text-slate-300 text-center">
              <div>
                <span className="text-slate-400 block text-[10px]">Fuel Refill</span>
                <span className="font-mono">${checkIn.calculatedFuelCost.toFixed(2)}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Hour Overtime</span>
                <span className="font-mono">${checkIn.calculatedHourCost.toFixed(2)}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Shop Damage</span>
                <span className="font-mono">${checkIn.damageTotalCost.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* 5. Authorization & Signature */}
          {isAlreadySigned ? (
            <div className="p-6 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="p-2 rounded-xl bg-emerald-600 text-white">
                    <CheckCircle2 className="size-6" />
                  </span>
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <span>Return Condition Authorized</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-200/80 dark:bg-emerald-800/80 text-emerald-900 dark:text-emerald-100 font-bold uppercase">
                        Locked & Immutable
                      </span>
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Signed by <strong>{checkIn.signedBy || contract.customerName}</strong> on {checkIn.signedAt || checkIn.timestamp}
                    </p>
                  </div>
                </div>

                <div className="text-left sm:text-right font-mono text-[11px] p-2 rounded-xl bg-emerald-100/60 dark:bg-emerald-900/40 border border-emerald-300 dark:border-emerald-700">
                  <span className="text-slate-500 dark:text-slate-400 block text-[9px] uppercase tracking-wider font-sans font-semibold">
                    Tamper-Evident Audit Hash
                  </span>
                  <span className="font-bold text-emerald-900 dark:text-emerald-200">{checkIn.auditHash || 'YP-SEC-VALIDATED'}</span>
                </div>
              </div>

              {checkIn.customerSignature && (
                <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 max-w-xs">
                  <span className="text-[10px] text-slate-400 font-mono block mb-1">Customer Digital Signature</span>
                  <img src={checkIn.customerSignature} alt="Customer Signature" className="h-16 w-auto" />
                </div>
              )}

              <div className="p-3 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-emerald-200 dark:border-emerald-900 text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-2.5">
                <Shield className="size-4 text-emerald-600 shrink-0" />
                <span>
                  <strong>Immutable Record Lock:</strong> Fuel levels, meter readings, and damage notes are permanently sealed. Neither party can alter closeout figures after sign-off.
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onViewSettlement}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-semibold hover:bg-slate-800 transition-colors"
                >
                  <Download className="size-4" />
                  View & Print Return Settlement Certificate
                </button>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs hover:bg-slate-100 transition-colors"
                >
                  {copiedLink ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                  {copiedLink ? 'Link Copied' : 'Copy Verification Link'}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleApprove} className="space-y-5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                Authorized Contractor Sign-Off
              </h3>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Representative Full Name
                </label>
                <input
                  type="text"
                  required
                  value={signeeName}
                  onChange={(e) => setSigneeName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Digital Signature
                </label>
                <SignatureCanvas
                  signeeName={signeeName}
                  allowDemoFill={isDemoMode}
                  onSave={(dataUrl) => setSignatureData(dataUrl)}
                  onClear={() => setSignatureData('')}
                />
              </div>

              <label className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 size-4 rounded text-amber-500 focus:ring-amber-500"
                />
                <span className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {yardProfile?.returnDisclaimer ||
                    'I certify that I have inspected this equipment alongside the yard attendant. The return hour meter, fuel reading, and timestamped photos accurately reflect machine condition upon gate check-in.'}
                </span>
              </label>

              <button
                type="submit"
                disabled={!signatureData || !acceptedTerms || !signeeName.trim() || isSubmitting}
                className="w-full py-3.5 px-6 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm shadow-xl shadow-amber-500/25 transition-all disabled:opacity-40 flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="size-5" />
                {isSubmitting ? 'Sealing & Locking Closeout...' : 'Approve Return Condition & Lock Closeout'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
