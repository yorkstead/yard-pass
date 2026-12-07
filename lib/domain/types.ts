/**
 * Shapes shared by the server and the browser. Amounts are integer cents.
 */

export type UserRole = 'attendant' | 'owner';
export type ContractStatus = 'out_in_field' | 'at_gate_pending' | 'signed_and_closed' | 'disputed';
export type CheckInStatus = 'draft' | 'pending_signature' | 'signed' | 'disputed';
export type ViewAngle = 'front' | 'cab' | 'tracks' | 'rear';
export type DamageSeverity = 'minor_wear' | 'repair_needed' | 'safety_critical';
export type ApprovalMethod = 'customer_phone_link' | 'tech_on_glass';
export type FuelType = 'diesel' | 'unleaded';

export interface SessionUser {
  userId: string;
  tenantId: string;
  email: string;
  displayName: string;
  role: UserRole;
}

export interface TenantSettings {
  id: string;
  slug: string;
  name: string;
  companyName: string;
  address: string;
  gateLabel: string;
  timeZone: string;
  disclaimerText: string;
}

export interface EquipmentView {
  id: string;
  unitNumber: string;
  name: string;
  make: string;
  model: string;
  serialNumber: string;
  fuelType: FuelType;
  fuelTankCapacityGallons: number;
  fuelPriceCentsPerGallon: number;
  hourRateCentsPerHour: number;
  standardDailyHours: number;
  previewImagePath: string;
  yardLocation: string;
}

export interface ContractView {
  id: string;
  contractNumber: string;
  customerName: string;
  company: string;
  phone: string;
  email: string;
  equipmentId: string;
  status: ContractStatus;
  checkoutDate: string;
  dueDate: string;
  outgoingMeterHours: number;
  maxContractHours: number;
  outgoingFuelPercent: number;
  outgoingNotes: string;
  arrivedAt: string | null;
  returnedAt: string | null;
  checkIn: CheckInView | null;
}

export interface CheckInView {
  id: string;
  contractId: string;
  revisionNumber: number;
  status: CheckInStatus;
  technicianName: string;
  observedAt: string;
  returnMeterHours: number | null;
  returnFuelPercent: number | null;
  calculatedFuelCents: number;
  calculatedHourCents: number;
  calculatedDamageCents: number;
  calculatedTotalCents: number;
  hourOverage: number;
  fuelDeficitGallons: number;
  damageNotes: string;
  approvalMethod: ApprovalMethod | null;
  signedBy: string | null;
  signedAt: string | null;
  decisionNote: string | null;
  photos: PhotoView[];
  damageItems: DamageView[];
}

export interface PhotoView {
  id: string;
  viewAngle: ViewAngle;
  label: string;
  mimeType: string;
  byteSize: number;
  sha256: string;
  capturedAt: string;
  url: string;
}

export interface DamageView {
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

export interface SignLinkView {
  id: string;
  expiresAt: string;
  revokedAt: string | null;
  url: string;
  token: string;
}

/** What the customer sees at /sign/[token]. Never contains other records. */
export interface CustomerSignView {
  tenant: Pick<TenantSettings, 'companyName' | 'gateLabel' | 'timeZone' | 'disclaimerText'>;
  contract: {
    contractNumber: string;
    customerName: string;
    company: string;
    checkoutDate: string;
    dueDate: string;
  };
  equipment: Pick<EquipmentView, 'unitNumber' | 'name' | 'serialNumber' | 'fuelType'>;
  checkIn: {
    id: string;
    status: CheckInStatus;
    observedAt: string;
    technicianName: string;
    returnMeterHours: number | null;
    returnFuelPercent: number | null;
    checkoutMeterHours: number;
    checkoutFuelPercent: number;
    maxContractHours: number;
    hourOverage: number;
    fuelDeficitGallons: number;
    calculatedFuelCents: number;
    calculatedHourCents: number;
    calculatedDamageCents: number;
    calculatedTotalCents: number;
    damageNotes: string;
    photos: PhotoView[];
    damageItems: DamageView[];
    signedBy: string | null;
    signedAt: string | null;
    decisionNote: string | null;
    approvalMethod: ApprovalMethod | null;
    signatureUrl: string | null;
  };
  link: { expiresAt: string };
  token: string;
}
