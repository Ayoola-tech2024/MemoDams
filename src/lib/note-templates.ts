export interface NoteTemplate {
  id: string;
  label: string;
  summary: string;
  recommendedEncrypted: boolean;
  title: string;
  content: string;
}

export const NOTE_TEMPLATES: NoteTemplate[] = [
  {
    id: 'blank',
    label: 'Blank Note',
    summary: 'Start from a clean Markdown page.',
    recommendedEncrypted: false,
    title: '',
    content: '',
  },
  {
    id: 'id-record',
    label: 'ID / Passport Record',
    summary: 'Store document numbers, expiry dates, and renewal reminders.',
    recommendedEncrypted: true,
    title: 'Passport / ID Record',
    content: `## Document Details
- **Type:** Passport / National ID / Driver's License
- **Document Number:** 
- **Issued Date:** 
- **Expiry Date:** 
- **Issuing Office:** 

## Notes
- Renewal reminder date: 
- Emergency replacement contact: 
`,
  },
  {
    id: 'receipt-warranty',
    label: 'Receipt & Warranty',
    summary: 'Keep proof of purchase, serial numbers, and return deadlines.',
    recommendedEncrypted: false,
    title: 'Warranty & Receipt',
    content: `## Purchase Summary
- **Item:** 
- **Vendor / Store:** 
- **Purchase Date:** 
- **Amount Paid:** 
- **Serial Number:** 

## Coverage
- **Warranty Ends:** 
- **Return Window Ends:** 
- **Support Email / Phone:** 
`,
  },
  {
    id: 'emergency-contacts',
    label: 'Emergency Sheet',
    summary: 'Trusted contacts, medical notes, and key numbers in one place.',
    recommendedEncrypted: true,
    title: 'Emergency Contacts & Info',
    content: `## Primary Contacts
- **Family Member 1:** Name / Phone
- **Family Member 2:** Name / Phone
- **Doctor / Clinic:** Name / Phone

## Important Notes
- **Blood Type:** 
- **Allergies:** 
- **Insurance Policy #:** 
`,
  },
  {
    id: 'recovery-codes',
    label: 'Recovery Codes',
    summary: 'Save 2FA backup codes safely inside an encrypted note.',
    recommendedEncrypted: true,
    title: '2FA Recovery Codes',
    content: `## Service
- **Account / App:** 
- **Login Email:** 
- **Saved On:** 

## Backup Codes
\`\`\`
CODE-1
CODE-2
CODE-3
\`\`\`
`,
  },
];
