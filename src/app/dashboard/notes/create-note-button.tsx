'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Calendar, Lock, PlusCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { NOTE_TEMPLATES } from '@/lib/note-templates';
import { encryptText, serializeEncryptedPayload } from '@/lib/vault-crypto';

const noteSchema = z.object({
  title: z.string().trim().min(1, { message: 'Title is required.' }),
  content: z.string().min(1, { message: 'Content is required.' }),
});

interface CreateNoteButtonProps {
  onCreated?: () => void;
}

export function CreateNoteButton({ onCreated }: CreateNoteButtonProps) {
  const [open, setOpen] = useState(false);
  const [encryptNote, setEncryptNote] = useState(false);
  const [passphrase, setPassphrase] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [tagsInput, setTagsInput] = useState('');
  const [reminderDate, setReminderDate] = useState('');
  const { toast } = useToast();

  const form = useForm<z.infer<typeof noteSchema>>({
    resolver: zodResolver(noteSchema),
    defaultValues: { title: '', content: '' },
  });

  function applyTemplate(templateId: string) {
    const tpl = NOTE_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    setSelectedTemplate(templateId);
    form.setValue('title', tpl.title);
    form.setValue('content', tpl.content);
    setEncryptNote(tpl.recommendedEncrypted);
  }

  async function onSubmit(values: z.infer<typeof noteSchema>) {
    if (encryptNote && passphrase.length < 4) {
      toast({
        variant: 'destructive',
        title: 'Passphrase required',
        description: 'Enter at least 4 characters to encrypt this note.',
      });
      return;
    }

    let finalContent = values.content;
    if (encryptNote) {
      const payload = await encryptText(values.content, passphrase);
      finalContent = serializeEncryptedPayload(payload);
    }

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 12);

    const res = await fetch('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: values.title,
        content: finalContent,
        tags,
        template: selectedTemplate,
        isEncrypted: encryptNote,
        expiresReminderAt: reminderDate || null,
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      toast({
        variant: 'destructive',
        title: 'Could not save note',
        description: err.error || 'Please try again.',
      });
      return;
    }

    toast({
      title: encryptNote ? 'Encrypted note saved' : 'Note created',
      description: encryptNote
        ? 'Encrypted locally with AES-256-GCM before saving.'
        : 'Your note is saved in your vault.',
    });

    form.reset();
    setEncryptNote(false);
    setPassphrase('');
    setSelectedTemplate(null);
    setTagsInput('');
    setReminderDate('');
    setOpen(false);
    onCreated?.();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="h-9 gap-1.5">
          <PlusCircle className="h-4 w-4" />
          <span>New note</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">Create note</DialogTitle>
          <DialogDescription>
            Pick a template or start blank. Turn on encryption to lock the body in your browser before saving.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {NOTE_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => applyTemplate(tpl.id)}
              className="rounded-full border border-border bg-secondary/50 px-3 py-1 text-xs font-medium hover:bg-secondary transition-colors"
            >
              {tpl.label}
            </button>
          ))}
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 py-2">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Passport Record" {...field} />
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
                    <Textarea
                      placeholder="Write your note here..."
                      className="resize-none h-40 font-code text-sm"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Tags (comma separated)</label>
                <Input
                  placeholder="passport, id, travel"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  Expiry reminder (optional)
                </label>
                <Input
                  type="date"
                  value={reminderDate}
                  onChange={(e) => setReminderDate(e.target.value)}
                />
              </div>
            </div>

            <div className="rounded-lg border border-border bg-secondary/40 p-3 space-y-2.5">
              <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={encryptNote}
                  onChange={(e) => setEncryptNote(e.target.checked)}
                  className="accent-teal-600"
                />
                <Lock className="h-3.5 w-3.5 text-primary" />
                <span>Encrypt locally with AES-256-GCM</span>
              </label>
              {encryptNote && (
                <Input
                  type="password"
                  placeholder="Encryption passphrase (4+ chars, cannot be recovered)"
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                />
              )}
            </div>

            <DialogFooter>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? 'Saving...' : encryptNote ? 'Encrypt and save' : 'Save note'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
