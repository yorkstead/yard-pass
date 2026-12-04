import type {
  YardProfile,
  EquipmentAsset,
  RentalContract,
  ReturnCheckIn,
  EquipmentCategory,
  ContractStatus,
} from '@/lib/types';
import type { yards, equipmentAssets, rentalContracts, returnCheckIns } from './schema';

type YardRow = typeof yards.$inferSelect;
type EquipmentRow = typeof equipmentAssets.$inferSelect;
type ContractRow = typeof rentalContracts.$inferSelect;
type CheckInRow = typeof returnCheckIns.$inferSelect;

export function mapYardRow(row: YardRow, includePins: boolean): YardProfile {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    logoUrl: row.logoUrl || '',
    phone: row.phone,
    email: row.email,
    address: row.address,
    dieselPricePerGallon: Number(row.dieselPricePerGallon),
    unleadedPricePerGallon: Number(row.unleadedPricePerGallon),
    defaultOvertimeHourlyRate: Number(row.defaultOvertimeHourlyRate),
    returnDisclaimer: row.returnDisclaimer,
    techPin: includePins ? row.techPin : '',
    managerPin: includePins ? row.managerPin : '',
    pilotModeEnabled: row.pilotModeEnabled,
  };
}

export function mapEquipmentRow(row: EquipmentRow): EquipmentAsset {
  return {
    id: row.id,
    yardId: row.yardId,
    name: row.name,
    model: row.model,
    make: row.make,
    category: row.category as EquipmentCategory,
    serialNumber: row.serialNumber,
    unitNumber: row.unitNumber,
    fuelTankCapacityGallons: Number(row.fuelTankCapacityGallons),
    fuelType: row.fuelType === 'unleaded' ? 'unleaded' : 'diesel',
    fuelPricePerGallon: Number(row.fuelPricePerGallon),
    hourRateOvertime: Number(row.hourRateOvertime),
    standardDailyHours: row.standardDailyHours,
    previewImage: row.previewImage,
    yardLocation: row.yardLocation,
    currentMeterHours: Number(row.currentMeterHours),
  };
}

export function mapContractRow(row: ContractRow): RentalContract {
  return {
    id: row.id,
    yardId: row.yardId,
    contractNumber: row.contractNumber,
    customerName: row.customerName,
    company: row.company,
    phone: row.phone,
    email: row.email,
    checkoutDate: row.checkoutDate,
    dueDate: row.dueDate,
    returnDate: row.returnDate || undefined,
    equipmentId: row.equipmentId,
    outgoingMeterHours: Number(row.outgoingMeterHours),
    maxContractHours: Number(row.maxContractHours),
    outgoingFuelPercent: row.outgoingFuelPercent,
    outgoingNotes: row.outgoingNotes,
    status: row.status as ContractStatus,
    checkInId: row.checkInId || undefined,
  };
}

export function mapCheckInRow(row: CheckInRow): ReturnCheckIn {
  return {
    id: row.id,
    yardId: row.yardId,
    contractId: row.contractId,
    equipmentId: row.equipmentId,
    timestamp: row.timestamp,
    techName: row.techName,
    returnMeterHours: Number(row.returnMeterHours),
    returnFuelPercent: Number(row.returnFuelPercent),
    calculatedFuelDeficitGallons: Number(row.calculatedFuelDeficitGallons),
    calculatedFuelCost: Number(row.calculatedFuelCost),
    calculatedHourOverage: Number(row.calculatedHourOverage),
    calculatedHourCost: Number(row.calculatedHourCost),
    damageNotes: row.damageNotes,
    damageAnnotations: Array.isArray(row.damageAnnotationsJson) ? row.damageAnnotationsJson : [],
    damageTotalCost: Number(row.damageTotalCost),
    photos: Array.isArray(row.photosJson) ? row.photosJson : [],
    customerSignature: row.customerSignature || undefined,
    signedAt: row.signedAt || undefined,
    signedBy: row.signedBy || undefined,
    approvalMethod:
      row.approvalMethod === 'tech_on_glass' ? 'tech_on_glass' : 'customer_phone_link',
    status:
      row.status === 'reconciled'
        ? 'reconciled'
        : row.status === 'pending_signature'
          ? 'pending_signature'
          : 'draft',
    accessToken: row.accessToken,
    isLocked: row.isLocked,
    lockedAt: row.lockedAt || undefined,
    auditHash: row.auditHash || undefined,
    reconciledInErp: row.reconciledInErp,
    reconciledInErpAt: row.reconciledInErpAt || undefined,
    reconciledBy: row.reconciledBy || undefined,
    erpReferenceNumber: row.erpReferenceNumber || undefined,
  };
}
