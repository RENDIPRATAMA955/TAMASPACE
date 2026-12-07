# PRATAMA SPACE

**PRATAMA SPACE** adalah website pribadi Rendi Pratama: ruang untuk belajar bahasa Jepang, bekerja, berkomunitas, dan memperkenalkan diri dalam satu aplikasi web. Dibuat dengan HTML, CSS, dan JavaScript murni (tanpa framework, tanpa proses build), dan dapat dipasang di HP sebagai PWA.

🌐 **Website:** https://rendipratama955.github.io/TAMASPACE/

---

## Daftar isi

1. [Fitur dan halaman](#fitur-dan-halaman)
2. [Struktur folder](#struktur-folder)
3. [Alur kerja website](#alur-kerja-website)
4. [Cara menambah atau mengubah sesuatu](#cara-menambah-atau-mengubah-sesuatu)
5. [Menjalankan secara lokal](#menjalankan-secara-lokal)
6. [Pemeriksaan sebelum deploy](#pemeriksaan-sebelum-deploy)
7. [Deployment dan otomatisasi](#deployment-dan-otomatisasi)
8. [Konfigurasi akun, komunitas, dan data keuangan](#konfigurasi-akun-komunitas-dan-data-keuangan)
9. [Catatan sumber data Kanji](#catatan-sumber-data-kanji)

---

## Fitur dan halaman

Semua halaman HTML sengaja tetap berada di **root** repositori supaya alamat (URL) situs, tautan antarhalaman, shortcut PWA, dan bookmark pengguna tidak berubah.

| Tab bawah | Halaman | Isi |
| --- | --- | --- |
| **Beranda** | `index.html`, `peringkat.html` | Dashboard: sapaan, progres belajar, poin dan level, daftar tugas, berita, dan peringkat. |
| **Financial** | `financial.html`, `replay.html` | Kurs JPY–IDR (Smiles) dan simulasi replay trading. |
| **Belanja** | `shopping.html` | Daftar belanja yang dapat diekspor menjadi gambar PNG. |
| **Belajar** | `belajar.html`, `flashcards.html`, `kosakata.html`, `tatabahasa.html` | Pusat belajar JLPT: Kanji N5/N4, kosakata N5/N4, dan tata bahasa N5. |
| **Workspace** | `workspace.html` | Timer fokus, catatan cepat, dan daftar tugas. |
| **Komunitas** | `guestbook.html` | Diskusi publik: komentar dan balasan (login Google untuk menulis). |
| **Profil** | `profil.html`, `tentang.html`, `keahlian.html`, `proyek.html`, `kontak.html` | Profil publik, pengaturan, dan sub-halaman portofolio. |

Halaman Belajar, Workspace, Profil, Replay, dan Peringkat memerlukan **login Google**. Tanpa login, isinya diburamkan dengan ajakan masuk.

---

## Struktur folder

```text
TAMASPACE/
├── index.html … workspace.html     16 halaman HTML (tetap di root, URL tidak berubah)
├── manifest.webmanifest            Identitas PWA (nama, ikon, shortcut)
├── sw.js                           Service worker: cache dan akses offline
├── README.md                       Dokumen ini
│
├── styles/                         Semua CSS
│   ├── core/                       style.css, multipage.css  → fondasi gaya semua halaman
│   ├── layout/                     chrome.css, app-shell.css → bingkai (header, footer) dan tab bawah
│   ├── effects/                    liquid-glass.css, kanji-motion.css → efek visual dan gerakan
│   └── pages/                      Gaya khusus per fitur
│       ├── learning/               flashcards, kanji-learning, kanji-card-design
│       ├── community/              community, ranking
│       ├── workspace/              workspace-timer
│       ├── finance/                financial, crypto-replay, replay-*, jpy-market, smiles-guide
│       └── shopping/               shopping
│
├── scripts/                        Semua JavaScript
│   ├── core/                       app-shell, app, chrome, page-navigation, i18n, sound-manager, settings
│   ├── services/                   auth-gate (login), supabase-config, academy-data (sinkronisasi Supabase)
│   ├── features/                   Logika per fitur
│   │   ├── learning/               belajar, flashcards, kanji-learning, kanji-motion, vocab, tata
│   │   ├── community/              community, ranking
│   │   ├── workspace/              workspace-timer
│   │   ├── finance/                financial-access, jpy-market, crypto-replay, replay-enhancements, replay-terminal
│   │   └── shopping/               shopping
│   └── automation/                 update-news.mjs, update-smiles-rate.py (dijalankan GitHub Actions, bukan di browser)
│
├── data/                           Data yang dibaca situs
│   ├── kanji/                      kanji-n4-data.js
│   ├── vocabulary/                 vocab-n4-data.js, vocab-n5-data.js
│   ├── grammar/                    tata-n5-data.js
│   ├── configuration/              forex-api-config.js, idr-api-config.js (alamat Worker)
│   ├── berita.json                 Berita (diisi otomatis)
│   └── smiles-jpy-idr.json         Kurs JPY–IDR (diisi otomatis)
│
├── assets/                         Media
│   ├── icons/                      Ikon PWA dan apple-touch-icon
│   ├── images/                     foto-rendi, pratama-welcome, smiles-logo
│   │   └── source/                 File sumber asli (tidak dimuat situs)
│   └── audio/                      musik.mp3 (belum dipakai halaman mana pun)
│
├── database/                       SQL untuk Supabase
│   ├── schema/                     supabase-schema.sql, community-schema.sql
│   └── migrations/                 Migrasi berurutan (tanggal di nama file)
│
├── workers/                        Cloudflare Worker (di-deploy terpisah, bukan bagian situs)
│   └── oanda-worker.js, twelvedata-worker.js
│
├── docs/
│   ├── setup/                      SUPABASE_SETUP.md, FOREX-SETUP.md
│   └── design/                     CATATAN-DESAIN.md
│
├── tests/check-references.mjs      Pemeriksa jalur file (lihat bagian Pemeriksaan)
└── .github/workflows/              Deploy GitHub Pages dan pembaruan data otomatis
```

Aturannya sederhana: **HTML di root, selain itu masuk folder menurut jenisnya** (`styles/`, `scripts/`, `data/`, `assets/`, `database/`). Berkas non-HTML baru di root akan ditandai oleh `tests/check-references.mjs`.

---

## Alur kerja website

### 1. Saat sebuah halaman dibuka

Setiap halaman HTML memuat kumpulan file dengan pola yang sama:

1. **CSS** — `styles/core` (fondasi) → `styles/layout` (bingkai dan tab bawah) → `styles/effects` → `styles/pages/<fitur>` (khusus halaman itu). Urutan penting: `chrome.css` harus dimuat tepat setelah `style.css`, dan `replay-fullscreen.css` paling akhir di halaman Replay.
2. **`scripts/core/*`** — `app-shell.js` membangun tab bawah, dashboard di Beranda, dan mendaftarkan service worker; `chrome.js` mengatur bingkai (menu, tahun di footer); `i18n.js` menerjemahkan teks; `sound-manager.js` menyediakan efek suara; `page-navigation.js` membuka halaman dari atas.
3. **`scripts/services/*`** — `supabase-config.js` berisi URL dan kunci publik Supabase; `auth-gate.js` memeriksa login.
4. **`data/*`** — halaman belajar memuat data materi (Kanji, kosakata, tata bahasa) sebagai file `.js` biasa.
5. **`scripts/features/<fitur>/*`** — logika khusus halaman tersebut (flashcards, timer, replay, dan seterusnya).

### 2. Login dan penguncian halaman

`scripts/services/auth-gate.js` membaca nama file halaman. Jika halaman ada di daftar `LOCKED_PAGES` (Belajar, Flashcards, Kosakata, Tata Bahasa, Workspace, Profil, Replay, Peringkat) dan pengguna belum login, isi halaman diburamkan dan muncul kartu **Masuk dengan Google**. Login memakai Supabase Auth; `scripts/features/community/community.js` mengelola profil publik, komentar, dan pencarian pengguna.

> `LOCKED_PAGES` dan peta tab di `scripts/core/app-shell.js` memakai **nama file halaman**. Karena itu halaman HTML sengaja tidak dipindah dari root.

### 3. Penyimpanan data

- **Progres belajar, tugas, catatan, dan poin** disimpan di `localStorage` browser (kunci seperti `pratama-kanji-progress-v1`). Dashboard di Beranda membaca kunci yang sama, sehingga progres langsung terlihat.
- **Setelah login**, data disinkronkan ke Supabase (tabel `user_data`, riwayat koreksi Kanji, profil, komentar). Skema ada di `database/`; Row Level Security memastikan setiap akun hanya mengakses datanya sendiri.
- **Tanpa login**, data tetap tersimpan per perangkat.

### 4. PWA dan offline

- `manifest.webmanifest` mendefinisikan ikon (`assets/icons/`), shortcut, dan mode aplikasi.
- `sw.js` menyimpan daftar `CORE` ke cache saat pertama dipasang. **Halaman** memakai jaringan dulu lalu cache sebagai cadangan; **file statis** tampil dari cache lalu diperbarui di latar belakang. Audio dan layanan luar (Supabase, Google Fonts, CDN) tidak di-cache.
- Jika Anda **menambah, memindah, atau mengganti nama file** yang perlu tersedia offline, perbarui daftar `CORE` di `sw.js` dan **naikkan `CACHE_VERSION`** supaya perangkat yang sudah memasang aplikasi mengambil versi terbaru.

### 5. Data otomatis (GitHub Actions)

| Workflow | Jadwal | Skrip | Hasil |
| --- | --- | --- | --- |
| `update-news.yml` | tiap 6 jam | `scripts/automation/update-news.mjs` | menulis `data/berita.json` (dibaca dashboard) |
| `smiles-rate.yml` | tiap 15 menit | `scripts/automation/update-smiles-rate.py` | menulis `data/smiles-jpy-idr.json` (dibaca `jpy-market.js`) |
| `deploy-pages.yml` | tiap push ke `main` | — | menerbitkan seluruh repositori ke GitHub Pages |

Dua workflow pertama memicu `deploy-pages.yml` setelah ada perubahan data.

### 6. Data keuangan (Replay dan kurs)

`replay.html` mengambil harga dari API publik (Binance) dan dari **Cloudflare Worker** milik Anda untuk XAU/USD dan USD/IDR. Kode Worker ada di `workers/`; alamat Worker diisi di `data/configuration/`. Rahasia (API key) disimpan sebagai Secret di Cloudflare, **bukan** di repositori. Langkah lengkap: `docs/setup/FOREX-SETUP.md`.

---

## Cara menambah atau mengubah sesuatu

**Menambah halaman baru**
1. Salin halaman yang mirip (mis. `workspace.html`) ke root dengan nama baru.
2. Letakkan CSS khusus di `styles/pages/<fitur>/` dan JS khusus di `scripts/features/<fitur>/`, lalu hubungkan dengan jalur dari root, misalnya `styles/pages/<fitur>/nama.css`.
3. Daftarkan halaman ke tab yang sesuai di `scripts/core/app-shell.js` (peta `TAB_OF`) dan, bila perlu login, ke `LOCKED_PAGES` di `scripts/services/auth-gate.js`.
4. Tambahkan ke `CORE` di `sw.js` dan naikkan `CACHE_VERSION`.
5. Jalankan `node tests/check-references.mjs`.

**Menambah materi belajar** — ubah file di `data/kanji/`, `data/vocabulary/`, atau `data/grammar/`. Jika jumlah materi berubah, sesuaikan angka total di `scripts/features/learning/belajar.js` dan `scripts/core/app-shell.js`.

**Mengubah tampilan bingkai atau tab bawah** — cukup di `styles/layout/` dan `scripts/core/`; berlaku untuk semua halaman.

**Mengubah skema database** — tambahkan berkas baru di `database/migrations/` dengan awalan tanggal (`YYYYMMDD_nama.sql`), jangan mengubah migrasi lama.

> Setiap file `.css`/`.js` dipanggil dengan jalur **relatif dari root** karena semua halaman HTML ada di root. Kode CSS tidak memakai `url(...)` ke file lain, jadi memindahkan CSS tidak merusak gambar.

---

## Menjalankan secara lokal

Situs ini statis, tetapi service worker dan `fetch` membutuhkan server (bukan membuka file langsung lewat `file://`).

```bash
git clone https://github.com/RENDIPRATAMA955/TAMASPACE.git
cd TAMASPACE
python3 -m http.server 8000      # atau: npx serve   /   Live Server di VS Code
```

Buka http://localhost:8000/. Setelah mengubah CSS/JS, muat ulang keras (Ctrl+Shift+R) atau naikkan `CACHE_VERSION` di `sw.js` agar cache lama tidak dipakai.

## Pemeriksaan sebelum deploy

```bash
node tests/check-references.mjs
```

Pemeriksa ini (tanpa dependensi, butuh Node 18+) memastikan semua jalur di HTML, `manifest.webmanifest`, daftar `CORE` di `sw.js`, JavaScript, dan workflow menunjuk ke file yang ada, serta tidak ada berkas liar di root. Jalankan setiap kali memindah atau mengganti nama file; **satu jalur yang salah di `CORE` membuat service worker gagal dipasang seluruhnya**.

## Deployment dan otomatisasi

Deploy dilakukan oleh `.github/workflows/deploy-pages.yml` setiap ada push ke `main`. Di **Settings → Pages**, pilih sumber **GitHub Actions**. Alternatifnya, **Deploy from a branch** (branch `main`, folder `/(root)`) juga tetap berfungsi karena situs tidak membutuhkan proses build.

## Konfigurasi akun, komunitas, dan data keuangan

- Login Google, profil publik, dan komentar memakai Supabase: ikuti `docs/setup/SUPABASE_SETUP.md`. Konfigurasi klien ada di `scripts/services/supabase-config.js`; skema dan migrasi di `database/`.
- Data keuangan: ikuti `docs/setup/FOREX-SETUP.md`.
- **Jangan pernah** memasukkan secret key atau service-role key ke kode frontend atau repositori publik. Gunakan hanya kunci publik (anon/publishable) dan aktifkan Row Level Security.

## Pasang di HP

Di Android atau Chrome, buka halaman **Profil** lalu ketuk **Pasang aplikasi**. Di iPhone, buka lewat Safari, ketuk **Bagikan**, lalu **Tambah ke Layar Utama**. Halaman yang pernah dibuka tetap dapat dibuka tanpa internet (komunitas tetap butuh internet).

## Catatan sumber data Kanji

Materi memuat **103 Kanji N5** dan **200 Kanji N4** beserta arti, Onyomi, Kunyomi, jumlah goresan, dan contoh kosakata. JLPT tidak menerbitkan daftar Kanji resmi per tingkat sejak revisi 2010, sehingga daftar ini merupakan kurasi belajar dan dapat berbeda antar sumber. Rujukan N5: [Nihongo Master — JLPT N5 Kanji List](https://www.nihongomaster.com/jlpt-n5-kanji-list). Set N4 memakai 169 entri dari OpenJLPT N4 dan 31 karakter pelengkap dari data OpenJLPT N3; data OpenJLPT berlisensi CC BY-SA 4.0 (sumber dan atribusi: https://github.com/evanclan/OpenJLPT).

Progres Kanji disimpan terpisah untuk N5 dan N4 (kolom `jlpt_level` di Supabase setelah login); XP dan level akun dipakai bersama.

---

Dibuat dan dikembangkan oleh **Rendi Pratama**.
