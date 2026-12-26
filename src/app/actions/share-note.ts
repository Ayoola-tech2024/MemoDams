'use server';

import * as admin from 'firebase-admin';
import { initializeAdmin } from '@/firebase/admin';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { hashSecret, verifySecret } from '@/lib/vault-crypto';

export type ExpiryOption = '1h' | '24h' | '7d' | '30d' | 'never';

export interface ShareNoteOptions {
  expiresIn?: ExpiryOption;
  maxViews?: number; // 0 = unlimited, 1 = burn after read
  passcode?: string;
}

function computeExpiresAt(expiresIn: ExpiryOption): admin.firestore.Timestamp | null {
  const now = Date.now();
  const hoursMap: Record<Exclude<ExpiryOption, 'never'>, number> = {
    '1h': 1,
    '24h': 24,
    '7d': 24 * 7,
    '30d': 24 * 30,
  };
  if (expiresIn === 'never') return null;
  return admin.firestore.Timestamp.fromMillis(now + hoursMap[expiresIn] * 3600 * 1000);
}

export async function shareNoteAction(
  userId: string,
  noteId: string,
  options: ShareNoteOptions = {}
): Promise<{ success: boolean; url?: string; sharedId?: string; message: string }> {
  try {
    const adminApp = initializeAdmin();
    const adminFirestore = adminApp.firestore();

    if (!userId || !noteId) {
      return { success: false, message: 'User ID and Note ID are required.' };
    }

    const noteDocRef = adminFirestore.collection('users').doc(userId).collection('notes').doc(noteId);
    const noteDoc = await noteDocRef.get();
    if (!noteDoc.exists) {
      return { success: false, message: 'Note not found.' };
    }
    const noteData = noteDoc.data();
    if (!noteData) {
      return { success: false, message: 'Note data is empty.' };
    }

    const expiresIn: ExpiryOption = options.expiresIn ?? '7d';
    const expiresAt = computeExpiresAt(expiresIn);
    const maxViews = typeof options.maxViews === 'number' && options.maxViews >= 0 ? Math.floor(options.maxViews) : 0;
    const passcodeClean = (options.passcode ?? '').trim();
    const passcodeHash = passcodeClean.length >= 4 ? await hashSecret(passcodeClean) : null;

    if (passcodeClean.length > 0 && passcodeClean.length < 4) {
      return { success: false, message: 'Passcode must be at least 4 characters.' };
    }

    let sharedNoteId: string | undefined = noteData.sharedId;
    const payload = {
      originalNoteId: noteId,
      originalUserId: userId,
      title: noteData.title || 'Untitled note',
      content: noteData.content || '',
      isEncrypted: Boolean(noteData.isEncrypted),
      createdAt: noteData.createdAt || admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      authorName: noteData.authorName || 'MemoDams User',
      expiresAt,
      maxViews,
      viewCount: 0,
      passcodeHash,
      hasPasscode: Boolean(passcodeHash),
    };

    if (!sharedNoteId) {
      const ref = adminFirestore.collection('sharedNotes').doc();
      await ref.set(payload);
      sharedNoteId = ref.id;
      await noteDocRef.update({ sharedId: sharedNoteId });
    } else {
      await adminFirestore.collection('sharedNotes').doc(sharedNoteId).set(payload, { merge: true });
    }

    const headerList = await headers();
    const host = headerList.get('host') || 'memo-dams.vercel.app';
    const protocol = process.env.NODE_ENV === 'development' ? 'http' : 'https';
    const shareUrl = `${protocol}://${host}/share/note/${sharedNoteId}`;

    revalidatePath(`/dashboard/notes/${noteId}`);
    revalidatePath(`/share/note/${sharedNoteId}`);

    return {
      success: true,
      url: shareUrl,
      sharedId: sharedNoteId,
      message: 'Secure share link is ready.',
    };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to create share link.';
    console.error('Error sharing note:', msg);
    return { success: false, message: msg };
  }
}

export async function unshareNoteAction(
  userId: string,
  noteId: string
): Promise<{ success: boolean; message: string }> {
  try {
    const adminApp = initializeAdmin();
    const adminFirestore = adminApp.firestore();

    if (!userId || !noteId) {
      return { success: false, message: 'User ID and Note ID are required.' };
    }

    const noteDocRef = adminFirestore.collection('users').doc(userId).collection('notes').doc(noteId);
    const noteDoc = await noteDocRef.get();
    if (!noteDoc.exists) {
      return { success: false, message: 'Note not found.' };
    }

    const sharedId = noteDoc.data()?.sharedId;
    if (sharedId) {
      await adminFirestore.collection('sharedNotes').doc(sharedId).delete();
      await noteDocRef.update({ sharedId: admin.firestore.FieldValue.delete() });
      revalidatePath(`/share/note/${sharedId}`);
    }

    revalidatePath(`/dashboard/notes/${noteId}`);
    return { success: true, message: 'Share link revoked. Note is private again.' };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to revoke share link.';
    console.error('Error unsharing note:', msg);
    return { success: false, message: msg };
  }
}

export async function unlockSharedNoteAction(
  sharedId: string,
  passcode: string
): Promise<{
  success: boolean;
  message?: string;
  content?: string;
  isEncrypted?: boolean;
  burned?: boolean;
}> {
  try {
    const adminApp = initializeAdmin();
    const adminFirestore = adminApp.firestore();
    const ref = adminFirestore.collection('sharedNotes').doc(sharedId);
    const snap = await ref.get();

    if (!snap.exists) {
      return { success: false, message: 'This link no longer exists.' };
    }

    const data = snap.data() || {};
    if (data.expiresAt && typeof data.expiresAt.toMillis === 'function' && data.expiresAt.toMillis() < Date.now()) {
      return { success: false, message: 'This share link has expired.' };
    }

    const maxViews = Number(data.maxViews || 0);
    const currentViews = Number(data.viewCount || 0);
    if (maxViews > 0 && currentViews >= maxViews) {
      return { success: false, message: 'This share link has reached its view limit.' };
    }

    if (data.passcodeHash) {
      const ok = await verifySecret(passcode.trim(), String(data.passcodeHash));
      if (!ok) {
        return { success: false, message: 'Incorrect passcode. Please try again.' };
      }
    }

    const nextViews = currentViews + 1;
    await ref.update({ viewCount: admin.firestore.FieldValue.increment(1) });
    const burned = maxViews > 0 && nextViews >= maxViews;

    return {
      success: true,
      content: String(data.content || ''),
      isEncrypted: Boolean(data.isEncrypted),
      burned,
    };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Could not unlock note.';
    return { success: false, message: msg };
  }
}
