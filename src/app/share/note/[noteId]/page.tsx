import type { Metadata } from 'next';
import Link from 'next/link';
import * as admin from 'firebase-admin';
import { format } from 'date-fns';
import { CalendarIcon, Clock, Eye, Lock, ShieldAlert, User } from 'lucide-react';
import { initializeAdmin } from '@/firebase/admin';
import { Logo } from '@/components/logo';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SharedNoteViewer } from '@/components/shared-note-viewer';

interface SharedNoteDoc {
  title?: string;
  content?: string;
  authorName?: string;
  isEncrypted?: boolean;
  hasPasscode?: boolean;
  passcodeHash?: string | null;
  maxViews?: number;
  viewCount?: number;
  createdAt?: { seconds: number; nanoseconds: number; toMillis?: () => number };
  expiresAt?: { seconds: number; nanoseconds: number; toMillis?: () => number } | null;
}

async function fetchSharedNote(noteId: string): Promise<{ status: 'ok' | 'expired' | 'limit' | 'missing'; data?: SharedNoteDoc }> {
  try {
    const adminApp = initializeAdmin();
    const db = adminApp.firestore();
    const ref = db.collection('sharedNotes').doc(noteId);
    const snap = await ref.get();

    if (!snap.exists) return { status: 'missing' };
    const data = (snap.data() || {}) as SharedNoteDoc;

    const expMs = data.expiresAt?.toMillis ? data.expiresAt.toMillis() : data.expiresAt?.seconds ? data.expiresAt.seconds * 1000 : null;
    if (expMs && expMs < Date.now()) {
      return { status: 'expired', data };
    }

    const maxViews = Number(data.maxViews || 0);
    const viewCount = Number(data.viewCount || 0);
    if (maxViews > 0 && viewCount >= maxViews) {
      return { status: 'limit', data };
    }

    // Only increment view count immediately when no passcode gate is set
    if (!data.passcodeHash) {
      await ref.update({ viewCount: admin.firestore.FieldValue.increment(1) });
      data.viewCount = viewCount + 1;
    }

    return { status: 'ok', data };
  } catch (err) {
    console.error('Error loading shared note:', err);
    return { status: 'missing' };
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ noteId: string }>;
}): Promise<Metadata> {
  const { noteId } = await params;
  return {
    title: 'Shared Note',
    description: 'A private note shared securely through MemoDams.',
    robots: { index: false, follow: false },
    openGraph: {
      title: 'Shared note on MemoDams',
      description: 'Open this link to view a securely shared note. Protected links expire automatically.',
      url: `https://memo-dams.vercel.app/share/note/${noteId}`,
      images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'MemoDams' }],
    },
  };
}

export default async function SharedNotePage({
  params,
}: {
  params: Promise<{ noteId: string }>;
}) {
  const { noteId } = await params;
  const result = await fetchSharedNote(noteId);

  if (result.status !== 'ok' || !result.data) {
    const title =
      result.status === 'expired'
        ? 'This share link has expired'
        : result.status === 'limit'
          ? 'View limit reached'
          : 'Share link not found';
    const copy =
      result.status === 'expired'
        ? 'The owner set an expiry timer on this link, and it has passed.'
        : result.status === 'limit'
          ? 'This note was shared with a view limit (such as burn after read) and is no longer available.'
          : 'This link may have been revoked by its owner or mistyped.';

    return (
      <div className="min-h-screen bg-[#FAF9F7] dark:bg-[#0B0D10] flex flex-col">
        <header className="w-full border-b border-border/60 bg-background/80 backdrop-blur">
          <div className="max-w-4xl mx-auto flex h-16 items-center justify-between px-4">
            <Logo />
            <Button asChild size="sm">
              <Link href="/signup">Create your vault</Link>
            </Button>
          </div>
        </header>
        <main className="flex-1 flex items-center justify-center p-6">
          <Card className="max-w-md w-full text-center">
            <CardHeader className="space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <CardTitle className="font-display text-2xl">{title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <p className="text-sm text-muted-foreground">{copy}</p>
              <Button asChild className="w-full">
                <Link href="/">Back to MemoDams</Link>
              </Button>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  const note = result.data;
  const requiresPasscode = Boolean(note.passcodeHash);
  const maxViews = Number(note.maxViews || 0);
  const viewCount = Number(note.viewCount || 0);
  const burnedAfterThisView = !requiresPasscode && maxViews > 0 && viewCount >= maxViews;
  const createdMs = note.createdAt?.seconds ? note.createdAt.seconds * 1000 : Date.now();
  const expMs = note.expiresAt?.toMillis ? note.expiresAt.toMillis() : note.expiresAt?.seconds ? note.expiresAt.seconds * 1000 : null;

  return (
    <div className="min-h-screen bg-[#FAF9F7] dark:bg-[#0B0D10]">
      <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-background/85 backdrop-blur">
        <div className="max-w-4xl mx-auto flex h-16 items-center justify-between px-4">
          <Logo />
          <Button asChild size="sm">
            <Link href="/signup">Start free vault</Link>
          </Button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto py-8 md:py-12 px-4">
        <Card className="border-border/70">
          <CardHeader className="space-y-4">
            <CardTitle className="font-display text-3xl md:text-4xl tracking-tight">
              {note.title || 'Shared note'}
            </CardTitle>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <User className="h-3.5 w-3.5" />
                {note.authorName || 'MemoDams User'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarIcon className="h-3.5 w-3.5" />
                {format(new Date(createdMs), 'PPP')}
              </span>
              {expMs && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  Expires {format(new Date(expMs), 'PPp')}
                </span>
              )}
              {maxViews > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Eye className="h-3.5 w-3.5" />
                  {Math.max(0, maxViews - viewCount)} view{maxViews - viewCount === 1 ? '' : 's'} left
                </span>
              )}
              {(requiresPasscode || note.isEncrypted) && (
                <span className="inline-flex items-center gap-1.5 text-teal-700 dark:text-teal-400 font-medium">
                  <Lock className="h-3.5 w-3.5" />
                  {note.isEncrypted ? 'AES-256 encrypted' : 'Passcode locked'}
                </span>
              )}
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <SharedNoteViewer
              sharedId={noteId}
              initialContent={requiresPasscode ? undefined : (note.content || '')}
              requiresPasscode={requiresPasscode}
              isEncrypted={Boolean(note.isEncrypted)}
              burnedAfterThisView={burnedAfterThisView}
            />
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

export const dynamic = 'force-dynamic';
