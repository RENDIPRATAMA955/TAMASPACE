-- PUSATKITA Guestbook schema
-- Run this script in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.guestbook_entries (
  id uuid primary key default gen_random_uuid(),
  name varchar(40) not null check (char_length(trim(name)) between 2 and 40),
  message varchar(500) not null check (char_length(trim(message)) between 5 and 500),
  created_at timestamptz not null default now(),
  is_approved boolean not null default false
);

create index if not exists guestbook_entries_public_created_idx
  on public.guestbook_entries (created_at desc)
  where is_approved = true;

alter table public.guestbook_entries enable row level security;

-- Anyone can read only entries explicitly approved by an administrator.
drop policy if exists "Public can read approved guestbook entries" on public.guestbook_entries;
create policy "Public can read approved guestbook entries"
  on public.guestbook_entries for select
  to anon, authenticated
  using (is_approved = true);

-- Visitors may submit entries, but cannot approve or publish them themselves.
drop policy if exists "Visitors can submit pending guestbook entries" on public.guestbook_entries;
create policy "Visitors can submit pending guestbook entries"
  on public.guestbook_entries for insert
  to anon, authenticated
  with check (
    is_approved = false
    and char_length(trim(name)) between 2 and 40
    and char_length(trim(message)) between 5 and 500
  );

grant select, insert on public.guestbook_entries to anon, authenticated;
