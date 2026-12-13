'use client';

import { useState } from 'react';

export function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [mode, setMode] = useState<'password' | 'pin'>('password');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const payload = mode === 'pin' ? { email, pin } : { email, password };
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Sign-in failed.');
        return;
      }
      window.location.assign('/');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setMode('password')}
          className={`flex-1 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
            mode === 'password' ? 'bg-foreground text-background' : 'bg-surface text-foreground'
          }`}
        >
          Password
        </button>
        <button
          type="button"
          onClick={() => setMode('pin')}
          className={`flex-1 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
            mode === 'pin' ? 'bg-foreground text-background' : 'bg-surface text-foreground'
          }`}
        >
          Tablet PIN
        </button>
      </div>
      <div>
        <label htmlFor="yp-email" className="block text-xs font-semibold mb-1">
          Staff Email
        </label>
        <input
          id="yp-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-lg border px-3 py-2 text-sm"
        />
      </div>
      {mode === 'password' ? (
        <div>
          <label htmlFor="yp-password" className="block text-xs font-semibold mb-1">
            Password
          </label>
          <input
            id="yp-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
        </div>
      ) : (
        <div>
          <label htmlFor="yp-pin" className="block text-xs font-semibold mb-1">
            Staff PIN
          </label>
          <input
            id="yp-pin"
            type="password"
            inputMode="numeric"
            required
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
        </div>
      )}
      {error ? <p className="text-xs text-rose-600">{error}</p> : null}
      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-lg bg-foreground px-4 py-2.5 text-sm font-bold text-background disabled:opacity-50"
      >
        {submitting ? 'Signing in...' : 'Sign In'}
      </button>
    </form>
  );
}
