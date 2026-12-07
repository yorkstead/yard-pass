import { notFound, redirect } from 'next/navigation';
import { requirePageSession } from '@/lib/auth/guards';
import { getContract } from '@/lib/db/repo/contracts';
import { getEquipment } from '@/lib/db/repo/equipment';
import { getLatestCheckInForContract, mapCheckInView } from '@/lib/db/repo/check-ins';
import { getTenantById } from '@/lib/db/repo/tenants';
import { demoShortcutsEnabled } from '@/lib/runtime';
import { MobileWalkaround } from '@/components/MobileWalkaround';

export const dynamic = 'force-dynamic';

export default async function WalkaroundPage({
  params,
}: {
  params: Promise<{ contractId: string }>;
}) {
  const session = await requirePageSession();
  const { contractId } = await params;

  const contract = await getContract(session.tenantId, contractId);
  if (!contract) notFound();

  const equipment = await getEquipment(session.tenantId, contract.equipmentId);
  if (!equipment) notFound();

  const checkInRow = await getLatestCheckInForContract(session.tenantId, contract.id);
  const checkIn = checkInRow ? await mapCheckInView(checkInRow) : null;

  if (checkIn?.status === 'signed' || checkIn?.status === 'disputed') {
    redirect(`/certificates/${checkIn.id}`);
  }

  const tenant = await getTenantById(session.tenantId);

  return (
    <MobileWalkaround
      contract={contract}
      equipment={equipment}
      existingCheckIn={checkIn}
      gateLabel={tenant?.gateLabel ?? 'Yard Gate 1'}
      timeZone={tenant?.timeZone}
      demoMode={demoShortcutsEnabled()}
      technicianName={session.displayName}
    />
  );
}
