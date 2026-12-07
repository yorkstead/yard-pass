import { notFound } from 'next/navigation';
import { requirePageSession } from '@/lib/auth/guards';
import { getCheckIn, mapPhotos } from '@/lib/db/repo/check-ins';
import { listDamageItems, mapDamage } from '@/lib/db/repo/check-ins';
import { getContract } from '@/lib/db/repo/contracts';
import { getEquipment } from '@/lib/db/repo/equipment';
import { getTenantById } from '@/lib/db/repo/tenants';
import { getPhotoStorage } from '@/lib/storage';
import { PHOTO_URL_TTL_SECONDS } from '@/lib/storage/photo-storage';
import { ReturnSettlementCertificate } from '@/components/ReturnSettlementCertificate';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'YardPass — Return certificate' };

export default async function CertificatePage({
  params,
}: {
  params: Promise<{ checkInId: string }>;
}) {
  const session = await requirePageSession();
  const { checkInId } = await params;

  const checkIn = await getCheckIn(session.tenantId, checkInId);
  if (!checkIn) notFound();

  const contract = await getContract(session.tenantId, checkIn.contract_id);
  if (!contract) notFound();

  const equipment = await getEquipment(session.tenantId, contract.equipmentId);
  if (!equipment) notFound();

  const tenant = await getTenantById(session.tenantId);
  const photos = await mapPhotos(session.tenantId, checkIn.id);
  const damageItems = (await listDamageItems(session.tenantId, checkIn.id)).map(mapDamage);

  return (
    <ReturnSettlementCertificate
      checkIn={{
        id: checkIn.id,
        status: checkIn.status,
        observedAt: checkIn.observed_at.toISOString(),
        technicianName: checkIn.technician_name,
        returnMeterHours:
          checkIn.return_meter_hours === null ? null : Number(checkIn.return_meter_hours),
        returnFuelPercent:
          checkIn.return_fuel_percent === null ? null : Number(checkIn.return_fuel_percent),
        calculatedFuelCents: checkIn.calculated_fuel_cents,
        calculatedHourCents: checkIn.calculated_hour_cents,
        calculatedDamageCents: checkIn.calculated_damage_cents,
        calculatedTotalCents: checkIn.calculated_total_cents,
        damageNotes: checkIn.damage_notes,
        approvalMethod: checkIn.approval_method,
        signedBy: checkIn.signed_by,
        signedAt: checkIn.signed_at ? checkIn.signed_at.toISOString() : null,
        decisionNote: checkIn.decision_note,
        snapshotHash: checkIn.snapshot_hash,
        signatureUrl: checkIn.signature_path
          ? await getPhotoStorage().signedReadUrl(checkIn.signature_path, PHOTO_URL_TTL_SECONDS)
          : null,
        photos,
        damageItems,
      }}
      contract={contract}
      equipment={equipment}
      tenant={{
        companyName: tenant?.companyName ?? 'Equipment Rental',
        address: tenant?.address ?? '',
        gateLabel: tenant?.gateLabel ?? 'Yard Gate 1',
        timeZone: tenant?.timeZone,
      }}
    />
  );
}
