import { redirect } from 'next/navigation';
import { currentSession } from '@/lib/auth/session';
import { LoginForm } from '@/components/LoginForm';

export const metadata = { title: 'YardPass sign in' };

export default async function LoginPage() {
  const session = await currentSession();
  if (session) redirect('/');

  return (
    <main className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex items-center gap-2.5">
          <span className="size-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-mono font-bold text-sm">
            YP
          </span>
          <div>
            <h1 className="text-lg font-black tracking-tight text-slate-950 dark:text-white">YardPass</h1>
            <p className="text-xs text-slate-500">Gate return and fuel sign-off</p>
          </div>
        </div>

        <LoginForm defaultTenant={process.env.DEFAULT_TENANT_SLUG ?? 'front-range'} />

        <p className="text-[11px] text-slate-400 leading-relaxed">
          Yard staff only. Customers do not sign in here; they use the link sent to their phone.
        </p>
      </div>
    </main>
  );
}
