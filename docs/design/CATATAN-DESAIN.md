# Catatan Desain PRATAMA SPACE

Website ini sebelumnya bernama PUSATKITA. Nama repositori dan beberapa nama internal (misalnya `PUSATKITA_SUPABASE_CONFIG` dan kunci localStorage `pusatkita-*`) masih memakai nama lama agar data pengguna dan konfigurasi tidak rusak.

## Konsep: ruang belajar pribadi
Situs dibuat seperti aplikasi, bukan brosur portofolio. Fitur utamanya belajar (Flashcards kanji), bekerja (Workspace), dan komunitas (Guestbook). Portofolio dan profil jadi satu tab.

## Navigasi
- Lima tab bawah: Beranda, Belajar, Workspace, Komunitas, Profil. Dibuat oleh `scripts/core/app-shell.js` di semua halaman, jadi mengubah menu cukup di satu tempat.
- Tentang, Keahlian, Proyek, dan Kontak ada di bawah tab Profil dan punya tombol kembali.
- Bingkai seragam dari navbar sampai tab bawah: header, menu, pemutar musik, latar, dan footer ada di `styles/layout/chrome.css` + `scripts/core/chrome.js`, dipakai semua halaman termasuk Flashcards. Ikon menu HP yang tampil sebagai kotak putih sudah diperbaiki.
- Setiap tab masih halaman HTML sendiri (bukan satu halaman). Rasa "tanpa reload" datang dari View Transitions (`@view-transition` di `styles/layout/app-shell.css`) dan tab bar yang tetap di tempat.

## Beranda (dashboard)
- Sapaan menurut jam dan tanggal.
- Progres kartu dikuasai, poin, dan level, dibaca dari localStorage Flashcards (`pusatkita-flashcards-v1`, `pusatkita-flashcards-score-v1`).
- Daftar tugas dari Workspace (`pusatkita-tasks`), bisa dicentang langsung.
- Jalan pintas ke kuis, timer fokus, catatan, dan komunitas.
- Urutan level di `scripts/core/app-shell.js` harus sama dengan `scripts/features/learning/flashcards.js`.
- Intro sinematik tetap diputar sekali per tab (`?intro` untuk memutar ulang, tersedia di Profil).

## Tampilan
- Dark futuristic: latar hitam-biru, cahaya biru lembut, bintang, panel kaca.
- Kartu dashboard memakai kelas berawalan `as-` agar tidak bentrok dengan `styles/core/style.css` dan `styles/pages/learning/flashcards.css`.
- Mendukung `prefers-reduced-motion` dan area aman iPhone (`viewport-fit=cover`).

## Foto
- Foto utama: `foto-rendi.png`, dipakai di Profil dan Tentang. Naikkan parameter `?v=` saat foto diganti.

## PWA
- `manifest.webmanifest` dan ikon di `assets/icons/` (dibuat dari huruf "P" dengan cincin cyan).
- `sw.js`: halaman memakai jaringan dulu, file statis memakai cache lalu diperbarui di latar belakang. Audio dan layanan luar (Supabase, Google Fonts) tidak di-cache.

## Catatan teknis
- Bug halaman kosong: `style.css` menyembunyikan isi sampai section diberi class `visible`, tetapi tidak ada kode yang menambahkannya sejak situs dipecah per halaman. Diperbaiki di `multipage.css`.
