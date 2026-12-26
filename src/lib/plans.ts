export type PlanId = 'free' | 'pro' | 'family';

export interface MemoDamsPlan {
  id: PlanId;
  name: string;
  tagline: string;
  priceUsdMonthly: number;
  priceNgnMonthly: number;
  highlighted?: boolean;
  cta: string;
  features: string[];
  limits: {
    storageBytes: number;
    maxShareDays: number | null; // null = never expires allowed
    allowPasscodeShare: boolean;
    allowBurnAfterRead: boolean;
    allowEncryptedNotes: boolean;
    maxSeats: number;
  };
}

export const MEMODAMS_PLANS: MemoDamsPlan[] = [
  {
    id: 'free',
    name: 'Starter',
    tagline: 'For personal notes, quick links, and basic file backup.',
    priceUsdMonthly: 0,
    priceNgnMonthly: 0,
    cta: 'Start free',
    features: [
      'Unlimited Markdown notes and templates',
      '500 MB private cloud storage',
      'Client-side AES-256-GCM encrypted notes',
      'Expiring share links (up to 7 days)',
      'QR code downloads (PNG and SVG)',
      'Built-in password generator and PIN lock',
    ],
    limits: {
      storageBytes: 500 * 1024 * 1024,
      maxShareDays: 7,
      allowPasscodeShare: false,
      allowBurnAfterRead: false,
      allowEncryptedNotes: true,
      maxSeats: 1,
    },
  },
  {
    id: 'pro',
    name: 'Vault Pro',
    tagline: 'For professionals, founders, and freelancers protecting sensitive records.',
    priceUsdMonthly: 4,
    priceNgnMonthly: 4000,
    highlighted: true,
    cta: 'Start with Vault Pro',
    features: [
      'Everything in Starter',
      '25 GB encrypted file and photo storage',
      'Passcode-protected share links',
      'Burn-after-read links (1-view auto-lock)',
      'Custom expiry timers or permanent links',
      'Encrypted JSON vault backup and export',
    ],
    limits: {
      storageBytes: 25 * 1024 * 1024 * 1024,
      maxShareDays: null,
      allowPasscodeShare: true,
      allowBurnAfterRead: true,
      allowEncryptedNotes: true,
      maxSeats: 1,
    },
  },
  {
    id: 'family',
    name: 'Family Vault',
    tagline: 'Shared safekeeping for passports, property papers, warranties, and receipts.',
    priceUsdMonthly: 9,
    priceNgnMonthly: 9000,
    cta: 'Choose Family Vault',
    features: [
      'Everything in Vault Pro',
      '100 GB shared cloud storage',
      'Up to 5 private family member seats',
      'Shared folders for IDs and home documents',
      'Emergency access contact checklist',
      'Priority support',
    ],
    limits: {
      storageBytes: 100 * 1024 * 1024 * 1024,
      maxShareDays: null,
      allowPasscodeShare: true,
      allowBurnAfterRead: true,
      allowEncryptedNotes: true,
      maxSeats: 5,
    },
  },
];
