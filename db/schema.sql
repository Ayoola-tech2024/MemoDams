-- MemoDams Neon Postgres Schema (idempotent)
-- Compatible with Neon Realtime (no RLS; authorization enforced per query via verified session user_id)

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.users_profile (
  user_id TEXT PRIMARY KEY,
  display_name TEXT,
  email TEXT,
  bio TEXT DEFAULT '',
  birthday DATE,
  avatar_url TEXT,
  plan_id TEXT NOT NULL DEFAULT 'free' CHECK (plan_id IN ('free', 'pro', 'family')),
  security_question TEXT,
  security_answer_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  tags TEXT[] NOT NULL DEFAULT '{}',
  template TEXT,
  is_encrypted BOOLEAN NOT NULL DEFAULT false,
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  is_trashed BOOLEAN NOT NULL DEFAULT false,
  trashed_at TIMESTAMPTZ,
  expires_reminder_at DATE,
  shared_id TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notes_user_updated
  ON public.notes (user_id, is_trashed, is_pinned DESC, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.shared_notes (
  id TEXT PRIMARY KEY,
  note_id UUID NOT NULL REFERENCES public.notes(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  author_name TEXT,
  is_encrypted BOOLEAN NOT NULL DEFAULT false,
  passcode_hash TEXT,
  max_views INT NOT NULL DEFAULT 0 CHECK (max_views >= 0),
  view_count INT NOT NULL DEFAULT 0 CHECK (view_count >= 0),
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shared_notes_owner
  ON public.shared_notes (owner_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.share_view_logs (
  id BIGSERIAL PRIMARY KEY,
  shared_id TEXT NOT NULL REFERENCES public.shared_notes(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN ('viewed', 'unlocked', 'passcode_failed', 'burned', 'revoked')),
  user_agent TEXT,
  viewed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_share_view_logs_shared
  ON public.share_view_logs (shared_id, viewed_at DESC);

CREATE TABLE IF NOT EXISTS public.vault_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  note_id UUID REFERENCES public.notes(id) ON DELETE SET NULL,
  object_key TEXT NOT NULL UNIQUE,
  file_name TEXT NOT NULL,
  content_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL CHECK (size_bytes >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_vault_files_user
  ON public.vault_files (user_id, created_at DESC);
