import type { Metadata } from 'next';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { ThemeProvider } from '@/components/theme-provider';
import { AuthSessionProvider } from '@/lib/auth/use-session';

export const metadata: Metadata = {
  metadataBase: new URL('https://memodams.damisile.name.ng'),
  title: {
    default: 'MemoDams: Private encrypted vault and expiring share links',
    template: '%s | MemoDams',
  },
  description:
    'Store sensitive notes, IDs, receipts, and files inside a PIN-locked encrypted vault. Share only what you choose with passcodes, expiry timers, burn-after-read limits, and QR codes.',
  keywords: [
    'encrypted notes app',
    'private digital vault',
    'expiring share links',
    'burn after read notes',
    'QR code note sharing',
    'AES-256-GCM notes',
    'passport and receipt vault',
    'secure cloud storage Nigeria',
  ],
  authors: [{ name: 'Ayoola Damisile' }],
  creator: 'Ayoola Damisile',
  publisher: 'MemoDams',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
      'max-video-preview': -1,
    },
  },
  verification: {
    google: [
      'uUz-hs6j9TFOcqVFjb4PONuURT4dY68ciLO-yNK6MCw',
      '5T4Jal-W7s4tGNKNAp77MSY2mUENTHcx8h5zeXJUWow',
    ],
  },
  alternates: {
    canonical: 'https://memodams.damisile.name.ng',
  },
  openGraph: {
    title: 'MemoDams: Private encrypted vault and expiring share links',
    description:
      'Keep private notes, IDs, warranties, and files encrypted in your browser. Share with passcodes, expiry timers, and QR codes.',
    type: 'website',
    url: 'https://memodams.damisile.name.ng',
    siteName: 'MemoDams',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        type: 'image/png',
        alt: 'MemoDams: Private encrypted vault and expiring share links',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'MemoDams: Private encrypted vault and expiring share links',
    description:
      'Encrypted notes, IDs, receipts, and files with expiring, passcode-locked, burn-after-read QR share links.',
    images: ['/og-image.png'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@500;600;700&family=Instrument+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased bg-background text-foreground">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <AuthSessionProvider>
            {children}
            <Toaster />
          </AuthSessionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
