import Link from 'next/link';
import { Flame, KeyRound, Lock, QrCode, ShieldCheck, Timer } from 'lucide-react';
import { Logo } from '@/components/logo';
import { ThemeToggle } from '@/components/theme-toggle';
import { VaultPreview } from '@/components/vault-preview';
import { PricingSection } from '@/components/pricing-section';
import { Button } from '@/components/ui/button';

const FAQS = [
  {
    q: 'What is MemoDams?',
    a: 'MemoDams is a private encrypted vault for sensitive notes, ID records, warranties, receipts, and files. It also lets you share specific notes through expiring, passcode-locked, or burn-after-read links with QR codes.',
  },
  {
    q: 'Can MemoDams read my encrypted notes?',
    a: 'No. Encrypted notes use AES-256-GCM inside your browser with PBKDF2-SHA256 (210,000 iterations) before leaving your device. Keep your passphrase safe, because MemoDams cannot recover lost passphrases.',
  },
  {
    q: 'How do burn-after-read links work?',
    a: 'When sharing a note, set the view limit to 1 view. After the recipient opens it once, MemoDams locks the link so future visits see a "View limit reached" screen.',
  },
  {
    q: 'How is MemoDams different from Google Drive or Notion?',
    a: 'Drive and Notion are built for broad team collaboration and permanent links. MemoDams is built for personal safekeeping and controlled sharing: client-side encryption, passcodes, expiry timers, burn-after-read limits, and printable QR codes in one calm app.',
  },
  {
    q: 'How much does MemoDams cost?',
    a: 'Starter is free ($0 / ₦0) with 500 MB storage and unlimited notes. Vault Pro is $4 / ₦4,000 per month with 25 GB storage and advanced sharing controls. Family Vault is $9 / ₦9,000 per month for up to 5 members.',
  },
];

const softwareJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'MemoDams',
  applicationCategory: 'ProductivityApplication',
  operatingSystem: 'Web',
  url: 'https://memodams.damisile.name.ng',
  description:
    'Private encrypted vault for sensitive notes, IDs, receipts, and files with expiring, passcode-protected, burn-after-read QR share links.',
  offers: [
    { '@type': 'Offer', name: 'Starter', price: '0', priceCurrency: 'USD' },
    { '@type': 'Offer', name: 'Vault Pro', price: '4', priceCurrency: 'USD' },
    { '@type': 'Offer', name: 'Family Vault', price: '9', priceCurrency: 'USD' },
  ],
};

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map((item) => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: { '@type': 'Answer', text: item.a },
  })),
};

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav className="hidden md:flex items-center gap-7 text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">Features</a>
            <a href="#compare" className="hover:text-foreground transition-colors">Compare</a>
            <a href="#pricing" className="hover:text-foreground transition-colors">Pricing</a>
            <a href="#faq" className="hover:text-foreground transition-colors">FAQ</a>
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild size="sm" className="rounded-full px-4">
              <Link href="/signup">Start free</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-4xl px-4 pt-16 pb-14 sm:pt-24 sm:pb-20 text-center">
          <h1 className="font-display text-4xl sm:text-6xl font-semibold tracking-tight leading-[1.08] text-balance">
            Keep private things private. Share only what you choose.
          </h1>
          <p className="mt-6 text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Store sensitive notes, IDs, receipts, and recovery codes in a browser-encrypted vault. Share any note with a passcode, expiry timer, burn-after-read limit, and QR code.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button asChild size="lg" className="rounded-full px-7 w-full sm:w-auto">
              <Link href="/signup">Create free vault</Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="rounded-full px-7 w-full sm:w-auto">
              <a href="#features">See how it works</a>
            </Button>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Free forever on Starter. No card required.
          </p>

          <div className="mt-12 sm:mt-16">
            <VaultPreview />
          </div>
        </section>

        <section id="features" className="mx-auto max-w-5xl px-4 py-16 sm:py-24 border-t border-border/60">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
              Built for records you cannot afford to lose or leak.
            </h2>
            <p className="mt-3 text-muted-foreground">
              Stop leaving passports, warranties, Wi-Fi codes, and 2FA backups scattered inside chat threads.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Lock,
                title: 'Browser-side AES-256-GCM',
                desc: 'Encrypt notes locally with PBKDF2-SHA256 before they save to the cloud. Only someone with your passphrase can decrypt them.',
              },
              {
                icon: Timer,
                title: 'Expiring share links',
                desc: 'Set links to expire automatically after 1 hour, 24 hours, 7 days, or 30 days. Revoke access in one click at any time.',
              },
              {
                icon: Flame,
                title: 'Burn after read',
                desc: 'Limit sensitive links to 1 view so codes and private notes lock themselves right after being opened.',
              },
              {
                icon: QrCode,
                title: 'Printable QR codes',
                desc: 'Generate clean PNG and SVG QR codes for any shared note so you can pass over access in person quickly.',
              },
              {
                icon: KeyRound,
                title: 'Password and PIN toolkit',
                desc: 'Generate strong random passwords, check password strength locally, and export an encrypted backup whenever you want.',
              },
              {
                icon: ShieldCheck,
                title: 'Ready-made vault templates',
                desc: 'Start fast with templates for passports, receipts and warranties, emergency contact sheets, and 2FA recovery codes.',
              },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="rounded-2xl border border-border bg-card p-6 space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-lg font-semibold">{title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="compare" className="mx-auto max-w-5xl px-4 py-16 sm:py-24 border-t border-border/60">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
              MemoDams vs everyday cloud apps
            </h2>
            <p className="mt-3 text-muted-foreground">
              Drive and Notion are great for public collaboration. MemoDams is built for private storage and safe handoffs.
            </p>
          </div>

          <div className="mt-10 overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="w-full min-w-[540px] text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  <th className="p-4 font-medium text-muted-foreground">Feature</th>
                  <th className="p-4 font-semibold text-primary">MemoDams</th>
                  <th className="p-4 font-medium text-muted-foreground">Google Drive</th>
                  <th className="p-4 font-medium text-muted-foreground">Apple Notes</th>
                  <th className="p-4 font-medium text-muted-foreground">Notion</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                <tr>
                  <td className="p-4 font-medium">Browser AES-256-GCM encryption</td>
                  <td className="p-4 text-primary font-medium">Yes</td>
                  <td className="p-4 text-muted-foreground">No</td>
                  <td className="p-4 text-muted-foreground">Device lock only</td>
                  <td className="p-4 text-muted-foreground">No</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium">Burn-after-read share links</td>
                  <td className="p-4 text-primary font-medium">Yes</td>
                  <td className="p-4 text-muted-foreground">No</td>
                  <td className="p-4 text-muted-foreground">No</td>
                  <td className="p-4 text-muted-foreground">No</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium">Passcode + expiry timers</td>
                  <td className="p-4 text-primary font-medium">Yes</td>
                  <td className="p-4 text-muted-foreground">Paid Workspace</td>
                  <td className="p-4 text-muted-foreground">No</td>
                  <td className="p-4 text-muted-foreground">Limited</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium">Downloadable QR share codes</td>
                  <td className="p-4 text-primary font-medium">Yes (PNG/SVG)</td>
                  <td className="p-4 text-muted-foreground">No</td>
                  <td className="p-4 text-muted-foreground">No</td>
                  <td className="p-4 text-muted-foreground">No</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium">Works in USD and Naira</td>
                  <td className="p-4 text-primary font-medium">Yes</td>
                  <td className="p-4 text-muted-foreground">USD only</td>
                  <td className="p-4 text-muted-foreground">Apple ecosystem</td>
                  <td className="p-4 text-muted-foreground">USD only</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <PricingSection />

        <section id="faq" className="mx-auto max-w-3xl px-4 py-16 sm:py-24 border-t border-border/60">
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-center">
            Frequently asked questions
          </h2>
          <div className="mt-10 divide-y divide-border rounded-2xl border border-border bg-card">
            {FAQS.map((item) => (
              <div key={item.q} className="p-6 space-y-2">
                <h3 className="font-display text-lg font-semibold">{item.q}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-4 pb-20 sm:pb-24">
          <div className="rounded-2xl border border-border bg-secondary/50 p-8 sm:p-12 text-center space-y-4">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
              Move your important records out of chat apps.
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Create your free MemoDams vault in under a minute and test encrypted notes and expiring QR links today.
            </p>
            <div className="pt-2">
              <Button asChild size="lg" className="rounded-full px-8">
                <Link href="/signup">Start free</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/60 py-10 px-4">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <Logo />
          <div className="flex flex-wrap items-center justify-center gap-6">
            <Link href="/login" className="hover:text-foreground">Sign in</Link>
            <Link href="/signup" className="hover:text-foreground">Sign up</Link>
            <Link href="/llms.txt" className="hover:text-foreground">llms.txt</Link>
            <a href="https://github.com/Ayoola-tech2024/MemoDams" className="hover:text-foreground">GitHub</a>
          </div>
          <p className="text-xs">&copy; 2026 MemoDams. Built by Ayoola Damisile.</p>
        </div>
      </footer>
    </div>
  );
}
