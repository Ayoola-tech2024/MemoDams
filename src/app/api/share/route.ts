import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser } from '@/lib/auth/server';
import { getSql } from '@/lib/db';
import { hashSecret } from '@/lib/vault-crypto';
import { computeExpiryDate, generateShareToken, type ExpiryOption } from '@/lib/share-utils';

export const dynamic = 'force-dynamic';

const shareSchema = z.object({
  noteId: z.string().uuid(),
  expiresIn: z.enum(['1h', '24h', '7d', '30d', 'never']).optional(),
  maxViews: z.number().int().min(0).max(10000).optional(),
  passcode: z.string().max(100).optional(),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = shareSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid share options', details: parsed.error.flatten() }, { status: 400 });
  }

  const { noteId, expiresIn = '7d', maxViews = 0, passcode = '' } = parsed.data;
  const passcodeClean = passcode.trim();
  if (passcodeClean.length > 0 && passcodeClean.length < 4) {
    return NextResponse.json({ error: 'Passcode must be at least 4 characters.' }, { status: 400 });
  }

  const sql = getSql();
  const noteRows = await sql`
    SELECT id, title, content, is_encrypted, shared_id
    FROM public.notes
    WHERE id = ${noteId} AND user_id = ${user.id} AND is_trashed = false
    LIMIT 1
  `;
  if (noteRows.length === 0) {
    return NextResponse.json({ error: 'Note not found.' }, { status: 404 });
  }

  const note = noteRows[0];
  const expiresAt = computeExpiryDate(expiresIn as ExpiryOption);
  const passcodeHash = passcodeClean.length >= 4 ? await hashSecret(passcodeClean) : null;
  const sharedId: string = note.shared_id || generateShareToken();

  await sql`
    INSERT INTO public.shared_notes (
      id, note_id, owner_id, title, content, author_name, is_encrypted,
      passcode_hash, max_views, view_count, expires_at
    )
    VALUES (
      ${sharedId}, ${note.id}, ${user.id}, ${note.title}, ${note.content},
      ${user.name || 'MemoDams User'}, ${Boolean(note.is_encrypted)},
      ${passcodeHash}, ${maxViews}, 0, ${expiresAt ? expiresAt.toISOString() : null}::timestamptz
    )
    ON CONFLICT (id) DO UPDATE SET
      title = EXCLUDED.title,
      content = EXCLUDED.content,
      author_name = EXCLUDED.author_name,
      is_encrypted = EXCLUDED.is_encrypted,
      passcode_hash = EXCLUDED.passcode_hash,
      max_views = EXCLUDED.max_views,
      view_count = 0,
      expires_at = EXCLUDED.expires_at,
      updated_at = now()
  `;

  await sql`
    UPDATE public.notes
    SET shared_id = ${sharedId}, updated_at = now()
    WHERE id = ${note.id} AND user_id = ${user.id}
  `;

  const host = req.headers.get('host') || 'memodams.damisile.name.ng';
  const proto = req.headers.get('x-forwarded-proto') || (host.includes('localhost') || host.includes('127.0.0.1') ? 'http' : 'https');
  const url = `${proto}://${host}/share/note/${sharedId}`;

  return NextResponse.json({
    success: true,
    sharedId,
    url,
    expiresAt: expiresAt ? expiresAt.toISOString() : null,
    maxViews,
    hasPasscode: Boolean(passcodeHash),
  });
}

export async function DELETE(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const noteId = searchParams.get('noteId');
  if (!noteId || !z.string().uuid().safeParse(noteId).success) {
    return NextResponse.json({ error: 'Valid noteId is required.' }, { status: 400 });
  }

  const sql = getSql();
  const noteRows = await sql`
    SELECT shared_id FROM public.notes WHERE id = ${noteId} AND user_id = ${user.id} LIMIT 1
  `;
  if (noteRows.length === 0) {
    return NextResponse.json({ error: 'Note not found.' }, { status: 404 });
  }

  const sharedId = noteRows[0].shared_id;
  if (sharedId) {
    await sql`
      DELETE FROM public.shared_notes WHERE id = ${sharedId} AND owner_id = ${user.id}
    `;
    await sql`
      UPDATE public.notes SET shared_id = NULL, updated_at = now()
      WHERE id = ${noteId} AND user_id = ${user.id}
    `;
  }

  return NextResponse.json({ success: true });
}
