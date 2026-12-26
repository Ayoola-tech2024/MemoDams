'use client';

import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Flame, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { decryptText, parseEncryptedPayload } from '@/lib/vault-crypto';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface SharedNoteViewerProps {
  sharedId: string;
  initialContent?: string;
  requiresPasscode: boolean;
  isEncrypted: boolean;
  burnedAfterThisView?: boolean;
}

export function SharedNoteViewer({
  sharedId,
  initialContent,
  requiresPasscode,
  isEncrypted,
  burnedAfterThisView = false,
}: SharedNoteViewerProps) {
  const [content, setContent] = useState<string | null>(requiresPasscode ? null : (initialContent ?? ''));
  const [passcode, setPasscode] = useState('');
  const [decryptKey, setDecryptKey] = useState('');
  const [decrypted, setDecrypted] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [burned, setBurned] = useState(burnedAfterThisView);

  async function handleUnlockPasscode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/share/${encodeURIComponent(sharedId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || typeof data.content !== 'string') {
        setError(data.error || 'Could not unlock this link.');
      } else {
        setContent(data.content);
        if (data.burned) setBurned(true);
      }
    } catch {
      setError('Something went wrong while unlocking.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDecrypt(e: React.FormEvent) {
    e.preventDefault();
    if (!content) return;
    setError(null);
    setLoading(true);
    try {
      const parsed = parseEncryptedPayload(content);
      if (!parsed) {
        setError('This note does not contain a valid encrypted payload.');
        return;
      }
      const plain = await decryptText(parsed, decryptKey);
      setDecrypted(plain);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Incorrect encryption passphrase.');
    } finally {
      setLoading(false);
    }
  }

  if (content === null) {
    return (
      <form
        onSubmit={handleUnlockPasscode}
        className="rounded-xl border border-border bg-muted/40 p-6 sm:p-8 max-w-md mx-auto text-center space-y-4"
      >
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-teal-500/10 text-teal-600 dark:text-teal-400">
          <Lock className="h-5 w-5" />
        </div>
        <div className="space-y-1">
          <h2 className="font-display text-xl font-semibold">Passcode required</h2>
          <p className="text-sm text-muted-foreground">
            The owner locked this shared note. Enter the passcode to view it.
          </p>
        </div>
        <Input
          type="password"
          placeholder="Enter passcode"
          value={passcode}
          onChange={(e) => setPasscode(e.target.value)}
          required
          autoFocus
        />
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? 'Unlocking...' : 'Unlock note'}
        </Button>
      </form>
    );
  }

  if (isEncrypted && decrypted === null) {
    return (
      <form
        onSubmit={handleDecrypt}
        className="rounded-xl border border-border bg-muted/40 p-6 sm:p-8 max-w-md mx-auto text-center space-y-4"
      >
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-teal-500/10 text-teal-600 dark:text-teal-400">
          <KeyRound className="h-5 w-5" />
        </div>
        <div className="space-y-1">
          <h2 className="font-display text-xl font-semibold">End-to-end encrypted</h2>
          <p className="text-sm text-muted-foreground">
            This note is encrypted with AES-256-GCM in the browser. Enter the decryption passphrase to read it. The passphrase is never sent to our servers.
          </p>
        </div>
        <Input
          type="password"
          placeholder="Enter decryption passphrase"
          value={decryptKey}
          onChange={(e) => setDecryptKey(e.target.value)}
          required
          autoFocus
        />
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? 'Decrypting...' : 'Decrypt in browser'}
        </Button>
      </form>
    );
  }

  const finalBody = isEncrypted ? decrypted || '' : content;

  return (
    <div className="space-y-4">
      {burned && (
        <div className="flex items-center gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
          <Flame className="h-4 w-4 shrink-0" />
          <span>This link has reached its view limit. It will not open again after you leave this page.</span>
        </div>
      )}
      {isEncrypted && (
        <div className="flex items-center gap-2 text-xs text-teal-700 dark:text-teal-400">
          <ShieldCheck className="h-4 w-4" />
          <span>Decrypted locally in your browser (AES-256-GCM).</span>
        </div>
      )}
      <article className="prose dark:prose-invert lg:prose-lg max-w-none break-words">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{finalBody}</ReactMarkdown>
      </article>
    </div>
  );
}
