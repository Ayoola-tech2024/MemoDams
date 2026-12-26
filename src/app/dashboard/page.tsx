'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookText,
  FolderLock,
  Lock,
  NotebookPen,
  PartyPopper,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { BirthdayGreeting } from '@/components/birthday-greeting';
import { useSessionUser } from '@/lib/auth/use-session';
import { formatFileSize } from '@/lib/vault-crypto';

interface RecentNote {
  id: string;
  title: string;
  content: string;
  is_encrypted: boolean;
  shared_id: string | null;
  updated_at: string;
}

interface Counts {
  active_count: number;
  encrypted_count: number;
  shared_count: number;
  trashed_count: number;
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return { text: 'Good morning' };
  if (hour < 18) return { text: 'Good afternoon' };
  return { text: 'Good evening' };
}

export default function DashboardPage() {
  const { user } = useSessionUser();
  const [greeting, setGreeting] = useState('Welcome back');
  const [notes, setNotes] = useState<RecentNote[]>([]);
  const [counts, setCounts] = useState<Counts>({
    active_count: 0,
    encrypted_count: 0,
    shared_count: 0,
    trashed_count: 0,
  });
  const [fileCount, setFileCount] = useState(0);
  const [fileBytes, setFileBytes] = useState(0);
  const [birthday, setBirthday] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setGreeting(getGreeting().text);
    let cancelled = false;
    async function load() {
      try {
        const [notesRes, filesRes, profileRes] = await Promise.all([
          fetch('/api/notes?limit=5'),
          fetch('/api/files'),
          fetch('/api/profile'),
        ]);
        if (!cancelled && notesRes.ok) {
          const data = await notesRes.json();
          setNotes(data.notes || []);
          if (data.counts) setCounts(data.counts);
        }
        if (!cancelled && filesRes.ok) {
          const data = await filesRes.json();
          setFileCount(Array.isArray(data.files) ? data.files.length : 0);
          setFileBytes(Number(data.totalBytes || 0));
        }
        if (!cancelled && profileRes.ok) {
          const data = await profileRes.json();
          if (data.profile?.birthday) setBirthday(String(data.profile.birthday));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const isBirthdayToday = (() => {
    if (!birthday) return false;
    const today = new Date();
    const bd = new Date(birthday);
    return today.getUTCDate() === bd.getUTCDate() && today.getUTCMonth() === bd.getUTCMonth();
  })();

  const userName = user?.name || user?.email?.split('@')[0] || 'friend';

  const stats = [
    { label: 'Active notes', value: String(counts.active_count), icon: BookText, href: '/dashboard/notes' },
    { label: 'Encrypted notes', value: String(counts.encrypted_count), icon: Lock, href: '/dashboard/notes' },
    { label: 'Shared links', value: String(counts.shared_count), icon: Share2, href: '/dashboard/notes' },
    {
      label: 'Stored files',
      value: `${fileCount} (${formatFileSize(fileBytes)})`,
      icon: FolderLock,
      href: '/dashboard/files',
    },
  ];

  return (
    <div className="space-y-6 max-w-6xl">
      {userName && <BirthdayGreeting name={userName} />}
      {isBirthdayToday && (
        <div className="rounded-xl border border-teal-500/30 bg-teal-500/10 p-4 text-center">
          <PartyPopper className="mx-auto h-7 w-7 text-primary mb-1" />
          <h2 className="font-display text-xl font-semibold">Happy Birthday, {userName}</h2>
          <p className="text-sm text-muted-foreground">Wishing you a calm and bright year ahead.</p>
        </div>
      )}

      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
          {greeting}, {userName}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {new Date().toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((item) => (
          <Link key={item.label} href={item.href}>
            <Card className="h-full hover:border-foreground/25 transition-colors">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{item.label}</CardTitle>
                <item.icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-7 w-20" />
                ) : (
                  <div className="font-display text-2xl font-semibold">{item.value}</div>
                )}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="font-display text-xl">Recent notes</CardTitle>
            <CardDescription>Your latest records and private entries.</CardDescription>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/notes">View all</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : notes.length > 0 ? (
            <div className="divide-y divide-border/70">
              {notes.slice(0, 4).map((note) => (
                <div key={note.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium truncate">{note.title}</h3>
                      {note.is_encrypted && (
                        <Lock className="h-3.5 w-3.5 text-primary shrink-0" />
                      )}
                      {note.shared_id && (
                        <Share2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                      {note.is_encrypted ? 'Encrypted locally (AES-256-GCM)' : note.content}
                    </p>
                  </div>
                  <Button variant="ghost" size="sm" asChild className="shrink-0">
                    <Link href={`/dashboard/notes/${note.id}`}>Open</Link>
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-center py-8">
              <NotebookPen className="h-9 w-9 text-muted-foreground mb-2" />
              <h3 className="font-medium">No notes yet</h3>
              <p className="text-sm text-muted-foreground mt-0.5">
                Save an ID, receipt, recovery sheet, or private thought.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">Quick actions</CardTitle>
          <CardDescription>Jump straight into your vault tools.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/dashboard/notes">
              Open notes
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard/files">
              <FolderLock className="mr-2 h-4 w-4" />
              Upload private file
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard/security">
              <ShieldCheck className="mr-2 h-4 w-4" />
              Security tools
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
