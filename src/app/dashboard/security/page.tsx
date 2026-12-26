'use client';

import { useEffect, useState } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { Check, Copy, Download, KeyRound, Lock, RefreshCw, ShieldCheck } from 'lucide-react';
import { useFirestore, useUser } from '@/firebase';
import {
  calculatePasswordEntropy,
  decryptText,
  encryptText,
  generateSecurePassword,
  hashSecret,
  parseEncryptedPayload,
  serializeEncryptedPayload,
} from '@/lib/vault-crypto';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';

const PIN_KEY = 'memodams_vault_pin_hash';

export default function SecurityPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  // Password generator state
  const [length, setLength] = useState(20);
  const [useUpper, setUseUpper] = useState(true);
  const [useLower, setUseLower] = useState(true);
  const [useNumbers, setUseNumbers] = useState(true);
  const [useSymbols, setUseSymbols] = useState(true);
  const [password, setPassword] = useState('');
  const [copied, setCopied] = useState(false);

  // AES-256-GCM workbench state
  const [plainInput, setPlainInput] = useState('');
  const [cipherInput, setCipherInput] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [cryptoError, setCryptoError] = useState<string | null>(null);

  // Encrypted backup state
  const [backupPass, setBackupPass] = useState('');
  const [exporting, setExporting] = useState(false);

  // Local PIN lock state
  const [pin, setPin] = useState('');
  const [hasPin, setHasPin] = useState(false);

  useEffect(() => {
    setPassword(generateSecurePassword(20));
    try {
      setHasPin(Boolean(localStorage.getItem(PIN_KEY)));
    } catch {}
  }, []);

  const entropy = calculatePasswordEntropy(password);

  function regen() {
    setPassword(
      generateSecurePassword(length, {
        uppercase: useUpper,
        lowercase: useLower,
        numbers: useNumbers,
        symbols: useSymbols,
      })
    );
    setCopied(false);
  }

  async function copyPassword() {
    await navigator.clipboard.writeText(password);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function handleEncrypt() {
    setCryptoError(null);
    try {
      const enc = await encryptText(plainInput, passphrase);
      setCipherInput(serializeEncryptedPayload(enc));
      toast({ title: 'Encrypted locally', description: 'AES-256-GCM payload generated in your browser.' });
    } catch (err: unknown) {
      setCryptoError(err instanceof Error ? err.message : 'Encryption failed.');
    }
  }

  async function handleDecrypt() {
    setCryptoError(null);
    try {
      const parsed = parseEncryptedPayload(cipherInput);
      if (!parsed) throw new Error('Invalid encrypted JSON payload.');
      const pt = await decryptText(parsed, passphrase);
      setPlainInput(pt);
      toast({ title: 'Decrypted locally', description: 'Text unlocked inside your browser.' });
    } catch (err: unknown) {
      setCryptoError(err instanceof Error ? err.message : 'Decryption failed.');
    }
  }

  async function handleExportBackup() {
    if (!user || !firestore) {
      toast({ variant: 'destructive', title: 'Sign in required', description: 'Sign in to export your notes.' });
      return;
    }
    if (backupPass.length < 6) {
      toast({ variant: 'destructive', title: 'Short passphrase', description: 'Use at least 6 characters for your backup.' });
      return;
    }
    setExporting(true);
    try {
      const snap = await getDocs(collection(firestore, 'users', user.uid, 'notes'));
      const notes = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const rawJson = JSON.stringify({ exportedAt: new Date().toISOString(), count: notes.length, notes });
      const encrypted = await encryptText(rawJson, backupPass);
      const blob = new Blob([JSON.stringify(encrypted, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `memodams-backup-${new Date().toISOString().slice(0, 10)}.memodams.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: 'Backup exported', description: `${notes.length} notes saved in an encrypted JSON file.` });
    } catch (err: unknown) {
      toast({
        variant: 'destructive',
        title: 'Export failed',
        description: err instanceof Error ? err.message : 'Could not export backup.',
      });
    } finally {
      setExporting(false);
    }
  }

  async function handleSavePin() {
    if (!/^\d{4,8}$/.test(pin)) {
      toast({ variant: 'destructive', title: 'Invalid PIN', description: 'Use 4 to 8 digits.' });
      return;
    }
    const hashed = await hashSecret(pin);
    localStorage.setItem(PIN_KEY, hashed);
    setHasPin(true);
    setPin('');
    toast({ title: 'Vault PIN saved', description: 'Stored locally as a salted PBKDF2 hash.' });
  }

  function handleClearPin() {
    localStorage.removeItem(PIN_KEY);
    setHasPin(false);
    toast({ title: 'Vault PIN removed' });
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">Security and Vault Tools</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Everything on this page runs locally in your browser. Passphrases and plaintexts are never sent to the server.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-display text-lg">
              <KeyRound className="h-4 w-4 text-primary" />
              Password generator
            </CardTitle>
            <CardDescription>Create strong random passwords using Web Crypto.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2">
              <Input readOnly value={password} className="font-code text-xs" />
              <Button variant="outline" size="icon" onClick={copyPassword} aria-label="Copy password">
                {copied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />}
              </Button>
              <Button variant="outline" size="icon" onClick={regen} aria-label="Generate new password">
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Length: {length}</span>
              <span className="font-medium text-primary">
                {entropy.label} ({entropy.bits} bits)
              </span>
            </div>
            <input
              type="range"
              min={8}
              max={48}
              value={length}
              onChange={(e) => {
                const next = Number(e.target.value);
                setLength(next);
                setPassword(
                  generateSecurePassword(next, {
                    uppercase: useUpper,
                    lowercase: useLower,
                    numbers: useNumbers,
                    symbols: useSymbols,
                  })
                );
              }}
              className="w-full accent-teal-600"
            />
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { label: 'Uppercase (A-Z)', val: useUpper, set: setUseUpper },
                { label: 'Lowercase (a-z)', val: useLower, set: setUseLower },
                { label: 'Numbers (0-9)', val: useNumbers, set: setUseNumbers },
                { label: 'Symbols (!@#$)', val: useSymbols, set: setUseSymbols },
              ].map((opt) => (
                <label key={opt.label} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={opt.val}
                    onChange={(e) => opt.set(e.target.checked)}
                    className="accent-teal-600"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-display text-lg">
              <Lock className="h-4 w-4 text-primary" />
              Device vault PIN
            </CardTitle>
            <CardDescription>
              {hasPin
                ? 'A salted PBKDF2 PIN hash is currently configured on this browser.'
                : 'Set a 4 to 8 digit PIN to protect quick access on this device.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="vault-pin">New PIN (4 to 8 digits)</Label>
              <Input
                id="vault-pin"
                type="password"
                inputMode="numeric"
                maxLength={8}
                placeholder="Enter 4-8 digits"
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              />
            </div>
            <div className="flex gap-2">
              <Button onClick={handleSavePin} className="flex-1">
                {hasPin ? 'Update PIN' : 'Save PIN'}
              </Button>
              {hasPin && (
                <Button variant="outline" onClick={handleClearPin}>
                  Remove
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display text-lg">
            <ShieldCheck className="h-4 w-4 text-primary" />
            AES-256-GCM encrypt and decrypt tool
          </CardTitle>
          <CardDescription>
            Test encrypting or unlocking any text using PBKDF2-SHA256 (210,000 iterations) in your browser.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="wb-pass">Passphrase</Label>
            <Input
              id="wb-pass"
              type="password"
              placeholder="Minimum 4 characters"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
            />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="wb-plain">Plain text</Label>
              <Textarea
                id="wb-plain"
                rows={5}
                placeholder="Paste text to encrypt..."
                value={plainInput}
                onChange={(e) => setPlainInput(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="wb-cipher">Encrypted JSON payload</Label>
              <Textarea
                id="wb-cipher"
                rows={5}
                className="font-code text-xs"
                placeholder='{"v":1,"alg":"AES-256-GCM",...}'
                value={cipherInput}
                onChange={(e) => setCipherInput(e.target.value)}
              />
            </div>
          </div>
          {cryptoError && <p className="text-sm text-destructive">{cryptoError}</p>}
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleEncrypt} disabled={!plainInput || passphrase.length < 4}>
              Encrypt text
            </Button>
            <Button variant="outline" onClick={handleDecrypt} disabled={!cipherInput || passphrase.length < 4}>
              Decrypt payload
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display text-lg">
            <Download className="h-4 w-4 text-primary" />
            Encrypted vault backup
          </CardTitle>
          <CardDescription>
            Download all of your notes inside one AES-256-GCM encrypted file so you always own a copy.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col sm:flex-row gap-3">
          <Input
            type="password"
            placeholder="Backup passphrase (6+ characters)"
            value={backupPass}
            onChange={(e) => setBackupPass(e.target.value)}
            className="flex-1"
          />
          <Button onClick={handleExportBackup} disabled={exporting || backupPass.length < 6}>
            {exporting ? 'Exporting...' : 'Download encrypted backup'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
