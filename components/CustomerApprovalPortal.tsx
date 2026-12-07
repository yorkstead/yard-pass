'use client';

import { useState } from 'react';
import { CustomerSignView } from '@/lib/domain/types';
import { formatCents } from '@/lib/domain/money';
import { formatDateTime, formatTime } from '@/lib/utils';
import { SignatureCanvas } from './SignatureCanvas';
import {
  CheckCircle2,
  ShieldCheck,
  Fuel,
  Clock,
  Download,
  Copy,
  AlertTriangle,
  Lock,
  Calendar,
  Building2,
  UserCheck,
  Check,
} from 'lucide-react';

export function CustomerApprovalPortal({ view }: { view: CustomerSignView }) {
  const [signeeName, setSigneeName] = useState(view.contract.customerName);
  const [signatureData, setSignatureData] = useState<string>('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [note, setNote] = useState('');
  const [mode, setMode] = useState<'sign' | 'dispute'>('sign');
  const [copiedLink, setCopiedLink] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [decided, setDecided] = useState<'signed' | 'disputed' | null>(
    view.checkIn.status === 'signed' ? 'signed' : view.checkIn.status === 'disputed' ? 'disputed' : null
  );

  const checkIn = view.checkIn;
  const timeZone = view.tenant.timeZone;

  const handleCopyLink = async () => {
    await navigator.clipboard?.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleDecision = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!signeeName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (mode === 'sign' && !signatureData) {
      setError('Please sign before approving.');
      return;
    }
    if (mode === 'dispute' && !note.trim()) {
      setError('Please tell the yard what you disagree with.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/sign/${view.token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision: mode,
          signedBy: signeeName.trim(),
          note: note.trim(),
          signatureDataUrl: signatureData,
        }),
      });

      const body = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(body.error ?? 'Could not record your decision.');
        setIsSubmitting(false);
        return;
      }

      setDecided(mode === 'sign' ? 'signed' : 'disputed');
      setIsSubmitting(false);
    } catch {
      setError('Could not record your decision. Check your connection and try again.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans antialiased">
      <div className="mx-auto max-w-3xl px-4 py-8">
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
          <div className="bg-slate-950 p-6 sm:p-8 text-white relative">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-amber-500 text-slate-950 font-bold flex items-center justify-center font-mono text-lg">
                  YP
                </div>
                <div>
                  <span className="text-[10px] font-mono tracking-wider uppercase text-amber-400 font-semibold block">
                    YardPass · Return Verification
                  </span>
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                    {view.tenant.companyName}
                  </h1>
                </div>
              </div>

              <div className="text-right hidden sm:block">
                <span className="text-xs text-slate-400 block font-mono">Contract #</span>
                <span className="text-sm font-mono font-bold text-slate-100">
                  {view.contract.contractNumber}
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-y-2 gap-x-4 text-xs text-slate-300 border-t border-slate-800 pt-4">
              <div className="flex items-center gap-1.5">
                <Building2 className="size-3.5 text-slate-400" />
                <span>{view.contract.company}</span>
              </div>
              <span>·</span>
              <div className="flex items-center gap-1.5">
                <UserCheck className="size-3.5 text-slate-400" />
                <span>Renter: {view.contract.customerName}</span>
              </div>
              <span>·</span>
              <div className="flex items-center gap-1.5">
                <Calendar className="size-3.5 text-slate-400" />
                <span>Checked in: {formatDateTime(checkIn.observedAt, timeZone)}</span>
              </div>
            </div>
          </div>

          <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div>
                <span className="text-[11px] font-mono text-amber-600 dark:text-amber-400 font-bold uppercase">
                  Unit {view.equipment.unitNumber} · VIN: {view.equipment.serialNumber}
                </span>
                <h2 className="text-base font-bold">{view.equipment.name}</h2>
                <p className="text-xs text-slate-500">
                  Inspected by {checkIn.technicianName} at {view.tenant.gateLabel}
                </p>
              </div>
            </div>

            {decided ? (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-semibold">
                <ShieldCheck className="size-4 text-emerald-600" />
                <span>{decided === 'signed' ? 'Return Approved & Signed' : 'Dispute Recorded'}</span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 text-xs font-semibold">
                <Clock className="size-4 text-amber-600" />
                <span>Sign-Off Required</span>
              </div>
            )}
          </div>

          <div className="p-6 sm:p-8 space-y-8">
            <div className="space-y-3">
              <h3 className="text-sm font-bold uppercase tracking-wider">1. Usage & Condition Reconciliation</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Clock className="size-4 text-blue-500" />
                      Machine Operating Hours
                    </span>
                    <span className="font-mono">{checkIn.maxContractHours} hrs allowed</span>
                  </div>
                  <div className="flex items-baseline justify-between pt-1">
                    <div>
                      <div className="text-xs text-slate-400">Checkout → Return</div>
                      <div className="text-lg font-mono font-bold tabular-nums">
                        {checkIn.checkoutMeterHours.toFixed(1)} → {checkIn.returnMeterHours?.toFixed(1) ?? '—'} hrs
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-slate-400">Overtime Charge</div>
                      <div className="text-lg font-mono font-bold tabular-nums">
                        {formatCents(checkIn.calculatedHourCents)}
                      </div>
                    </div>
                  </div>
                  {checkIn.hourOverage > 0 && (
                    <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                      +{checkIn.hourOverage.toFixed(1)} hrs over the contracted allowance.
                    </p>
                  )}
                </div>

                <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Fuel className="size-4 text-amber-500" />
                      {view.equipment.fuelType === 'diesel' ? 'Diesel' : 'Unleaded'} Fuel Level
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between pt-1">
                    <div>
                      <div className="text-xs text-slate-400">Checkout → Return</div>
                      <div className="text-lg font-mono font-bold tabular-nums">
                        {checkIn.checkoutFuelPercent}% → {checkIn.returnFuelPercent ?? '—'}%
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-slate-400">Fuel Surcharge</div>
                      <div className="text-lg font-mono font-bold tabular-nums">
                        {formatCents(checkIn.calculatedFuelCents)}
                      </div>
                    </div>
                  </div>
                  {checkIn.fuelDeficitGallons > 0 && (
                    <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                      {checkIn.fuelDeficitGallons.toFixed(2)} gal refill required to return the tank to
                      the {checkIn.checkoutFuelPercent}% checkout level.
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-wider">2. Return Walkaround Photos</h3>
                <span className="text-xs text-slate-500 font-mono">{checkIn.photos.length} angles</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {checkIn.photos.map((photo) => {
                  const photoPins = checkIn.damageItems.filter(
                    (item) => item.viewAngle === photo.viewAngle
                  );
                  return (
                    <div
                      key={photo.id}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-950 group relative"
                    >
                      {photo.url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={photo.url}
                          alt={photo.label}
                          className="aspect-square object-cover w-full group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="aspect-square w-full flex items-center justify-center bg-slate-900 text-[10px] text-slate-400 text-center px-2">
                          No photo captured
                        </div>
                      )}

                      <div className="absolute inset-0 pointer-events-none z-10">
                        {photoPins.map((pin) => (
                          <span
                            key={pin.id}
                            title={pin.title}
                            style={{ left: `${pin.xPercent}%`, top: `${pin.yPercent}%` }}
                            className={`absolute -translate-x-1/2 -translate-y-1/2 size-5 rounded-full flex items-center justify-center text-white text-[9px] font-bold shadow-lg border-2 border-white ${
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

                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex flex-col justify-end p-2.5">
                        <span className="text-[11px] font-semibold text-white truncate">{photo.label}</span>
                        <span className="text-[9px] font-mono text-slate-300">
                          {formatTime(photo.capturedAt, timeZone)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {checkIn.damageItems.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
                  <AlertTriangle className="size-4 text-orange-500" />
                  <span>3. Documented Discrepancies</span>
                </h3>

                <div className="space-y-2">
                  {checkIn.damageItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-2xl border border-orange-200 dark:border-orange-950 bg-orange-50/60 dark:bg-orange-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-orange-900 dark:text-orange-200">{item.title}</div>
                        {item.notes && (
                          <div className="text-slate-600 dark:text-slate-400 mt-0.5">{item.notes}</div>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-mono font-bold text-orange-900 dark:text-orange-200">
                          {item.estimatedCostCents > 0
                            ? formatCents(item.estimatedCostCents)
                            : 'Documented ($0.00)'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="p-5 rounded-2xl bg-slate-900 text-white space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs uppercase tracking-wider text-slate-400">
                    Total Settlement Surcharges
                  </span>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Itemized by the yard from the readings taken at the gate
                  </p>
                </div>
                <div className="text-2xl font-mono font-bold text-amber-400 tabular-nums">
                  {formatCents(checkIn.calculatedTotalCents)}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 grid grid-cols-3 gap-2 text-xs text-slate-300 text-center">
                <div>
                  <span className="text-slate-400 block text-[10px]">Fuel Refill</span>
                  <span className="font-mono">{formatCents(checkIn.calculatedFuelCents)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Hour Overtime</span>
                  <span className="font-mono">{formatCents(checkIn.calculatedHourCents)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Shop Damage</span>
                  <span className="font-mono">{formatCents(checkIn.calculatedDamageCents)}</span>
                </div>
              </div>
            </div>

            {decided ? (
              <div className="p-6 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-4">
                <div className="flex items-center gap-3">
                  <span className="p-2 rounded-xl bg-emerald-600 text-white">
                    <CheckCircle2 className="size-6" />
                  </span>
                  <div>
                    <h4 className="font-bold">
                      {decided === 'signed' ? 'Return Condition Approved' : 'Your Dispute Was Recorded'}
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Signed by <strong>{checkIn.signedBy || signeeName}</strong> on{' '}
                      {formatDateTime(checkIn.signedAt ?? checkIn.observedAt, timeZone)}
                    </p>
                    {checkIn.decisionNote && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                        Your note: {checkIn.decisionNote}
                      </p>
                    )}
                  </div>
                </div>

                {checkIn.signatureUrl && (
                  <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 max-w-xs">
                    <span className="text-[10px] text-slate-400 font-mono block mb-1">
                      Your signature
                    </span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={checkIn.signatureUrl} alt="Customer signature" className="h-16 w-auto" />
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    {copiedLink ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                    {copiedLink ? 'Link copied' : 'Copy this link'}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleDecision} className="space-y-5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <h3 className="text-sm font-bold uppercase tracking-wider">Authorized Contractor Sign-Off</h3>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMode('sign')}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                      mode === 'sign'
                        ? 'border-amber-500 bg-amber-500/10 text-amber-800 dark:text-amber-200'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Approve the return
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('dispute')}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                      mode === 'dispute'
                        ? 'border-orange-500 bg-orange-500/10 text-orange-800 dark:text-orange-200'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Dispute something
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Representative Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={signeeName}
                    onChange={(event) => setSigneeName(event.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                {mode === 'sign' ? (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                      Digital Signature
                    </label>
                    <SignatureCanvas
                      signeeName={signeeName}
                      onSave={(dataUrl) => setSignatureData(dataUrl)}
                      onClear={() => setSignatureData('')}
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      What do you disagree with?
                    </label>
                    <textarea
                      rows={3}
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                      placeholder="e.g. The fuel reading looks low; the tank was over half full."
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                )}

                <label className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={acceptedTerms}
                    onChange={(event) => setAcceptedTerms(event.target.checked)}
                    className="mt-0.5 size-4 rounded text-amber-500 focus:ring-amber-500"
                  />
                  <span className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    I certify that I inspected this equipment with the yard attendant, and that the
                    return meter reading, fuel level and photos above reflect the machine&apos;s
                    condition at gate check-in.
                    {view.tenant.disclaimerText && (
                      <span className="block mt-1 text-slate-500">{view.tenant.disclaimerText}</span>
                    )}
                  </span>
                </label>

                {error && (
                  <p className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl px-3 py-2">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={
                    !acceptedTerms ||
                    !signeeName.trim() ||
                    (mode === 'sign' && !signatureData) ||
                    (mode === 'dispute' && !note.trim()) ||
                    isSubmitting
                  }
                  className="w-full py-3.5 px-6 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm shadow-xl shadow-amber-500/25 transition-all disabled:opacity-40 flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="size-5" />
                  {isSubmitting
                    ? 'Recording your decision...'
                    : mode === 'sign'
                    ? 'Approve Return & Sign'
                    : 'Send Dispute to the Yard'}
                </button>

                <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                  <Lock className="size-3" />
                  This link works for one return and one decision. It expires{' '}
                  {formatDateTime(view.link.expiresAt, timeZone)}.
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
