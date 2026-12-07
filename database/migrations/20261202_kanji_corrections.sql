-- PRATAMA ACADEMY: persistent Kanji quiz correction history
-- Apply this migration in the Supabase SQL Editor for project ybcxcopkjgayqjnuxdwd.

create table if not exists public.kanji_corrections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  jlpt_level text not null check (jlpt_level in ('N5', 'N4')),
  kanji text not null,
  question_type text not null check (question_type in ('meaning', 'onyomi', 'kunyomi')),
  chosen_answer text not null,
  correct_answer text not null,
  wrong_count integer not null default 1 check (wrong_count >= 1),
  retry_correct_count integer not null default 0 check (retry_correct_count >= 0),
  resolved boolean not null default false,
  first_wrong_at timestamptz not null default now(),
  last_wrong_at timestamptz not null default now(),
  last_correct_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint kanji_corrections_user_level_question_unique
    unique (user_id, jlpt_level, kanji, question_type)
);

create index if not exists kanji_corrections_user_level_idx
  on public.kanji_corrections (user_id, jlpt_level, resolved, last_wrong_at desc);

alter table public.kanji_corrections enable row level security;

drop policy if exists "Users can view their own Kanji corrections" on public.kanji_corrections;
create policy "Users can view their own Kanji corrections"
  on public.kanji_corrections for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can add their own Kanji corrections" on public.kanji_corrections;
create policy "Users can add their own Kanji corrections"
  on public.kanji_corrections for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own Kanji corrections" on public.kanji_corrections;
create policy "Users can update their own Kanji corrections"
  on public.kanji_corrections for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own Kanji corrections" on public.kanji_corrections;
create policy "Users can delete their own Kanji corrections"
  on public.kanji_corrections for delete
  to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.kanji_corrections to authenticated;

create or replace function public.set_kanji_corrections_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_kanji_corrections_updated_at on public.kanji_corrections;
create trigger set_kanji_corrections_updated_at
before update on public.kanji_corrections
for each row execute function public.set_kanji_corrections_updated_at();
