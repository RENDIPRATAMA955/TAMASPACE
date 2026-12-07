/* PRATAMA SPACE — animasi Flashcard & Quiz.
   Tidak mengubah logika di kanji-learning.js: skrip ini hanya mengamati perubahan di halaman
   (teks kartu, pilihan quiz, angka statistik) lalu menjalankan animasi. Aman bila elemen tidak ada. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const reduced = () => !!mq.matches;
  const canAnimate = el => el && typeof el.animate === 'function';
  const EASE = 'cubic-bezier(.2,.8,.2,1)';
  const studying = () => { const f = $('flashcardPanel'), q = $('quizPanel'); return !!((f && !f.hidden) || (q && !q.hidden)); };

  /* ---------- Percikan ---------- */
  const COLORS = ['#7fdcff', '#a38cff', '#69dcb4', '#ffb86b', '#ff7a8a', '#ffe08a'];
  function burst(origin, count) {
    if (reduced() || !origin || !document.body) return;
    const r = origin.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (let i = 0; i < count; i++) {
      const s = document.createElement('i');
      s.className = 'qm-spark'; s.setAttribute('aria-hidden', 'true');
      s.style.background = COLORS[i % COLORS.length];
      document.body.appendChild(s);
      const angle = Math.random() * Math.PI * 2, dist = 50 + Math.random() * 80;
      const dx = Math.cos(angle) * dist, dy = Math.sin(angle) * dist - 20;
      const rot = (Math.random() - .5) * 540;
      const a = s.animate([
        { transform: `translate(${cx}px, ${cy}px) scale(1) rotate(0deg)`, opacity: 1 },
        { transform: `translate(${cx + dx}px, ${cy + dy + 40}px) scale(.3) rotate(${rot}deg)`, opacity: 0 }
      ], { duration: 650 + Math.random() * 350, easing: 'cubic-bezier(.15,.7,.3,1)', fill: 'forwards' });
      a.onfinish = () => s.remove();
      a.oncancel = () => s.remove();
    }
  }

  function pulse(el, scale) {
    if (reduced() || !canAnimate(el)) return;
    el.animate([{ transform: 'scale(1)' }, { transform: `scale(${scale || 1.12})` }, { transform: 'scale(1)' }],
      { duration: 420, easing: EASE });
  }

  /* ---------- Angka menghitung naik ---------- */
  const COUNT_IDS = ['xpValue', 'statTotal', 'statStudied', 'statMastered', 'statReview', 'streakCount',
    'todayLearned', 'totalCorrect', 'totalWrong', 'accuracyValue', 'quizKanji'];
  const NUM = /^(\d+)(\D.*)?$/;
  function watchCount(el) {
    let shown = 0;          // angka terakhir yang tampil
    let ownWrite = null;    // teks yang kita tulis sendiri (abaikan di observer)
    let raf = 0;
    const write = text => { ownWrite = text; el.textContent = text; };
    const obs = new MutationObserver(() => {
      const text = el.textContent;
      if (text === ownWrite) return;
      cancelAnimationFrame(raf);
      const m = NUM.exec(text);
      if (!m) { shown = 0; delete el.dataset.qmTarget; return; }
      el.dataset.qmTarget = text; // nilai akhir, dipakai pengecekan skor sempurna
      const to = parseInt(m[1], 10), suffix = m[2] || '';
      const from = shown;
      shown = to;
      if (reduced() || from === to || to - from > 100000) return;
      if (el.id === 'xpValue' && to > from && studying()) pulse(el.closest('.xp-pill') || el, 1.1);
      const start = performance.now(), dur = Math.min(900, 350 + Math.abs(to - from) * 12);
      const tick = now => {
        const t = Math.min(1, (now - start) / dur), eased = 1 - Math.pow(1 - t, 3);
        write(Math.round(from + (to - from) * eased) + suffix);
        if (t < 1) raf = requestAnimationFrame(tick); else { write(to + suffix); }
      };
      write(from + suffix);
      raf = requestAnimationFrame(tick);
    });
    obs.observe(el, { childList: true, characterData: true, subtree: true });
    const first = NUM.exec(el.textContent); if (first) shown = parseInt(first[1], 10);
  }

  /* ---------- Flashcard ---------- */
  let pending = null;
  function setupFlashcard() {
    const card = $('flashCard'), panel = $('flashcardPanel');
    if (!card || !panel) return;

    // Capture di panel: jalan SEBELUM handler tombol, jadi kita bisa memotret kartu lama.
    panel.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      const id = t.id;
      const dirs = { flashCard: 'flip', flashNext: 'next', flashPrev: 'prev', flashKnown: 'known', flashAgain: 'again', flashShuffle: 'shuffle' };
      const dir = dirs[id]; if (!dir) return;
      pending = { dir };
      if (dir === 'known' || dir === 'again') {
        if (!reduced() && canAnimate(card)) {
          const c = dir === 'known' ? '105,220,180' : '237,141,156';
          card.animate([{ boxShadow: `0 0 0 0 rgba(${c},.55)` }, { boxShadow: `0 0 0 16px rgba(${c},0)` }], { duration: 520, easing: 'ease-out' });
        }
      }
      if (!reduced() && dir !== 'flip' && dir !== 'shuffle') {
        const r = card.getBoundingClientRect();
        const ghost = card.cloneNode(true);
        ghost.removeAttribute('id'); ghost.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
        ghost.tabIndex = -1; ghost.setAttribute('aria-hidden', 'true'); ghost.setAttribute('inert', '');
        Object.assign(ghost.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px',
          margin: '0', zIndex: '9998', pointerEvents: 'none', transition: 'none' });
        pending.ghost = ghost;
      }
      setTimeout(() => { pending = null; }, 0);
    }, true);

    new MutationObserver(() => {
      if (reduced() || !canAnimate(card)) { pending = null; return; }
      const p = pending || { dir: 'enter' };
      pending = null;
      let from, dur = 340;
      switch (p.dir) {
        case 'flip': from = [{ transform: 'perspective(900px) rotateY(-88deg) scale(.96)', opacity: .4 }, { transform: 'perspective(900px) rotateY(0) scale(1)', opacity: 1 }]; dur = 420; break;
        case 'next': from = [{ transform: 'translateX(46px) scale(.96)', opacity: 0 }, { transform: 'none', opacity: 1 }]; break;
        case 'prev': from = [{ transform: 'translateX(-46px) scale(.96)', opacity: 0 }, { transform: 'none', opacity: 1 }]; break;
        case 'known': case 'again': from = [{ transform: 'translateY(26px) scale(.93)', opacity: 0 }, { transform: 'none', opacity: 1 }]; break;
        case 'shuffle': from = [{ transform: 'rotate(-5deg) scale(.94)', opacity: 0 }, { transform: 'none', opacity: 1 }]; break;
        default: from = [{ transform: 'scale(.94)', opacity: 0 }, { transform: 'none', opacity: 1 }];
      }
      card.animate(from, { duration: dur, easing: EASE });
      if (p.ghost) {
        document.body.appendChild(p.ghost);
        const sign = (p.dir === 'known' || p.dir === 'prev') ? 1 : -1;
        if (p.dir === 'known') p.ghost.style.boxShadow = '0 0 28px rgba(105,220,180,.45)';
        if (p.dir === 'again') p.ghost.style.boxShadow = '0 0 28px rgba(237,141,156,.45)';
        const a = p.ghost.animate([
          { transform: 'translateX(0) rotate(0deg)', opacity: 1 },
          { transform: `translateX(${sign * 130}%) rotate(${sign * 9}deg)`, opacity: 0 }
        ], { duration: 340, easing: 'cubic-bezier(.4,0,.8,.6)', fill: 'forwards' });
        a.onfinish = a.oncancel = () => p.ghost.remove();
      }
    }).observe(card, { childList: true, characterData: true, subtree: true });
  }

  /* ---------- Quiz ---------- */
  function setupQuiz() {
    const choices = $('quizChoices'), feedback = $('quizFeedback'), question = document.querySelector('.quiz-question');
    if (!choices) return;

    // Soal baru: pilihan masuk berurutan, kanji membesar halus
    new MutationObserver(() => {
      if (reduced()) return;
      Array.from(choices.children).forEach((el, i) => {
        if (!canAnimate(el)) return;
        el.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
          { duration: 360, delay: 60 + i * 60, easing: EASE, fill: 'backwards' });
      });
      const k = $('quizKanji');
      if (canAnimate(k)) k.animate([{ opacity: 0, transform: 'scale(.82)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: EASE });
    }).observe(choices, { childList: true });

    // Jawaban benar tanpa salah: percikan kecil dari pilihan itu
    new MutationObserver(muts => {
      if (reduced()) return;
      for (const m of muts) {
        const el = m.target;
        if (el.classList && el.classList.contains('is-correct') && !choices.querySelector('.is-wrong')) { burst(el, 8); return; }
      }
    }).observe(choices, { attributes: true, attributeFilter: ['class'], subtree: true });

    // Umpan balik teks muncul naik
    if (feedback) new MutationObserver(() => {
      if (reduced() || !feedback.textContent || !canAnimate(feedback)) return;
      feedback.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: EASE });
    }).observe(feedback, { childList: true, characterData: true, subtree: true });

    // Skor sempurna: percikan di hasil
    const num = $('quizNumber');
    if (num) new MutationObserver(() => {
      if (num.textContent !== 'SELESAI') return;
      const k = $('quizKanji');
      const m = /^(\d+) \/ (\d+)$/.exec(k ? (k.dataset.qmTarget || k.textContent || '') : '');
      if (k && m && m[1] === m[2] && Number(m[2]) > 0) burst(k, 26);
    }).observe(num, { childList: true, characterData: true, subtree: true });
  }

  /* ---------- Streak, target harian, level ---------- */
  function setupProgress() {
    const strip = $('streakStrip'), count = $('streakCount');
    if (strip && count) {
      const sync = () => strip.classList.toggle('qm-on', (parseInt(count.textContent, 10) || 0) > 0);
      new MutationObserver(sync).observe(count, { childList: true, characterData: true, subtree: true });
      sync();
    }

    const dots = $('streakDots');
    if (dots) {
      let todayOn = null;
      new MutationObserver(() => {
        const t = dots.querySelector('.streak-dot.today');
        const on = !!(t && t.classList.contains('on'));
        if (todayOn === false && on && studying() && !reduced() && canAnimate(t)) {
          t.animate([{ transform: 'scale(.6)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 520, easing: EASE });
          burst(t, 10);
        }
        todayOn = on;
      }).observe(dots, { childList: true });
      const t0 = dots.querySelector('.streak-dot.today'); todayOn = t0 ? t0.classList.contains('on') : null;
    }

    const goal = $('goalText');
    if (goal) {
      let reached = goal.textContent.indexOf('✓') >= 0;
      new MutationObserver(() => {
        const now = goal.textContent.indexOf('✓') >= 0;
        if (now && !reached && studying()) { pulse(goal, 1.12); burst(goal, 22); }
        reached = now;
      }).observe(goal, { childList: true, characterData: true, subtree: true });
    }

    const level = $('levelValue');
    if (level) {
      let last = level.textContent;
      new MutationObserver(() => {
        const now = level.textContent;
        if (now !== last && studying()) {
          // Hanya anggap naik level kalau terjadi saat sesi berjalan (bukan saat halaman pertama dimuat).
          pulse(level, 1.25); burst(level, 24);
        }
        last = now;
      }).observe(level, { childList: true, characterData: true, subtree: true });
    }
  }

  function init() {
    COUNT_IDS.forEach(id => { const el = $(id); if (el) watchCount(el); });
    setupFlashcard(); setupQuiz(); setupProgress();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
