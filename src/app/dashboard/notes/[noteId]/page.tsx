'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { format } from 'date-fns';
import {
  ArrowLeft,
  CalendarIcon,
  Check,
  Copy,
  Edit,
  Eye,
  Globe,
  Loader2,
  Lock,
  Pin,
  Sparkles,
  Trash2,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { ShareNoteDialog } from '@/components/share-note-dialog';
import { decryptText, parseEncryptedPayload } from '@/lib/vault-crypto';

const noteSchema = z.object({
  title: z.string().trim().min(1, { message: 'Title is required.' }),
  content: z.string().min(1, { message: 'Content is required.' }),
});

interface NoteData {
  id: string;
  title: string;
  content: string;
  tags: string[];
  is_encrypted: boolean;
  is_pinned: boolean;
  expires_reminder_at: string | null;
  shared_id: string | null;
  created_at: string;
  updated_at: string;
}

interface ShareMeta {
  id: string;
  max_views: number;
  view_count: number;
  expires_at: string | null;
  has_passcode: boolean;
}

interface ViewLog {
  id: string;
  event_type: string;
  user_agent: string;
  viewed_at: string;
}

export default function NoteDetailPage() {
  const { noteId } = useParams();
  const router = useRouter();
  const { toast } = useToast();

  const [note, setNote] = useState<NoteData | null>(null);
  const [share, setShare] = useState<ShareMeta | null>(null);
  const [viewLogs, setViewLogs] = useState<ViewLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [decryptPass, setDecryptPass] = useState('');
  const [decryptedBody, setDecryptedBody] = useState<string | null>(null);
  const [decryptError, setDecryptError] = useState<string | null>(null);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  const form = useForm<z.infer<typeof noteSchema>>({
    resolver: zodResolver(noteSchema),
    defaultValues: { title: '', content: '' },
  });

  const loadNote = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch(`/api/notes/${noteId}`);
      if (!res.ok) {
        if (!silent) setNote(null);
        return;
      }
      const data = await res.json();
      setNote(data.note);
      setShare(data.share || null);
      setViewLogs(data.viewLogs || []);
      form.reset({ title: data.note.title, content: data.note.content });
    } finally {
      if (!silent) setLoading(false);
    }
  }, [noteId, form]);

  useEffect(() => {
    loadNote();
  }, [loadNote]);

  async function handleTogglePin() {
    if (!note) return;
    const res = await fetch(`/api/notes/${note.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isPinned: !note.is_pinned }),
    });
    if (res.ok) {
      const data = await res.json();
      setNote(data.note);
      toast({ title: data.note.is_pinned ? 'Note pinned' : 'Note unpinned' });
    }
  }

  async function handleMoveToTrash() {
    if (!note) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/notes/${note.id}`, { method: 'DELETE' });
      if (res.ok) {
        toast({ title: 'Moved to Trash', description: 'You can restore it anytime from the Trash tab.' });
        router.push('/dashboard/notes');
      } else {
        toast({ variant: 'destructive', title: 'Could not delete note' });
        setIsDeleting(false);
      }
    } catch {
      setIsDeleting(false);
    }
  }

  async function onEditSubmit(values: z.infer<typeof noteSchema>) {
    if (!note) return;
    const res = await fetch(`/api/notes/${note.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
    if (res.ok) {
      const data = await res.json();
      setNote(data.note);
      setIsEditOpen(false);
      toast({ title: 'Note updated' });
    } else {
      toast({ variant: 'destructive', title: 'Update failed' });
    }
  }

  async function handleSummarize() {
    if (!note) return;
    const sourceText = note.is_encrypted ? decryptedBody : note.content;
    if (!sourceText || sourceText.length < 10) {
      toast({ title: 'Unlock or add more text first' });
      return;
    }
    setAiLoading(true);
    setAiNotice(null);
    setAiSummary(null);
    try {
      const res = await fetch('/api/ai-summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: sourceText }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.summary) {
        setAiSummary(data.summary);
      } else {
        setAiNotice(data.error || 'AI summary is not available right now.');
      }
    } finally {
      setAiLoading(false);
    }
  }

  function copyToClipboard() {
    if (!note) return;
    const body = note.is_encrypted && decryptedBody ? decryptedBody : note.content;
    navigator.clipboard.writeText(`${note.title}\n\n${body}`);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 1800);
    toast({ title: 'Copied' });
  }

  if (loading) {
    return (
      <div className="space-y-4 max-w-4xl">
        <Skeleton className="h-9 w-48" />
        <Card>
          <CardHeader>
            <Skeleton className="h-8 w-2/3" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-32 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!note) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Note not found or you do not have permission to view it.</p>
        <Button asChild variant="link" className="mt-3">
          <Link href="/dashboard/notes">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to notes
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" asChild>
          <Link href="/dashboard/notes">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <h1 className="font-display text-2xl md:text-3xl font-semibold truncate">{note.title}</h1>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <CalendarIcon className="h-3.5 w-3.5" />
              Created {format(new Date(note.created_at), 'PPp')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarIcon className="h-3.5 w-3.5" />
              Updated {format(new Date(note.updated_at), 'PPp')}
            </span>
            {note.shared_id && (
              <span className="inline-flex items-center gap-1.5 text-primary font-medium">
                <Globe className="h-3.5 w-3.5" />
                Shared link active
              </span>
            )}
            {note.is_encrypted && (
              <span className="inline-flex items-center gap-1.5 text-primary font-medium">
                <Lock className="h-3.5 w-3.5" />
                AES-256-GCM
              </span>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          {note.is_encrypted && decryptedBody === null ? (
            <div className="rounded-xl border border-border bg-secondary/40 p-5 max-w-md space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium text-primary">
                <Lock className="h-4 w-4" />
                <span>Encrypted note (AES-256-GCM)</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Enter your passphrase to unlock this note inside your browser.
              </p>
              <div className="flex gap-2">
                <Input
                  type="password"
                  placeholder="Passphrase"
                  value={decryptPass}
                  onChange={(e) => setDecryptPass(e.target.value)}
                />
                <Button
                  onClick={async () => {
                    setDecryptError(null);
                    try {
                      const parsed = parseEncryptedPayload(note.content);
                      if (!parsed) throw new Error('Invalid encrypted note format.');
                      const plain = await decryptText(parsed, decryptPass);
                      setDecryptedBody(plain);
                    } catch (err: unknown) {
                      setDecryptError(err instanceof Error ? err.message : 'Wrong passphrase.');
                    }
                  }}
                >
                  Unlock
                </Button>
              </div>
              {decryptError && <p className="text-xs text-destructive">{decryptError}</p>}
            </div>
          ) : (
            <article className="prose dark:prose-invert max-w-none break-words">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {note.is_encrypted ? decryptedBody || '' : note.content}
              </ReactMarkdown>
            </article>
          )}

          {aiSummary && (
            <div className="rounded-xl border border-teal-500/30 bg-teal-500/10 p-4 space-y-1">
              <p className="text-xs font-medium text-primary flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                AI Summary
              </p>
              <div className="text-sm whitespace-pre-wrap">{aiSummary}</div>
            </div>
          )}
          {aiNotice && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
              {aiNotice}
            </div>
          )}
        </CardContent>

        <CardFooter className="border-t pt-5 flex-wrap gap-2">
          <ShareNoteDialog noteId={note.id} existingSharedId={note.shared_id} onChanged={() => loadNote(true)} />
          <Button variant="outline" size="sm" onClick={handleTogglePin}>
            <Pin className="mr-1.5 h-4 w-4" />
            {note.is_pinned ? 'Unpin' : 'Pin'}
          </Button>
          <Button variant="outline" size="sm" onClick={copyToClipboard}>
            {isCopied ? <Check className="mr-1.5 h-4 w-4" /> : <Copy className="mr-1.5 h-4 w-4" />}
            Copy
          </Button>
          <Button variant="outline" size="sm" onClick={handleSummarize} disabled={aiLoading}>
            {aiLoading ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1.5 h-4 w-4" />}
            Summarize
          </Button>
          {!note.is_encrypted && (
            <Button variant="outline" size="sm" onClick={() => setIsEditOpen(true)}>
              <Edit className="mr-1.5 h-4 w-4" />
              Edit
            </Button>
          )}
          <Button variant="destructive" size="sm" onClick={handleMoveToTrash} disabled={isDeleting}>
            <Trash2 className="mr-1.5 h-4 w-4" />
            {isDeleting ? 'Moving...' : 'Trash'}
          </Button>
        </CardFooter>
      </Card>

      {share && (
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-lg flex items-center gap-2">
              <Eye className="h-4 w-4 text-primary" />
              Share link activity
            </CardTitle>
            <CardDescription>
              Views: {share.view_count}
              {share.max_views > 0 ? ` / ${share.max_views}` : ' (unlimited)'}
              {share.expires_at ? ` | Expires ${format(new Date(share.expires_at), 'PPp')}` : ''}
              {share.has_passcode ? ' | Passcode protected' : ''}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {viewLogs.length === 0 ? (
              <p className="text-xs text-muted-foreground">No visits recorded yet.</p>
            ) : (
              <div className="divide-y divide-border/70 text-xs">
                {viewLogs.map((log) => (
                  <div key={log.id} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                    <span className="font-medium capitalize">{log.event_type.replace('_', ' ')}</span>
                    <span className="text-muted-foreground truncate max-w-[260px]">{log.user_agent}</span>
                    <span className="text-muted-foreground shrink-0">{format(new Date(log.viewed_at), 'PPp')}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-display">Edit note</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onEditSubmit)} className="grid gap-4 py-2">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="content"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Content (Markdown supported)</FormLabel>
                    <FormControl>
                      <Textarea className="resize-none h-64 font-code text-sm" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="button" variant="secondary" onClick={() => setIsEditOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? 'Saving...' : 'Save changes'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
