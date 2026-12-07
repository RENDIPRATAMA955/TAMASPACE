/* PRATAMA SPACE — gerbang login Google.
   Dimuat sinkron di <head> supaya halaman terkunci tidak sempat terlihat jelas.
   - Halaman di LOCKED_PAGES diblur + kartu "Masuk dengan Google" jika belum login.
   - Menyediakan window.PratamaAuth (klien Supabase, sesi, signIn, signOut) untuk skrip lain.
   - Menyinkronkan data belajar/tugas ke akun (tabel user_data) lewat localStorage.
   Catatan: blur hanya efek tampilan; pembatasan data sebenarnya ada di aturan RLS Supabase. */
(() => {
  'use strict';
  if (window.PratamaAuth) return;

  const LOCKED_PAGES = ['belajar.html', 'flashcards.html', 'kosakata.html', 'tatabahasa.html', 'workspace.html', 'profil.html', 'replay.html', 'peringkat.html'];
  const SYNC_KEYS = [
    'pusatkita-flashcards-v1', 'pusatkita-flashcards-score-v1', 'pusatkita-tasks', 'pusatkita-notes',
    'pratama-kanji-progress-v1', 'pratama-kanji-progress-n4-v1', 'pratama-kanji-corrections-n5-v1', 'pratama-kanji-corrections-n4-v1',
    'pratama-vocab-progress-v1', 'pratama-vocab-progress-n4-v1', 'pratama-grammar-v1', 'pratama-streak-v1', 'pratama-settings-v1'
  ];
  const META_KEY = 'pratama-sync-meta-v1';   // { <key>: updatedAtMs } — kapan tiap kunci terakhir dicocokkan dengan akun
  const RELOAD_FLAG = 'pratama-sync-reloaded';

  let file = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (file && !file.includes('.')) file += '.html';
  const locked = LOCKED_PAGES.includes(file);

  const config = window.PUSATKITA_SUPABASE_CONFIG || {};
  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  };
  const readMeta = () => { try { return JSON.parse(ls.get(META_KEY) || '{}') || {}; } catch (e) { return {}; } };

  /* ---------- Tebakan cepat: apakah ada sesi tersimpan? (hindari kedip untuk yang sudah login) ---------- */
  const storedSession = () => {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (/^sb-.+-auth-token$/.test(key)) {
          const parsed = JSON.parse(localStorage.getItem(key) || 'null');
          if (parsed && parsed.access_token) return true;
        }
      }
    } catch (e) { /* abaikan */ }
    return false;
  };

  const root = document.documentElement;
  const style = document.createElement('style');
  style.id = 'pratama-gate-style';
  style.textContent = `
    html.gate-pending main,html.gate-locked main{filter:blur(12px) saturate(.85);pointer-events:none;user-select:none;-webkit-user-select:none;transition:filter .25s}
    html.gate-locked body,html.gate-pending body{overflow:hidden}
    .gate-overlay{position:fixed;inset:0;z-index:35;display:flex;align-items:center;justify-content:center;padding:20px 20px calc(96px + env(safe-area-inset-bottom));background:rgba(5,7,17,.38)}
    .gate-card{width:min(420px,100%);padding:28px 24px;border-radius:22px;border:1px solid rgba(255,255,255,.16);background:rgba(12,16,32,.88);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);color:#eaf0ff;text-align:center;box-shadow:0 24px 70px rgba(0,0,0,.5)}
    .gate-card h2{margin:0 0 8px;font-size:1.25rem}
    .gate-card p{margin:0 0 18px;font-size:.92rem;line-height:1.5;color:#b7c3de}
    .gate-btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;width:100%;padding:13px 18px;border:0;border-radius:14px;background:#fff;color:#1b2540;font:inherit;font-weight:700;font-size:.95rem;cursor:pointer}
    .gate-btn[disabled]{opacity:.65;cursor:default}
    .gate-btn svg{width:20px;height:20px;flex:none}
    .gate-back{display:inline-block;margin-top:14px;font-size:.84rem;color:#9fb4e6;text-decoration:underline}
    .gate-error{margin-top:12px;font-size:.82rem;color:#ffb3b3}
    :root[data-app-theme="light"] .gate-overlay{background:rgba(238,243,251,.5)}
    :root[data-app-theme="light"] .gate-card{background:rgba(255,255,255,.94);color:#17243a;border-color:rgba(50,80,120,.18)}
    :root[data-app-theme="light"] .gate-card p{color:#53647d}
    :root[data-app-theme="light"] .gate-btn{background:#17243a;color:#fff}
    .gate-note{position:relative;margin:0 0 14px;padding:10px 14px;border-radius:12px;font-size:.84rem;background:rgba(120,170,255,.12);border:1px solid rgba(120,170,255,.28)}
  `;
  (document.head || root).append(style);
  if (locked && !storedSession()) root.classList.add('gate-locked');
  else if (locked) root.classList.add('gate-pending');

  /* ---------- Klien Supabase bersama ---------- */
  const libReady = () => new Promise((resolve) => {
    if (window.supabase && typeof window.supabase.createClient === 'function') return resolve(true);
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.head.append(s);
  });
  const configReady = () => new Promise((resolve) => {
    if (window.PUSATKITA_SUPABASE_CONFIG && window.PUSATKITA_SUPABASE_CONFIG.url) return resolve(window.PUSATKITA_SUPABASE_CONFIG);
    const s = document.createElement('script');
    s.src = 'scripts/services/supabase-config.js';
    s.onload = () => resolve(window.PUSATKITA_SUPABASE_CONFIG || {});
    s.onerror = () => resolve({});
    document.head.append(s);
  });

  const api = {
    db: null,
    session: null,
    isLocked: locked,
    ready: null,
    signIn: null,
    signOut: null
  };
  window.PratamaAuth = api;

  const GOOGLE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23 12.27c0-.8-.07-1.56-.2-2.27H12v4.3h6.17a5.28 5.28 0 0 1-2.29 3.46v2.87h3.7C21.74 18.63 23 15.7 23 12.27z"/><path fill="#34A853" d="M12 23.5c3.1 0 5.7-1.03 7.6-2.8l-3.7-2.87c-1.03.69-2.35 1.1-3.9 1.1-3 0-5.54-2.02-6.45-4.74H1.74v2.97A11.5 11.5 0 0 0 12 23.5z"/><path fill="#FBBC05" d="M5.55 14.19a6.9 6.9 0 0 1 0-4.38V6.84H1.74a11.5 11.5 0 0 0 0 10.32l3.81-2.97z"/><path fill="#EA4335" d="M12 5.07c1.69 0 3.2.58 4.4 1.72l3.3-3.3C17.7 1.64 15.1.5 12 .5A11.5 11.5 0 0 0 1.74 6.84l3.81 2.97C6.46 7.09 9 5.07 12 5.07z"/></svg>';

  /* ---------- Overlay kunci ---------- */
  let overlay = null;
  const showOverlay = () => {
    if (!locked || overlay) return;
    root.classList.remove('gate-pending');
    root.classList.add('gate-locked');
    const main = document.querySelector('main');
    if (main) { main.setAttribute('inert', ''); main.setAttribute('aria-hidden', 'true'); }
    overlay = document.createElement('div');
    overlay.className = 'gate-overlay';
    overlay.innerHTML = '<section class="gate-card" role="dialog" aria-modal="true" aria-labelledby="gateTitle">' +
      '<h2 id="gateTitle">Masuk untuk melanjutkan</h2>' +
      '<p>Halaman ini khusus pengguna yang sudah masuk. Login dengan akun Google — progres dan tugasmu ikut tersimpan di semua perangkat.</p>' +
      '<button type="button" class="gate-btn" id="gateLogin">' + GOOGLE_ICON + '<span>Masuk dengan Google</span></button>' +
      '<div class="gate-error" id="gateError" hidden></div>' +
      '<a class="gate-back" href="index.html">Kembali ke Beranda</a></section>';
    document.body.append(overlay);
    overlay.querySelector('#gateLogin').addEventListener('click', async (event) => {
      const button = event.currentTarget;
      button.disabled = true;
      const error = await api.signIn();
      if (error) {
        button.disabled = false;
        const box = overlay.querySelector('#gateError');
        box.hidden = false; box.textContent = 'Login Google gagal: ' + error.message;
      }
    });
  };
  const hideOverlay = () => {
    root.classList.remove('gate-pending', 'gate-locked');
    const main = document.querySelector('main');
    if (main) { main.removeAttribute('inert'); main.removeAttribute('aria-hidden'); }
    if (overlay) { overlay.remove(); overlay = null; }
  };

  /* ---------- Sinkron data ke akun ---------- */
  let syncing = false;
  const pushQueue = new Set();
  let pushTimer = null;

  const flushPush = async () => {
    pushTimer = null;
    if (!api.db || !api.session || syncing) { if (pushQueue.size) pushTimer = setTimeout(flushPush, 1500); return; }
    const keys = Array.from(pushQueue); pushQueue.clear();
    const meta = readMeta();
    const now = Date.now();
    const rows = [];
    keys.forEach((key) => {
      const raw = ls.get(key);
      if (raw === null) return;
      let value;
      try { value = JSON.parse(raw); } catch (e) { value = raw; }
      rows.push({ user_id: api.session.user.id, key, value, updated_at: new Date(now).toISOString() });
      meta[key] = now;
    });
    if (!rows.length) return;
    const { error } = await api.db.from('user_data').upsert(rows, { onConflict: 'user_id,key' });
    if (error) { keys.forEach((k) => pushQueue.add(k)); return; }
    ls.set(META_KEY, JSON.stringify(meta));
    if (keys.includes('pusatkita-flashcards-score-v1')) await syncLeaderboardScore();
  };
  const syncLeaderboardScore = async () => {
    if (!api.db || !api.session) return;
    let points = 0;
    try {
      const saved = JSON.parse(ls.get('pusatkita-flashcards-score-v1') || '{}');
      points = Math.max(0, Math.floor(Number(saved && saved.points) || 0));
    } catch (e) { points = 0; }
    const levels = [['Pemula', 0], ['Penjelajah', 100], ['Pembelajar', 250], ['Menengah', 500], ['Mahir', 800], ['Master', 1200]];
    let level = levels[0][0];
    levels.forEach((item) => { if (points >= item[1]) level = item[0]; });
    const { error } = await api.db.from('profiles')
      .update({ points, level, updated_at: new Date().toISOString() })
      .eq('id', api.session.user.id);
    if (error) console.warn('PRATAMA SPACE: skor peringkat belum tersinkron.', error.message);
  };

  const queuePush = (key) => {
    if (!SYNC_KEYS.includes(key) || !api.session || syncing) return;
    pushQueue.add(key);
    clearTimeout(pushTimer);
    pushTimer = setTimeout(flushPush, 1200);
  };

  // Tangkap setiap penulisan ke kunci yang disinkronkan tanpa mengubah modul lain.
  try {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      const result = original.apply(this, arguments);
      if (this === window.localStorage) queuePush(key);
      return result;
    };
  } catch (e) { /* penyimpanan tidak bisa dipantau */ }

  const syncFromAccount = async () => {
    if (!api.db || !api.session) return;
    syncing = true;
    try {
      const { data, error } = await api.db.from('user_data').select('key,value,updated_at').in('key', SYNC_KEYS);
      if (error) return;
      const meta = readMeta();
      const remote = new Map((data || []).map((row) => [row.key, row]));
      const toPush = [];
      let changedLocal = false;
      SYNC_KEYS.forEach((key) => {
        const row = remote.get(key);
        const localRaw = ls.get(key);
        if (!row) { if (localRaw !== null) toPush.push(key); return; }
        const remoteTime = new Date(row.updated_at).getTime();
        const remoteRaw = typeof row.value === 'string' ? row.value : JSON.stringify(row.value);

        // Skor bersifat kumulatif: gabungkan nilai lokal dan akun dengan mengambil
        // angka tertinggi agar data akun lama (mis. 0) tidak menimpa hasil kuis.
        if (key === 'pusatkita-flashcards-score-v1' && localRaw !== null) {
          const readPoints = (raw) => {
            try {
              const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
              return Math.max(0, Math.floor(Number(parsed && parsed.points) || 0));
            } catch (e) { return 0; }
          };
          const mergedRaw = JSON.stringify({ points: Math.max(readPoints(localRaw), readPoints(remoteRaw)) });
          if (localRaw !== mergedRaw) {
            if (!ls.set(key, mergedRaw)) return;
            changedLocal = true;
          }
          meta[key] = remoteTime;
          if (remoteRaw !== mergedRaw) toPush.push(key);
          return;
        }

        if (localRaw === remoteRaw) { meta[key] = remoteTime; return; }
        const lastSynced = meta[key] || 0;
        // Lokal belum pernah dicocokkan (login pertama di perangkat ini) → data akun menang bila ada, jika tidak lokal naik.
        if (remoteTime > lastSynced) {
          if (!ls.set(key, remoteRaw)) return;
          meta[key] = remoteTime; changedLocal = true;
        } else {
          toPush.push(key);
        }
      });
      ls.set(META_KEY, JSON.stringify(meta));
      toPush.forEach((key) => pushQueue.add(key));
      // Tidak ada perubahan dari akun → izinkan muat ulang otomatis lagi pada sinkron berikutnya.
      if (!changedLocal) { try { sessionStorage.removeItem(RELOAD_FLAG); } catch (e) { /* abaikan */ } }
      if (changedLocal && !sessionStorage.getItem(RELOAD_FLAG)) {
        try { sessionStorage.setItem(RELOAD_FLAG, '1'); } catch (e) { /* abaikan */ }
        syncing = false;
        location.reload();
        return;
      }
    } finally {
      syncing = false;
      if (pushQueue.size) { clearTimeout(pushTimer); pushTimer = setTimeout(flushPush, 400); }
    }
  };

  /* ---------- Mulai ---------- */
  const onSession = async (next, authEvent) => {
    api.session = next || null;
    if (api.session) {
      hideOverlay();
      await syncFromAccount();
      await syncLeaderboardScore();
    } else {
      showOverlay();
    }
    window.dispatchEvent(new CustomEvent('pratama-auth-change', { detail: { session: api.session, authEvent } }));
  };

  // Tunggu DOM siap agar skrip Supabase milik halaman (defer) sempat termuat dan tidak diunduh dua kali.
  const domReady = () => new Promise((resolve) => {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', resolve, { once: true }); else resolve();
  });

  api.ready = (async () => {
    await domReady();
    const [libOk, cfg] = await Promise.all([libReady(), configReady()]);
    const valid = libOk && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(cfg.url || '') && typeof cfg.anonKey === 'string' && cfg.anonKey.length > 30;
    if (!valid) {
      // Tanpa koneksi ke Supabase: terkunci bila belum pernah login; pengguna yang sudah punya sesi tersimpan tetap bisa memakai (mode offline).
      if (locked) { if (storedSession()) hideOverlay(); else showOverlay(); }
      return null;
    }
    api.db = window.supabase.createClient(cfg.url, cfg.anonKey);
    api.signIn = async () => {
      const redirectTo = location.origin + location.pathname + location.search;
      const { error } = await api.db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo, queryParams: { prompt: 'select_account' } } });
      return error || null;
    };
    api.signOut = async () => {
      const { error } = await api.db.auth.signOut();
      if (!error) {
        try { sessionStorage.removeItem(RELOAD_FLAG); } catch (e) { /* abaikan */ }
        location.href = 'index.html?welcome=logout';
      }
      return error || null;
    };
    const { data } = await api.db.auth.getSession();
    await onSession(data.session, 'INITIAL_SESSION');
    api.db.auth.onAuthStateChange((authEvent, next) => {
      if (authEvent === 'INITIAL_SESSION') return;
      onSession(next, authEvent);
    });
    return api.db;
  })();

  // Pastikan overlay muncul begitu <body> ada bila belum ada sesi tersimpan.
  const early = () => { if (locked && root.classList.contains('gate-locked')) showOverlay(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', early); else early();
})();
