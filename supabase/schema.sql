-- Curio — Random Learning & Mastery
-- Run this SQL once in your Supabase Dashboard -> SQL Editor

create extension if not exists "pgcrypto";

-- 1. Topics table
create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  wiki_page_id bigint,
  category text not null default 'General Knowledge',
  teaser text not null default '',
  study_time text not null default '20–30 min',
  wiki_url text,
  wiki_extract text,
  image_url text,
  study_roadmap jsonb,
  flashcards jsonb,
  status text not null check (status in ('active', 'completed', 'skipped', 'dropped', 'saved')),
  notes text not null default '',
  best_score integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  last_reviewed_at timestamptz
);

-- Enforce at most ONE active topic per user at the database level
create unique index if not exists topics_one_active_per_user
  on public.topics (user_id)
  where (status = 'active');

create index if not exists topics_user_status_idx
  on public.topics (user_id, status);

create index if not exists topics_user_wiki_page_idx
  on public.topics (user_id, wiki_page_id);

-- 2. Study sources table
create table if not exists public.sources (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  url text not null,
  source_type text not null check (source_type in ('wiki', 'article', 'video')),
  description text,
  channel_or_site text,
  thumbnail_url text,
  duration text,
  created_at timestamptz not null default now()
);

create index if not exists sources_topic_idx
  on public.sources (topic_id);

-- 3. Exams table
create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  attempt_number integer not null default 1,
  status text not null default 'in_progress' check (status in ('in_progress', 'submitted')),
  correct_count integer,
  total_questions integer not null default 10,
  score_percent integer,
  passed boolean,
  created_at timestamptz not null default now(),
  submitted_at timestamptz
);

create index if not exists exams_topic_idx
  on public.exams (topic_id, attempt_number desc);

create index if not exists exams_user_idx
  on public.exams (user_id, created_at desc);

-- 4. Questions table
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  order_index integer not null,
  question_text text not null,
  options jsonb not null,
  correct_index integer not null check (correct_index >= 0 and correct_index <= 3),
  selected_index integer check (selected_index >= 0 and selected_index <= 3),
  explanation text not null,
  concept_tag text not null default 'Core Concept',
  is_correct boolean
);

create index if not exists questions_exam_idx
  on public.questions (exam_id, order_index asc);

create index if not exists questions_topic_idx
  on public.questions (topic_id);

-- Auto-update updated_at on topics
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_topics_updated_at on public.topics;
create trigger set_topics_updated_at
  before update on public.topics
  for each row execute function public.handle_updated_at();

-- Grant table permissions to authenticated users (RLS still enforces row-level ownership)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.topics, public.sources, public.exams, public.questions to authenticated;

-- Enable Row Level Security (RLS)
alter table public.topics enable row level security;
alter table public.sources enable row level security;
alter table public.exams enable row level security;
alter table public.questions enable row level security;

-- RLS Policies: each authenticated user can only access their own rows
drop policy if exists "Users manage own topics" on public.topics;
create policy "Users manage own topics"
  on public.topics
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own sources" on public.sources;
create policy "Users manage own sources"
  on public.sources
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own exams" on public.exams;
create policy "Users manage own exams"
  on public.exams
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own questions" on public.questions;
create policy "Users manage own questions"
  on public.questions
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
