'use client';

import React, { useState } from 'react';
import {
  EquipmentAsset,
  RentalContract,
  ReturnCheckIn,
  InspectionPhoto,
  DamageAnnotation,
  YardProfile,
} from '@/lib/types';
import {
  calculateFuelCost,
  calculateFuelDeficit,
  calculateHourCost,
  calculateHourOverage,
} from '@/lib/sample-data';
import { DamagePinModal } from './DamagePinModal';
import { SignatureCanvas } from './SignatureCanvas';
import {
  Camera,
  Fuel,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  QrCode,
  Smartphone,
  PenTool,
  Upload,
  Info,
  Sparkles,
  ShieldAlert,
  Loader2,
  Cloud,
} from 'lucide-react';
import { compressImageToBlob } from '@/lib/client-image';

interface MobileWalkaroundProps {
  contract: RentalContract;
  equipment: EquipmentAsset;
  yardProfile?: YardProfile;
  isDemoMode?: boolean;
  authToken?: string | null;
  onComplete: (checkIn: ReturnCheckIn) => void;
  onCancel: () => void;
}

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

function createCheckInId(): string {
  return 'chk-' + Date.now();
}

function createPinId(): string {
  return 'pin-' + Date.now();
}

function createAccessToken(): string {
  return 'yp_tok_' + Math.random().toString(36).substring(2, 10);
}

function generateQuickAuditHash(): string {
  return 'YP-SEC-' + Math.random().toString(16).substring(2, 10).toUpperCase();
}

function getCurrentTimestamp(): string {
  return new Date().toISOString().replace('T', ' ').slice(0, 16);
}

function getInitialPhotos(equipmentImage: string): InspectionPhoto[] {
  return [
    {
      viewAngle: 'front',
      label: 'Front Bucket & Boom',
      url: equipmentImage,
      timestamp: '14:20',
      hasDamage: false,
    },
    {
      viewAngle: 'cab',
      label: 'Cab & Operator Controls',
      url: '/images/hour_and_fuel_meter_1796336750247.jpg',
      timestamp: '14:22',
      hasDamage: false,
    },
    {
      viewAngle: 'tracks',
      label: 'Tracks & Undercarriage',
      url: '/images/skid_steer_loader_1796336749144.jpg',
      timestamp: '14:24',
      hasDamage: false,
    },
    {
      viewAngle: 'rear',
      label: 'Rear Hood & Engine Access',
      url: '/images/boom_lift_return_1796336750494.jpg',
      timestamp: '14:25',
      hasDamage: false,
    },
  ];
}

