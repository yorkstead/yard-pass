'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckInView,
  ContractView,
  DamageSeverity,
  EquipmentView,
  ViewAngle,
} from '@/lib/domain/types';
import { formatCents } from '@/lib/domain/money';
import { formatTime } from '@/lib/utils';
import { DamagePinModal } from './DamagePinModal';
import { SignatureCanvas } from './SignatureCanvas';
import { SignLinkPanel } from './SignLinkPanel';
import {
  Camera,
  Fuel,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  Smartphone,
  PenTool,
  Upload,
  Sparkles,
  ShieldAlert,
} from 'lucide-react';

interface MobileWalkaroundProps {
  contract: ContractView;
  equipment: EquipmentView;
  existingCheckIn: CheckInView | null;
  gateLabel: string;
  timeZone?: string;
  demoMode: boolean;
  technicianName: string;
}

interface PhotoSlot {
  viewAngle: ViewAngle;
  label: string;
  previewUrl: string;
  serverPhotoId: string | null;
  capturedAt: string | null;
}

const PHOTO_SLOTS: Array<{ viewAngle: ViewAngle; label: string }> = [
  { viewAngle: 'front', label: 'Front Bucket & Boom' },
  { viewAngle: 'cab', label: 'Cab & Operator Controls' },
  { viewAngle: 'tracks', label: 'Tracks & Undercarriage' },
  { viewAngle: 'rear', label: 'Rear Hood & Engine Access' },
];

const FUEL_FRACTIONS = [
  { label: 'Full', percent: 100 },
  { label: '7/8', percent: 87.5 },
  { label: '3/4', percent: 75 },
  { label: '5/8', percent: 62.5 },
  { label: '1/2', percent: 50 },
  { label: '3/8', percent: 37.5 },
  { label: '1/4', percent: 25 },
  { label: '1/8', percent: 12.5 },
  { label: 'Empty', percent: 0 },
];

interface DamageDraft {
  id: string;
  photoId: string | null;
  viewAngle: ViewAngle;
  xPercent: number;
  yPercent: number;
  severity: DamageSeverity;
  title: string;
  notes: string;
  estimatedCostCents: number;
}

