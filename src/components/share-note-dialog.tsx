'use client';

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import QRCode from 'qrcode';
import { Check, Copy, Download, Flame, Lock, QrCode, Share2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

export type ExpiryOption = '1h' | '24h' | '7d' | '30d' | 'never';

interface ShareNoteDialogProps {
  noteId: string;
  existingSharedId?: string | null;
  onChanged?: () => void;
}

export function ShareNoteDialog({ noteId, existingSharedId, onChanged }: ShareNoteDialogProps) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [expiresIn, setExpiresIn] = useState<ExpiryOption>('7d');
  const [maxViews, setMaxViews] = useState<number>(0);
  const [passcode, setPasscode] = useState('');
  const [shareUrl, setShareUrl] = useState<string>(
    existingSharedId && typeof window !== 'undefined'
      ? `${window.location.origin}/share/note/${existingSharedId}`
      : ''
  );
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (existingSharedId && typeof window !== 'undefined') {
      setShareUrl(`${window.location.origin}/share/note/${existingSharedId}`);
    } else if (!existingSharedId) {
      setShareUrl('');
    }
  }, [existingSharedId]);

  useEffect(() => {
    if (!shareUrl) {
      setQrDataUrl('');
      return;
    }
    QRCode.toDataURL(shareUrl, { width: 280, margin: 2, color: { dark: '#0F172A', light: '#FFFFFF' } })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [shareUrl]);

  async function handleCreate() {
    setBusy(true);
    try {
      const res = await fetch('/api/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          noteId,
          expiresIn,
          maxViews,
          passcode: passcode.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.url) {
        setShareUrl(data.url);
        setExpiresAt(data.expiresAt || null);
        toast({ title: 'Share link ready', description: 'Copy the link or download the QR code.' });
        onChanged?.();
      } else {
        toast({ variant: 'destructive', title: 'Could not share', description: data.error || 'Please try again.' });
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleRevoke() {
    setBusy(true);
    try {
      const res = await fetch(`/api/share?noteId=${encodeURIComponent(noteId)}`, { method: 'DELETE' });
      if (res.ok) {
        setShareUrl('');
        setQrDataUrl('');
        setPasscode('');
        setExpiresAt(null);
        toast({ title: 'Link revoked', description: 'This note is private again.' });
        onChanged?.();
      } else {
        toast({ variant: 'destructive', title: 'Revoke failed' });
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleCopy() {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function downloadSvg() {
    if (!shareUrl) return;
    const svg = await QRCode.toString(shareUrl, { type: 'svg', margin: 2 });
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `memodams-note-${noteId.slice(0, 8)}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Share2 className="h-4 w-4" />
          Share / QR
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display flex items-center gap-2">
            <QrCode className="h-4 w-4 text-primary" />
            Secure share link and QR
          </DialogTitle>
          <DialogDescription>
            Control expiry, view limit, and an optional passcode before sharing.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="share-expiry">Expires after</Label>
              <select
                id="share-expiry"
                value={expiresIn}
                onChange={(e) => setExpiresIn(e.target.value as ExpiryOption)}
                className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="1h">1 hour</option>
                <option value="24h">24 hours</option>
                <option value="7d">7 days</option>
                <option value="30d">30 days</option>
                <option value="never">Never</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="share-views">View limit</Label>
              <select
                id="share-views"
                value={maxViews}
                onChange={(e) => setMaxViews(Number(e.target.value))}
                className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value={0}>Unlimited</option>
                <option value={1}>1 view (burn after read)</option>
                <option value={5}>5 views</option>
                <option value={25}>25 views</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="share-pass" className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-muted-foreground" />
              Optional passcode (4+ chars)
            </Label>
            <Input
              id="share-pass"
              type="password"
              placeholder="Leave blank for open link"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
            />
          </div>

          {maxViews === 1 && (
            <p className="flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-300">
              <Flame className="h-3.5 w-3.5" />
              Burn-after-read enabled: this link locks permanently after the first view.
            </p>
          )}

          <div className="flex gap-2">
            <Button onClick={handleCreate} disabled={busy} className="flex-1">
              {busy ? 'Saving...' : shareUrl ? 'Update link rules' : 'Create secure link'}
            </Button>
            {shareUrl && (
              <Button variant="outline" size="icon" onClick={handleRevoke} disabled={busy} aria-label="Revoke share link">
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            )}
          </div>

          {shareUrl && (
            <div className="rounded-xl border border-border bg-secondary/40 p-4 space-y-3">
              <div className="flex gap-2">
                <Input readOnly value={shareUrl} className="text-xs" />
                <Button variant="outline" size="icon" onClick={handleCopy} aria-label="Copy share link">
                  {copied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
              {expiresAt && (
                <p className="text-xs text-muted-foreground">
                  Expires {format(new Date(expiresAt), 'PPp')}
                </p>
              )}
              {qrDataUrl && (
                <div className="flex items-center gap-4">
                  <img
                    src={qrDataUrl}
                    alt="Share QR code"
                    className="h-24 w-24 rounded-lg bg-white p-1 border border-border"
                  />
                  <div className="space-y-2">
                    <a
                      href={qrDataUrl}
                      download={`memodams-note-${noteId.slice(0, 8)}.png`}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download PNG
                    </a>
                    <br />
                    <button
                      type="button"
                      onClick={downloadSvg}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download SVG
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