export function MobileWalkaround({
  contract,
  equipment,
  yardProfile,
  isDemoMode = false,
  authToken = null,
  onComplete,
  onCancel,
}: MobileWalkaroundProps) {
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: Meter hours
  const [returnMeter, setReturnMeter] = useState<number>(
    Number((contract.outgoingMeterHours + 16.5).toFixed(1))
  );

  // Step 2: Fuel level
  const [fuelPercent, setFuelPercent] = useState<number>(50);

  // Step 3: Photos & Damage Annotations
  const [photos, setPhotos] = useState<InspectionPhoto[]>(() =>
    getInitialPhotos(equipment.previewImage)
  );

  const [activePhotoIndex, setActivePhotoIndex] = useState<number>(0);
  const [damageAnnotations, setDamageAnnotations] = useState<DamageAnnotation[]>([]);
  const [pendingPinCoords, setPendingPinCoords] = useState<{ x: number; y: number } | null>(null);
  const [techNotes, setTechNotes] = useState<string>('');

  // Step 4: Sign-off method
  const [approvalChoice, setApprovalChoice] = useState<'link' | 'glass'>('link');
  const [customerSignature, setCustomerSignature] = useState<string>('');
  const [customerNameInput, setCustomerNameInput] = useState<string>(contract.customerName);

  // Configured Yard Rates
  const activeFuelRate = equipment.fuelType === 'diesel'
    ? (yardProfile?.dieselPricePerGallon ?? equipment.fuelPricePerGallon)
    : (yardProfile?.unleadedPricePerGallon ?? equipment.fuelPricePerGallon);
  const activeOvertimeRate = yardProfile?.defaultOvertimeHourlyRate ?? equipment.hourRateOvertime;

  // Calculations
  const hoursUsed = Math.max(0, returnMeter - contract.outgoingMeterHours);
  const hourOverage = calculateHourOverage(contract.outgoingMeterHours, returnMeter, contract.maxContractHours);
  const hourOverageCost = calculateHourCost(hourOverage, activeOvertimeRate);

  const fuelDeficitGallons = calculateFuelDeficit(equipment.fuelTankCapacityGallons, fuelPercent);
  const fuelCost = calculateFuelCost(equipment.fuelTankCapacityGallons, fuelPercent, activeFuelRate);

  const damageTotal = damageAnnotations.reduce((sum, item) => sum + item.estimatedCost, 0);
  const totalSettlementFees = fuelCost + hourOverageCost + damageTotal;

  // Handlers
  const handlePhotoClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    setPendingPinCoords({ x, y });
  };

  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingIndex(index);
    try {
      const { blob, dataUrl } = await compressImageToBlob(file);
      const timeStamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      // Optimistic local update
      setPhotos((prev) =>
        prev.map((p, i) => (i === index ? { ...p, url: dataUrl, timestamp: timeStamp } : p))
      );

      // Upload to configured storage via /api/upload
      const formData = new FormData();
      formData.append('file', blob, `walkaround-${Date.now()}.webp`);
      formData.append('viewAngle', photos[index]?.viewAngle || 'inspection');

      const headers: HeadersInit = {};
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }

      const res = await fetch('/api/upload', {
        method: 'POST',
        headers,
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        if (data?.url) {
          setPhotos((prev) =>
            prev.map((p, i) => (i === index ? { ...p, url: data.url } : p))
          );
        }
      }
    } catch (err) {
      console.warn('R2 upload encountered an error, keeping local compressed copy:', err);
    } finally {
      setUploadingIndex(null);
    }
  };

  const handleApplyRealisticMockYardData = () => {
    setReturnMeter(Number((contract.outgoingMeterHours + 28.5).toFixed(1)));
    setFuelPercent(37.5); // 3/8 tank
    setTechNotes('Equipment returned covered in dry clay; wash fee waived. Slight wear on right outer track cleat.');
    setDamageAnnotations([
      {
        id: 'dmg-track-1',
        xPercent: 68,
        yPercent: 72,
        viewAngle: 'tracks',
        severity: 'minor_wear',
        title: 'Track Cleat Nick',
        notes: 'Small 1/2-inch rubber chunk missing from outer lug. Normal field wear.',
        estimatedCost: 0,
      },
      {
        id: 'dmg-boom-2',
        xPercent: 45,
        yPercent: 38,
        viewAngle: 'front',
        severity: 'repair_needed',
        title: 'Boom Hydraulic Guard Bent',
        notes: 'Shield plate contacted trailer rail during loading. Needs 1-hr shop straighten.',
        estimatedCost: 125,
      },
    ]);
  };

  const handleFinalSubmit = () => {
    const isSignedOnGlass = approvalChoice === 'glass' && Boolean(customerSignature);
    const auditHash = isSignedOnGlass ? generateQuickAuditHash() : undefined;

    const newCheckIn: ReturnCheckIn = {
      id: createCheckInId(),
      yardId: yardProfile?.id,
      contractId: contract.id,
      equipmentId: equipment.id,
      timestamp: getCurrentTimestamp(),
      techName: 'Sample Yard Lead',
      returnMeterHours: returnMeter,
      returnFuelPercent: fuelPercent,
      calculatedFuelDeficitGallons: fuelDeficitGallons,
      calculatedFuelCost: fuelCost,
      calculatedHourOverage: hourOverage,
      calculatedHourCost: hourOverageCost,
      damageNotes: techNotes,
      damageAnnotations,
      damageTotalCost: damageTotal,
      photos,
      customerSignature: isSignedOnGlass ? customerSignature : undefined,
      signedAt: isSignedOnGlass ? getCurrentTimestamp() : undefined,
      signedBy: customerNameInput,
      approvalMethod: approvalChoice === 'glass' ? 'tech_on_glass' : 'customer_phone_link',
      status: isSignedOnGlass ? 'reconciled' : 'pending_signature',
      accessToken: createAccessToken(),
      isLocked: isSignedOnGlass,
      lockedAt: isSignedOnGlass ? getCurrentTimestamp() : undefined,
      auditHash,
    };

    onComplete(newCheckIn);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      {/* Top Breadcrumb & Machine Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-1">
            <span>Yard Gate Drop-Off</span>
            <span>·</span>
            <span>Contract {contract.contractNumber}</span>
            <span>·</span>
            <span className="text-amber-600 dark:text-amber-400 font-semibold">{equipment.unitNumber}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {equipment.name}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Customer: <strong className="text-slate-800 dark:text-slate-200">{contract.customerName}</strong> ({contract.company})
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleApplyRealisticMockYardData}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs font-medium hover:bg-amber-100 transition-colors"
          >
            <Sparkles className="size-3.5 text-amber-600 dark:text-amber-400" />
            Auto-Fill Realistic Yard Return
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel Walkaround
          </button>
        </div>
      </div>

      {/* 4-Step Progress Indicator */}
      <div className="my-6 grid grid-cols-4 gap-2">
        {[
          { step: 1, label: 'Meter Hours', icon: Clock },
          { step: 2, label: 'Fuel Gauge', icon: Fuel },
          { step: 3, label: '4-Point Photos', icon: Camera },
          { step: 4, label: 'Client Sign-Off', icon: CheckCircle2 },
        ].map((item) => {
          const Icon = item.icon;
          const isActive = currentStep === item.step;
          const isDone = currentStep > item.step;
          return (
            <button
              key={item.step}
              type="button"
              onClick={() => setCurrentStep(item.step as 1 | 2 | 3 | 4)}
              className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-all ${
                isActive
                  ? 'border-amber-500 bg-amber-500/10 text-amber-900 dark:text-amber-200 font-semibold shadow-sm'
                  : isDone
                  ? 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                  : 'border-slate-200 dark:border-slate-800 text-slate-400 opacity-60'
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

      {/* Main 2-Column Responsive View: Controls on Left, Live Financial Delta on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Current Walkaround Step View */}
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-sm">
          {/* STEP 1: Hour Meter */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  Step 1: Hour Meter Reading
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Inspect the physical digital hour display on the dashboard. Compare against checkout hours.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                    Outgoing Meter at Checkout
                  </span>
                  <div className="mt-1 text-2xl font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {contract.outgoingMeterHours.toFixed(1)} <span className="text-sm font-normal text-slate-500">hrs</span>
                  </div>
                  <div className="mt-2 text-xs text-slate-500">
                    Allowed on contract: <strong className="text-slate-700 dark:text-slate-300">{contract.maxContractHours} hrs</strong> ({contract.maxContractHours / 8} days)
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-300 dark:border-amber-700">
                  <label htmlFor="return-meter-input" className="block text-[11px] font-medium text-amber-800 dark:text-amber-300 uppercase tracking-wider">
                    Current Return Meter Reading
                  </label>
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      id="return-meter-input"
                      type="number"
                      step="0.1"
                      min={contract.outgoingMeterHours}
                      value={returnMeter}
                      onChange={(e) => setReturnMeter(parseFloat(e.target.value) || contract.outgoingMeterHours)}
                      className="w-full text-2xl font-mono font-bold px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    <span className="text-sm font-mono text-slate-600 dark:text-slate-400">hrs</span>
                  </div>
                  <div className="mt-2 text-xs text-amber-700 dark:text-amber-400">
                    Total Hours Used: <strong className="font-mono">{hoursUsed.toFixed(1)} hrs</strong>
                  </div>
                </div>
              </div>

              {/* Status Alert for Overage */}
              {hourOverage > 0 ? (
                <div className="p-4 rounded-xl bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800 flex items-start gap-3">
                  <AlertTriangle className="size-5 text-orange-600 dark:text-orange-400 shrink-0 mt-0.5" />
                  <div className="text-xs text-orange-800 dark:text-orange-300 space-y-1">
                    <p className="font-semibold">Contract Hours Exceeded (+{hourOverage} Overtime Hours)</p>
                    <p>
                      The machine was operated for {hoursUsed.toFixed(1)} hours against {contract.maxContractHours} hours permitted on this rental agreement. An overtime charge of ${hourOverageCost.toFixed(2)} (${equipment.hourRateOvertime}/hr) will be itemized on the return settlement.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center gap-2.5 text-xs text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Hours within contracted threshold ({hoursUsed.toFixed(1)} of {contract.maxContractHours} hrs allowed). No overtime charge.</span>
                </div>
              )}

              {/* Action */}
              <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-amber-400 transition-colors"
                >
                  Continue to Fuel Gauge
                  <ArrowRight className="size-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Fuel Gauge */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  Step 2: Fuel Tank Level
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Tank Capacity: <strong className="font-mono text-slate-700 dark:text-slate-300">{equipment.fuelTankCapacityGallons} Gal</strong> {equipment.fuelType.toUpperCase()} · Yard Pump Rate: <strong className="font-mono text-slate-700 dark:text-slate-300">${equipment.fuelPricePerGallon.toFixed(2)}/gal</strong>
                </p>
              </div>

              {/* Interactive Tank Level Buttons */}
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Observed Fuel Level on Return:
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

              {/* Visual Tank Gauge Bar */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                  <span>Tank Gauge Indicator</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                    {fuelPercent}% Full ({((equipment.fuelTankCapacityGallons * fuelPercent) / 100).toFixed(1)} of {equipment.fuelTankCapacityGallons} Gal)
                  </span>
                </div>
                <div className="h-4 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden relative">
                  <div
                    className={`h-full transition-all duration-300 ${
                      fuelPercent >= 75
                        ? 'bg-emerald-500'
                        : fuelPercent >= 37.5
                        ? 'bg-amber-500'
                        : 'bg-red-500'
                    }`}
                    style={{ width: `${fuelPercent}%` }}
                  />
                </div>
              </div>

              {/* Fuel Deficit Summary Box */}
              {fuelDeficitGallons > 0 ? (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-300 dark:border-amber-700 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                      Calculated Yard Refill Requirement:
                    </span>
                    <span className="text-lg font-mono font-bold text-amber-900 dark:text-amber-100">
                      ${fuelCost.toFixed(2)}
                    </span>
                  </div>
                  <div className="text-xs text-amber-800 dark:text-amber-300 flex items-center justify-between pt-1 border-t border-amber-200/60 dark:border-amber-800/60">
                    <span>Deficit Gallons to Full:</span>
                    <span className="font-mono font-semibold">{fuelDeficitGallons} gallons</span>
                  </div>
                  <div className="text-[11px] text-amber-700 dark:text-amber-400">
                    Billed per contract section 4B: Equipment returned under 100% is refilled by yard staff at ${equipment.fuelPricePerGallon.toFixed(2)}/gal.
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="size-4 text-emerald-600" />
                  <span>Returned with full tank (100%). Zero fuel charge.</span>
                </div>
              )}

              {/* Navigation */}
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
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-amber-400 transition-colors"
                >
                  Continue to 4-Point Photos
                  <ArrowRight className="size-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: 4-Point Walkaround Photos & Damage Pinning */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    Step 3: 4-Point Photo Walkaround
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Tap anywhere on a photo to drop a damage pin, or upload live photos from yard phone.
                  </p>
                </div>
                <div className="text-xs font-mono text-slate-500">
                  Damage logged: <strong className="text-slate-900 dark:text-slate-100">{damageAnnotations.length} item(s)</strong> (${damageTotal.toFixed(2)})
                </div>
              </div>

              {/* Quadrant Selector Tabs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {photos.map((photo, index) => {
                  const isActive = activePhotoIndex === index;
                  const quadrantPins = damageAnnotations.filter((a) => a.viewAngle === photo.viewAngle);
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
                        {quadrantPins.length > 0 && (
                          <span className="size-4 rounded-full bg-red-600 text-white text-[10px] flex items-center justify-center font-bold">
                            {quadrantPins.length}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono mt-1 block">
                        {photo.timestamp}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Active Photo Container with Interactive Pinning */}
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950 aspect-[4/3] group select-none">
                {/* Image */}
                <div
                  onClick={handlePhotoClick}
                  className="size-full cursor-crosshair relative"
                >
                  <img
                    src={photos[activePhotoIndex].url}
                    alt={photos[activePhotoIndex].label}
                    className="size-full object-cover"
                  />

                  {/* Damage Pins Overlay */}
                  {damageAnnotations
                    .filter((a) => a.viewAngle === photos[activePhotoIndex].viewAngle)
                    .map((pin) => (
                      <div
                        key={pin.id}
                        style={{ left: `${pin.xPercent}%`, top: `${pin.yPercent}%` }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 group/pin z-20"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div
                          className={`size-6 rounded-full flex items-center justify-center text-white text-[10px] font-bold shadow-lg border-2 border-white ring-2 ring-black/30 animate-bounce duration-1000 ${
                            pin.severity === 'safety_critical'
                              ? 'bg-red-600'
                              : pin.severity === 'repair_needed'
                              ? 'bg-orange-600'
                              : 'bg-amber-500 text-slate-950'
                          }`}
                        >
                          !
                        </div>
                        {/* Pin Hover Detail Card */}
                        <div className="absolute left-1/2 bottom-full -translate-x-1/2 mb-2 w-48 p-2 rounded-xl bg-slate-900/95 text-white text-[11px] shadow-2xl pointer-events-none opacity-0 group-hover/pin:opacity-100 transition-opacity z-30">
                          <p className="font-semibold text-amber-300">{pin.title}</p>
                          {pin.estimatedCost > 0 && (
                            <p className="text-[10px] text-slate-300 font-mono">Est: ${pin.estimatedCost}</p>
                          )}
                          {pin.notes && <p className="text-[10px] text-slate-400 mt-0.5">{pin.notes}</p>}
                        </div>
                      </div>
                    ))}

                  {/* Watermark Timestamp on Photo */}
                  <div className="absolute bottom-3 left-3 px-2 py-1 rounded bg-black/60 backdrop-blur-sm text-[10px] font-mono text-white/90">
                    GPS: 39.7392° N, 104.9903° W · {photos[activePhotoIndex].timestamp} · Yard Gate 1
                  </div>

                  {/* Hint overlay & R2 status */}
                  <div className="absolute top-3 right-3 flex items-center gap-1.5">
                    {(photos[activePhotoIndex].url.startsWith('https://') ||
                      photos[activePhotoIndex].url.startsWith('/api/media')) && (
                      <span className="px-2 py-1 rounded-full bg-slate-900/80 backdrop-blur-sm text-[10px] text-emerald-400 flex items-center gap-1 shadow">
                        <Cloud className="size-3" />
                        <span>R2 Stored</span>
                      </span>
                    )}
                    <div className="px-2.5 py-1 rounded-full bg-slate-900/80 backdrop-blur-sm text-[10px] text-amber-300 flex items-center gap-1.5 shadow">
                      <PenTool className="size-3" />
                      <span>Tap photo to pin damage</span>
                    </div>
                  </div>
                </div>

                {/* Upload or Re-Take live photo */}
                <div className="absolute bottom-3 right-3 flex items-center gap-2">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/90 dark:bg-slate-900/90 hover:bg-white text-slate-900 dark:text-slate-100 text-xs font-medium shadow-md transition-all">
                    {uploadingIndex === activePhotoIndex ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin text-amber-500" />
                        <span>Uploading to R2…</span>
                      </>
                    ) : (
                      <>
                        <Upload className="size-3.5" />
                        <span>Replace Photo</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      disabled={uploadingIndex !== null}
                      onChange={(e) => handleFileUpload(e, activePhotoIndex)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Damage Items List for this inspection */}
              {damageAnnotations.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Logged Discrepancies & Damage Items:
                  </span>
                  <div className="space-y-1.5">
                    {damageAnnotations.map((item) => (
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
                            <span className="font-semibold text-slate-900 dark:text-slate-100">{item.title}</span>
                            <span className="text-slate-400 font-mono text-[11px] ml-2">({item.viewAngle} view)</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                            {item.estimatedCost > 0 ? `$${item.estimatedCost.toFixed(2)}` : 'Documented ($0)'}
                          </span>
                          <button
                            type="button"
                            onClick={() => setDamageAnnotations((prev) => prev.filter((a) => a.id !== item.id))}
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

              {/* General Tech Notes */}
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  General Yard Attendant Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={techNotes}
                  onChange={(e) => setTechNotes(e.target.value)}
                  placeholder="e.g. Returned with both keys, clean cab floor, grease points standard."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {/* Navigation */}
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
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-amber-400 transition-colors"
                >
                  Proceed to Client Sign-Off
                  <ArrowRight className="size-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: Client Sign-off Dispatch */}
          {currentStep === 4 && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  Step 4: Customer Verification & Sign-Off
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Select how {contract.customerName} ({contract.company}) will authorize this return before exiting the yard gate.
                </p>
              </div>

              {/* Sign-Off Channel Selector */}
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
                      <div className="text-sm font-bold">Zero-Login Client Link (SMS / QR)</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">Customer views and signs on own phone</div>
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
                      <div className="text-[11px] text-slate-500 mt-0.5">Hand tablet/phone to contractor right now</div>
                    </div>
                  </div>
                </button>
              </div>

              {/* Mode A: Zero-Login Link details */}
              {approvalChoice === 'link' && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Zero-Login Verification Link Ready
                    </span>
                    <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">
                      No password required
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Once submitted, a private access link is generated. The contractor simply opens it in their mobile browser, reviews the fuel/hour deltas and photos, and approves with 1 tap.
                  </p>
                  <div className="flex items-center gap-2 pt-2">
                    <input
                      type="text"
                      readOnly
                      value={`https://yardpass.systems/sign/${contract.contractNumber.toLowerCase()}?tok=demo849`}
                      className="w-full text-xs font-mono px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                    />
                  </div>
                </div>
              )}

              {/* Mode B: Direct On-Glass Signature Canvas */}
              {approvalChoice === 'glass' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Customer / Driver Full Name:
                    </label>
                    <input
                      type="text"
                      value={customerNameInput}
                      onChange={(e) => setCustomerNameInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <SignatureCanvas
                    onSave={(dataUrl) => setCustomerSignature(dataUrl)}
                    signeeName={customerNameInput}
                    allowDemoFill={isDemoMode}
                  />
                </div>
              )}

              {/* Navigation */}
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
                  onClick={handleFinalSubmit}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-lg shadow-amber-500/20 transition-all"
                >
                  <CheckCircle2 className="size-4" />
                  {approvalChoice === 'link' ? 'Dispatch Sign-Off Link to Customer' : 'Confirm On-Glass Sign-Off & Close'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Live Settlement Delta & Machine Specs */}
        <div className="lg:col-span-4 space-y-4">
          {/* Quick Equipment Spec Card */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3">
            <div className="flex items-center gap-3">
              <img
                src={equipment.previewImage}
                alt={equipment.name}
                className="size-14 rounded-xl object-cover border border-slate-200 dark:border-slate-800 shrink-0"
              />
              <div>
                <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400 font-bold uppercase">
                  {equipment.unitNumber}
                </span>
                <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-tight">
                  {equipment.name}
                </h4>
                <p className="text-[11px] text-slate-500 font-mono mt-0.5">VIN: {equipment.serialNumber}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px]">
              <div>
                <span className="text-slate-400">Allowed Rate</span>
                <p className="font-semibold text-slate-700 dark:text-slate-300 font-mono">8 hrs / day</p>
              </div>
              <div>
                <span className="text-slate-400">Diesel Pump Rate</span>
                <p className="font-semibold text-slate-700 dark:text-slate-300 font-mono">${equipment.fuelPricePerGallon.toFixed(2)}/gal</p>
              </div>
            </div>
          </div>

          {/* Live Calculated Settlement Fee Box */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Return Settlement Delta
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                Auto-calculated
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              {/* Fuel line */}
              <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                <span className="flex items-center gap-1.5">
                  <Fuel className="size-3.5 text-amber-500" />
                  Fuel Refill ({fuelDeficitGallons} Gal @ ${equipment.fuelPricePerGallon.toFixed(2)})
                </span>
                <span className="font-mono font-semibold">${fuelCost.toFixed(2)}</span>
              </div>

              {/* Hour line */}
              <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                <span className="flex items-center gap-1.5">
                  <Clock className="size-3.5 text-blue-500" />
                  Hour Overtime ({hourOverage} hrs @ ${equipment.hourRateOvertime}/hr)
                </span>
                <span className="font-mono font-semibold">${hourOverageCost.toFixed(2)}</span>
              </div>

              {/* Damage line */}
              <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                <span className="flex items-center gap-1.5">
                  <ShieldAlert className="size-3.5 text-red-500" />
                  Shop Damage Items ({damageAnnotations.length})
                </span>
                <span className="font-mono font-semibold">${damageTotal.toFixed(2)}</span>
              </div>

              {/* Total Due */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-sm font-bold text-slate-900 dark:text-slate-100">
                <span>Total Closeout Surcharge:</span>
                <span className="text-base font-mono text-amber-600 dark:text-amber-400">
                  ${totalSettlementFees.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="text-[11px] text-slate-500 leading-normal bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
              Contractor will review these exact itemized lines during the zero-login authorization.
            </div>
          </div>
        </div>
      </div>

      {/* Damage Pinning Modal Triggered when Clicking Photo */}
      {pendingPinCoords && (
        <DamagePinModal
          viewAngle={photos[activePhotoIndex].viewAngle}
          clickPosition={pendingPinCoords}
          onSave={(annotation) => {
            const newPin: DamageAnnotation = {
              ...annotation,
              id: createPinId(),
            };
            setDamageAnnotations((prev) => [...prev, newPin]);
            setPendingPinCoords(null);
          }}
          onClose={() => setPendingPinCoords(null)}
        />
      )}
    </div>
  );
}
