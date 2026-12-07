import { requirePageSession } from '@/lib/auth/guards';
import { listContracts } from '@/lib/db/repo/contracts';
import { listEquipment } from '@/lib/db/repo/equipment';
import { getTenantById } from '@/lib/db/repo/tenants';
import { DispatchBoardClient } from '@/components/DispatchBoardClient';
import { StaffHeader } from '@/components/StaffHeader';

export const metadata = { title: 'YardPass — Gate queue' };

export const dynamic = 'force-dynamic';

export default async function Page() {
  const session = await requirePageSession();

  const [contracts, equipment, tenant] = await Promise.all([
    listContracts(session.tenantId),
    listEquipment(session.tenantId),
    getTenantById(session.tenantId),
  ]);

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans antialiased transition-colors duration-200">
      <StaffHeader
        displayName={session.displayName}
        role={session.role}
        yardName={tenant?.name ?? 'Yard'}
      />

      <main className="py-6 sm:py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <DispatchBoardClient
            contracts={contracts}
            equipmentList={equipment}
            gateLabel={tenant?.gateLabel ?? 'Yard Gate 1'}
            timeZone={tenant?.timeZone}
          />
        </div>
      </main>
    </div>
  );
}
