import { LoginForm } from '@/components/LoginForm';

export default function LoginPage() {
  return (
    <main className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border bg-card p-8 shadow-sm space-y-4">
        <h1 className="text-2xl font-bold">YardPass Staff Sign-In</h1>
        <p className="text-sm text-muted-foreground">
          Sign in with your yard account to record returns and issue customer sign-off links.
        </p>
        <LoginForm />
      </div>
    </main>
  );
}
