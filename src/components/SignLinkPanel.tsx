'use client';

import { useState } from 'react';
import { Copy, Link2, RotateCcw, ShieldOff } from 'lucide-react';

interface SignLinkPanelProps {
  checkInId: string;
  initialUrl?: string | null;
}

export function SignLinkPanel({ checkInId, initialUrl = null }: SignLinkPanelProps) {
  const [linkUrl, setLinkUrl] = useState<string | null>(initialUrl);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function issueLink() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/checkins/${encodeURIComponent(checkInId)}/link`, {
        method: 'POST',
      });
      const data = (await res.json().catch(() => ({}))) as {
        url?: string;
        expiresAt?: string;
        error?: string;
      };
      if (!res.ok || !data.url) {
        setError(data.error || 'Could not issue sign-off link.');
        return;
      }
      const absolute =
        typeof window !== 'undefined' ? `${window.location.origin}${data.url}` : data.url;
      setLinkUrl(absolute);
      setExpiresAt(data.expiresAt ?? null);
    } catch {
      setError('Network error issuing link.');
    } finally {
      setBusy(false);
    }
  }

  async function revokeLink() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/checkins/${encodeURIComponent(checkInId)}/link`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        setError('Could not revoke link.');
        return;
      }
      setLinkUrl(null);
      setExpiresAt(null);
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    if (!linkUrl) return;
    await navigator.clipboard.writeText(linkUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="rounded-xl border p-4 space-y-3 bg-surface">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
          <Link2 className="w-3.5 h-3.5" />
          Customer Sign-Off Link
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void issueLink()}
            className="rounded-lg border px-2.5 py-1 text-xs font-semibold hover:bg-accent inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" />
            {linkUrl ? 'Reissue' : 'Issue Link'}
          </button>
          {linkUrl ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void revokeLink()}
              className="rounded-lg border px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 inline-flex items-center gap-1"
            >
              <ShieldOff className="w-3 h-3" />
              Revoke
            </button>
          ) : null}
        </div>
      </div>

      {linkUrl ? (
        <div className="flex items-center gap-2">
          <input
            type="text"
            readOnly
            value={linkUrl}
            className="flex-1 rounded-lg border px-2.5 py-1.5 text-xs font-mono bg-background"
          />
          <button
            type="button"
            onClick={() => void copyLink()}
            className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1"
          >
            <Copy className="w-3.5 h-3.5" />
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          No active link issued yet. Issue a single-use expiring link to share with the customer.
        </p>
      )}
      {expiresAt ? (
        <p className="text-[11px] text-muted-foreground">
          Expires: {new Date(expiresAt).toLocaleString()}
        </p>
      ) : null}
      {error ? <p className="text-xs text-rose-600">{error}</p> : null}
    </div>
  );
}
