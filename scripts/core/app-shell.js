/* PRATAMA SPACE — kerangka aplikasi.
   Satu tempat untuk: tab bawah, tombol kembali sub-halaman, dashboard Beranda,
   tombol pasang aplikasi, dan pendaftaran service worker. */
(() => {
  'use strict';

  // Shared audio manager: available to every page using the application shell.
  if (!document.querySelector('script[data-pratama-sound],script[src="scripts/core/sound-manager.js"]')) {
    const soundScript = document.createElement('script');
    soundScript.src = 'scripts/core/sound-manager.js';
    soundScript.dataset.pratamaSound = 'true';
    document.head.append(soundScript);
  }

  let file = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (file && !file.includes('.')) file += '.html'; // GitHub Pages juga melayani /tentang tanpa .html

  const TABS = [
    { id: 'home', href: 'index.html', label: 'Beranda',
      icon: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z"/>' },
    { id: 'financial', href: 'financial.html', label: 'Financial',
      icon: '<path d="M3 3v18h18"/><path d="m7 14 4-4 4 3 6-7"/>' },
    { id: 'shopping', href: 'shopping.html', label: 'Belanja',
      icon: '<path d="m5 9 2 11h10l2-11H5Z"/><path d="M9 9a3 3 0 0 1 6 0M3 9h18"/>' },
    { id: 'learn', href: 'belajar.html', label: 'Belajar',
      icon: '<path d="M12 7v14m0-14C8 3 3 4 3 4v14s5-1 9 3m0-14c4-4 9-3 9-3v14s-5-1-9 3"/>' },
    { id: 'work', href: 'workspace.html', label: 'Workspace',
      icon: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>' },
    { id: 'community', href: 'guestbook.html', label: 'Komunitas',
      icon: '<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.5a9 9 0 0 1-.9-4A8.5 8.5 0 0 1 12.5 3H13a8.5 8.5 0 0 1 8 8v.5Z"/>' },
    { id: 'profile', href: 'profil.html', label: 'Profil',
      icon: '<circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/>' }
  ];
  const TAB_OF = {
    'index.html': 'home',
    'peringkat.html': 'home',
    'financial.html': 'financial',
    'replay.html': 'financial',
    'shopping.html': 'shopping',
    'belajar.html': 'learn',
    'flashcards.html': 'learn',
    'kosakata.html': 'learn',
    'tatabahasa.html': 'learn',
    'workspace.html': 'work',
    'guestbook.html': 'community',
    'profil.html': 'profile',
    'tentang.html': 'profile',
    'keahlian.html': 'profile',
    'proyek.html': 'profile',
    'kontak.html': 'profile'
  };
  const SUBPAGES = ['tentang.html', 'keahlian.html', 'proyek.html', 'kontak.html'];

  const read = (key) => { try { return localStorage.getItem(key); } catch (e) { return null; } };
  const readJSON = (key, fallback) => {
    const raw = read(key);
    if (raw === null) return fallback;
    try { return JSON.parse(raw); } catch (e) { return fallback; }
  };
  const $ = (id) => document.getElementById(id);

  // Terapkan preferensi tampilan tersimpan pada seluruh halaman aplikasi.
  function applySavedPreferences() {
    let prefs = {};
    try { prefs = JSON.parse(localStorage.getItem('pratama-settings-v1') || '{}') || {}; } catch (e) {}
    const systemLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    // Tanpa pilihan tersimpan, tema bawaan adalah gelap (sama dengan settings.js); "system" tetap mengikuti perangkat.
    const theme = prefs.theme === 'system' ? (systemLight ? 'light' : 'dark') : (prefs.theme || 'dark');
    document.documentElement.dataset.appTheme = theme;
    document.documentElement.dataset.appAccent = prefs.accent || 'blue';
    document.documentElement.dataset.appFont = prefs.fontSize || 'normal';
    if (prefs.reduceMotion) document.documentElement.classList.add('app-reduce-motion');
    const style = document.createElement('style');
    style.id = 'pratama-preference-style';
    style.textContent = `
      :root[data-app-font="small"]{font-size:14px}
      :root[data-app-font="normal"]{font-size:16px}
      :root[data-app-font="large"]{font-size:18px}
      :root[data-app-accent="violet"]{--as-cyan:#c2a0ff;--as-blue:#8c72e8}
      :root[data-app-accent="emerald"]{--as-cyan:#73e2b1;--as-blue:#269c79}
      :root[data-app-accent="rose"]{--as-cyan:#ff9bb9;--as-blue:#d66b91}
      :root.app-reduce-motion *,:root.app-reduce-motion *::before,:root.app-reduce-motion *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;scroll-behavior:auto!important;transition-duration:.01ms!important}
      :root[data-app-theme="light"] body{background:#eef3fb!important;color:#17243a!important}
      :root[data-app-theme="light"] .community-panel,:root[data-app-theme="light"] .glass-panel,:root[data-app-theme="light"] .as-card{background:rgba(255,255,255,.88)!important;border-color:rgba(50,80,120,.18)!important;color:#17243a!important;box-shadow:0 12px 35px rgba(25,50,90,.08)}
      :root[data-app-theme="light"] .community-title,:root[data-app-theme="light"] .community-panel h1,:root[data-app-theme="light"] .community-panel h2,:root[data-app-theme="light"] .community-panel h3,:root[data-app-theme="light"] .settings-row strong{color:#17243a!important}
      :root[data-app-theme="light"] .community-lead,:root[data-app-theme="light"] .community-panel p,:root[data-app-theme="light"] .settings-row small,:root[data-app-theme="light"] .settings-note{color:#53647d}
      :root[data-app-theme="light"] .settings-row,:root[data-app-theme="light"] .settings-detail{background:rgba(230,238,249,.8)!important;border-color:rgba(50,80,120,.16)!important}
      :root[data-app-theme="light"] .settings-detail select{background:#fff;color:#17243a;border-color:#c6d2e2}
      :root[data-app-theme="light"] .topbar{background:rgba(235,243,255,.88);border-color:#c4d2e5}
      :root[data-app-theme="light"] .wordmark,:root[data-app-theme="light"] .topbar a{color:#17243a}
      :root[data-app-theme="light"] footer{color:#53647d;border-color:#c8d4e3}
      :root[data-app-theme="light"] footer a{color:#245f9d}
    `;
    document.head.append(style);
  }
  applySavedPreferences();



  /* ---------- Banner sambutan: kunjungan pertama, login, dan logout ---------- */
  function mountFirstVisitWelcome() {
    if (file !== 'index.html' || !$('asDashboard')) return;
    const firstVisitKey = 'pratama-welcome-banner-seen-v2';
    const requested = new URLSearchParams(location.search).get('welcome');
    let shown = false;

    const show = (reason) => {
      if (shown || document.querySelector('.as-welcome-overlay')) return;
      shown = true;
      const overlay = document.createElement('div');
      overlay.className = 'as-welcome-overlay';
      overlay.setAttribute('role', 'presentation');
      overlay.innerHTML = `
        <section class="as-welcome-ad" role="dialog" aria-modal="true" aria-label="Selamat datang di PRATAMA SPACE">
          <button class="as-welcome-close" type="button" aria-label="Tutup banner">×</button>
          <a class="as-welcome-poster-link" href="belajar.html" aria-label="Jelajahi PRATAMA SPACE">
            <img class="as-welcome-poster" src="assets/images/pratama-welcome.webp" alt="Selamat datang di PRATAMA SPACE — satu ruang untuk belajar, berkembang, dan menciptakan masa depan" fetchpriority="high">
          </a>
        </section>`
      const close = () => {
        overlay.classList.add('is-closing');
        window.setTimeout(() => overlay.remove(), 220);
      };
      overlay.querySelector('.as-welcome-close').addEventListener('click', close);
      overlay.addEventListener('click', (event) => { if (event.target === overlay) close(); });
      const onEscape = (event) => {
        if (event.key === 'Escape' && document.body.contains(overlay)) {
          close();
          document.removeEventListener('keydown', onEscape);
        }
      };
      document.addEventListener('keydown', onEscape);
      document.body.append(overlay);
      try { localStorage.setItem(firstVisitKey, '1'); } catch (e) {}
      window.setTimeout(() => overlay.querySelector('.as-welcome-close')?.focus(), 60);
      if (reason === 'login' || reason === 'logout') {
        try { history.replaceState(null, '', location.pathname); } catch (e) {}
      }
    };

    const showAfterIntro = (reason) => {
      const intro = document.getElementById('siteIntro');
      if (!intro || !document.body.classList.contains('intro-playing')) {
        window.setTimeout(() => show(reason), 650);
        return;
      }

      // Tunggu intro benar-benar selesai atau dilewati, bukan memakai perkiraan durasi.
      const observer = new MutationObserver(() => {
        if (!document.getElementById('siteIntro')) {
          observer.disconnect();
          window.setTimeout(() => show(reason), 250);
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    };

    let seen = false;
    try { seen = localStorage.getItem(firstVisitKey) === '1'; } catch (e) { seen = true; }
    if (requested === 'login' || requested === 'logout') {
      showAfterIntro(requested);
    } else if (!seen) {
      showAfterIntro('first-visit');
    }

    window.addEventListener('community-auth-ready', (event) => {
      const authEvent = event.detail && event.detail.authEvent;
      if (authEvent === 'SIGNED_IN' || authEvent === 'SIGNED_OUT') {
        showAfterIntro(authEvent === 'SIGNED_IN' ? 'login' : 'logout');
      }
    });
  }

  /* ---------- Tab bawah dengan Liquid Glass bubble yang dapat diseret ---------- */
  function mountTabbar() {
    const active = TAB_OF[file] || (file === 'index.html' ? 'home' : '');
    const nav = document.createElement('nav');
    nav.className = 'as-tabbar';
    nav.setAttribute('aria-label', 'Navigasi aplikasi');
    nav.innerHTML = '<span class="as-glass-bubble" aria-hidden="true"></span>' + TABS.map((tab) =>
      '<a class="as-tab' + (tab.id === active ? ' is-active' : '') + '" href="' + tab.href + '"' +
      (tab.id === active ? ' aria-current="page"' : '') + ' data-tab-id="' + tab.id + '">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true">' + tab.icon + '</svg><span>' + tab.label + '</span></a>'
    ).join('');
    document.body.append(nav);
    document.body.classList.add('as-app');

    // Safari iOS: cegah menu long-press native pada tautan navigasi.
    // Menu ini mengambil alih gesture drag dan menampilkan opsi Buka di Tab Baru.
    nav.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      event.stopPropagation();
    });
    nav.addEventListener('dragstart', (event) => event.preventDefault());

    const bubble = nav.querySelector('.as-glass-bubble');
    let tabs = Array.from(nav.querySelectorAll('.as-tab'));
    let activeTab = nav.querySelector('.as-tab.is-active') || tabs[0];
    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let dragging = false;
    let suppressClick = false;
    let currentTab = activeTab;

    const setActive = (tab) => {
      if (!tab) return;
      tabs.forEach((item) => {
        const selected = item === tab;
        item.classList.toggle('is-active', selected);
        if (selected) item.setAttribute('aria-current', 'page');
        else item.removeAttribute('aria-current');
      });
      currentTab = tab;
    };

    const moveBubbleTo = (tab, animate = true) => {
      if (!tab || !bubble) return;
      bubble.classList.toggle('is-dragging', dragging);
      bubble.style.transition = animate
        ? 'transform .48s cubic-bezier(.22,1.35,.36,1), width .32s cubic-bezier(.22,1.2,.36,1)'
        : 'none';
      bubble.style.width = tab.offsetWidth + 'px';
      bubble.style.transform = 'translate3d(' + tab.offsetLeft + 'px,0,0)';
    };

    const nearestTab = (x) => {
      let nearest = tabs[0];
      let distance = Infinity;
      tabs.forEach((tab) => {
        const rect = tab.getBoundingClientRect();
        const d = Math.abs(x - (rect.left + rect.width / 2));
        if (d < distance) { distance = d; nearest = tab; }
      });
      return nearest;
    };

    const refresh = () => {
      tabs = Array.from(nav.querySelectorAll('.as-tab'));
      moveBubbleTo(currentTab, false);
    };
    requestAnimationFrame(refresh);
    window.addEventListener('resize', refresh, { passive: true });

    nav.addEventListener('pointerdown', (event) => {
      const tab = event.target.closest('.as-tab');
      if (!tab || event.button !== 0) return;
      pointerId = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
      dragging = false;
      suppressClick = false;
      currentTab = tab;
      nav.setPointerCapture(pointerId);
      bubble.classList.add('is-pressed');
    });

    nav.addEventListener('pointermove', (event) => {
      if (pointerId !== event.pointerId) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      if (!dragging && Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(dy) * 1.15) {
        dragging = true;
        suppressClick = true;
        nav.classList.add('is-dragging');
      }
      if (!dragging) return;
      const tab = nearestTab(event.clientX);
      if (tab !== currentTab) {
        setActive(tab);
        moveBubbleTo(tab, true);
      }
    });

    const finishPointer = (event) => {
      if (pointerId !== event.pointerId) return;
      const wasDragging = dragging;
      const destination = wasDragging ? nearestTab(event.clientX) : currentTab;
      pointerId = null;
      dragging = false;
      nav.classList.remove('is-dragging');
      bubble.classList.remove('is-pressed', 'is-dragging');
      setActive(destination);
      moveBubbleTo(destination, true);
      if (wasDragging && destination) {
        suppressClick = true;
        window.setTimeout(() => { window.location.href = destination.href; }, 170);
      } else {
        window.setTimeout(() => { suppressClick = false; }, 80);
      }
    };

    nav.addEventListener('pointerup', finishPointer);
    nav.addEventListener('pointercancel', finishPointer);
    nav.addEventListener('lostpointercapture', (event) => {
      if (pointerId === event.pointerId) finishPointer(event);
    });
    nav.addEventListener('click', (event) => {
      if (suppressClick) {
        event.preventDefault();
        event.stopPropagation();
        suppressClick = false;
      }
    }, true);

    // Sinkronkan posisi bubble setelah font/layout selesai dihitung.
    window.addEventListener('load', refresh, { once: true });
  }

  /* ---------- Navigasi bawah: sembunyi saat turun, muncul saat naik ---------- */
  function mountTabbarAutoHide() {
    const nav = document.querySelector('.as-tabbar');
    if (!nav) return;

    let lastY = Math.max(0, window.scrollY || 0);
    let accumulatedDown = 0;
    const reveal = () => {
      nav.classList.remove('is-hidden');
      nav.setAttribute('aria-hidden', 'false');
      nav.querySelectorAll('a').forEach((link) => link.removeAttribute('tabindex'));
    };
    const conceal = () => {
      // Jangan sembunyikan navigasi ketika salah satu tautannya sedang menerima fokus keyboard.
      if (nav.contains(document.activeElement)) return;
      nav.classList.add('is-hidden');
      nav.setAttribute('aria-hidden', 'true');
      nav.querySelectorAll('a').forEach((link) => link.setAttribute('tabindex', '-1'));
    };

    window.addEventListener('scroll', () => {
      const currentY = Math.max(0, window.scrollY || 0);
      const delta = currentY - lastY;

      if (currentY <= 24) {
        accumulatedDown = 0;
        reveal();
      } else if (delta > 0) {
        accumulatedDown += delta;
        if (accumulatedDown >= 10) conceal();
      } else if (delta < 0) {
        accumulatedDown = 0;
        reveal();
      }
      lastY = currentY;
    }, { passive: true });

    nav.addEventListener('focusin', reveal);
    window.addEventListener('pageshow', () => {
      lastY = Math.max(0, window.scrollY || 0);
      reveal();
    });
  }

  /* ---------- Topbar: sembunyi saat scroll turun, muncul saat scroll naik ---------- */
  function mountTopbarAutoHide() {
    const topbar = document.querySelector('header.topbar, .topbar');
    if (!topbar) return;

    let lastY = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
    let accumulatedDown = 0;
    let lastHandledY = lastY;
    const getY = () => Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
    const reveal = () => topbar.classList.remove('is-hidden');
    const conceal = () => {
      const menuOpen = !!topbar.querySelector('#menu.open');
      const musicPanel = topbar.querySelector('#musicPanel');
      if (menuOpen || (musicPanel && !musicPanel.hidden)) return;
      if (topbar.contains(document.activeElement)) return;
      topbar.classList.add('is-hidden');
    };
    const handleScroll = () => {
      const currentY = getY();
      if (Math.abs(currentY - lastHandledY) < 1) return;
      lastHandledY = currentY;
      const delta = currentY - lastY;
      if (currentY <= 24) {
        accumulatedDown = 0;
        reveal();
      } else if (delta > 0) {
        accumulatedDown += delta;
        if (accumulatedDown >= 12) conceal();
      } else if (delta < 0) {
        accumulatedDown = 0;
        reveal();
      }
      lastY = currentY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('scroll', handleScroll, { passive: true, capture: true });
    topbar.addEventListener('focusin', reveal);
    window.addEventListener('pageshow', () => {
      lastY = getY();
      lastHandledY = lastY;
      reveal();
    });
  }

  /* ---------- Tombol kembali di sub-halaman Profil ---------- */
  function mountBackLink() {
    if (!SUBPAGES.includes(file)) return;
    const section = document.querySelector('.content-section');
    if (!section) return;
    const back = document.createElement('a');
    back.className = 'as-back';
    back.href = 'profil.html';
    back.textContent = '← Profil';
    section.prepend(back);
  }

  /* ---------- Dashboard Beranda ---------- */
  // Urutan level sama dengan flashcards.js — ubah di dua tempat jika diganti.
  const LEVELS = [['Pemula', 0], ['Penjelajah', 100], ['Pembelajar', 250], ['Menengah', 500], ['Mahir', 800], ['Master', 1200]];

  function mountDashboard() {
    if (!$('asDashboard')) return;

    const renderGreeting = (profile, user) => {
      const hour = new Date().getHours();
      const part = hour >= 4 && hour < 11 ? 'pagi' : hour < 15 ? 'siang' : hour < 18 ? 'sore' : 'malam';
      $('asGreeting').textContent = 'Selamat ' + part;
      const nameNode = $('asUserName');
      if (nameNode) {
        const metadata = user && user.user_metadata ? user.user_metadata : {};
        const name = (profile && (profile.display_name || profile.full_name || profile.name)) || metadata.full_name || metadata.name || (user && user.email ? user.email.split('@')[0] : null);
        nameNode.textContent = name ? String(name).trim() : 'Pengunjung';
      }
    };
    renderGreeting(null);
    window.addEventListener('community-auth-ready', (event) => renderGreeting(event.detail && event.detail.profile, event.detail && event.detail.user));
    // Perbarui sapaan saat halaman kembali aktif atau melewati pergantian jam.
    const refreshGreeting = () => {
      const hour = new Date().getHours();
      const part = hour >= 4 && hour < 11 ? 'pagi' : hour < 15 ? 'siang' : hour < 18 ? 'sore' : 'malam';
      $('asGreeting').textContent = 'Selamat ' + part;
    };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshGreeting(); });
    try {
      $('asDate').textContent = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
    } catch (e) { $('asDate').textContent = 'Hari ini'; }

    // Progres belajar gabungan: kanji N5/N4, kosakata N5/N4, dan tata bahasa (jumlah materi sama dengan belajar.js)
    const masteredIn = (key) => Object.values(readJSON(key, {}) || {}).filter((x) => x && typeof x === 'object' && x.mastered).length;
    const grammarDone = Object.entries(readJSON('pratama-grammar-v1', {}) || {}).filter(([k, v]) => k !== 'best' && v).length;
    const total = 103 + 200 + 142 + 125 + 35;
    const done = masteredIn('pratama-kanji-progress-v1') + masteredIn('pratama-kanji-progress-n4-v1') +
      masteredIn('pratama-vocab-progress-v1') + masteredIn('pratama-vocab-progress-n4-v1') + grammarDone;
    const pct = Math.round((done / total) * 100);
    const ring = $('asRing');
    ring.style.setProperty('--p', String(pct));
    $('asRingText').textContent = pct + '%';
    const started = done > 0 || ['pratama-kanji-progress-v1', 'pratama-vocab-progress-v1', 'pratama-grammar-v1'].some((k) => read(k) !== null);
    $('asProgressTitle').textContent = started ? done + ' dari ' + total + ' materi dikuasai' : 'Belum mulai belajar';
    $('asProgressText').textContent = started ? 'Kanji, kosakata, dan tata bahasa. Konsisten lebih penting dari cepat.' : 'Buka Pusat Belajar dan mulai dari 10 kartu pertama.';

    // Streak belajar harian (ditulis oleh halaman Belajar)
    const streakDays = (readJSON('pratama-streak-v1', {}) || {}).days || {};
    const key = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const cursor = new Date();
    const doneToday = streakDays[key(cursor)] || 0;
    if (!doneToday) cursor.setDate(cursor.getDate() - 1);
    let streak = 0;
    while (streakDays[key(cursor)]) { streak++; cursor.setDate(cursor.getDate() - 1); }
    $('asStreak').textContent = streak ? '🔥 ' + streak + ' hari beruntun · hari ini ' + doneToday + '/10 kartu' : 'Belajar 10 kartu hari ini untuk memulai streak.';

    // Poin & level kuis
    const saved = readJSON('pusatkita-flashcards-score-v1', {});
    const points = Math.max(0, Number(saved && saved.points) || 0);
    let level = LEVELS[0];
    LEVELS.forEach((l) => { if (points >= l[1]) level = l; });
    const next = LEVELS.find((l) => l[1] > points);
    $('asPoints').textContent = String(points);
    $('asLevel').textContent = level[0];
    $('asLevelHint').textContent = next ? (next[1] - points) + ' poin lagi ke ' + next[0] : 'Level tertinggi!';
    const span = next ? next[1] - level[1] : 1;
    $('asLevelBar').style.width = (next ? Math.min(100, ((points - level[1]) / span) * 100) : 100) + '%';

    // Tugas
    const list = $('asTaskList');
    const render = () => {
      let tasks = readJSON('pusatkita-tasks', []);
      if (!Array.isArray(tasks)) tasks = [];
      const open = tasks.filter((t) => t && !t.done);
      $('asTaskCount').textContent = open.length ? open.length + ' tersisa' : (tasks.length ? 'Semua selesai' : 'Kosong');
      list.replaceChildren();
      if (!open.length) {
        const p = document.createElement('p');
        p.className = 'as-empty';
        p.textContent = tasks.length ? 'Semua tugas selesai. Kerja bagus!' : 'Belum ada tugas. Tambahkan dari Workspace.';
        list.append(p);
        return;
      }
      open.slice(0, 4).forEach((task) => {
        const li = document.createElement('li');
        li.className = 'as-task';
        const check = document.createElement('button');
        check.type = 'button';
        check.setAttribute('aria-label', 'Tandai selesai: ' + task.text);
        check.addEventListener('click', () => {
          const all = readJSON('pusatkita-tasks', []);
          const target = Array.isArray(all) ? all.find((t) => t && t.id === task.id) : null;
          if (!target) return;
          target.done = true;
          try { localStorage.setItem('pusatkita-tasks', JSON.stringify(all)); } catch (e) { /* penyimpanan tidak tersedia */ }
          render();
        });
        const label = document.createElement('span');
        label.textContent = task.text;
        li.append(check, label);
        list.append(li);
      });
    };
    render();
  }

  /* ---------- Berita (data/berita.json diisi otomatis oleh GitHub Actions) ---------- */
  function mountNews() {
    const box = $('asNews');
    if (!box) return;
    const list = $('asNewsList'), more = $('asNewsMore'), meta = $('asNewsMeta');
    let items = [], cat = 'terkini', expanded = false;
    const ago = (iso) => {
      const h = Math.round((Date.now() - new Date(iso)) / 36e5);
      return h < 1 ? 'baru saja' : h < 24 ? h + ' jam lalu' : Math.round(h / 24) + ' hari lalu';
    };
    const render = () => {
      const shown = items.filter((i) => i.cat === cat);
      list.replaceChildren();
      if (!shown.length) {
        const li = document.createElement('li'); li.className = 'as-empty';
        li.textContent = items.length ? 'Belum ada berita di kategori ini.' : 'Berita akan muncul setelah pembaruan otomatis pertama.';
        list.append(li); more.hidden = true; return;
      }
      shown.slice(0, expanded ? 12 : 3).forEach((n) => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = n.link; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.className = 'as-news-item';
        const t = document.createElement('strong'); t.textContent = n.title;
        const m = document.createElement('span'); m.textContent = n.source + ' · ' + ago(n.date);
        a.append(t, m); li.append(a); list.append(li);
      });
      more.hidden = shown.length <= 3;
      more.textContent = expanded ? 'Tampilkan lebih sedikit' : 'Tampilkan lainnya';
    };
    box.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => {
      cat = b.dataset.cat; expanded = false;
      box.querySelectorAll('[data-cat]').forEach((x) => { const on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-selected', String(on)); });
      render();
    }));
    more.addEventListener('click', () => { expanded = !expanded; render(); });
    fetch('data/berita.json', { cache: 'no-cache' }).then((r) => r.json()).then((d) => {
      items = Array.isArray(d.items) ? d.items : [];
      if (d.updated) meta.textContent = 'Diperbarui ' + ago(d.updated);
    }).catch(() => { meta.textContent = 'Berita belum bisa dimuat.'; }).finally(render);
  }

  /* ---------- Tombol pasang aplikasi (hub Profil) ---------- */
  function mountInstall() {
    const button = $('asInstall');
    const hint = $('asInstallHint');
    if (!button || !hint) return;
    const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    if (standalone) { hint.textContent = 'Kamu sedang memakai PRATAMA SPACE sebagai aplikasi.'; return; }

    let deferred = null;
    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      deferred = event;
      button.hidden = false;
      hint.textContent = 'Pasang di perangkat ini supaya terbuka seperti aplikasi dan bisa dipakai offline.';
    });
    button.addEventListener('click', async () => {
      if (!deferred) return;
      deferred.prompt();
      try { await deferred.userChoice; } catch (e) { /* diabaikan */ }
      deferred = null;
      button.hidden = true;
    });
    window.addEventListener('appinstalled', () => { button.hidden = true; hint.textContent = 'Terpasang. Cari ikon PRATAMA SPACE di layar utama.'; });

    if (/iphone|ipad|ipod/i.test(navigator.userAgent)) {
      hint.textContent = 'Di iPhone: ketuk tombol Bagikan di Safari, lalu pilih “Tambah ke Layar Utama”.';
    } else {
      hint.textContent = 'Jika tombol pasang tidak muncul, buka menu browser lalu pilih “Pasang aplikasi” atau “Tambahkan ke layar utama”.';
    }
  }

  /* ---------- Service worker (offline) ---------- */
  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (!window.isSecureContext) return; // https, localhost, dan 127.0.0.1 termasuk konteks aman
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => { /* aplikasi tetap jalan tanpa offline */ });
    });
  }



  /* ---------- Hybrid Optical Liquid Glass: gyroscope + desktop parallax ---------- */
  function mountLiquidGlassMotion() {
    const root = document.documentElement;
    const reducedByUser = root.classList.contains('app-reduce-motion');
    const surfaceSelector = [
      '.topbar', '.as-tabbar',
      '.as-card', '.glass-panel', '.community-panel', '.learning-overview',
      '.library-section', '.study-panel', '.statistics-section', '.corrections-section',
      '.shopping-panel', '.shopping-export-panel', '.hub-next', '.about-feature',
      '.jpy-converter', '.smiles-method', '.smiles-note', '.smiles-referral',
      '.community-gate', '.streak-strip', '.as-tile', '.hub-step',
      '.flashcard-face', '.as-btn', '.primary-action', '.community-primary',
      '.action-card', '.settings-row', '.settings-detail', '.vocab-row',
      '.grammar-item', '.level-switch', '.soft-button', '.text-button',
      '.as-welcome-ad'
    ].join(',');

    const decorate = (scope) => {
      if (!scope || scope.nodeType !== 1) return;
      const nodes = [];
      if (scope.matches && scope.matches(surfaceSelector)) nodes.push(scope);
      if (scope.querySelectorAll) nodes.push(...scope.querySelectorAll(surfaceSelector));
      nodes.forEach((el) => {
        if (el.classList.contains('lg-motion-surface')) return;
        // These elements are layout shells: their inner card owns the visible glass surface.
        if (el.matches('.learning-overview') ||
            (el.matches('.community-panel') && el.querySelector('.community-panel'))) return;
        // Never stack a second moving sheen inside an already decorated glass surface.
        if (el.parentElement && el.parentElement.closest('.lg-motion-surface')) return;
        el.classList.add('lg-motion-surface');
        if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
        const sheen = document.createElement('span');
        sheen.className = 'lg-motion-sheen';
        sheen.setAttribute('aria-hidden', 'true');
        el.append(sheen);
      });
    };

    decorate(document.body);
    const observer = new MutationObserver((records) => {
      records.forEach((record) => record.addedNodes.forEach((node) => {
        if (node.nodeType === 1 && !node.classList.contains('lg-motion-sheen')) decorate(node);
      }));
    });
    observer.observe(document.body, { childList: true, subtree: true });

    // Fast sensor response drives the surface; a separate spring carries the optical reflection.
    let tiltX = 0, tiltY = 0;
    let targetX = 0, targetY = 0;
    let lightX = 0, lightY = 0;
    let lightVelocityX = 0, lightVelocityY = 0;
    let active = false, enabled = false, orientationListening = false;
    let baselineBeta = null, baselineGamma = null;
    let sensorPermission = 'unknown';
    let animationFrame = 0, lastFrameTime = 0;
    let pointerHandler = null;
    const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));
    const normalizeAngle = (value) => ((value + 180) % 360 + 360) % 360 - 180;

    const renderTilt = (x, y, reflectionX = x, reflectionY = y) => {
      tiltX = x;
      tiltY = y;
      lightX = reflectionX;
      lightY = reflectionY;
      root.style.setProperty('--lg-light-x', (50 + reflectionX * 32).toFixed(2) + '%');
      root.style.setProperty('--lg-light-y', (24 + reflectionY * 28).toFixed(2) + '%');
      root.style.setProperty('--lg-shift-x', (reflectionX * 14).toFixed(2) + 'px');
      root.style.setProperty('--lg-shift-y', (reflectionY * 10).toFixed(2) + 'px');
      root.style.setProperty('--lg-tilt-x', x.toFixed(4));
      root.style.setProperty('--lg-tilt-y', y.toFixed(4));
    };

    const setActive = (value) => {
      if (active === value) return;
      active = value;
      document.querySelectorAll('.lg-motion-surface').forEach((el) => el.classList.toggle('lg-motion-active', value));
    };

    const animate = (time) => {
      if (!enabled) {
        animationFrame = 0;
        lastFrameTime = 0;
        return;
      }
      const delta = lastFrameTime ? Math.min(32, Math.max(1, time - lastFrameTime)) : 16.67;
      const dt = delta / 1000;
      lastFrameTime = time;

      // The glass body responds quickly; only its reflected light keeps a soft trailing momentum.
      const response = 1 - Math.exp(-delta / 46);
      const nextX = tiltX + (targetX - tiltX) * response;
      const nextY = tiltY + (targetY - tiltY) * response;

      // Critically-near-damped optical spring: smooth travel without a rubbery overshoot.
      const spring = 112;
      const damping = 19.2;
      lightVelocityX = clamp(lightVelocityX + ((nextX - lightX) * spring - lightVelocityX * damping) * dt, 5);
      lightVelocityY = clamp(lightVelocityY + ((nextY - lightY) * spring - lightVelocityY * damping) * dt, 5);
      const nextLightX = lightX + lightVelocityX * dt;
      const nextLightY = lightY + lightVelocityY * dt;

      if (Math.abs(nextX - tiltX) > 0.0002 ||
          Math.abs(nextY - tiltY) > 0.0002 ||
          Math.abs(nextLightX - lightX) > 0.0002 ||
          Math.abs(nextLightY - lightY) > 0.0002) {
        renderTilt(nextX, nextY, nextLightX, nextLightY);
      } else if (Math.abs(targetX - tiltX) < 0.0002 && Math.abs(targetY - tiltY) < 0.0002) {
        renderTilt(tiltX, tiltY, tiltX, tiltY);
        lightVelocityX = 0;
        lightVelocityY = 0;
      }
      animationFrame = window.requestAnimationFrame(animate);
    };

    const startAnimation = () => {
      if (!animationFrame) animationFrame = window.requestAnimationFrame(animate);
    };

    const onOrientation = (event) => {
      if (!enabled || event.gamma == null || event.beta == null) return;
      if (baselineBeta === null || baselineGamma === null) {
        baselineBeta = event.beta;
        baselineGamma = event.gamma;
        setActive(true);
        return;
      }
      const deltaGamma = normalizeAngle(event.gamma - baselineGamma);
      const deltaBeta = normalizeAngle(event.beta - baselineBeta);
      // Slightly higher sensitivity with a tiny deadband; avoid stacking another slow input filter.
      const rawX = clamp(deltaGamma / 16, 1);
      const rawY = clamp(deltaBeta / 19, 1);
      targetX = Math.abs(rawX - targetX) < 0.006 ? targetX : rawX;
      targetY = Math.abs(rawY - targetY) < 0.006 ? targetY : rawY;
      setActive(true);
    };

    const onPointerMove = (event) => {
      if (!enabled) return;
      targetX = clamp(((event.clientX / Math.max(1, window.innerWidth)) - .5) * 1.35, 1);
      targetY = clamp(((event.clientY / Math.max(1, window.innerHeight)) - .5) * 1.15, 1);
      setActive(true);
    };

    const disableDeviceMotion = () => {
      enabled = false;
      if (orientationListening) {
        window.removeEventListener('deviceorientation', onOrientation);
        orientationListening = false;
      }
      if (pointerHandler) {
        window.removeEventListener('pointermove', pointerHandler);
        pointerHandler = null;
      }
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      lastFrameTime = 0;
      targetX = 0;
      targetY = 0;
      lightVelocityX = 0;
      lightVelocityY = 0;
      baselineBeta = null;
      baselineGamma = null;
      renderTilt(0, 0);
      setActive(false);
    };

    const enableDeviceMotion = async (fromGesture = false) => {
      if (enabled) return true;
      enabled = true;
      baselineBeta = null;
      baselineGamma = null;
      targetX = 0;
      targetY = 0;
      lightVelocityX = 0;
      lightVelocityY = 0;
      const Orientation = window.DeviceOrientationEvent;
      if (Orientation) {
        try {
          if (fromGesture && typeof Orientation.requestPermission === 'function') {
            sensorPermission = await Orientation.requestPermission();
          } else {
            sensorPermission = 'available';
          }
          if (sensorPermission === 'granted' || sensorPermission === 'available') {
            window.addEventListener('deviceorientation', onOrientation, { passive: true });
            orientationListening = true;
          }
        } catch (error) {
          sensorPermission = 'denied';
        }
      } else {
        sensorPermission = 'unavailable';
      }

      // Pointer fallback is attached only on desktop; touch input cannot fight the phone sensor.
      if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        pointerHandler = onPointerMove;
        window.addEventListener('pointermove', pointerHandler, { passive: true });
      }
      renderTilt(0, 0);
      setActive(true);
      startAnimation();
      return true;
    };

    window.PratamaGlassMotion = {
      enable: () => enableDeviceMotion(true),
      disable: disableDeviceMotion,
      isSupported: () => !!window.DeviceOrientationEvent,
      isEnabled: () => enabled,
      sensorStatus: () => sensorPermission
    };

    try {
      const saved = JSON.parse(localStorage.getItem('pratama-settings-v1') || '{}');
      if (saved.glassMotion === true && !reducedByUser) enableDeviceMotion(false);
    } catch (error) { /* pengaturan lokal tidak tersedia */ }

    window.addEventListener('pagehide', () => {
      if (orientationListening) window.removeEventListener('deviceorientation', onOrientation);
      if (pointerHandler) window.removeEventListener('pointermove', pointerHandler);
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      observer.disconnect();
    }, { once: true });
  }

  mountFirstVisitWelcome();
  mountTabbar();
  mountLiquidGlassMotion();
  mountTabbarAutoHide();
  mountTopbarAutoHide();
  mountBackLink();
  mountDashboard();
  mountNews();
  mountInstall();
  registerServiceWorker();
})();
