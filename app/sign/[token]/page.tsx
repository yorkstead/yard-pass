import { notFound } from 'next/navigation';
import { buildCustomerView } from '@/lib/db/repo/customer-view';
import { resolveSignToken } from '@/lib/db/repo/sign-links';
import { CustomerApprovalPortal } from '@/components/CustomerApprovalPortal';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'YardPass — Return sign-off' };

export default async function SignPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const link = await resolveSignToken(token);

  if (!link) {
    return (
      <main className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center px-4">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center shadow-xl space-y-3">
          <h1 className="text-lg font-bold">This sign-off link is no longer valid</h1>
          <p className="text-xs text-slate-500">
            Links work for seven days and stop working as soon as a decision is recorded. Call the yard
            and they will send a new link.
          </p>
        </div>
      </main>
    );
  }

  const view = await buildCustomerView(link.tenant_id, link.check_in_id, token, link.expires_at);

  return <CustomerApprovalPortal view={view} />;
}
