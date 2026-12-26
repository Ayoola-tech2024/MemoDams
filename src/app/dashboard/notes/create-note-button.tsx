'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { Lock, PlusCircle } from 'lucide-react';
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
import { useFirestore, useUser, errorEmitter, FirestorePermissionError } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { NOTE_TEMPLATES } from '@/lib/note-templates';
import { encryptText, serializeEncryptedPayload } from '@/lib/vault-crypto';

const noteSchema = z.object({
  title: z.string().min(1, { message: 'Title is required.' }),
  content: z.string().min(1, { message: 'Content is required.' }),
});

export function CreateNoteButton() {
  const [open, setOpen] = useState(false);
  const [encryptNote, setEncryptNote] = useState(false);
  const [passphrase, setPassphrase] = useState('');
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof noteSchema>>({
    resolver: zodResolver(noteSchema),
    defaultValues: { title: '', content: '' },
  });

  function applyTemplate(templateId: string) {
    const tpl = NOTE_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    form.setValue('title', tpl.title);
    form.setValue('content', tpl.content);
    setEncryptNote(tpl.recommendedEncrypted);
  }

  async function onSubmit(values: z.infer<typeof noteSchema>) {
    if (!user || !firestore) {
      toast({ variant: 'destructive', title: 'Error', description: 'Sign in to create a note.' });
      return;
    }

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

    const notesCollectionRef = collection(firestore, 'users', user.uid, 'notes');
    const newNote = {
      title: values.title,
      content: finalContent,
      isEncrypted: encryptNote,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      userId: user.uid,
      authorName: user.displayName || 'MemoDams User',
      tagIds: [],
    };

    addDoc(notesCollectionRef, newNote)
      .then(() => {
        toast({
          title: encryptNote ? 'Encrypted note saved' : 'Note created',
          description: encryptNote
            ? 'Encrypted locally with AES-256-GCM before saving.'
            : 'Your new note has been saved.',
        });
        form.reset();
        setEncryptNote(false);
        setPassphrase('');
        setOpen(false);
      })
      .catch((error) => {
        console.error('Error creating note:', error);
        const permissionError = new FirestorePermissionError({
          path: notesCollectionRef.path,
          operation: 'create',
          requestResourceData: newNote,
        });
        errorEmitter.emit('permission-error', permissionError);
      });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="h-8 gap-1">
          <PlusCircle className="h-4 w-4" />
          <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">Create Note</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">Create note</DialogTitle>
          <DialogDescription>
            Pick a template or start blank. Turn on encryption to lock the body inside your browser before saving.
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
                      className="resize-none h-44 font-code text-sm"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="rounded-lg border border-border bg-secondary/40 p-3 space-y-2.5">
              <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={encryptNote}
                  onChange={(e) => setEncryptNote(e.target.checked)}
                  className="accent-teal-600"
                />
                <Lock className="h-3.5 w-3.5 text-primary" />
                <span>Encrypt this note locally (AES-256-GCM)</span>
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
