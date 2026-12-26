import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser } from '@/lib/auth/server';
import { getSql } from '@/lib/db';
import { deleteVaultObject, isStorageConfigured } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: 'Invalid file ID' }, { status: 400 });
  }

  const sql = getSql();
  const rows = await sql`
    DELETE FROM public.vault_files
    WHERE id = ${id} AND user_id = ${user.id}
    RETURNING object_key
  `;

  if (rows.length === 0) {
    return NextResponse.json({ error: 'File not found' }, { status: 404 });
  }

  if (isStorageConfigured()) {
    try {
      await deleteVaultObject(String(rows[0].object_key));
    } catch (err) {
      console.error('Object delete warning:', err instanceof Error ? err.message : 'unknown');
    }
  }

  return NextResponse.json({ ok: true });
}
