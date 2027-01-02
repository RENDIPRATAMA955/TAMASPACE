-- PRATAMA SPACE: Google accounts, public profiles, comments and threaded replies
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  display_name text not null default 'Pengguna',
  avatar_url text,
  bio varchar(240) not null default '',
  points integer not null default 0 check (points >= 0),
  level text not null default 'Pemula',
  points_updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[a-z0-9_]{3,20}$'),
  constraint profiles_display_name_length check (char_length(trim(display_name)) between 2 and 40)
);
create unique index if not exists profiles_username_lower_uidx on public.profiles (lower(username));
create index if not exists profiles_created_at_idx on public.profiles(created_at desc);

create or replace function public.make_profile_for_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  base_name text;
  candidate text;
  suffix text;
begin
  base_name := lower(regexp_replace(coalesce(split_part(new.email, '@', 1), 'learner'), '[^a-z0-9_]', '', 'g'));
  base_name := left(base_name, 14);
  if length(base_name) < 3 then base_name := 'user'; end if;
  candidate := base_name;
  if exists (select 1 from public.profiles where lower(username) = candidate) then
    suffix := substr(replace(new.id::text, '-', ''), 1, 5);
    candidate := left(base_name, 14) || '_' || suffix;
  end if;
  insert into public.profiles(id, username, display_name, avatar_url)
  values (
    new.id,
    candidate,
    left(coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), nullif(trim(new.raw_user_meta_data->>'name'), ''), split_part(coalesce(new.email, 'Pengguna'), '@', 1)), 40),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile after insert on auth.users
for each row execute procedure public.make_profile_for_new_user();

create table if not exists public.community_comments (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  parent_id uuid references public.community_comments(id) on delete cascade,
  content varchar(1000) not null check (char_length(trim(content)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists community_comments_created_idx on public.community_comments(created_at desc);
create index if not exists community_comments_parent_idx on public.community_comments(parent_id, created_at);

alter table public.profiles enable row level security;
alter table public.community_comments enable row level security;
drop policy if exists "Public profiles are readable" on public.profiles;
create policy "Public profiles are readable" on public.profiles for select to anon, authenticated using (true);
drop policy if exists "Users create own profile" on public.profiles;
create policy "Users create own profile" on public.profiles for insert to authenticated with check (auth.uid() = id);
drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "Public can read comments" on public.community_comments;
create policy "Public can read comments" on public.community_comments for select to anon, authenticated using (true);
drop policy if exists "Signed-in users can comment as themselves" on public.community_comments;
create policy "Signed-in users can comment as themselves" on public.community_comments for insert to authenticated with check (auth.uid() = author_id);
drop policy if exists "Authors can delete own comments" on public.community_comments;
create policy "Authors can delete own comments" on public.community_comments for delete to authenticated using (auth.uid() = author_id);

grant select on public.profiles, public.community_comments to anon, authenticated;
grant insert, update on public.profiles to authenticated;
grant insert, delete on public.community_comments to authenticated;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('profile-avatars', 'profile-avatars', true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
drop policy if exists "Avatar images are public" on storage.objects;
create policy "Avatar images are public" on storage.objects for select using (bucket_id = 'profile-avatars');
drop policy if exists "Users upload their own avatar" on storage.objects;
create policy "Users upload their own avatar" on storage.objects for insert to authenticated with check (bucket_id = 'profile-avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Users update their own avatar" on storage.objects;
create policy "Users update their own avatar" on storage.objects for update to authenticated using (bucket_id = 'profile-avatars' and (storage.foldername(name))[1] = auth.uid()::text) with check (bucket_id = 'profile-avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Users delete their own avatar" on storage.objects;
create policy "Users delete their own avatar" on storage.objects for delete to authenticated using (bucket_id = 'profile-avatars' and (storage.foldername(name))[1] = auth.uid()::text);


-- ===== Login Google wajib (sama dengan supabase/migrations/20261206_login_gate.sql) =====
-- PRATAMA SPACE: login Google wajib untuk fitur utama
-- 1) Data belajar/tugas disinkronkan per akun (tabel user_data, hanya pemilik yang bisa baca/tulis).
-- 2) Profil dan komentar hanya bisa dibaca setelah login; tamu hanya mendapat 3 komentar teratas lewat fungsi community_preview().
-- Jalankan di Supabase Dashboard -> SQL Editor. Aman dijalankan berulang.

-- ---------- Sinkron data per akun ----------
create table if not exists public.user_data (
  user_id uuid not null references auth.users(id) on delete cascade,
  key text not null check (char_length(key) between 1 and 80),
  value jsonb not null check (pg_column_size(value) < 500000),
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.user_data enable row level security;

drop policy if exists "Users read own data" on public.user_data;
create policy "Users read own data" on public.user_data for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Users insert own data" on public.user_data;
create policy "Users insert own data" on public.user_data for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users update own data" on public.user_data;
create policy "Users update own data" on public.user_data for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users delete own data" on public.user_data;
create policy "Users delete own data" on public.user_data for delete to authenticated using (auth.uid() = user_id);

revoke all on public.user_data from anon;
grant select, insert, update, delete on public.user_data to authenticated;

-- ---------- Profil dan komentar: hanya untuk yang sudah login ----------
drop policy if exists "Public profiles are readable" on public.profiles;
drop policy if exists "Signed-in users can read profiles" on public.profiles;
create policy "Signed-in users can read profiles" on public.profiles for select to authenticated using (true);

drop policy if exists "Public can read comments" on public.community_comments;
drop policy if exists "Signed-in users can read comments" on public.community_comments;
create policy "Signed-in users can read comments" on public.community_comments for select to authenticated using (true);

revoke select on public.profiles, public.community_comments from anon;
grant select on public.profiles, public.community_comments to authenticated;

-- ---------- Pratinjau untuk tamu: 3 komentar utama terbaru (tanpa balasan, tanpa ID penulis) ----------
create or replace function public.community_preview(max_items integer default 3)
returns table (id uuid, content text, created_at timestamptz, username text, display_name text, avatar_url text)
language sql stable security definer set search_path = public
as $$
  select c.id, c.content::text, c.created_at, p.username, p.display_name, p.avatar_url
  from public.community_comments c
  join public.profiles p on p.id = c.author_id
  where c.parent_id is null
  order by c.created_at desc
  limit least(greatest(coalesce(max_items, 3), 1), 3)
$$;
revoke all on function public.community_preview(integer) from public;
grant execute on function public.community_preview(integer) to anon, authenticated;
