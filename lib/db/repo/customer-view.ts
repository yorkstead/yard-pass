import 'server-only';

import { getCheckIn, listDamageItems, mapDamage, mapPhotos, ratesFromSnapshot } from './check-ins';
import { getContract } from './contracts';
import { getEquipment } from './equipment';
import { getTenantById } from './tenants';
import { calculateFuelDeficitGallons, calculateHourOverage } from '@/lib/domain/fees';
import { getPhotoStorage } from '@/lib/storage';
import { PHOTO_URL_TTL_SECONDS } from '@/lib/storage/photo-storage';
import type { CustomerSignView } from '@/lib/domain/types';

/**
 * Everything one customer is allowed to see for one return.
 * No other tenant, contract or record is included.
 */
export async function buildCustomerView(
  tenantId: string,
  checkInId: string,
  token: string,
  expiresAt: Date
): Promise<CustomerSignView> {
  const checkIn = await getCheckIn(tenantId, checkInId);
  if (!checkIn) throw new Error('Check-in not found.');

  const tenant = await getTenantById(tenantId);
  const contract = await getContract(tenantId, checkIn.contract_id);
  if (!contract || !tenant) throw new Error('Contract not found.');

  const equipment = await getEquipment(tenantId, contract.equipmentId);
  if (!equipment) throw new Error('Equipment not found.');

  const damages = (await listDamageItems(tenantId, checkIn.id)).map(mapDamage);
  const photos = await mapPhotos(tenantId, checkIn.id);
  const rates = ratesFromSnapshot(checkIn.rate_snapshot as Record<string, number> | null);

  const returnMeterHours =
    checkIn.return_meter_hours === null ? null : Number(checkIn.return_meter_hours);
  const returnFuelPercent =
    checkIn.return_fuel_percent === null ? null : Number(checkIn.return_fuel_percent);

  return {
    tenant: {
      companyName: tenant.companyName,
      gateLabel: tenant.gateLabel,
      timeZone: tenant.timeZone,
      disclaimerText: tenant.disclaimerText,
    },
    contract: {
      contractNumber: contract.contractNumber,
      customerName: contract.customerName,
      company: contract.company,
      checkoutDate: contract.checkoutDate,
      dueDate: contract.dueDate,
    },
    equipment: {
      unitNumber: equipment.unitNumber,
      name: equipment.name,
      serialNumber: equipment.serialNumber,
      fuelType: equipment.fuelType,
    },
    checkIn: {
      id: checkIn.id,
      status: checkIn.status,
      observedAt: checkIn.observed_at.toISOString(),
      technicianName: checkIn.technician_name,
      returnMeterHours,
      returnFuelPercent,
      checkoutMeterHours: contract.outgoingMeterHours,
      checkoutFuelPercent: contract.outgoingFuelPercent,
      maxContractHours: contract.maxContractHours,
      hourOverage:
        returnMeterHours === null
          ? 0
          : calculateHourOverage(
              contract.outgoingMeterHours,
              returnMeterHours,
              contract.maxContractHours
            ),
      fuelDeficitGallons:
        returnFuelPercent === null
          ? 0
          : calculateFuelDeficitGallons(
              rates.fuelTankCapacityGallons,
              returnFuelPercent,
              rates.checkoutFuelPercent
            ),
      calculatedFuelCents: checkIn.calculated_fuel_cents,
      calculatedHourCents: checkIn.calculated_hour_cents,
      calculatedDamageCents: checkIn.calculated_damage_cents,
      calculatedTotalCents: checkIn.calculated_total_cents,
      damageNotes: checkIn.damage_notes,
      photos,
      damageItems: damages,
      signedBy: checkIn.signed_by,
      signedAt: checkIn.signed_at ? checkIn.signed_at.toISOString() : null,
      decisionNote: checkIn.decision_note,
      approvalMethod: checkIn.approval_method,
      signatureUrl: checkIn.signature_path
        ? await getPhotoStorage().signedReadUrl(checkIn.signature_path, PHOTO_URL_TTL_SECONDS)
        : null,
    },
    link: { expiresAt: expiresAt.toISOString() },
    token,
  };
}
