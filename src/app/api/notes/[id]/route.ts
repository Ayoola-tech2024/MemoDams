import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser } from '@/lib/auth/server';
import { getSql } from '@/lib/db';

export const dynamic = 'force-dynamic';

const uuidSchema = z.string().uuid();

const patchNoteSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  content: z.string().min(1).max(200_000).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
  isPinned: z.boolean().optional(),
  isTrashed: z.boolean().optional(),
  isEncrypted: z.boolean().optional(),
  expiresReminderAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: 'Invalid note ID' }, { status: 400 });
  }

  const sql = getSql();
  const rows = await sql`
    SELECT id, title, content, tags, template, is_encrypted, is_pinned,
           is_trashed, trashed_at, expires_reminder_at, shared_id, created_at, updated_at
    FROM public.notes
    WHERE id = ${id} AND user_id = ${user.id}
    LIMIT 1
  `;

  if (rows.length === 0) {
    return NextResponse.json({ error: 'Note not found' }, { status: 404 });
  }

  const note = rows[0];
  let share = null;
  let viewLogs: unknown[] = [];

  if (note.shared_id) {
    const shareRows = await sql`
      SELECT id, max_views, view_count, expires_at,
             (passcode_hash IS NOT NULL) AS has_passcode,
             created_at, updated_at
      FROM public.shared_notes
      WHERE id = ${note.shared_id} AND owner_id = ${user.id}
      LIMIT 1
    `;
    share = shareRows[0] || null;

    if (share) {
      viewLogs = await sql`
        SELECT id, event_type, user_agent, viewed_at
        FROM public.share_view_logs
        WHERE shared_id = ${note.shared_id}
        ORDER BY viewed_at DESC
        LIMIT 25
      `;
    }
  }

  return NextResponse.json({ note, share, viewLogs });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: 'Invalid note ID' }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = patchNoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid note update', details: parsed.error.flatten() }, { status: 400 });
  }

  const { title, content, tags, isPinned, isTrashed, isEncrypted, expiresReminderAt } = parsed.data;
  const sql = getSql();

  const existing = await sql`
    SELECT id FROM public.notes WHERE id = ${id} AND user_id = ${user.id} LIMIT 1
  `;
  if (existing.length === 0) {
    return NextResponse.json({ error: 'Note not found' }, { status: 404 });
  }

  const rows = await sql`
    UPDATE public.notes
    SET
      title = COALESCE(${title ?? null}, title),
      content = COALESCE(${content ?? null}, content),
      tags = COALESCE(${tags ?? null}::text[], tags),
      is_pinned = COALESCE(${isPinned ?? null}, is_pinned),
      is_encrypted = COALESCE(${isEncrypted ?? null}, is_encrypted),
      is_trashed = COALESCE(${isTrashed ?? null}, is_trashed),
      trashed_at = CASE
        WHEN ${isTrashed === true} THEN now()
        WHEN ${isTrashed === false} THEN NULL
        ELSE trashed_at
      END,
      expires_reminder_at = CASE
        WHEN ${expiresReminderAt !== undefined} THEN ${expiresReminderAt ?? null}::date
        ELSE expires_reminder_at
      END,
      updated_at = now()
    WHERE id = ${id} AND user_id = ${user.id}
    RETURNING id, title, content, tags, template, is_encrypted, is_pinned,
              is_trashed, trashed_at, expires_reminder_at, shared_id, created_at, updated_at
  `;

  return NextResponse.json({ note: rows[0] });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: 'Invalid note ID' }, { status: 400 });
  }

  const { searchParams } = new URL(req.url);
  const permanent = searchParams.get('permanent') === 'true';
  const sql = getSql();

  if (permanent) {
    const deleted = await sql`
      DELETE FROM public.notes
      WHERE id = ${id} AND user_id = ${user.id}
      RETURNING id
    `;
    if (deleted.length === 0) return NextResponse.json({ error: 'Note not found' }, { status: 404 });
    return NextResponse.json({ ok: true, permanent: true });
  }

  const trashed = await sql`
    UPDATE public.notes
    SET is_trashed = true, trashed_at = now(), updated_at = now()
    WHERE id = ${id} AND user_id = ${user.id}
    RETURNING id
  `;
  if (trashed.length === 0) return NextResponse.json({ error: 'Note not found' }, { status: 404 });
  return NextResponse.json({ ok: true, permanent: false });
}
