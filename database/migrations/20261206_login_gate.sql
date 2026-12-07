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
