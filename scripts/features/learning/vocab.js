/* PRATAMA SPACE — Kosakata N5: daftar, flashcard, quiz, review (pengulangan berjarak), streak bersama. */
(() => {
  'use strict';
  const mk = (list, lv) => (list || []).map(w => ({ id: w[0] + '|' + w[1], w: w[0], kana: w[1], romaji: w[2], meaning: w[3], cat: w[4], lv }));
  const ALL = [...mk(window.PRATAMA_VOCAB_N5, 'N5'), ...mk(window.PRATAMA_VOCAB_N4, 'N4')];
  let level = /n4/.test(location.hash) ? 'N4' : 'N5';
  let WORDS = ALL.filter(w => w.lv === level);
  const PROGRESS_KEYS = { N5: 'pratama-vocab-progress-v1', N4: 'pratama-vocab-progress-n4-v1' }, SCORE_KEY = 'pusatkita-flashcards-score-v1', STREAK_KEY = 'pratama-streak-v1';
  const BOX_DAYS = [0, 1, 2, 4, 8, 16, 32], DAILY_GOAL = 10;
  const $ = id => document.getElementById(id);
  const readJSON = (k, f) => { try { const v = localStorage.getItem(k); return v === null ? f : JSON.parse(v); } catch (_) { return f; } };
  const saveJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* penyimpanan penuh / dinonaktifkan */ } };
  const dayKey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const today = () => dayKey(new Date());
  const inDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return dayKey(d); };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  let progress = Object.assign({}, readJSON(PROGRESS_KEYS.N5, {}) || {}, readJSON(PROGRESS_KEYS.N4, {}) || {});
  const saveProgress = () => { const by = { N5: {}, N4: {} }; ALL.forEach(w => { by[w.lv][w.id] = progress[w.id]; }); saveJSON(PROGRESS_KEYS.N5, by.N5); saveJSON(PROGRESS_KEYS.N4, by.N4); };
  let score = readJSON(SCORE_KEY, { points: 0 }) || { points: 0 };
  let streak = readJSON(STREAK_KEY, { days: {} }) || { days: {} };
  if (typeof streak.days !== 'object') streak = { days: {} };
  ALL.forEach(w => { if (!progress[w.id]) progress[w.id] = { seen: 0, correct: 0, wrong: 0, mastered: false, box: 0, due: '9999-12-31' }; });
  let cat = 'Semua', session = [], idx = 0, flipped = false, quiz = [], qi = 0, qCorrect = 0, locked = false;

  /* ---- penilaian & streak (sama dengan halaman Kanji) ---- */
  function recordStudy() {
    streak.days[today()] = (streak.days[today()] || 0) + 1;
    const days = {}; Object.keys(streak.days).sort().slice(-60).forEach(k => { days[k] = streak.days[k]; });
    streak = { days }; saveJSON(STREAK_KEY, streak);
  }
  function grade(p, ok) {
    p.seen++;
    if (ok) { p.correct++; p.box = Math.min(6, (p.box || 0) + 1); p.due = inDays(BOX_DAYS[p.box]); p.mastered = p.correct >= 2; }
    else { p.wrong++; p.box = 0; p.due = today(); p.mastered = false; }
    recordStudy(); saveProgress();
  }
  const streakCount = () => { let n = 0; const d = new Date(); if (!streak.days[dayKey(d)]) d.setDate(d.getDate() - 1); while (streak.days[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); } return n; };
  const pool = () => cat === 'Semua' ? WORDS : WORDS.filter(w => w.cat === cat);

  /* ---- tampilan ---- */
  function renderStats() {
    const mastered = WORDS.filter(w => progress[w.id].mastered).length;
    $('statTotal').textContent = WORDS.length; $('vTotalNote').textContent = WORDS.length + ' kata tersedia';
    $('vLevelTitle').textContent = level + (level === 'N5' ? ' · BEGINNER' : ' · ELEMENTARY');
    document.querySelectorAll('.level-opt').forEach(b => { const on = b.dataset.level === level; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
    $('statStudied').textContent = WORDS.filter(w => progress[w.id].seen > 0).length;
    $('statMastered').textContent = mastered;
    $('statReview').textContent = WORDS.filter(w => progress[w.id].seen > 0 && progress[w.id].due <= today()).length;
    const pct = WORDS.length ? Math.round(mastered / WORDS.length * 100) : 0;
    $('mainProgress').style.width = pct + '%'; $('mainProgressText').textContent = pct + '%';
    $('xpValue').textContent = Number(score.points) || 0;
    const done = streak.days[today()] || 0, n = streakCount();
    $('streakCount').textContent = n; $('streakLabel').textContent = n ? 'hari beruntun' : 'mulai streak hari ini';
    $('goalText').textContent = Math.min(done, DAILY_GOAL) + ' / ' + DAILY_GOAL + ' kartu hari ini' + (done >= DAILY_GOAL ? ' ✓' : '');
    $('goalBar').style.width = Math.min(100, done / DAILY_GOAL * 100) + '%';
    const dots = $('streakDots'); dots.replaceChildren();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const s = document.createElement('i'); s.className = 'streak-dot' + (streak.days[dayKey(d)] ? ' on' : '') + (i === 0 ? ' today' : '');
      s.title = dayKey(d); s.textContent = ['M', 'S', 'S', 'R', 'K', 'J', 'S'][d.getDay()]; dots.append(s);
    }
  }
  function renderCats() {
    const box = $('vocabCats'); box.replaceChildren();
    ['Semua', ...new Set(WORDS.map(w => w.cat))].forEach(name => {
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab');
      b.className = 'vocab-cat' + (name === cat ? ' is-active' : ''); b.setAttribute('aria-selected', String(name === cat));
      b.textContent = name; b.addEventListener('click', () => { window.PratamaSound?.play('navigation'); cat = name; renderCats(); renderList(); }); box.append(b);
    });
  }
  function renderList() {
    const list = pool(); $('listCount').textContent = list.length + ' kata';
    const box = $('vocabList'); box.replaceChildren();
    list.forEach(w => {
      const p = progress[w.id], row = document.createElement('div'); row.className = 'vocab-row' + (p.mastered ? ' is-mastered' : '');
      const jp = document.createElement('div'); jp.className = 'vocab-jp';
      const big = document.createElement('strong'); big.textContent = w.w;
      const kana = document.createElement('span'); kana.textContent = w.kana === w.w ? w.romaji : w.kana + ' · ' + w.romaji; jp.append(big, kana);
      const mean = document.createElement('div'); mean.className = 'vocab-mean'; mean.textContent = w.meaning;
      const tag = document.createElement('em'); tag.textContent = p.mastered ? '✓' : p.seen ? 'belajar' : ''; 
      row.append(jp, mean, tag); box.append(row);
    });
  }
  const refresh = () => { renderStats(); renderList(); };

  /* ---- flashcard ---- */
  function openFlash(items, label) {
    if (!items.length) return false;
    window.PratamaSound?.play('quizStart');
    session = items; idx = 0; flipped = false;
    $('quizPanel').hidden = true; $('flashPanel').hidden = false; $('flashCatLabel').textContent = label.toUpperCase(); $('flashMessage').textContent = '';
    drawFlash(); $('flashPanel').scrollIntoView({ behavior: 'smooth', block: 'start' }); return true;
  }
  function drawFlash() {
    const w = session[idx]; if (!w) return;
    $('flashIndex').textContent = (idx + 1) + ' / ' + session.length; $('flashProgress').style.width = ((idx + 1) / session.length * 100) + '%';
    $('flashLabel').textContent = flipped ? 'ARTI' : 'KOSAKATA';
    $('flashWord').textContent = flipped ? w.meaning : w.w;
    $('flashBack').hidden = !flipped; $('flashKana').textContent = w.kana + ' · ' + w.romaji; $('flashMeaning').textContent = w.w;
    $('flashHint').textContent = flipped ? 'Ketuk kartu untuk kembali' : 'Ketuk kartu untuk melihat bacaan dan arti';
  }
  const moveFlash = s => { if (!session.length) return; window.PratamaSound?.play(s > 0 ? 'next' : 'previous'); idx = (idx + s + session.length) % session.length; flipped = false; drawFlash(); };
  function markFlash(ok) {
    window.PratamaSound?.play(ok ? 'correct' : 'wrong');
    const w = session[idx]; grade(progress[w.id], ok); refresh();
    if (idx < session.length - 1) moveFlash(1); else $('flashMessage').textContent = 'Sesi selesai. Status hafalan sudah disimpan.';
  }

  /* ---- quiz ---- */
  function buildQuiz() {
    window.PratamaSound?.play('quizStart');
    const size = Math.min(Number($('quizSize').value) || 10, Math.max(4, pool().length));
    const source = shuffle(pool()).slice(0, size);
    quiz = source.map(w => {
      const wrong = shuffle(ALL.filter(x => x.lv === level && x.meaning !== w.meaning)).slice(0, 3).map(x => x.meaning);
      return { w, choices: shuffle([w.meaning, ...wrong]) };
    });
    qi = 0; qCorrect = 0; $('flashPanel').hidden = true; $('quizPanel').hidden = false; drawQuiz();
    $('quizPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function drawQuiz() {
    const q = quiz[qi]; locked = false;
    $('quizNumber').textContent = 'SOAL ' + (qi + 1) + ' / ' + quiz.length; $('quizProgress').style.width = (qi / quiz.length * 100) + '%';
    $('quizPrompt').textContent = 'Apa arti kata ini?'; $('quizWord').textContent = q.w.w;
    $('quizKanaHint').textContent = q.w.kana === q.w.w ? '' : q.w.kana;
    $('quizFeedback').textContent = ''; $('quizFeedback').className = 'quiz-feedback';
    $('quizNext').disabled = true; $('quizNext').textContent = qi === quiz.length - 1 ? 'Lihat hasil' : 'Soal berikutnya →';
    const box = $('quizChoices'); box.replaceChildren();
    q.choices.forEach(c => { const b = document.createElement('button'); b.type = 'button'; b.dataset.choice = c; b.textContent = c; b.addEventListener('click', () => answer(b)); box.append(b); });
  }
  function answer(button) {
    if (locked) return; locked = true;
    const q = quiz[qi], ok = button.dataset.choice === q.w.meaning;
    $('quizChoices').querySelectorAll('button').forEach(b => { b.disabled = true; if (b.dataset.choice === q.w.meaning) b.classList.add('is-correct'); else if (b === button) b.classList.add('is-wrong'); });
    grade(progress[q.w.id], ok);
    if (ok) { window.PratamaSound?.play(qCorrect > 0 && (qCorrect + 1) % 5 === 0 ? 'streak' : 'correct'); qCorrect++; score.points = (Number(score.points) || 0) + 10; saveJSON(SCORE_KEY, score); }
    if (!ok) window.PratamaSound?.play('wrong');
    $('quizFeedback').textContent = ok ? 'Benar! +10 XP' : 'Belum tepat. Jawaban: ' + q.w.meaning;
    $('quizFeedback').className = 'quiz-feedback ' + (ok ? 'is-good' : 'is-bad');
    $('quizNext').disabled = false; refresh();
  }
  function nextQuiz() {
    if (qi < quiz.length - 1) window.PratamaSound?.play('next');
    if (qi < quiz.length - 1) { qi++; drawQuiz(); return; }
    window.PratamaSound?.play(qCorrect === quiz.length ? 'perfect' : 'quizComplete');
    $('quizProgress').style.width = '100%'; $('quizNumber').textContent = 'SELESAI'; $('quizPrompt').textContent = 'Hasil latihan kosakata';
    $('quizWord').textContent = qCorrect + ' / ' + quiz.length; $('quizKanaHint').textContent = '';
    $('quizChoices').innerHTML = '<p class="quiz-result-copy">Progres dan XP sudah disimpan.</p>';
    $('quizFeedback').textContent = 'Pertahankan konsistensi belajar.'; $('quizFeedback').className = 'quiz-feedback';
    $('quizNext').textContent = 'Ulangi quiz'; $('quizNext').onclick = () => { $('quizNext').onclick = null; buildQuiz(); }; $('quizNext').disabled = false;
  }

  /* ---- pasang ---- */
  $('startFlash').addEventListener('click', () => { const items = pool(); $('reviewMessage').textContent = ''; openFlash(shuffle(items), cat === 'Semua' ? 'Semua kategori' : cat); });
  $('startQuiz').addEventListener('click', () => { $('reviewMessage').textContent = ''; buildQuiz(); });
  $('startReview').addEventListener('click', () => {
    const due = WORDS.filter(w => progress[w.id].seen > 0 && progress[w.id].due <= today());
    if (!due.length) { $('reviewMessage').textContent = 'Belum ada kata yang perlu diulang. Pelajari kata baru terlebih dahulu.'; return; }
    $('reviewMessage').textContent = due.length + ' kata masuk sesi review.'; openFlash(shuffle(due), 'Review');
  });
  $('flashClose').addEventListener('click', () => { window.PratamaSound?.play('close'); $('flashPanel').hidden = true; });
  $('quizClose').addEventListener('click', () => { window.PratamaSound?.play('close'); $('quizPanel').hidden = true; });
  $('flashCard').addEventListener('click', () => { window.PratamaSound?.play('flip'); flipped = !flipped; drawFlash(); });
  $('flashPrev').addEventListener('click', () => moveFlash(-1)); $('flashNext').addEventListener('click', () => moveFlash(1));
  $('flashShuffle').addEventListener('click', () => { window.PratamaSound?.play('tap'); session = shuffle(session); idx = 0; flipped = false; drawFlash(); });
  $('flashKnown').addEventListener('click', () => markFlash(true)); $('flashAgain').addEventListener('click', () => markFlash(false));
  $('quizNext').addEventListener('click', nextQuiz);
  function setLevel(lv) {
    level = lv; WORDS = ALL.filter(w => w.lv === level); cat = 'Semua';
    $('flashPanel').hidden = true; $('quizPanel').hidden = true; $('reviewMessage').textContent = '';
    renderCats(); refresh();
  }
  document.querySelectorAll('.level-opt').forEach(b => b.addEventListener('click', () => { if (b.dataset.level !== level) { window.PratamaSound?.play('navigation'); setLevel(b.dataset.level); } }));
  renderCats(); refresh();
  if (/kuis/.test(location.hash)) $('startQuiz').click();
  if (/belajar/.test(location.hash)) $('startFlash').click();
  if (/review/.test(location.hash)) $('startReview').click();
})();
