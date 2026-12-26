import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSql } from '@/lib/db';
import { verifySecret } from '@/lib/vault-crypto';

export const dynamic = 'force-dynamic';

const unlockSchema = z.object({
  passcode: z.string().min(1).max(100),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ sharedId: string }> }
) {
  const { sharedId } = await context.params;
  if (!sharedId || sharedId.length < 6 || sharedId.length > 64) {
    return NextResponse.json({ error: 'Invalid share link.' }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = unlockSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Passcode is required.' }, { status: 400 });
  }

  const sql = getSql();
  const rows = await sql`
    SELECT id, content, is_encrypted, passcode_hash, max_views, view_count, expires_at
    FROM public.shared_notes
    WHERE id = ${sharedId}
    LIMIT 1
  `;

  if (rows.length === 0) {
    return NextResponse.json({ error: 'This link no longer exists.' }, { status: 404 });
  }

  const row = rows[0];
  if (row.expires_at && new Date(row.expires_at).getTime() < Date.now()) {
    return NextResponse.json({ error: 'This share link has expired.' }, { status: 410 });
  }

  const maxViews = Number(row.max_views || 0);
  const viewCount = Number(row.view_count || 0);
  if (maxViews > 0 && viewCount >= maxViews) {
    return NextResponse.json({ error: 'This share link has reached its view limit.' }, { status: 410 });
  }

  const ua = (req.headers.get('user-agent') || 'unknown').slice(0, 180);

  if (row.passcode_hash) {
    const ok = await verifySecret(parsed.data.passcode.trim(), String(row.passcode_hash));
    if (!ok) {
      await sql`
        INSERT INTO public.share_view_logs (shared_id, event_type, user_agent)
        VALUES (${sharedId}, 'passcode_failed', ${ua})
      `;
      return NextResponse.json({ error: 'Incorrect passcode. Please try again.' }, { status: 403 });
    }
  }

  // Atomic conditional increment so concurrent requests cannot bypass max_views
  const updated = await sql`
    UPDATE public.shared_notes
    SET view_count = view_count + 1, updated_at = now()
    WHERE id = ${sharedId}
      AND (max_views = 0 OR view_count < max_views)
    RETURNING view_count, max_views
  `;

  if (updated.length === 0) {
    return NextResponse.json({ error: 'This share link has reached its view limit.' }, { status: 410 });
  }

  const nextViews = Number(updated[0].view_count);
  const burned = maxViews > 0 && nextViews >= maxViews;

  await sql`
    INSERT INTO public.share_view_logs (shared_id, event_type, user_agent)
    VALUES (${sharedId}, ${burned ? 'burned' : 'unlocked'}, ${ua})
  `;

  return NextResponse.json({
    success: true,
    content: row.content,
    isEncrypted: Boolean(row.is_encrypted),
    burned,
    viewsRemaining: maxViews > 0 ? Math.max(0, maxViews - nextViews) : null,
  });
}
