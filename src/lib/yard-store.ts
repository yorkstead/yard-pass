import { getPublicBranding } from '@/config/branding';
import { YardProfile, RentalContract, ReturnCheckIn, EquipmentAsset } from './types';
import { INITIAL_EQUIPMENT, INITIAL_CONTRACTS, INITIAL_CHECKINS } from './sample-data';

const initialBranding = getPublicBranding();

export const DEFAULT_YARD_PROFILE: YardProfile = {
  id: 'example-yard-demo',
  name: initialBranding.clientName,
  slug: 'example-yard-demo',
  logoUrl: '',
  phone: initialBranding.supportPhone,
  email: initialBranding.supportEmail,
  address: initialBranding.yardAddress,
  dieselPricePerGallon: 7.50,
  unleadedPricePerGallon: 5.50,
  defaultOvertimeHourlyRate: 65.00,
  returnDisclaimer:
    'I certify that I have physically inspected this machinery alongside yard personnel. The returned hour meter, fuel float reading, and timestamped photos accurately represent machine condition at gate release.',
  techPin: '4420',
  managerPin: '9900',
  pilotModeEnabled: false,
};

// Storage keys
const STORAGE_KEY_YARD = 'yardpass_profile_v1';
const STORAGE_KEY_CONTRACTS = 'yardpass_contracts_v1';
const STORAGE_KEY_CHECKINS = 'yardpass_checkins_v1';
const STORAGE_KEY_EQUIPMENT = 'yardpass_equipment_v1';
const STORAGE_KEY_SESSION = 'yardpass_session_v1';

export function loadStoredYardProfile(): YardProfile {
  if (typeof window === 'undefined') return DEFAULT_YARD_PROFILE;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_YARD);
    if (raw) return { ...DEFAULT_YARD_PROFILE, ...JSON.parse(raw) };
  } catch (err) {
    console.warn('Failed to load stored yard profile:', err);
  }
  return DEFAULT_YARD_PROFILE;
}

export function saveStoredYardProfile(profile: YardProfile): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_YARD, JSON.stringify(profile));
  } catch (err) {
    console.error('Failed to save yard profile:', err);
  }
}

export function loadStoredContracts(): RentalContract[] {
  if (typeof window === 'undefined') return INITIAL_CONTRACTS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CONTRACTS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (err) {
    console.warn('Failed to load stored contracts:', err);
  }
  return INITIAL_CONTRACTS;
}

export function saveStoredContracts(contracts: RentalContract[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_CONTRACTS, JSON.stringify(contracts));
  } catch (err) {
    console.error('Failed to save contracts:', err);
  }
}

export function loadStoredCheckIns(): ReturnCheckIn[] {
  if (typeof window === 'undefined') return INITIAL_CHECKINS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CHECKINS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (err) {
    console.warn('Failed to load stored check-ins:', err);
  }
  return INITIAL_CHECKINS;
}

export function saveStoredCheckIns(checkIns: ReturnCheckIn[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_CHECKINS, JSON.stringify(checkIns));
  } catch (err) {
    console.error('Failed to save check-ins:', err);
  }
}

export function loadStoredEquipment(): EquipmentAsset[] {
  if (typeof window === 'undefined') return INITIAL_EQUIPMENT;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_EQUIPMENT);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (err) {
    console.warn('Failed to load stored equipment:', err);
  }
  return INITIAL_EQUIPMENT;
}

export function saveStoredEquipment(equipment: EquipmentAsset[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_EQUIPMENT, JSON.stringify(equipment));
  } catch (err) {
    console.error('Failed to save equipment:', err);
  }
}

export function clearStoredWorkspace(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_KEY_YARD);
    localStorage.removeItem(STORAGE_KEY_CONTRACTS);
    localStorage.removeItem(STORAGE_KEY_CHECKINS);
    localStorage.removeItem(STORAGE_KEY_EQUIPMENT);
    localStorage.removeItem(STORAGE_KEY_SESSION);
  } catch (err) {
    console.warn('Failed to clear stored workspace:', err);
  }
}

