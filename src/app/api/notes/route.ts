import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser } from '@/lib/auth/server';
import { getSql } from '@/lib/db';

export const dynamic = 'force-dynamic';

const createNoteSchema = z.object({
  title: z.string().trim().min(1).max(200),
  content: z.string().min(1).max(200_000),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
  template: z.string().max(60).nullable().optional(),
  isEncrypted: z.boolean().optional(),
  isPinned: z.boolean().optional(),
  expiresReminderAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
});

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const trashed = searchParams.get('trashed') === 'true';
  const search = (searchParams.get('q') || '').trim();
  const limit = Math.min(Math.max(Number(searchParams.get('limit') || 100), 1), 200);

  const sql = getSql();
  const pattern = `%${search}%`;
  const notes = search
    ? await sql`
        SELECT id, title, content, tags, template, is_encrypted, is_pinned,
               is_trashed, trashed_at, expires_reminder_at, shared_id, created_at, updated_at
        FROM public.notes
        WHERE user_id = ${user.id}
          AND is_trashed = ${trashed}
          AND (title ILIKE ${pattern} OR (is_encrypted = false AND content ILIKE ${pattern}))
        ORDER BY is_pinned DESC, updated_at DESC
        LIMIT ${limit}
      `
    : await sql`
        SELECT id, title, content, tags, template, is_encrypted, is_pinned,
               is_trashed, trashed_at, expires_reminder_at, shared_id, created_at, updated_at
        FROM public.notes
        WHERE user_id = ${user.id}
          AND is_trashed = ${trashed}
        ORDER BY is_pinned DESC, updated_at DESC
        LIMIT ${limit}
      `;

  const countsRows = await sql`
    SELECT
      COUNT(*) FILTER (WHERE is_trashed = false)::int AS active_count,
      COUNT(*) FILTER (WHERE is_trashed = true)::int AS trashed_count,
      COUNT(*) FILTER (WHERE is_trashed = false AND is_encrypted = true)::int AS encrypted_count,
      COUNT(*) FILTER (WHERE is_trashed = false AND shared_id IS NOT NULL)::int AS shared_count
    FROM public.notes
    WHERE user_id = ${user.id}
  `;

  return NextResponse.json({
    notes,
    counts: countsRows[0] || { active_count: 0, trashed_count: 0, encrypted_count: 0, shared_count: 0 },
  });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = createNoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid note input', details: parsed.error.flatten() }, { status: 400 });
  }

  const { title, content, tags = [], template = null, isEncrypted = false, isPinned = false, expiresReminderAt = null } = parsed.data;
  const sql = getSql();

  const rows = await sql`
    INSERT INTO public.notes (user_id, title, content, tags, template, is_encrypted, is_pinned, expires_reminder_at)
    VALUES (${user.id}, ${title}, ${content}, ${tags}, ${template}, ${isEncrypted}, ${isPinned}, ${expiresReminderAt}::date)
    RETURNING id, title, content, tags, template, is_encrypted, is_pinned, is_trashed, trashed_at, expires_reminder_at, shared_id, created_at, updated_at
  `;

  return NextResponse.json({ note: rows[0] }, { status: 201 });
}
