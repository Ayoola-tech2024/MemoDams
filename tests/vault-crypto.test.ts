import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  calculatePasswordEntropy,
  decryptText,
  encryptText,
  formatFileSize,
  generateSecurePassword,
  hashSecret,
  parseEncryptedPayload,
  serializeEncryptedPayload,
  verifySecret,
} from '../src/lib/vault-crypto.ts';

test('AES-256-GCM encrypt/decrypt round-trip succeeds', async () => {
  const secret = 'Passport #A12345678 / Recovery: 9281-4402';
  const payload = await encryptText(secret, 'strong-passphrase-123');
  assert.equal(payload.alg, 'AES-256-GCM');
  assert.equal(payload.kdf, 'PBKDF2-SHA256');
  const serialized = serializeEncryptedPayload(payload);
  const parsed = parseEncryptedPayload(serialized);
  assert.ok(parsed);
  const plain = await decryptText(parsed, 'strong-passphrase-123');
  assert.equal(plain, secret);
});

test('wrong passphrase rejects decryption', async () => {
  const payload = await encryptText('top secret', 'correct-horse');
  await assert.rejects(() => decryptText(payload, 'wrong-horse'), /Wrong passphrase/);
});

test('tampered ciphertext rejects decryption', async () => {
  const payload = await encryptText('integrity check', 'pass-1234');
  const raw = Buffer.from(payload.ct, 'base64');
  raw[0] = raw[0] ^ 0xff;
  payload.ct = raw.toString('base64');
  await assert.rejects(() => decryptText(payload, 'pass-1234'), /tampered/);
});

test('PBKDF2 secret hashing verifies correctly and rejects wrong values', async () => {
  const hash = await hashSecret('2468');
  assert.ok(hash.startsWith('pbkdf2$'));
  assert.equal(await verifySecret('2468', hash), true);
  assert.equal(await verifySecret('1357', hash), false);
});

test('password generator and entropy meter produce strong passwords', () => {
  const pw = generateSecurePassword(24);
  assert.equal(pw.length, 24);
  const e = calculatePasswordEntropy(pw);
  assert.ok(e.score >= 3);
  assert.equal(formatFileSize(1536), '1.5 KB');
});

test('zero em dashes in MemoDams marketing & discoverability files', () => {
  const root = process.cwd();
  for (const rel of ['src/app/page.tsx', 'src/app/layout.tsx', 'public/llms.txt', 'public/llms-full.txt']) {
    const content = fs.readFileSync(path.join(root, rel), 'utf8');
    assert.equal(content.includes('\u2014'), false, `Found em dash in ${rel}`);
  }
});
