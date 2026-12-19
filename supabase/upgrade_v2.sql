-- Curio v2 Upgrade Migration
-- Run this once in Supabase Dashboard -> SQL Editor (safe to re-run)

-- 1. Add rich Bento Studio columns to topics
alter table public.topics
  add column if not exists image_url text,
  add column if not exists study_roadmap jsonb,
  add column if not exists flashcards jsonb,
  add column if not exists last_reviewed_at timestamptz;

-- 2. Allow 'saved' status for the Save-for-Later Queue
alter table public.topics
  drop constraint if exists topics_status_check;

alter table public.topics
  add constraint topics_status_check
  check (status in ('active', 'completed', 'skipped', 'dropped', 'saved'));

-- 3. Ensure authenticated role has full table permissions (RLS enforces per-user ownership)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.topics, public.sources, public.exams, public.questions to authenticated;
