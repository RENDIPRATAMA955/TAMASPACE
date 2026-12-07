/* PRATAMA SPACE — Hybrid Gaming Sound Manager.
   Embedded WAV UI samples are played through HTMLAudio; Web Audio synthesis is the fallback.
   Shared preferences: pratama-settings-v1 (sound=true, soundVolume=100). */
(() => {
  'use strict';
  if (window.PratamaSound) return;

  const readPrefs = () => {
    try {
      const saved = JSON.parse(localStorage.getItem('pratama-settings-v1') || '{}');
      const volume = Number(saved.soundVolume);
      return {
        sound: saved.sound !== false,
        soundVolume: Number.isFinite(volume) ? Math.max(0, Math.min(100, volume)) : 100
      };
    } catch (_) { return { sound: true, soundVolume: 100 }; }
  };

  const patterns = {
    tap: [{ f: 760, end: 620, d: .045, g: .045 }],
    click: [{ f: 720, end: 560, d: .055, g: .05 }],
    open: [{ f: 520, end: 760, d: .12, g: .055 }, { f: 780, end: 920, d: .1, g: .035, at: .045 }],
    close: [{ f: 760, end: 500, d: .11, g: .045 }],
    toggle: [{ f: 560, end: 840, d: .085, g: .05 }],
    navigation: [{ f: 480, end: 720, d: .09, g: .04 }],
    flip: [{ f: 880, end: 660, d: .07, g: .045, type: 'triangle' }],
    next: [{ f: 540, end: 740, d: .09, g: .045 }],
    previous: [{ f: 740, end: 520, d: .09, g: .045 }],
    bookmark: [{ f: 740, d: .07, g: .04 }, { f: 990, d: .11, g: .035, at: .065 }],
    saved: [{ f: 660, d: .08, g: .04 }, { f: 880, d: .14, g: .045, at: .075 }],
    correct: [{ f: 660, d: .11, g: .07 }, { f: 880, d: .16, g: .065, at: .09 }],
    success: [{ f: 660, d: .1, g: .06 }, { f: 990, d: .16, g: .055, at: .09 }],
    perfect: [{ f: 660, d: .12, g: .06 }, { f: 830, d: .12, g: .06, at: .09 }, { f: 1100, d: .23, g: .06, at: .18 }],
    wrong: [{ f: 330, end: 245, d: .19, g: .055, type: 'triangle' }],
    streak: [{ f: 660, d: .08, g: .05 }, { f: 880, d: .08, g: .05, at: .07 }, { f: 1100, d: .16, g: .06, at: .14 }],
    quizStart: [{ f: 440, d: .09, g: .045 }, { f: 660, d: .12, g: .05, at: .09 }],
    quizComplete: [{ f: 523, d: .12, g: .055 }, { f: 659, d: .12, g: .055, at: .1 }, { f: 784, d: .12, g: .055, at: .2 }, { f: 1047, d: .24, g: .06, at: .3 }],
    achievement: [{ f: 784, d: .12, g: .055 }, { f: 988, d: .12, g: .055, at: .1 }, { f: 1175, d: .18, g: .06, at: .2 }, { f: 1568, d: .28, g: .06, at: .32 }],
    levelUp: [{ f: 523, d: .1, g: .05 }, { f: 659, d: .1, g: .05, at: .08 }, { f: 784, d: .1, g: .05, at: .16 }, { f: 1047, d: .22, g: .06, at: .24 }],
    notification: [{ f: 880, d: .09, g: .045 }, { f: 1175, d: .13, g: .04, at: .12 }],
    message: [{ f: 740, d: .07, g: .04 }, { f: 990, d: .1, g: .045, at: .07 }],
    like: [{ f: 880, end: 1040, d: .12, g: .045 }],
    error: [{ f: 260, end: 190, d: .2, g: .055, type: 'triangle' }],
    warning: [{ f: 440, d: .09, g: .045 }, { f: 390, d: .12, g: .045, at: .13 }],
    timer: [{ f: 880, d: .18, g: .05 }, { f: 1175, d: .25, g: .05, at: .2 }],
    copy: [{ f: 880, d: .07, g: .04 }, { f: 1320, d: .1, g: .04, at: .07 }],
    delete: [{ f: 520, end: 260, d: .15, g: .05, type: 'triangle' }]
  };

  // Small embedded WAV samples provide a richer sound; synth remains the fallback.
  const sampleSpecs = {
    click: [1120, 610, .14], navigation: [430, 1550, .14],
    success: [660, 990, .14], error: [270, 190, .14],
    toggle: [550, 1050, .14], copy: [880, 1320, .14],
    delete: [520, 250, .14], open: [400, 1100, .14],
    close: [900, 300, .14], notification: [880, 1175, .14]
  };
  const audioSamples = {};
  // Shared loudness target: keep embedded samples and synthesized fallback close in perceived level.
  const SAMPLE_OUTPUT_LEVEL = 0.65;
  function makeWavDataUri(startFrequency, endFrequency, duration) {
    const rate = 11025, count = Math.floor(rate * duration), bytes = new Uint8Array(44 + count);
    const view = new DataView(bytes.buffer);
    const write = (offset, value) => { for (let i = 0; i < value.length; i++) bytes[offset + i] = value.charCodeAt(i); };
    write(0, 'RIFF'); view.setUint32(4, 36 + count, true); write(8, 'WAVE'); write(12, 'fmt ');
    view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
    view.setUint32(24, rate, true); view.setUint32(28, rate, true); view.setUint16(32, 1, true);
    view.setUint16(34, 8, true); write(36, 'data'); view.setUint32(40, count, true);
    for (let i = 0; i < count; i++) {
      const t = i / rate, progress = i / Math.max(1, count - 1);
      const envelope = Math.min(1, t / .006) * Math.min(1, (duration - t) / .03);
      const frequency = startFrequency + (endFrequency - startFrequency) * progress;
      const sample = Math.sin(2 * Math.PI * frequency * t) * .34 * Math.max(0, envelope);
      bytes[44 + i] = Math.max(0, Math.min(255, Math.round(128 + sample * 127)));
    }
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return 'data:audio/wav;base64,' + btoa(binary);
  }
  try {
    Object.entries(sampleSpecs).forEach(([name, spec]) => {
      const audio = new Audio(makeWavDataUri(spec[0], spec[1], spec[2]));
      audio.preload = 'auto';
      audioSamples[name] = audio;
    });
  } catch (_) { /* Web Audio fallback remains available. */ }

  let context = null, masterGain = null, unlocked = false, lastGenericAt = 0, activeSample = null, activeSynthNodes = [];
  let ambientNodes = [], ambientName = '', ambientGain = null;
  function getContext() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return null;
    if (!context) context = new Audio();
    return context;
  }
  function unlock() {
    const ctx = getContext();
    if (!ctx) return Promise.resolve(false);
    try {
      const resumed = ctx.state === 'running' ? Promise.resolve() : ctx.resume();
      const oscillator = ctx.createOscillator(), silentGain = ctx.createGain();
      silentGain.gain.value = 0; oscillator.connect(silentGain); silentGain.connect(ctx.destination);
      oscillator.start(); oscillator.stop(ctx.currentTime + .01);
      return Promise.resolve(resumed).then(() => { unlocked = ctx.state === 'running'; return unlocked; }).catch(() => false);
    } catch (_) { return Promise.resolve(false); }
  }
  function getMaster(ctx) {
    if (!masterGain) {
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -19; compressor.knee.value = 16;
      compressor.ratio.value = 5; compressor.attack.value = .004; compressor.release.value = .18;
      masterGain = ctx.createGain(); masterGain.gain.value = 1;
      masterGain.connect(compressor); compressor.connect(ctx.destination);
    }
    return masterGain;
  }
  function stopPreviousSound() {
    if (activeSample) {
      try { activeSample.pause(); activeSample.currentTime = 0; } catch (_) {}
      activeSample = null;
    }
    activeSynthNodes.forEach(node => { try { node.stop(); } catch (_) {} });
    activeSynthNodes = [];
  }
  function playSynth(name, volume) {
    stopPreviousSound();
    const ctx = getContext(), pattern = patterns[name] || patterns.tap;
    if (!ctx) return false;
    if (ctx.state !== 'running') {
      try { const resumed = ctx.resume(); if (resumed?.catch) resumed.catch(() => {}); } catch (_) {}
    }
    const output = getMaster(ctx), now = ctx.currentTime, gainScale = Math.min(2.5, volume / 100 * 2.5);
    pattern.forEach(note => {
      const start = now + (note.at || 0), osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = note.type || 'sine'; osc.frequency.setValueAtTime(note.f, start);
      if (note.end) osc.frequency.exponentialRampToValueAtTime(Math.max(1, note.end), start + note.d);
      gain.gain.setValueAtTime(.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(.0002, Math.min(.22, note.g * gainScale)), start + .012);
      gain.gain.exponentialRampToValueAtTime(.0001, start + note.d);
      osc.connect(gain); gain.connect(output); osc.onended = () => { activeSynthNodes = activeSynthNodes.filter(node => node !== osc); }; activeSynthNodes.push(osc); osc.start(start); osc.stop(start + note.d + .015);
    });
    return true;
  }
  function play(name) {
    const prefs = readPrefs();
    if (!prefs.sound || prefs.soundVolume <= 0 || document.hidden) return false;
    const aliases = { nav: 'navigation', save: 'saved', modalOpen: 'open', modalClose: 'close', remove: 'delete', copied: 'copy' };
    name = aliases[name] || name;
    stopPreviousSound();
    const sample = audioSamples[name];
    if (sample) {
      try {
        const instance = sample.cloneNode();
        activeSample = instance;
        instance.volume = (prefs.soundVolume / 100) * SAMPLE_OUTPUT_LEVEL;
        instance.addEventListener('ended', () => { if (activeSample === instance) activeSample = null; }, { once: true });
        const result = instance.play();
        if (result?.catch) result.catch(() => playSynth(name, prefs.soundVolume));
        return true;
      } catch (_) { /* fall through to synthesis */ }
    }
    return playSynth(name, prefs.soundVolume);
  }
  function stopAmbient() {
    ambientNodes.forEach(node => { try { node.stop?.(); } catch (_) {} try { node.disconnect?.(); } catch (_) {} });
    ambientNodes = []; ambientName = '';
    if (ambientGain) { try { ambientGain.disconnect(); } catch (_) {} ambientGain = null; }
  }
  function setAmbient(name, volume) {
    const ctx = getContext();
    if (!ctx || !unlocked || ctx.state !== 'running') return false;
    stopAmbient();
    if (!name || name === 'off' || volume <= 0) return true;
    ambientName = name; ambientGain = ctx.createGain();
    const prefs = readPrefs();
    if (!prefs.sound || prefs.soundVolume <= 0) return true;
    ambientGain.gain.value = Math.max(0, Math.min(1, Number(volume) / 100)) * (prefs.soundVolume / 100) * .3;
    ambientGain.connect(getMaster(ctx));
    const makeTone = (frequency, type, gainValue, detune = 0) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = type; osc.frequency.value = frequency; osc.detune.value = detune;
      gain.gain.value = gainValue; osc.connect(gain); gain.connect(ambientGain); osc.start();
      ambientNodes.push(osc, gain);
    };
    const makeNoise = (cutoff, resonance, gainValue) => {
      const length = ctx.sampleRate * 3, buffer = ctx.createBuffer(1, length, ctx.sampleRate), data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < length; i++) { const white = Math.random() * 2 - 1; last = (last + .025 * white) / 1.025; data[i] = name === 'rain' ? white : last * 3.5; }
      const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
      source.buffer = buffer; source.loop = true; filter.type = 'lowpass'; filter.frequency.value = cutoff; filter.Q.value = resonance;
      gain.gain.value = gainValue; source.connect(filter); filter.connect(gain); gain.connect(ambientGain); source.start();
      ambientNodes.push(source, gain, filter);
    };
    if (name === 'rain') makeNoise(1250, .6, .24);
    else if (name === 'library') makeNoise(520, .4, .28);
    else if (name === 'zen') { makeTone(130.81, 'sine', .25); makeTone(196, 'sine', .16, 2); makeTone(261.63, 'sine', .08, -3); }
    else if (name === 'digital') { makeTone(98, 'sine', .24); makeTone(146.83, 'triangle', .12, 5); makeTone(196, 'sine', .06, -4); }
    else return false;
    return true;
  }

  const api = {
    play, unlock, preview: play,
    isEnabled: () => { const p = readPrefs(); return !!p.sound && p.soundVolume > 0; },
    patterns: Object.keys(patterns), setAmbient, stopAmbient,
    getAmbient: () => ambientName
  };
  window.PratamaSound = api;

  const ignored = '.music-button,.music-play,.music-progress,#musicButton,#musicPlay,#musicProgress,[data-sound-ignore]';
  const customSound = '#quizChoices button,#quizOptions button,#flashCard,#flashKnown,#flashAgain,#flashNext,#flashPrev,#flashShuffle,#startFlashcards,#startQuiz,#startReview,#startFlash,#quizNext,#quizClose,#flashClose,#libraryExpand,#closeDetail,#kanjiGrid [data-kanji],#taskList button,.vocab-cat,.grammar-toggle,.level-opt,[data-learning-tab],.community-send,.community-login,.community-logout';
  document.addEventListener('pointerdown', unlock, { passive: true, capture: true });
  document.addEventListener('keydown', unlock, true);
  document.addEventListener('click', event => {
    const target = event.target.closest('button,a,summary,[role="button"]');
    if (!target || target.matches(ignored) || target.closest(ignored)) return;
    if (target.matches(customSound) || target.closest(customSound)) return;
    if (target.dataset.sound) { play(target.dataset.sound); return; }
    const label = [target.getAttribute('aria-label'), target.getAttribute('title'), target.textContent].filter(Boolean).join(' ').toLowerCase();
    if (/salin|copy|clipboard/.test(label)) { play('copy'); return; }
    if (/hapus|delete|remove/.test(label)) { play('delete'); return; }
    if (/tutup|close|batal|cancel/.test(label)) { play('close'); return; }
    if (target.matches('a')) {
      if (Date.now() - lastGenericAt > 70) { play('navigation'); lastGenericAt = Date.now(); }
    } else if (target.matches('button,summary,[role="button"]')) {
      if (Date.now() - lastGenericAt > 70) { play('click'); lastGenericAt = Date.now(); }
    }
  }, true);
  document.addEventListener('change', event => {
    const target = event.target;
    if (target.matches('input[type="checkbox"],input[type="radio"],select,[role="switch"]')) play('toggle');
  }, true);
})();
