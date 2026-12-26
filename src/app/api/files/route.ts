import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { getSessionUser } from '@/lib/auth/server';
import { getSql } from '@/lib/db';
import { getVaultDownloadUrl, isStorageConfigured, uploadVaultObject } from '@/lib/storage';
import { sanitizeFileName } from '@/lib/share-utils';

export const dynamic = 'force-dynamic';

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB per upload

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const sql = getSql();
  const rows = await sql`
    SELECT id, note_id, object_key, file_name, content_type, size_bytes, created_at
    FROM public.vault_files
    WHERE user_id = ${user.id}
    ORDER BY created_at DESC
    LIMIT 100
  `;

  const storageReady = isStorageConfigured();
  const files = await Promise.all(
    rows.map(async (row) => {
      let downloadUrl: string | null = null;
      if (storageReady) {
        try {
          downloadUrl = await getVaultDownloadUrl(String(row.object_key), String(row.file_name), 900);
        } catch {
          downloadUrl = null;
        }
      }
      return {
        id: row.id,
        note_id: row.note_id,
        file_name: row.file_name,
        content_type: row.content_type,
        size_bytes: Number(row.size_bytes),
        created_at: row.created_at,
        download_url: downloadUrl,
      };
    })
  );

  const totalBytes = files.reduce((acc, f) => acc + f.size_bytes, 0);
  return NextResponse.json({ files, totalBytes, storageReady });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  if (!isStorageConfigured()) {
    return NextResponse.json({ error: 'Object Storage is not configured.' }, { status: 503 });
  }

  const formData = await req.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: 'Expected multipart/form-data.' }, { status: 400 });
  }

  const file = formData.get('file');
  const noteIdRaw = formData.get('noteId');
  const noteId = typeof noteIdRaw === 'string' && noteIdRaw.length > 0 ? noteIdRaw : null;

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'File is required.' }, { status: 400 });
  }
  if (file.size === 0 || file.size > MAX_FILE_BYTES) {
    return NextResponse.json({ error: 'File size must be between 1 byte and 10 MB.' }, { status: 400 });
  }

  const safeName = sanitizeFileName(file.name);
  const objectKey = `users/${user.id}/${randomUUID()}-${safeName}`;
  const contentType = file.type || 'application/octet-stream';
  const bytes = new Uint8Array(await file.arrayBuffer());

  await uploadVaultObject(objectKey, bytes, contentType);

  const sql = getSql();
  const rows = await sql`
    INSERT INTO public.vault_files (user_id, note_id, object_key, file_name, content_type, size_bytes)
    VALUES (${user.id}, ${noteId}::uuid, ${objectKey}, ${safeName}, ${contentType}, ${file.size})
    RETURNING id, note_id, object_key, file_name, content_type, size_bytes, created_at
  `;

  const row = rows[0];
  const downloadUrl = await getVaultDownloadUrl(objectKey, safeName, 900);

  return NextResponse.json(
    {
      file: {
        id: row.id,
        note_id: row.note_id,
        file_name: row.file_name,
        content_type: row.content_type,
        size_bytes: Number(row.size_bytes),
        created_at: row.created_at,
        download_url: downloadUrl,
      },
    },
    { status: 201 }
  );
}
