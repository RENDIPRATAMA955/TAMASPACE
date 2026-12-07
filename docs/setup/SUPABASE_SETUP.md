# Setup Google Login, Profil, dan Komunitas — PRATAMA SPACE

## 1. Jalankan migrasi database
Buka Supabase Dashboard → SQL Editor. Salin seluruh isi file `database/schema/community-schema.sql`, lalu Run. Jika setup komunitas sudah pernah dijalankan, cukup jalankan `database/migrations/20261206_login_gate.sql` (membuat tabel `user_data`, mengunci baca profil/komentar untuk tamu, dan membuat fungsi `community_preview`). Skrip ini membuat profil publik, username unik, komentar bertingkat, aturan Row Level Security, dan bucket foto profil.

## 2. Aktifkan Google Login di Supabase
1. Buka Authentication → Providers → Google, lalu aktifkan Google.
2. Buat OAuth Client ID bertipe Web di Google Cloud Console.
3. Masukkan Client ID dan Client Secret ke provider Google di Supabase.
4. Tambahkan callback URL yang ditampilkan Supabase ke Authorized redirect URIs pada Google Cloud.
5. Di Supabase Authentication → URL Configuration, set Site URL ke `https://rendipratama955.github.io`.
6. Tambahkan redirect URL `https://rendipratama955.github.io/TAMASPACE/**` ke daftar Redirect URLs.

Jangan masukkan Google Client Secret ke repository. Simpan hanya di pengaturan provider Supabase.

## 3. Cek konfigurasi frontend
`scripts/services/supabase-config.js` harus berisi Project URL dan publishable/anon key yang cocok dengan proyek Supabase. Jangan pernah memakai service_role/secret key di browser.

## 4. Perilaku aplikasi
- **Login Google wajib** untuk Belajar, Workspace, dan Profil. Tanpa login, halaman tampil blur dengan kartu "Masuk dengan Google" (`scripts/services/auth-gate.js`; daftar halaman terkunci ada di `LOCKED_PAGES`).
- Tetap terbuka untuk tamu: Beranda, Tentang/Keahlian/Proyek/Kontak, dan 3 komentar teratas di Komunitas (sisanya blur).
- Setelah login, progres belajar, poin, tugas, dan catatan disinkronkan ke akun lewat tabel `user_data` (daftar kunci di `SYNC_KEYS`). Data di perangkat digabung saat login pertama: data akun menang bila sudah ada, jika tidak data perangkat diunggah.
- Login Google membuka kolom komentar, balasan, dan profil pengguna.
- Username 3–20 karakter: huruf kecil, angka, garis bawah; unik tanpa membedakan kapital.
- Nama tampilan 2–40 karakter; bio maksimal 240 karakter.
- ID profil adalah UUID permanen dari Supabase Auth.
- Email login tidak ditampilkan di profil publik.
- Pemilik akun dapat mengedit profil dan menghapus komentarnya sendiri.

## 5. Catatan keamanan dan pengujian
Semua tabel memakai Row Level Security. Pengguna hanya dapat mengubah profil sendiri dan menghapus komentar sendiri. Membaca profil dan komentar membutuhkan sesi login (tamu hanya mendapat 3 komentar utama lewat fungsi `community_preview`), begitu juga menulis. Blur di browser hanya efek tampilan; pembatasan data yang sebenarnya ada di aturan RLS ini.
Setelah konfigurasi Google OAuth dan migrasi SQL selesai, uji login, logout, username duplikat, edit foto, komentar, balasan, dan akses profil dari browser lain.
