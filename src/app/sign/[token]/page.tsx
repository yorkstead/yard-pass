'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { SignatureCanvas } from '@/components/SignatureCanvas';
import { formatCents } from '@/lib/domain/money';

interface SignPayload {
  checkIn: {
    id: string;
    status: string;
    returnMeterHours: number;
    returnFuelPercent: number;
    fuelCents: number;
    hourCents: number;
    damageCents: number;
    totalCents: number;
    damageNotes: string;
    snapshotHash: string | null;
  };
  yardName: string;
  disclaimer: string;
  contractNumber: string;
  customerName: string;
  equipmentName: string;
}

export default function CustomerSignPage() {
  const params = useParams<{ token: string }>();
  const token = params?.token || '';
  const [data, setData] = useState<SignPayload | null>(null);
  const [signedBy, setSignedBy] = useState('');
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    fetch(`/api/sign/${encodeURIComponent(token)}`, { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) {
          const body = (await res.json().catch(() => ({}))) as { error?: string };
          setError(body.error || 'This sign-off link is unavailable.');
          return;
        }
        const json = (await res.json()) as SignPayload;
        setData(json);
        setSignedBy(json.customerName);
      })
      .catch(() => setError('Could not load return summary.'));
  }, [token]);

  async function submitDecision(decision: 'signed' | 'disputed') {
    setError(null);
    const res = await fetch(`/api/sign/${encodeURIComponent(token)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision, signedBy, signatureDataUrl }),
    });
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      setError(body.error || 'Could not record decision.');
      return;
    }
    setDone(
      decision === 'signed'
        ? 'Return inspection signed and locked.'
        : 'Dispute recorded and sent to yard counter.'
    );
  }

  if (done) {
    return (
      <main className="max-w-xl mx-auto p-6">
        <div className="rounded-2xl border p-6 bg-card space-y-2">
          <h1 className="text-xl font-bold">Thank You</h1>
          <p className="text-sm text-muted-foreground">{done}</p>
        </div>
      </main>
    );
  }

  if (error && !data) {
    return (
      <main className="max-w-xl mx-auto p-6">
        <div className="rounded-2xl border p-6 bg-card">
          <p className="text-sm text-rose-600">{error}</p>
        </div>
      </main>
    );
  }

  if (!data) {
    return <main className="max-w-xl mx-auto p-6 text-sm">Loading return summary...</main>;
  }

  return (
    <main className="max-w-2xl mx-auto p-6 space-y-6">
      <div className="rounded-2xl border p-6 bg-card space-y-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground">{data.yardName}</p>
          <h1 className="text-2xl font-bold">Equipment Return Sign-Off</h1>
          <p className="text-sm text-muted-foreground">
            {data.equipmentName} • Contract {data.contractNumber}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm rounded-xl border p-4 bg-surface">
          <div>Return Meter: <strong>{data.checkIn.returnMeterHours} hrs</strong></div>
          <div>Return Fuel: <strong>{data.checkIn.returnFuelPercent}%</strong></div>
          <div>Fuel Charge: <strong>{formatCents(data.checkIn.fuelCents)}</strong></div>
          <div>Overtime Charge: <strong>{formatCents(data.checkIn.hourCents)}</strong></div>
          <div>Damage Estimate: <strong>{formatCents(data.checkIn.damageCents)}</strong></div>
          <div>Total Adjustments: <strong>{formatCents(data.checkIn.totalCents)}</strong></div>
        </div>

        <div className="space-y-2">
          <label htmlFor="signer-name" className="block text-xs font-semibold">
            Signer Name
          </label>
          <input
            id="signer-name"
            type="text"
            value={signedBy}
            onChange={(e) => setSignedBy(e.target.value)}
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
        </div>

        <SignatureCanvas onSave={(sig) => setSignatureDataUrl(sig)} />

        {error ? <p className="text-xs text-rose-600">{error}</p> : null}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => void submitDecision('signed')}
            className="flex-1 rounded-lg bg-foreground px-4 py-2.5 text-sm font-bold text-background"
          >
            Approve &amp; Sign Return
          </button>
          <button
            type="button"
            onClick={() => void submitDecision('disputed')}
            className="rounded-lg border px-4 py-2.5 text-sm font-semibold text-rose-600"
          >
            Dispute
          </button>
        </div>

        {data.disclaimer ? (
          <p className="text-[11px] text-muted-foreground border-t pt-3">{data.disclaimer}</p>
        ) : null}
      </div>
    </main>
  );
}