// Generate deterministic tamper-evident verification hash
export async function generateRecordAuditHash(checkIn: ReturnCheckIn): Promise<string> {
  const payload = [
    checkIn.id,
    checkIn.contractId,
    checkIn.equipmentId,
    checkIn.returnMeterHours,
    checkIn.returnFuelPercent,
    checkIn.calculatedFuelCost,
    checkIn.calculatedHourCost,
    checkIn.damageTotalCost,
    checkIn.signedBy || 'UNASSIGNED',
    checkIn.signedAt || checkIn.timestamp,
  ].join('|');

  if (typeof window !== 'undefined' && window.crypto && window.crypto.subtle) {
    try {
      const msgUint8 = new TextEncoder().encode(payload);
      const hashBuffer = await window.crypto.subtle.digest('SHA-256', msgUint8);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
      return `YP-SEC-${hashHex.substring(0, 16).toUpperCase()}`;
    } catch {
      // Fallback below
    }
  }

  // Simple deterministic fallback hash
  let hash = 0;
  for (let i = 0; i < payload.length; i++) {
    const char = payload.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return `YP-SEC-${Math.abs(hash).toString(16).toUpperCase().padStart(8, '0')}`;
}

// CSV Export for QuickBooks / Point of Rental
export function generateCloseoutCsv(
  checkIns: ReturnCheckIn[],
  contracts: RentalContract[],
  equipmentList: EquipmentAsset[]
): string {
  const headers = [
    'Closeout ID',
    'Rental Agreement Number',
    'Customer Company',
    'Contractor Name',
    'Unit Number',
    'Equipment Model',
    'Serial / VIN',
    'Return Timestamp',
    'Yard Tech',
    'Return Meter (hrs)',
    'Hour Overtime (hrs)',
    'Hour Overtime Charge ($)',
    'Return Fuel (%)',
    'Fuel Gallons Deficit',
    'Fuel Refill Surcharge ($)',
    'Shop Damage Total ($)',
    'Total Closeout Surcharges ($)',
    'Signee Name',
    'Signature Method',
    'Locked & Tamper-Evident',
    'Audit Security Seal',
    'PoR / QB Reconciled',
    'ERP Reference Number',
    'Reconciled By',
  ];

  const rows = checkIns.map((chk) => {
    const contract = contracts.find((c) => c.id === chk.contractId);
    const equipment = equipmentList.find((e) => e.id === chk.equipmentId);
    const totalSurcharge = chk.calculatedFuelCost + chk.calculatedHourCost + chk.damageTotalCost;

    return [
      `"${chk.id}"`,
      `"${contract?.contractNumber || ''}"`,
      `"${(contract?.company || '').replace(/"/g, '""')}"`,
      `"${(contract?.customerName || '').replace(/"/g, '""')}"`,
      `"${equipment?.unitNumber || ''}"`,
      `"${(equipment?.name || '').replace(/"/g, '""')}"`,
      `"${equipment?.serialNumber || ''}"`,
      `"${chk.timestamp}"`,
      `"${(chk.techName || '').replace(/"/g, '""')}"`,
      chk.returnMeterHours.toFixed(1),
      chk.calculatedHourOverage.toFixed(1),
      chk.calculatedHourCost.toFixed(2),
      chk.returnFuelPercent,
      chk.calculatedFuelDeficitGallons.toFixed(2),
      chk.calculatedFuelCost.toFixed(2),
      chk.damageTotalCost.toFixed(2),
      totalSurcharge.toFixed(2),
      `"${(chk.signedBy || '').replace(/"/g, '""')}"`,
      `"${chk.approvalMethod}"`,
      chk.isLocked ? 'YES (IMMUTABLE)' : 'NO',
      `"${chk.auditHash || 'PENDING'}"`,
      chk.reconciledInErp ? 'YES' : 'NO',
      `"${chk.erpReferenceNumber || ''}"`,
      `"${chk.reconciledBy || ''}"`,
    ].join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}
