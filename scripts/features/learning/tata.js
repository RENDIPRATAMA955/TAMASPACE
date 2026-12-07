/* PRATAMA SPACE — Tata Bahasa N5: daftar pola (akordeon), tanda "dipahami", dan latihan isi bagian kosong. */
(() => {
  'use strict';
  const GRAM = (window.PRATAMA_GRAMMAR_N5 || []).map((g, i) => ({ ...g, id: 'g' + i }));
  const QUIZ = window.PRATAMA_GRAMMAR_QUIZ_N5 || [];
  const KEY = 'pratama-grammar-v1', SCORE_KEY = 'pusatkita-flashcards-score-v1', STREAK_KEY = 'pratama-streak-v1';
  const $ = id => document.getElementById(id);
  const readJSON = (k, f) => { try { const v = localStorage.getItem(k); return v === null ? f : JSON.parse(v); } catch (_) { return f; } };
  const saveJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* penyimpanan tidak tersedia */ } };
  const dayKey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  let state = readJSON(KEY, {}) || {};            // { g0: true, ..., best: 80 }
  let score = readJSON(SCORE_KEY, { points: 0 }) || { points: 0 };
  let cat = 'Semua', quiz = [], qi = 0, qCorrect = 0, locked = false;

  function recordStudy() {
    const s = readJSON(STREAK_KEY, { days: {} }) || { days: {} }; if (typeof s.days !== 'object') s.days = {};
    const t = dayKey(new Date()); s.days[t] = (s.days[t] || 0) + 1;
    const days = {}; Object.keys(s.days).sort().slice(-60).forEach(k => { days[k] = s.days[k]; });
    saveJSON(STREAK_KEY, { days });
  }
  function renderStats() {
    const done = GRAM.filter(g => state[g.id]).length, pct = GRAM.length ? Math.round(done / GRAM.length * 100) : 0;
    $('statTotal').textContent = GRAM.length; $('gTotalNote').textContent = GRAM.length + ' pola tersedia';
    $('statDone').textContent = done; $('mainProgress').style.width = pct + '%'; $('mainProgressText').textContent = pct + '%';
    $('statQuiz').textContent = state.best == null ? '–' : state.best + '%'; $('xpValue').textContent = Number(score.points) || 0;
  }
  function renderCats() {
    const box = $('vocabCats'); box.replaceChildren();
    ['Semua', ...new Set(GRAM.map(g => g.cat))].forEach(name => {
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab');
      b.className = 'vocab-cat' + (name === cat ? ' is-active' : ''); b.setAttribute('aria-selected', String(name === cat)); b.textContent = name;
      b.addEventListener('click', () => { window.PratamaSound?.play('navigation'); cat = name; renderCats(); renderList(); }); box.append(b);
    });
  }
  function renderList() {
    const list = GRAM.filter(g => cat === 'Semua' || g.cat === cat); $('listCount').textContent = list.length + ' pola';
    const box = $('grammarItems'); box.replaceChildren();
    list.forEach(g => {
      const d = document.createElement('details'); d.className = 'grammar-item' + (state[g.id] ? ' is-done' : '');
      const sum = document.createElement('summary');
      const p = document.createElement('strong'); p.textContent = g.pola; const a = document.createElement('span'); a.textContent = g.arti;
      const mark = document.createElement('i'); mark.className = 'grammar-mark'; mark.textContent = state[g.id] ? '✓' : ''; mark.setAttribute('aria-label', state[g.id] ? 'Sudah dipahami' : '');
      const head = document.createElement('div'); head.append(p, a); sum.append(head, mark);
      const body = document.createElement('div'); body.className = 'grammar-body';
      const f = document.createElement('p'); f.className = 'grammar-formula'; f.textContent = g.rumus;
      const n = document.createElement('p'); n.className = 'grammar-note'; n.textContent = g.catatan;
      const ex = document.createElement('div'); ex.className = 'grammar-example';
      const jp = document.createElement('b'); jp.textContent = g.ex[0]; const ro = document.createElement('small'); ro.textContent = g.ex[1]; const id = document.createElement('span'); id.textContent = g.ex[2]; ex.append(jp, ro, id);
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'grammar-toggle'; btn.textContent = state[g.id] ? 'Tandai belum paham' : 'Saya sudah paham ✓';
      btn.addEventListener('click', () => { window.PratamaSound?.play(state[g.id] ? 'toggle' : 'saved'); state[g.id] = !state[g.id]; if (!state[g.id]) delete state[g.id]; saveJSON(KEY, state); renderStats(); d.classList.toggle('is-done', !!state[g.id]); mark.textContent = state[g.id] ? '✓' : ''; btn.textContent = state[g.id] ? 'Tandai belum paham' : 'Saya sudah paham ✓'; });
      body.append(f, n, ex, btn); d.append(sum, body); box.append(d);
    });
  }

  function buildQuiz() {
    window.PratamaSound?.play('quizStart');
    quiz = shuffle(QUIZ).slice(0, 10).map(q => { const correct = q[1][q[2]]; return { s: q[0], choices: shuffle(q[1]), correct, why: q[3] }; });
    qi = 0; qCorrect = 0; $('quizPanel').hidden = false; drawQuiz(); $('quizPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function drawQuiz() {
    const q = quiz[qi]; locked = false;
    $('quizNumber').textContent = 'SOAL ' + (qi + 1) + ' / ' + quiz.length; $('quizProgress').style.width = (qi / quiz.length * 100) + '%';
    $('quizPrompt').textContent = 'Pilih partikel atau bentuk yang tepat'; $('quizSentence').textContent = q.s;
    $('quizFeedback').textContent = ''; $('quizFeedback').className = 'quiz-feedback';
    $('quizNext').disabled = true; $('quizNext').textContent = qi === quiz.length - 1 ? 'Lihat hasil' : 'Soal berikutnya →';
    const box = $('quizChoices'); box.replaceChildren();
    q.choices.forEach(c => { const b = document.createElement('button'); b.type = 'button'; b.dataset.choice = c; b.textContent = c; b.addEventListener('click', () => answer(b)); box.append(b); });
  }
  function answer(button) {
    if (locked) return; locked = true;
    const q = quiz[qi], ok = button.dataset.choice === q.correct;
    $('quizChoices').querySelectorAll('button').forEach(b => { b.disabled = true; if (b.dataset.choice === q.correct) b.classList.add('is-correct'); else if (b === button) b.classList.add('is-wrong'); });
    if (ok) { window.PratamaSound?.play(qCorrect > 0 && (qCorrect + 1) % 5 === 0 ? 'streak' : 'correct'); qCorrect++; score.points = (Number(score.points) || 0) + 10; saveJSON(SCORE_KEY, score); }
    if (!ok) window.PratamaSound?.play('wrong');
    recordStudy();
    $('quizFeedback').textContent = (ok ? 'Benar! +10 XP — ' : 'Belum tepat. Jawaban: ' + q.correct + ' — ') + q.why;
    $('quizFeedback').className = 'quiz-feedback ' + (ok ? 'is-good' : 'is-bad'); $('quizNext').disabled = false; renderStats();
  }
  function nextQuiz() {
    if (qi < quiz.length - 1) window.PratamaSound?.play('next');
    if (qi < quiz.length - 1) { qi++; drawQuiz(); return; }
    const pct = Math.round(qCorrect / quiz.length * 100); window.PratamaSound?.play(pct === 100 ? 'perfect' : 'quizComplete'); state.best = Math.max(state.best || 0, pct); saveJSON(KEY, state); renderStats();
    $('quizProgress').style.width = '100%'; $('quizNumber').textContent = 'SELESAI'; $('quizPrompt').textContent = 'Hasil latihan tata bahasa';
    $('quizSentence').textContent = qCorrect + ' / ' + quiz.length; $('quizChoices').innerHTML = '<p class="quiz-result-copy">Pola yang masih salah bisa dibuka lagi di daftar di bawah.</p>';
    $('quizFeedback').textContent = 'Pertahankan konsistensi belajar.'; $('quizFeedback').className = 'quiz-feedback';
    $('quizNext').textContent = 'Ulangi latihan'; $('quizNext').onclick = () => { $('quizNext').onclick = null; buildQuiz(); }; $('quizNext').disabled = false;
  }

  $('startRead').addEventListener('click', () => $('grammarList').scrollIntoView({ behavior: 'smooth', block: 'start' }));
  $('startQuiz').addEventListener('click', buildQuiz);
  $('quizClose').addEventListener('click', () => { window.PratamaSound?.play('close'); $('quizPanel').hidden = true; });
  $('quizNext').addEventListener('click', nextQuiz);
  renderCats(); renderList(); renderStats();
  if (location.hash === '#kuis') buildQuiz();
})();
