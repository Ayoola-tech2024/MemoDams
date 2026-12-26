'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { format } from 'date-fns';
import { Calendar, Globe, Lock, NotebookPen, Pin, RotateCcw, Trash2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { CreateNoteButton } from './create-note-button';

interface NoteItem {
  id: string;
  title: string;
  content: string;
  tags: string[];
  is_encrypted: boolean;
  is_pinned: boolean;
  is_trashed: boolean;
  expires_reminder_at: string | null;
  shared_id: string | null;
  created_at: string;
  updated_at: string;
}

function NotesContent() {
  const searchParams = useSearchParams();
  const query = searchParams.get('q') || '';
  const { toast } = useToast();
  const [tab, setTab] = useState<'active' | 'trash'>('active');
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [counts, setCounts] = useState({ active_count: 0, trashed_count: 0 });
  const [loading, setLoading] = useState(true);

  const loadNotes = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (tab === 'trash') params.set('trashed', 'true');
      if (query) params.set('q', query);
      const res = await fetch(`/api/notes?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setNotes(data.notes || []);
        if (data.counts) {
          setCounts({
            active_count: Number(data.counts.active_count || 0),
            trashed_count: Number(data.counts.trashed_count || 0),
          });
        }
      }
    } finally {
      setLoading(false);
    }
  }, [tab, query]);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  async function restoreNote(id: string) {
    const res = await fetch(`/api/notes/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isTrashed: false }),
    });
    if (res.ok) {
      toast({ title: 'Note restored' });
      loadNotes();
    }
  }

  async function deleteForever(id: string) {
    const res = await fetch(`/api/notes/${id}?permanent=true`, { method: 'DELETE' });
    if (res.ok) {
      toast({ title: 'Note permanently deleted' });
      loadNotes();
    }
  }

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
            {query ? `Search: "${query}"` : 'Notes'}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Store private records, encrypt sensitive bodies locally, and recover deleted notes from Trash.
          </p>
        </div>
        <CreateNoteButton onCreated={loadNotes} />
      </div>

      <div className="flex items-center gap-2 border-b border-border/70 pb-3">
        <Button
          size="sm"
          variant={tab === 'active' ? 'default' : 'ghost'}
          onClick={() => setTab('active')}
        >
          Active ({counts.active_count})
        </Button>
        <Button
          size="sm"
          variant={tab === 'trash' ? 'default' : 'ghost'}
          onClick={() => setTab('trash')}
          className="gap-1.5"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Trash ({counts.trashed_count})
        </Button>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-1/3" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-14 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : notes.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {notes.map((note) => (
            <Card key={note.id} className="flex flex-col hover:border-foreground/25 transition-colors">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  {tab === 'active' ? (
                    <Link href={`/dashboard/notes/${note.id}`} className="min-w-0">
                      <CardTitle className="font-display text-lg truncate hover:text-primary transition-colors">
                        {note.title}
                      </CardTitle>
                    </Link>
                  ) : (
                    <CardTitle className="font-display text-lg truncate">{note.title}</CardTitle>
                  )}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {note.is_pinned && <Pin className="h-3.5 w-3.5 text-primary" />}
                    {note.is_encrypted && <Lock className="h-3.5 w-3.5 text-primary" />}
                    {note.shared_id && <Globe className="h-3.5 w-3.5 text-muted-foreground" />}
                  </div>
                </div>
                <CardDescription>
                  {format(new Date(note.updated_at), 'PPp')}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-grow pb-3">
                <p className="line-clamp-3 text-sm text-muted-foreground">
                  {note.is_encrypted ? 'Locked with AES-256-GCM. Open to decrypt locally.' : note.content}
                </p>
                {note.expires_reminder_at && (
                  <p className="mt-2 inline-flex items-center gap-1 text-xs text-amber-700 dark:text-amber-300">
                    <Calendar className="h-3 w-3" />
                    Reminder: {String(note.expires_reminder_at).slice(0, 10)}
                  </p>
                )}
              </CardContent>
              <CardFooter className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <div className="flex flex-wrap gap-1.5">
                  {(note.tags || []).slice(0, 3).map((tag) => (
                    <Badge key={tag} variant="secondary" className="font-normal">
                      {tag}
                    </Badge>
                  ))}
                </div>
                {tab === 'active' ? (
                  <Button variant="ghost" size="sm" asChild>
                    <Link href={`/dashboard/notes/${note.id}`}>Open</Link>
                  </Button>
                ) : (
                  <div className="flex gap-1.5">
                    <Button variant="outline" size="sm" onClick={() => restoreNote(note.id)}>
                      <RotateCcw className="h-3.5 w-3.5 mr-1" />
                      Restore
                    </Button>
                    <Button variant="destructive" size="sm" onClick={() => deleteForever(note.id)}>
                      Delete
                    </Button>
                  </div>
                )}
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-14 text-center px-4">
          <NotebookPen className="h-10 w-10 text-muted-foreground mb-3" />
          <h3 className="font-display text-xl font-semibold">
            {tab === 'trash' ? 'Trash is empty' : 'No notes yet'}
          </h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm">
            {tab === 'trash'
              ? 'Deleted notes land here first so you can restore them.'
              : 'Create your first note or start from a template.'}
          </p>
          {tab === 'active' && (
            <div className="mt-4">
              <CreateNoteButton onCreated={loadNotes} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function NotesPage() {
  return (
    <Suspense fallback={<div className="p-4 text-sm text-muted-foreground">Loading notes...</div>}>
      <NotesContent />
    </Suspense>
  );
}
