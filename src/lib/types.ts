export type EquipmentCategory = 'earthmoving' | 'aerial_lift' | 'compaction' | 'material_handling';

export interface YardProfile {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string;
  phone: string;
  email: string;
  address: string;
  dieselPricePerGallon: number;
  unleadedPricePerGallon: number;
  defaultOvertimeHourlyRate: number;
  returnDisclaimer: string;
  techPin: string; // 4-digit PIN for yard techs on phones (e.g., 4420)
  managerPin: string; // PIN for counter management (e.g., 9900)
  pilotModeEnabled: boolean; // When true, locks workspace to yard and removes public role switchers
}

export interface EquipmentAsset {
  id: string;
  yardId?: string;
  name: string;
  model: string;
  make: string;
  category: EquipmentCategory;
  serialNumber: string;
  unitNumber: string;
  fuelTankCapacityGallons: number;
  fuelType: 'diesel' | 'unleaded';
  fuelPricePerGallon: number;
  hourRateOvertime: number;
  standardDailyHours: number;
  previewImage: string;
  yardLocation: string;
  currentMeterHours: number;
}

export type ContractStatus = 'out_in_field' | 'at_gate_pending' | 'signed_and_closed';

export interface RentalContract {
  id: string;
  yardId?: string;
  contractNumber: string;
  customerName: string;
  company: string;
  phone: string;
  email: string;
  checkoutDate: string;
  dueDate: string;
  returnDate?: string;
  equipmentId: string;
  outgoingMeterHours: number;
  maxContractHours: number;
  outgoingFuelPercent: number;
  outgoingNotes: string;
  status: ContractStatus;
  checkInId?: string;
}

export interface DamageAnnotation {
  id: string;
  xPercent: number; // 0 to 100 on photo
  yPercent: number;
  viewAngle: 'front' | 'cab' | 'tracks' | 'rear';
  severity: 'minor_wear' | 'repair_needed' | 'safety_critical';
  title: string;
  notes: string;
  estimatedCost: number;
}

export interface InspectionPhoto {
  viewAngle: 'front' | 'cab' | 'tracks' | 'rear';
  label: string;
  url: string;
  timestamp: string;
  hasDamage: boolean;
}

export interface ReturnCheckIn {
  id: string;
  yardId?: string;
  contractId: string;
  equipmentId: string;
  timestamp: string;
  techName: string;
  returnMeterHours: number;
  returnFuelPercent: number;
  calculatedFuelDeficitGallons: number;
  calculatedFuelCost: number;
  calculatedHourOverage: number;
  calculatedHourCost: number;
  damageNotes: string;
  damageAnnotations: DamageAnnotation[];
  damageTotalCost: number;
  photos: InspectionPhoto[];
  customerSignature?: string;
  signedAt?: string;
  signedBy?: string;
  approvalMethod: 'customer_phone_link' | 'tech_on_glass';
  status: 'draft' | 'pending_signature' | 'reconciled';
  accessToken: string; // Token used for zero-login link access
  
  // Pilot-Ready Production Features
  isLocked: boolean; // Immutable once customer authorizes
  lockedAt?: string;
  auditHash?: string; // Tamper-evident verification seal
  reconciledInErp?: boolean; // Point of Rental / QuickBooks reconciliation flag
  reconciledInErpAt?: string;
  reconciledBy?: string;
  erpReferenceNumber?: string; // PoR contract # or QuickBooks invoice #
}

export type UserRole = 'unauthenticated' | 'yard_tech' | 'counter_manager' | 'customer_guest';

export interface AuthSession {
  role: UserRole;
  yardId: string;
  userName: string;
  authenticatedAt: string;
}
