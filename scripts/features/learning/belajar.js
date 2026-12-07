/* PRATAMA SPACE — Pusat Belajar: menentukan langkah hari ini dan menampilkan jalur belajar dari data di perangkat. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const readJSON = (k, f) => { try { const v = localStorage.getItem(k); return v === null ? f : JSON.parse(v); } catch (_) { return f; } };
  const dayKey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const today = dayKey(new Date());

  // Jumlah materi per bagian (ubah di sini jika materi ditambah).
  const TRACKS = [
    { title: 'Kanji N5', desc: '103 kanji dasar: arti, bacaan, dan contoh kata.', key: 'pratama-kanji-progress-v1', total: 103, page: 'flashcards.html', n4: false, unit: 'kanji' },
    { title: 'Kosakata N5', desc: '142 kata sehari-hari: angka, keluarga, makanan, kata kerja, dan lainnya.', key: 'pratama-vocab-progress-v1', total: 142, page: 'kosakata.html', n4: false, unit: 'kata' },
    { title: 'Tata Bahasa N5', desc: '35 pola kalimat dengan rumus, contoh, dan latihan isi bagian kosong.', key: 'pratama-grammar-v1', total: 35, page: 'tatabahasa.html', n4: false, unit: 'pola', grammar: true },
    { title: 'Kanji N4', desc: '200 kanji tingkat dasar lanjutan. Mulai setelah N5 terasa nyaman.', key: 'pratama-kanji-progress-n4-v1', total: 200, page: 'flashcards.html', n4: true, unit: 'kanji' },
    { title: 'Kosakata N4', desc: '125 kata baru untuk tingkat dasar lanjutan: kegiatan, perasaan, dan pekerjaan.', key: 'pratama-vocab-progress-n4-v1', total: 125, page: 'kosakata.html', n4: true, unit: 'kata' }
  ];
  // Alamat langsung ke aksi (belajar / kuis / review) di tiap bagian.
  const link = (t, action) => t.page + (t.grammar ? (action === 'kuis' ? '#kuis' : '') : '#' + (t.n4 ? 'n4' + (action ? '-' + action : '') : (action || '')));
  const stat = t => {
    const p = readJSON(t.key, {}) || {};
    if (t.grammar) { const n = Object.keys(p).filter(k => k !== 'best' && p[k]).length; return { seen: n, mastered: n, due: 0 }; }
    const v = Object.values(p).filter(x => x && typeof x === 'object');
    return { seen: v.filter(x => x.seen > 0).length, mastered: v.filter(x => x.mastered).length, due: v.filter(x => x.seen > 0 && x.due <= today).length };
  };
  const stats = TRACKS.map(stat);

  // Streak
  const streak = (readJSON('pratama-streak-v1', {}) || {}).days || {};
  const done = streak[today] || 0;
  let n = 0; const d = new Date(); if (!streak[dayKey(d)]) d.setDate(d.getDate() - 1);
  while (streak[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
  $('streakCount').textContent = n; $('streakLabel').textContent = n ? 'hari beruntun' : 'mulai streak hari ini';
  $('goalText').textContent = Math.min(done, 10) + ' / 10 kartu hari ini' + (done >= 10 ? ' ✓' : '');
  $('goalBar').style.width = Math.min(100, done / 10 * 100) + '%';
  const dots = $('streakDots');
  for (let i = 6; i >= 0; i--) {
    const x = new Date(); x.setDate(x.getDate() - i);
    const s = document.createElement('i'); s.className = 'streak-dot' + (streak[dayKey(x)] ? ' on' : '') + (i === 0 ? ' today' : '');
    s.title = dayKey(x); s.textContent = ['M', 'S', 'S', 'R', 'K', 'J', 'S'][x.getDay()]; dots.append(s);
  }

  // Jalur: bagian pertama yang belum selesai = "Mulai di sini"
  const finished = i => stats[i].mastered >= TRACKS[i].total * 0.8;
  let current = TRACKS.findIndex((t, i) => !finished(i)); if (current < 0) current = TRACKS.length - 1;
  const path = $('hubPath');
  TRACKS.forEach((t, i) => {
    const s = stats[i], pct = Math.round(s.mastered / t.total * 100);
    const li = document.createElement('li'); li.className = 'hub-step' + (i === current ? ' is-current' : '') + (finished(i) ? ' is-done' : '');
    const num = document.createElement('span'); num.className = 'hub-num'; num.textContent = finished(i) ? '✓' : String(i + 1);
    const box = document.createElement('div'); box.className = 'hub-step-body';
    const h = document.createElement('h3'); h.textContent = t.title;
    if (i === current) { const b = document.createElement('em'); b.textContent = finished(i) ? 'Selesai' : (s.seen ? 'Lanjutkan di sini' : 'Mulai di sini'); h.append(b); }
    const p = document.createElement('p'); p.textContent = t.desc;
    const bar = document.createElement('div'); bar.className = 'progress-track'; const fill = document.createElement('i'); fill.style.width = pct + '%'; bar.append(fill);
    const meta = document.createElement('small'); meta.textContent = s.mastered + ' dari ' + t.total + ' ' + t.unit + ' dikuasai (' + pct + '%)' + (s.due ? ' · ' + s.due + ' perlu diulang' : '');
    const go = document.createElement('a'); go.className = 'hub-go'; go.href = link(t, ''); go.textContent = s.seen ? 'Buka' : 'Mulai'; go.setAttribute('aria-label', go.textContent + ' ' + t.title);
    box.append(h, p, bar, meta); li.append(num, box, go); path.append(li);
  });

  // Langkah hari ini
  const dueAll = stats.reduce((x, s) => x + s.due, 0);
  const dueTrack = stats.findIndex(s => s.due > 0);
  let title, text, href, cta;
  if (stats.every(s => s.seen === 0)) {
    title = 'Mulai dari Kanji N5: 10 kartu pertama';
    text = 'Buka kartu pertama, ketuk untuk melihat arti, lalu tandai sudah hafal atau belum. Cukup 10 kartu untuk hari ini.';
    href = link(TRACKS[0], 'belajar'); cta = 'Mulai 10 kartu pertama';
  } else if (dueAll > 0) {
    const t = TRACKS[dueTrack];
    title = 'Ulangi ' + stats[dueTrack].due + ' ' + t.unit + ' yang jatuh tempo';
    text = 'Mengulang tepat waktu membuat hafalan bertahan lama. Mulai dari ' + t.title + '.';
    href = link(t, 'review'); cta = 'Mulai review';
  } else if (done < 10) {
    const t = TRACKS[current];
    title = 'Tambah materi baru di ' + t.title;
    text = t.grammar ? 'Tidak ada yang perlu diulang. Buka satu pola, pahami contohnya, lalu coba latihan.' : 'Tidak ada yang perlu diulang. Pelajari ' + (10 - done) + ' kartu baru untuk memenuhi target hari ini.';
    href = t.grammar ? link(t, '') : link(t, 'belajar'); cta = t.grammar ? 'Buka daftar pola' : 'Pelajari kartu baru';
  } else {
    const t = TRACKS[current];
    title = 'Target hari ini tercapai 🎉';
    text = 'Kerja bagus. Mau lanjut? Coba latihan untuk menguji ingatanmu.';
    href = link(t, 'kuis'); cta = 'Coba latihan';
  }
  $('nextTitle').textContent = title; $('nextText').textContent = text; $('nextCta').href = href; $('nextCta').textContent = cta;
})();
