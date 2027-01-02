-- PRATAMA SPACE: batasi kenaikan poin peringkat di sisi server.
-- Masalah: poin dihitung di browser (localStorage) lalu dikirim langsung ke profiles.points,
-- jadi siapa pun bisa mengirim angka besar (mis. 50.000) dan langsung jadi Master.
-- Perbaikan: trigger membatasi kenaikan poin sesuai waktu sejak poin terakhir berubah,
-- dan level selalu dihitung ulang di server. Aman dijalankan berulang.
-- Jalankan di Supabase Dashboard -> SQL Editor.

alter table public.profiles add column if not exists points_updated_at timestamptz not null default now();

create or replace function public.guard_profile_points()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  max_per_second constant numeric := 8;   -- kuis memberi +10 (+5 bonus streak) per jawaban
  allowance integer;
begin
  -- service role / dashboard (tanpa auth.uid) boleh mengatur poin apa adanya
  if auth.uid() is not null and new.points is distinct from old.points then
    if new.points > old.points then
      allowance := floor(greatest(extract(epoch from (now() - old.points_updated_at)), 0) * max_per_second);
      new.points := least(new.points, old.points + allowance);
    end if;
    if new.points <> old.points then
      new.points_updated_at := now();
    else
      new.points_updated_at := old.points_updated_at;
    end if;
  else
    new.points_updated_at := old.points_updated_at;
  end if;

  new.level := case
    when new.points >= 1200 then 'Master'
    when new.points >= 800 then 'Mahir'
    when new.points >= 500 then 'Menengah'
    when new.points >= 250 then 'Pembelajar'
    when new.points >= 100 then 'Penjelajah'
    else 'Pemula'
  end;
  return new;
end;
$$;

drop trigger if exists guard_profile_points_trg on public.profiles;
create trigger guard_profile_points_trg before update on public.profiles
for each row execute procedure public.guard_profile_points();

-- Opsional (jalankan manual setelah dicek): turunkan poin yang sudah terlanjur janggal.
-- update public.profiles set points = 0 where points >= 50000;
