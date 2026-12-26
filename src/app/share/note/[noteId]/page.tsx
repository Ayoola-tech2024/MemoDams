import type { Metadata } from 'next';
import Link from 'next/link';
import { headers } from 'next/headers';
import { format } from 'date-fns';
import { CalendarIcon, Clock, Eye, Lock, ShieldAlert, User } from 'lucide-react';
import { getSql } from '@/lib/db';
import { Logo } from '@/components/logo';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SharedNoteViewer } from '@/components/shared-note-viewer';

interface SharedNoteRow {
  id: string;
  title: string;
  content: string;
  author_name: string | null;
  is_encrypted: boolean;
  passcode_hash: string | null;
  max_views: number;
  view_count: number;
  expires_at: string | null;
  created_at: string;
}

async function fetchSharedNote(
  sharedId: string
): Promise<{ status: 'ok' | 'expired' | 'limit' | 'missing'; data?: SharedNoteRow }> {
  try {
    const sql = getSql();
    const rows = (await sql`
      SELECT id, title, content, author_name, is_encrypted, passcode_hash,
             max_views, view_count, expires_at, created_at
      FROM public.shared_notes
      WHERE id = ${sharedId}
      LIMIT 1
    `) as SharedNoteRow[];

    if (rows.length === 0) return { status: 'missing' };
    const data = rows[0];

    if (data.expires_at && new Date(data.expires_at).getTime() < Date.now()) {
      return { status: 'expired', data };
    }

    const maxViews = Number(data.max_views || 0);
    const viewCount = Number(data.view_count || 0);
    if (maxViews > 0 && viewCount >= maxViews) {
      return { status: 'limit', data };
    }

    if (!data.passcode_hash) {
      const h = await headers();
      const ua = (h.get('user-agent') || 'unknown').slice(0, 180);

      const updated = await sql`
        UPDATE public.shared_notes
        SET view_count = view_count + 1, updated_at = now()
        WHERE id = ${sharedId}
          AND (max_views = 0 OR view_count < max_views)
        RETURNING view_count
      `;
      if (updated.length === 0) {
        return { status: 'limit', data };
      }
      data.view_count = Number(updated[0].view_count);
      const burned = maxViews > 0 && data.view_count >= maxViews;

      await sql`
        INSERT INTO public.share_view_logs (shared_id, event_type, user_agent)
        VALUES (${sharedId}, ${burned ? 'burned' : 'viewed'}, ${ua})
      `;
    }

    return { status: 'ok', data };
  } catch (err) {
    console.error('Error loading shared note:', err instanceof Error ? err.message : 'unknown');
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
      url: `https://memodams.damisile.name.ng/share/note/${noteId}`,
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
  const requiresPasscode = Boolean(note.passcode_hash);
  const maxViews = Number(note.max_views || 0);
  const viewCount = Number(note.view_count || 0);
  const burnedAfterThisView = !requiresPasscode && maxViews > 0 && viewCount >= maxViews;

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
                {note.author_name || 'MemoDams User'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarIcon className="h-3.5 w-3.5" />
                {format(new Date(note.created_at), 'PPP')}
              </span>
              {note.expires_at && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  Expires {format(new Date(note.expires_at), 'PPp')}
                </span>
              )}
              {maxViews > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Eye className="h-3.5 w-3.5" />
                  {Math.max(0, maxViews - viewCount)} view{maxViews - viewCount === 1 ? '' : 's'} left
                </span>
              )}
              {(requiresPasscode || note.is_encrypted) && (
                <span className="inline-flex items-center gap-1.5 text-teal-700 dark:text-teal-400 font-medium">
                  <Lock className="h-3.5 w-3.5" />
                  {note.is_encrypted ? 'AES-256 encrypted' : 'Passcode locked'}
                </span>
              )}
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <SharedNoteViewer
              sharedId={noteId}
              initialContent={requiresPasscode ? undefined : note.content}
              requiresPasscode={requiresPasscode}
              isEncrypted={Boolean(note.is_encrypted)}
              burnedAfterThisView={burnedAfterThisView}
            />
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

export const dynamic = 'force-dynamic';
