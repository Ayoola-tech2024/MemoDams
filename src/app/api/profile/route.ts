import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser } from '@/lib/auth/server';
import { getSql } from '@/lib/db';
import { hashSecret } from '@/lib/vault-crypto';

export const dynamic = 'force-dynamic';

const updateProfileSchema = z.object({
  displayName: z.string().trim().min(1).max(120).optional(),
  bio: z.string().max(1000).optional(),
  birthday: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  avatarUrl: z.string().url().max(500).nullable().optional(),
  securityQuestion: z.string().trim().min(4).max(200).optional(),
  securityAnswer: z.string().trim().min(2).max(200).optional(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const sql = getSql();
  const rows = await sql`
    SELECT user_id, display_name, email, bio, birthday, avatar_url, plan_id,
           security_question, created_at, updated_at
    FROM public.users_profile
    WHERE user_id = ${user.id}
    LIMIT 1
  `;

  if (rows.length === 0) {
    await sql`
      INSERT INTO public.users_profile (user_id, display_name, email, avatar_url)
      VALUES (${user.id}, ${user.name}, ${user.email}, ${user.image})
      ON CONFLICT (user_id) DO NOTHING
    `;
    return NextResponse.json({
      profile: {
        user_id: user.id,
        display_name: user.name,
        email: user.email,
        bio: '',
        birthday: null,
        avatar_url: user.image,
        plan_id: 'free',
        has_security_question: false,
        security_question: null,
      },
    });
  }

  const row = rows[0];
  return NextResponse.json({
    profile: {
      user_id: row.user_id,
      display_name: row.display_name || user.name,
      email: row.email || user.email,
      bio: row.bio || '',
      birthday: row.birthday,
      avatar_url: row.avatar_url || user.image,
      plan_id: row.plan_id,
      has_security_question: Boolean(row.security_question),
      security_question: row.security_question || null,
      created_at: row.created_at,
      updated_at: row.updated_at,
    },
  });
}

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid profile data', details: parsed.error.flatten() }, { status: 400 });
  }

  const { displayName, bio, birthday, avatarUrl, securityQuestion, securityAnswer } = parsed.data;
  const answerHash = securityAnswer ? await hashSecret(securityAnswer.toLowerCase()) : null;

  const sql = getSql();
  const rows = await sql`
    INSERT INTO public.users_profile (user_id, display_name, email, bio, birthday, avatar_url, security_question, security_answer_hash)
    VALUES (
      ${user.id},
      ${displayName ?? user.name},
      ${user.email},
      ${bio ?? ''},
      ${birthday ?? null},
      ${avatarUrl ?? user.image},
      ${securityQuestion ?? null},
      ${answerHash}
    )
    ON CONFLICT (user_id) DO UPDATE SET
      display_name = COALESCE(${displayName ?? null}, public.users_profile.display_name),
      bio = COALESCE(${bio ?? null}, public.users_profile.bio),
      birthday = COALESCE(public.users_profile.birthday, ${birthday ?? null}::date),
      avatar_url = COALESCE(${avatarUrl ?? null}, public.users_profile.avatar_url),
      security_question = COALESCE(${securityQuestion ?? null}, public.users_profile.security_question),
      security_answer_hash = COALESCE(${answerHash}, public.users_profile.security_answer_hash),
      updated_at = now()
    RETURNING user_id, display_name, email, bio, birthday, avatar_url, plan_id, security_question, updated_at
  `;

  return NextResponse.json({ profile: rows[0] });
}
