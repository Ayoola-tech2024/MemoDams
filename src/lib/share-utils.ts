import { randomBytes } from 'node:crypto';

export type ExpiryOption = '1h' | '24h' | '7d' | '30d' | 'never';

export function generateShareToken(): string {
  return randomBytes(12).toString('base64url');
}

export function computeExpiryDate(expiresIn: ExpiryOption): Date | null {
  const now = Date.now();
  const hoursMap: Record<Exclude<ExpiryOption, 'never'>, number> = {
    '1h': 1,
    '24h': 24,
    '7d': 24 * 7,
    '30d': 24 * 30,
  };
  if (expiresIn === 'never') return null;
  return new Date(now + hoursMap[expiresIn] * 3600 * 1000);
}

export function sanitizeFileName(name: string): string {
  const base = name.split(/[/\\]/).pop() || 'file';
  return base.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'file';
}
