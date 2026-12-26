'use client';

import { useState } from 'react';
import { Clock, Flame, Lock, QrCode, ShieldCheck } from 'lucide-react';

type TabKey = 'encrypt' | 'expire' | 'burn' | 'qr';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'encrypt', label: 'Encrypt' },
  { key: 'expire', label: 'Expire' },
  { key: 'burn', label: 'Burn' },
  { key: 'qr', label: 'QR' },
];

export function VaultPreview() {
  const [active, setActive] = useState<TabKey>('encrypt');

  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-border bg-secondary/40 p-4 sm:p-6">
      <div className="flex items-center justify-center gap-1.5 sm:gap-2 pb-5">
        {TABS.map((t) => {
          const isActive = active === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActive(t.key)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-foreground text-background'
                  : 'text-muted-foreground hover:text-foreground hover:bg-background/60'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-border bg-card p-5 sm:p-6 text-left min-h-[210px] flex flex-col justify-between">
        {active === 'encrypt' && (
          <>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold">Passport and 2FA Backup</h3>
                <p className="text-sm text-muted-foreground">Locked inside your browser before saving</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-500/10 px-2.5 py-1 text-xs font-medium text-teal-700 dark:text-teal-400 shrink-0">
                <Lock className="h-3 w-3" />
                AES-256
              </span>
            </div>
            <div className="mt-5 rounded-lg bg-secondary/60 p-3.5 text-xs font-code text-muted-foreground break-all">
              {`{"v":1,"alg":"AES-256-GCM","kdf":"PBKDF2-SHA256","iter":210000,"ct":"9fQ2xL...k8P1"}`}
            </div>
            <p className="mt-3 text-xs text-muted-foreground inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
              Your passphrase never leaves your device.
            </p>
          </>
        )}

        {active === 'expire' && (
          <>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold">Warranty Receipt Share</h3>
                <p className="text-sm text-muted-foreground">Automatic cutoff with zero manual cleanup</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-500/10 px-2.5 py-1 text-xs font-medium text-teal-700 dark:text-teal-400 shrink-0">
                <Clock className="h-3 w-3" />
                24h left
              </span>
            </div>
            <div className="mt-5 space-y-2.5 text-sm">
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <span className="text-muted-foreground">Link expiry</span>
                <span className="font-medium">24 hours after creation</span>
              </div>
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <span className="text-muted-foreground">Passcode gate</span>
                <span className="font-medium">Required (PBKDF2 hashed)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">After expiry</span>
                <span className="font-medium">Shows link expired screen</span>
              </div>
            </div>
          </>
        )}

        {active === 'burn' && (
          <>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold">Wi-Fi and Office Codes</h3>
                <p className="text-sm text-muted-foreground">Opens once, then locks itself permanently</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-700 dark:text-amber-300 shrink-0">
                <Flame className="h-3 w-3" />
                1 view
              </span>
            </div>
            <div className="mt-5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-sm text-amber-900 dark:text-amber-200">
              View 1 of 1 opened. Any future visit sees &ldquo;View limit reached&rdquo; and cannot read the content.
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Safer than pasting sensitive details into WhatsApp or email threads.
            </p>
          </>
        )}

        {active === 'qr' && (
          <>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold">Printable Document QR</h3>
                <p className="text-sm text-muted-foreground">Hand over access in person in two seconds</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-500/10 px-2.5 py-1 text-xs font-medium text-teal-700 dark:text-teal-400 shrink-0">
                <QrCode className="h-3 w-3" />
                PNG / SVG
              </span>
            </div>
            <div className="mt-5 flex items-center gap-4">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-border bg-white text-[#0F172A]">
                <QrCode className="h-14 w-14" />
              </div>
              <div className="space-y-1 text-sm">
                <p className="font-medium">memo-dams.vercel.app/share/note/...</p>
                <p className="text-muted-foreground text-xs">
                  Download crisp PNG or SVG codes for receipts, property files, or emergency cards. Revoke anytime in one click.
                </p>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