export function MobileWalkaround({
  contract,
  equipment,
  existingCheckIn,
  gateLabel,
  timeZone,
  demoMode,
  technicianName,
}: MobileWalkaroundProps) {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);

  const [checkInId, setCheckInId] = useState<string | null>(existingCheckIn?.id ?? null);
  const [returnMeterInput, setReturnMeterInput] = useState<string>(
    existingCheckIn?.returnMeterHours !== null && existingCheckIn?.returnMeterHours !== undefined
      ? String(existingCheckIn.returnMeterHours)
      : ''
  );
  const [fuelPercent, setFuelPercent] = useState<number | null>(
    existingCheckIn?.returnFuelPercent ?? null
  );

  const [photos, setPhotos] = useState<PhotoSlot[]>(() =>
    PHOTO_SLOTS.map((slot) => {
      const existing = existingCheckIn?.photos.find((photo) => photo.viewAngle === slot.viewAngle);
      return {
        viewAngle: slot.viewAngle,
        label: slot.label,
        previewUrl: existing?.url ?? '',
        serverPhotoId: existing?.id ?? null,
        capturedAt: existing?.capturedAt ?? null,
      };
    })
  );
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [damageItems, setDamageItems] = useState<DamageDraft[]>(() =>
    (existingCheckIn?.damageItems ?? []).map((item) => ({
      id: item.id,
      photoId: item.photoId,
      viewAngle: item.viewAngle,
      xPercent: item.xPercent,
      yPercent: item.yPercent,
      severity: item.severity,
      title: item.title,
      notes: item.notes,
      estimatedCostCents: item.estimatedCostCents,
    }))
  );
  const [pendingPinCoords, setPendingPinCoords] = useState<{ x: number; y: number } | null>(null);
  const [techNotes, setTechNotes] = useState(existingCheckIn?.damageNotes ?? '');

  const [approvalChoice, setApprovalChoice] = useState<'link' | 'glass'>(
    existingCheckIn?.approvalMethod === 'tech_on_glass' ? 'glass' : 'link'
  );
  const [customerSignature, setCustomerSignature] = useState<string>('');
  const [customerNameInput, setCustomerNameInput] = useState<string>(contract.customerName);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [issuedLink, setIssuedLink] = useState<{ url: string; expiresAt: string } | null>(null);
  const [serverTotals, setServerTotals] = useState<{
    fuel: number;
    hour: number;
    damage: number;
    total: number;
  } | null>(null);

  const returnMeter =
    returnMeterInput.trim() === '' ? null : Number(returnMeterInput);
  const hoursUsed =
    returnMeter === null || !Number.isFinite(returnMeter)
      ? null
      : returnMeter - contract.outgoingMeterHours;
  const meterTooLow = hoursUsed !== null && hoursUsed < 0;
  const step1Valid = hoursUsed !== null && !meterTooLow;

  const fuelDeficitGallons =
    fuelPercent === null
      ? 0
      : (Math.max(0, contract.outgoingFuelPercent - fuelPercent) / 100) *
        equipment.fuelTankCapacityGallons;

  const allPhotosCaptured = photos.every((photo) => Boolean(photo.previewUrl));
  const step2Valid = step1Valid && fuelPercent !== null;
  const step3Valid = step2Valid && allPhotosCaptured;
  const glassSignatureMissing = approvalChoice === 'glass' && !customerSignature;
  const glassNameMissing = approvalChoice === 'glass' && !customerNameInput.trim();
  const canSubmit = step3Valid && !glassSignatureMissing && !glassNameMissing;

  const damageTotalCents = useMemo(
    () => damageItems.reduce((sum, item) => sum + item.estimatedCostCents, 0),
    [damageItems]
  );

  const canOpenStep = (step: number) => {
    if (step === 1) return true;
    if (step === 2) return step1Valid;
    if (step === 3) return step2Valid;
    return step3Valid;
  };

  const ensureCheckIn = async (): Promise<string> => {
    if (checkInId) return checkInId;

    const response = await fetch('/api/check-ins/draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contractId: contract.id }),
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? 'Could not start the return.');
    setCheckInId(body.id);
    return body.id;
  };

  const handlePhotoSelect = async (index: number, file: File) => {
    setBusy(true);
    setError(null);

    try {
      const id = await ensureCheckIn();
      const form = new FormData();
      form.append('file', file);
      form.append('viewAngle', photos[index].viewAngle);
      form.append('label', photos[index].label);
      form.append('capturedAt', new Date().toISOString());

      const response = await fetch(`/api/check-ins/${id}/photos`, { method: 'POST', body: form });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? 'Could not save the photo.');

      setPhotos((previous) =>
        previous.map((photo, photoIndex) =>
          photoIndex === index
            ? {
                ...photo,
                previewUrl: URL.createObjectURL(file),
                serverPhotoId: body.id,
                capturedAt: new Date().toISOString(),
              }
            : photo
        )
      );
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Could not save the photo.');
    } finally {
      setBusy(false);
    }
  };

  const handlePhotoClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!photos[activePhotoIndex].previewUrl) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.round(((event.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((event.clientY - rect.top) / rect.height) * 100);
    setPendingPinCoords({ x, y });
  };

  const handleApplyDemoData = async () => {
    setReturnMeterInput(String(Number((contract.outgoingMeterHours + 28.5).toFixed(1))));
    setFuelPercent(37.5);
    setTechNotes('Equipment returned covered in dry clay; wash fee waived. Slight wear on right outer track cleat.');
    setDamageItems([
      {
        id: 'demo-track-1',
        photoId: null,
        viewAngle: 'tracks',
        xPercent: 68,
        yPercent: 72,
        severity: 'minor_wear',
        title: 'Track Cleat Nick',
        notes: 'Small 1/2-inch rubber chunk missing from outer lug. Normal field wear.',
        estimatedCostCents: 0,
      },
      {
        id: 'demo-boom-2',
        photoId: null,
        viewAngle: 'front',
        xPercent: 45,
        yPercent: 38,
        severity: 'repair_needed',
        title: 'Boom Hydraulic Guard Bent',
        notes: 'Shield plate contacted trailer rail during loading. Needs 1-hr shop straighten.',
        estimatedCostCents: 12500,
      },
    ]);
    setNotice('Demo readings loaded. Replace the four photos with real ones before sending.');
  };

  const saveReturn = async (): Promise<{ id: string } | null> => {
    const response = await fetch('/api/check-ins', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contractId: contract.id,
        returnMeterHours: returnMeter,
        returnFuelPercent: fuelPercent,
        damageNotes: techNotes,
        approvalMethod: approvalChoice === 'glass' ? 'tech_on_glass' : 'customer_phone_link',
        damageItems: damageItems.map((item) => ({
          photoId: item.photoId,
          viewAngle: item.viewAngle,
          xPercent: item.xPercent,
          yPercent: item.yPercent,
          severity: item.severity,
          title: item.title,
          notes: item.notes,
          estimatedCostCents: item.estimatedCostCents,
        })),
      }),
    });

    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? 'Could not save the return.');

    setCheckInId(body.id);
    setServerTotals({
      fuel: body.calculatedFuelCents,
      hour: body.calculatedHourCents,
      damage: body.calculatedDamageCents,
      total: body.calculatedTotalCents,
    });
    return body;
  };

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setBusy(true);
    setError(null);
    setNotice(null);

    try {
      const saved = await saveReturn();
      if (!saved) return;

      if (approvalChoice === 'glass') {
        const response = await fetch(`/api/check-ins/${saved.id}/signature`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            signedBy: customerNameInput.trim(),
            signatureDataUrl: customerSignature,
          }),
        });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error ?? 'Could not record the signature.');

        setNotice('Signed and closed. The certificate is ready.');
        router.push(`/certificates/${saved.id}`);
        router.refresh();
        return;
      }

      const response = await fetch(`/api/check-ins/${saved.id}/link`, { method: 'POST' });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? 'Could not create the customer link.');

      setIssuedLink({ url: body.url, expiresAt: body.expiresAt });
      setNotice('Return saved. Show the code below and let the customer scan it on their phone.');
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Could not save the return.');
    } finally {
      setBusy(false);
    }
  };

  const activePhoto = photos[activePhotoIndex];
  const activePins = damageItems.filter((item) => item.viewAngle === activePhoto.viewAngle);

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans antialiased">
      <div className="mx-auto max-w-6xl px-4 py-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-1">
              <span>Yard Gate Drop-Off</span>
              <span>·</span>
              <span>Contract {contract.contractNumber}</span>
              <span>·</span>
              <span className="text-amber-600 dark:text-amber-400 font-semibold">{equipment.unitNumber}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">{equipment.name}</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Customer: <strong className="text-slate-800 dark:text-slate-200">{contract.customerName}</strong>{' '}
              ({contract.company}) · Attendant: {technicianName}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {demoMode && (
              <button
                type="button"
                onClick={handleApplyDemoData}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs font-medium hover:bg-amber-100 transition-colors"
              >
                <Sparkles className="size-3.5 text-amber-600 dark:text-amber-400" />
                Load Demo Readings
              </button>
            )}
            <button
              type="button"
              onClick={() => router.push('/')}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Back to queue
            </button>
          </div>
        </div>

        <div className="my-6 grid grid-cols-4 gap-2">
          {[
            { step: 1, label: 'Meter Hours', icon: Clock },
            { step: 2, label: 'Fuel Gauge', icon: Fuel },
            { step: 3, label: '4-Point Photos', icon: Camera },
            { step: 4, label: 'Client Sign-Off', icon: CheckCircle2 },
          ].map((item) => {
            const isActive = currentStep === item.step;
            const isDone = currentStep > item.step;
            const reachable = canOpenStep(item.step);
            return (
              <button
                key={item.step}
                type="button"
                disabled={!reachable}
                onClick={() => reachable && setCurrentStep(item.step as 1 | 2 | 3 | 4)}
                className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-all ${
                  isActive
                    ? 'border-amber-500 bg-amber-500/10 text-amber-900 dark:text-amber-200 font-semibold shadow-sm'
                    : isDone
                    ? 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                    : 'border-slate-200 dark:border-slate-800 text-slate-400 opacity-60 disabled:cursor-not-allowed'
                }`}
              >
                <div
                  className={`size-6 rounded-full flex items-center justify-center text-xs font-mono shrink-0 ${
                    isActive
                      ? 'bg-amber-500 text-slate-950 font-bold'
                      : isDone
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {isDone ? '✓' : item.step}
                </div>
                <div className="hidden sm:block truncate">
                  <div className="text-xs truncate">{item.label}</div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-sm">
            {currentStep === 1 && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                  <h2 className="text-lg font-bold">Step 1: Hour Meter Reading</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Read the physical hour meter on the dashboard and enter it. Nothing is assumed.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                      Outgoing Meter at Checkout
                    </span>
                    <div className="mt-1 text-2xl font-mono font-bold tabular-nums">
                      {contract.outgoingMeterHours.toFixed(1)}{' '}
                      <span className="text-sm font-normal text-slate-500">hrs</span>
                    </div>
                    <div className="mt-2 text-xs text-slate-500">
                      Allowed on contract:{' '}
                      <strong className="text-slate-700 dark:text-slate-300">
                        {contract.maxContractHours} hrs
                      </strong>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-300 dark:border-amber-700">
                    <label
                      htmlFor="return-meter-input"
                      className="block text-[11px] font-medium text-amber-800 dark:text-amber-300 uppercase tracking-wider"
                    >
                      Current Return Meter Reading
                    </label>
                    <div className="mt-1 flex items-center gap-2">
                      <input
                        id="return-meter-input"
                        type="number"
                        step="0.1"
                        inputMode="decimal"
                        value={returnMeterInput}
                        placeholder="Enter reading"
                        onChange={(event) => setReturnMeterInput(event.target.value)}
                        className="w-full text-2xl font-mono font-bold px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                      <span className="text-sm font-mono text-slate-600 dark:text-slate-400">hrs</span>
                    </div>
                    <div className="mt-2 text-xs text-amber-700 dark:text-amber-400">
                      Total Hours Used:{' '}
                      <strong className="font-mono">
                        {hoursUsed === null ? 'not recorded' : `${hoursUsed.toFixed(1)} hrs`}
                      </strong>
                    </div>
                  </div>
                </div>

                {hoursUsed === null ? (
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
                    Enter the meter reading to calculate hours used. No charge is assumed until the meter
                    is read.
                  </div>
                ) : meterTooLow ? (
                  <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 flex items-start gap-3">
                    <AlertTriangle className="size-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                    <div className="text-xs text-red-800 dark:text-red-300 space-y-1">
                      <p className="font-semibold">Return meter is below the checkout reading</p>
                      <p>
                        The return reading cannot be lower than the {contract.outgoingMeterHours.toFixed(1)}{' '}
                        hrs recorded at checkout. Re-read the meter before continuing.
                      </p>
                    </div>
                  </div>
                ) : hoursUsed > contract.maxContractHours ? (
                  <div className="p-4 rounded-xl bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800 flex items-start gap-3">
                    <AlertTriangle className="size-5 text-orange-600 dark:text-orange-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-orange-800 dark:text-orange-300">
                      The machine was operated for {hoursUsed.toFixed(1)} hours against{' '}
                      {contract.maxContractHours} hours permitted. The overtime charge is calculated on
                      the server and shown on the right.
                    </p>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center gap-2.5 text-xs text-emerald-800 dark:text-emerald-300">
                    <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                    <span>
                      Within the contracted allowance ({hoursUsed.toFixed(1)} of{' '}
                      {contract.maxContractHours} hrs). No overtime charge.
                    </span>
                  </div>
                )}

                <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(2)}
                    disabled={!step1Valid}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-amber-400 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Continue to Fuel Gauge
                    <ArrowRight className="size-4" />
                  </button>
                </div>
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                  <h2 className="text-lg font-bold">Step 2: Fuel Tank Level</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Tank Capacity:{' '}
                    <strong className="font-mono">{equipment.fuelTankCapacityGallons} Gal</strong>{' '}
                    {equipment.fuelType.toUpperCase()} · Yard Pump Rate:{' '}
                    <strong className="font-mono">
                      ${(equipment.fuelPriceCentsPerGallon / 100).toFixed(2)}/gal
                    </strong>
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-2">
                    Observed Fuel Level on Return (checkout was {contract.outgoingFuelPercent}%):
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-9 gap-1.5">
                    {FUEL_FRACTIONS.map((item) => {
                      const isSelected = fuelPercent === item.percent;
                      return (
                        <button
                          type="button"
                          key={item.label}
                          onClick={() => setFuelPercent(item.percent)}
                          className={`py-3 px-2 rounded-xl border text-center transition-all ${
                            isSelected
                              ? 'border-amber-500 bg-amber-500 text-slate-950 font-bold shadow-md'
                              : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                          }`}
                        >
                          <div className="text-sm font-mono">{item.label}</div>
                          <div className="text-[10px] opacity-75">{item.percent}%</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                    <span>Tank Gauge Indicator</span>
                    <span className="font-mono font-semibold">
                      {fuelPercent === null
                        ? 'Not recorded'
                        : `${fuelPercent}% Full (${(
                            (equipment.fuelTankCapacityGallons * fuelPercent) /
                            100
                          ).toFixed(1)} of ${equipment.fuelTankCapacityGallons} Gal)`}
                    </span>
                  </div>
                  <div className="h-4 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden relative">
                    <div
                      className={`h-full transition-all duration-300 ${
                        fuelPercent === null
                          ? 'bg-slate-400'
                          : fuelPercent >= 75
                          ? 'bg-emerald-500'
                          : fuelPercent >= 37.5
                          ? 'bg-amber-500'
                          : 'bg-red-500'
                      }`}
                      style={{ width: `${fuelPercent ?? 0}%` }}
                    />
                  </div>
                </div>

                {fuelPercent === null ? (
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
                    Select the observed fuel level. No refill charge is assumed until the gauge is read.
                  </div>
                ) : fuelDeficitGallons > 0 ? (
                  <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-300 dark:border-amber-700 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                        Refill to the {contract.outgoingFuelPercent}% checkout level:
                      </span>
                      <span className="text-lg font-mono font-bold text-amber-900 dark:text-amber-100">
                        {fuelDeficitGallons.toFixed(2)} gal
                      </span>
                    </div>
                    <div className="text-[11px] text-amber-700 dark:text-amber-400">
                      Billed per contract section 4B at ${(equipment.fuelPriceCentsPerGallon / 100).toFixed(2)}/gal.
                      The server calculates the charge.
                    </div>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-300">
                    <CheckCircle2 className="size-4 text-emerald-600" />
                    <span>
                      Returned at or above the {contract.outgoingFuelPercent}% checkout level. Zero fuel
                      charge.
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(1)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100"
                  >
                    <ArrowLeft className="size-4" />
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(3)}
                    disabled={fuelPercent === null}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-amber-400 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Continue to 4-Point Photos
                    <ArrowRight className="size-4" />
                  </button>
                </div>
              </div>
            )}

            {currentStep === 3 && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div>
                    <h2 className="text-lg font-bold">Step 3: 4-Point Photo Walkaround</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Capture each angle for this return. Tap a photo to pin damage.
                    </p>
                  </div>
                  <div className="text-xs font-mono text-slate-500">
                    Damage logged: <strong>{damageItems.length} item(s)</strong> (
                    {formatCents(damageTotalCents)})
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {photos.map((photo, index) => {
                    const isActive = activePhotoIndex === index;
                    const pins = damageItems.filter((item) => item.viewAngle === photo.viewAngle);
                    return (
                      <button
                        type="button"
                        key={photo.viewAngle}
                        onClick={() => setActivePhotoIndex(index)}
                        className={`p-2.5 rounded-xl border text-left transition-all ${
                          isActive
                            ? 'border-amber-500 bg-amber-500/10 text-amber-900 dark:text-amber-200 font-semibold'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs">{photo.label}</span>
                          {pins.length > 0 && (
                            <span className="size-4 rounded-full bg-red-600 text-white text-[10px] flex items-center justify-center font-bold">
                              {pins.length}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono mt-1 block">
                          {photo.capturedAt ? formatTime(photo.capturedAt, timeZone) : 'No photo captured'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950 aspect-[4/3] group select-none">
                  <div
                    onClick={handlePhotoClick}
                    className={`size-full relative ${
                      activePhoto.previewUrl ? 'cursor-crosshair' : 'cursor-default'
                    }`}
                  >
                    {activePhoto.previewUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={activePhoto.previewUrl}
                        alt={activePhoto.label}
                        className="size-full object-cover"
                      />
                    ) : (
                      <div className="size-full flex flex-col items-center justify-center gap-2 bg-slate-900 text-slate-400">
                        <Camera className="size-8" />
                        <span className="text-xs">No photo captured for {activePhoto.label}</span>
                      </div>
                    )}

                    {activePhoto.previewUrl &&
                      activePins.map((pin) => (
                        <div
                          key={pin.id}
                          style={{ left: `${pin.xPercent}%`, top: `${pin.yPercent}%` }}
                          className="absolute -translate-x-1/2 -translate-y-1/2 group/pin z-20"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <div
                            className={`size-6 rounded-full flex items-center justify-center text-white text-[10px] font-bold shadow-lg border-2 border-white ring-2 ring-black/30 ${
                              pin.severity === 'safety_critical'
                                ? 'bg-red-600'
                                : pin.severity === 'repair_needed'
                                ? 'bg-orange-600'
                                : 'bg-amber-500 text-slate-950'
                            }`}
                          >
                            !
                          </div>
                          <div className="absolute left-1/2 bottom-full -translate-x-1/2 mb-2 w-48 p-2 rounded-xl bg-slate-900/95 text-white text-[11px] shadow-2xl pointer-events-none opacity-0 group-hover/pin:opacity-100 transition-opacity z-30">
                            <p className="font-semibold text-amber-300">{pin.title}</p>
                            {pin.estimatedCostCents > 0 && (
                              <p className="text-[10px] text-slate-300 font-mono">
                                Est: {formatCents(pin.estimatedCostCents)}
                              </p>
                            )}
                            {pin.notes && <p className="text-[10px] text-slate-400 mt-0.5">{pin.notes}</p>}
                          </div>
                        </div>
                      ))}

                    {activePhoto.previewUrl && (
                      <div className="absolute bottom-3 left-3 px-2 py-1 rounded bg-black/60 backdrop-blur-sm text-[10px] font-mono text-white/90">
                        {equipment.unitNumber} · {formatTime(activePhoto.capturedAt ?? undefined, timeZone)} · {gateLabel}
                      </div>
                    )}
                  </div>

                  <div className="absolute bottom-3 right-3">
                    <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/90 dark:bg-slate-900/90 hover:bg-white text-slate-900 dark:text-slate-100 text-xs font-medium shadow-md transition-all">
                      <Upload className="size-3.5" />
                      <span>{activePhoto.previewUrl ? 'Replace Photo' : 'Capture Photo'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        capture="environment"
                        className="hidden"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          event.target.value = '';
                          if (file) handlePhotoSelect(activePhotoIndex, file);
                        }}
                      />
                    </label>
                  </div>
                </div>

                {damageItems.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-xs font-semibold">Logged Discrepancies & Damage Items:</span>
                    <div className="space-y-1.5">
                      {damageItems.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`p-1 rounded text-white ${
                                item.severity === 'safety_critical'
                                  ? 'bg-red-600'
                                  : item.severity === 'repair_needed'
                                  ? 'bg-orange-600'
                                  : 'bg-amber-500'
                              }`}
                            >
                              <AlertTriangle className="size-3" />
                            </span>
                            <div>
                              <span className="font-semibold">{item.title}</span>
                              <span className="text-slate-400 font-mono text-[11px] ml-2">
                                ({item.viewAngle} view)
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono font-semibold">
                              {item.estimatedCostCents > 0
                                ? formatCents(item.estimatedCostCents)
                                : 'Documented ($0)'}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setDamageItems((previous) =>
                                  previous.filter((entry) => entry.id !== item.id)
                                )
                              }
                              className="text-slate-400 hover:text-red-500 text-xs p-1"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium mb-1">
                    General Yard Attendant Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={techNotes}
                    onChange={(event) => setTechNotes(event.target.value)}
                    placeholder="e.g. Returned with both keys, clean cab floor, grease points standard."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                {!allPhotosCaptured && (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
                    Capture all four walkaround angles for this return before requesting sign-off.
                  </div>
                )}

                <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(2)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100"
                  >
                    <ArrowLeft className="size-4" />
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(4)}
                    disabled={!step3Valid}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-amber-400 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Proceed to Client Sign-Off
                    <ArrowRight className="size-4" />
                  </button>
                </div>
              </div>
            )}

            {currentStep === 4 && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                  <h2 className="text-lg font-bold">Step 4: Customer Verification & Sign-Off</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Choose how {contract.customerName} ({contract.company}) will authorize this return.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setApprovalChoice('link')}
                    className={`p-4 rounded-xl border text-left transition-all ${
                      approvalChoice === 'link'
                        ? 'border-amber-500 bg-amber-500/10 text-amber-900 dark:text-amber-100 font-semibold ring-2 ring-amber-500/30'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="p-2 rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-400">
                        <Smartphone className="size-5" />
                      </span>
                      <div>
                        <div className="text-sm font-bold">Customer Link (QR / Copy)</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Customer reviews and signs on their own phone
                        </div>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setApprovalChoice('glass')}
                    className={`p-4 rounded-xl border text-left transition-all ${
                      approvalChoice === 'glass'
                        ? 'border-amber-500 bg-amber-500/10 text-amber-900 dark:text-amber-100 font-semibold ring-2 ring-amber-500/30'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="p-2 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        <PenTool className="size-5" />
                      </span>
                      <div>
                        <div className="text-sm font-bold">Sign on Attendant Glass</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Hand the device to the contractor right now
                        </div>
                      </div>
                    </div>
                  </button>
                </div>

                {approvalChoice === 'glass' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium mb-1">Customer / Driver Full Name:</label>
                      <input
                        type="text"
                        value={customerNameInput}
                        onChange={(event) => setCustomerNameInput(event.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                    <SignatureCanvas
                      onSave={(dataUrl) => setCustomerSignature(dataUrl)}
                      onClear={() => setCustomerSignature('')}
                      signeeName={customerNameInput}
                      demoMode={demoMode}
                    />
                  </div>
                )}

                {approvalChoice === 'glass' && (glassSignatureMissing || glassNameMissing) && (
                  <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-300">
                    Enter the signer&apos;s full name and capture a drawn signature before closing this
                    return.
                  </div>
                )}

                {error && (
                  <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-300">
                    {error}
                  </div>
                )}

                {notice && (
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300">
                    {notice}
                  </div>
                )}

                {issuedLink && (
                  <SignLinkPanel url={issuedLink.url} expiresAt={issuedLink.expiresAt} timeZone={timeZone} />
                )}

                <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(3)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100"
                  >
                    <ArrowLeft className="size-4" />
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={!canSubmit || busy}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-lg shadow-amber-500/20 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <CheckCircle2 className="size-4" />
                    {busy
                      ? 'Saving...'
                      : approvalChoice === 'link'
                      ? 'Save Return & Create Customer Link'
                      : 'Confirm On-Glass Sign-Off & Close'}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3">
              <div className="flex items-center gap-3">
                {equipment.previewImagePath && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={equipment.previewImagePath}
                    alt={equipment.name}
                    className="size-14 rounded-xl object-cover border border-slate-200 dark:border-slate-800 shrink-0"
                  />
                )}
                <div>
                  <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400 font-bold uppercase">
                    {equipment.unitNumber}
                  </span>
                  <h4 className="text-xs font-bold leading-tight">{equipment.name}</h4>
                  <p className="text-[11px] text-slate-500 font-mono mt-0.5">VIN: {equipment.serialNumber}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                <div>
                  <span className="text-slate-400">Allowed Rate</span>
                  <p className="font-semibold font-mono">{equipment.standardDailyHours} hrs / day</p>
                </div>
                <div>
                  <span className="text-slate-400">
                    {equipment.fuelType === 'diesel' ? 'Diesel' : 'Unleaded'} Pump Rate
                  </span>
                  <p className="font-semibold font-mono">
                    ${(equipment.fuelPriceCentsPerGallon / 100).toFixed(2)}/gal
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Return Settlement Delta
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                  Server calculated
                </span>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Fuel className="size-3.5 text-amber-500" />
                    Fuel Refill ({fuelDeficitGallons.toFixed(2)} Gal)
                  </span>
                  <span className="font-mono font-semibold">
                    {formatCents(serverTotals?.fuel ?? 0)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Clock className="size-3.5 text-blue-500" />
                    Hour Overtime
                  </span>
                  <span className="font-mono font-semibold">
                    {formatCents(serverTotals?.hour ?? 0)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <ShieldAlert className="size-3.5 text-red-500" />
                    Shop Damage Items ({damageItems.length})
                  </span>
                  <span className="font-mono font-semibold">
                    {formatCents(serverTotals?.damage ?? 0)}
                  </span>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-sm font-bold">
                  <span>Total Closeout Surcharge:</span>
                  <span className="text-base font-mono text-amber-600 dark:text-amber-400">
                    {formatCents(serverTotals?.total ?? 0)}
                  </span>
                </div>
              </div>

              <div className="text-[11px] text-slate-500 leading-normal bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                Amounts are calculated by the server from the readings and the rates stored with this
                return. The attendant cannot change a charge.
              </div>
            </div>
          </div>
        </div>
      </div>

      {pendingPinCoords && (
        <DamagePinModal
          viewAngle={activePhoto.viewAngle}
          clickPosition={pendingPinCoords}
          photoId={activePhoto.serverPhotoId}
          onSave={(annotation) => {
            setDamageItems((previous) => [
              ...previous,
              {
                id: `pin-${Date.now()}`,
                photoId: activePhoto.serverPhotoId,
                viewAngle: annotation.viewAngle,
                xPercent: annotation.xPercent,
                yPercent: annotation.yPercent,
                severity: annotation.severity,
                title: annotation.title,
                notes: annotation.notes,
                estimatedCostCents: annotation.estimatedCostCents,
              },
            ]);
            setPendingPinCoords(null);
          }}
          onClose={() => setPendingPinCoords(null)}
        />
      )}
    </div>
  );
}
