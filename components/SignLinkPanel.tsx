'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Link2 } from 'lucide-react';
import { formatDateTime } from '@/lib/utils';

export function SignLinkPanel({
  url,
  expiresAt,
  timeZone,
}: {
  url: string;
  expiresAt: string;
  timeZone?: string;
}) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(url, { width: 220, margin: 1 }).then((dataUrl) => {
      if (!cancelled) setQrDataUrl(dataUrl);
    });
    return () => {
      cancelled = true;
    };
  }, [url]);

  const copy = async () => {
    await navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
          <Link2 className="size-3.5 text-amber-600" />
          Customer sign-off link
        </span>
        <span className="text-[11px] font-mono text-slate-500">
          expires {formatDateTime(expiresAt, timeZone)}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4">
        {qrDataUrl && (
          // The QR is generated in the browser; it is not a tracked image.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={qrDataUrl}
            alt="QR code for the customer sign-off link"
            className="size-40 rounded-xl bg-white p-2 border border-slate-200 dark:border-slate-700"
          />
        )}

        <div className="flex-1 w-full space-y-2">
          <input
            type="text"
            readOnly
            value={url}
            className="w-full text-xs font-mono px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
          />
          <button
            type="button"
            onClick={copy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
            {copied ? 'Link copied' : 'Copy link'}
          </button>
        </div>
      </div>

      <p className="text-[11px] text-slate-500 leading-relaxed">
        One link, one decision. It opens only this return, and it stops working the moment the
        customer signs or disputes.
      </p>
    </div>
  );
}
