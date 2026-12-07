/* PRATAMA ACADEMY — cloud persistence for Kanji correction history */
(() => {
  'use strict';
  const config = window.PUSATKITA_SUPABASE_CONFIG || {};
  if (!window.supabase || typeof window.supabase.createClient !== 'function' ||
      !/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(config.url || '') ||
      typeof config.anonKey !== 'string' || config.anonKey.length < 30) {
    window.PratamaAcademy = { ready: false, error: 'Konfigurasi Supabase belum siap.' };
    return;
  }

  const db = window.supabase.createClient(config.url, config.anonKey);
  const TABLE = 'kanji_corrections';

  async function getUser() {
    const { data, error } = await db.auth.getUser();
    if (error) throw error;
    return data.user || null;
  }

  async function load(level) {
    const user = await getUser();
    if (!user) return { user: null, records: [] };
    const { data, error } = await db.from(TABLE).select('*')
      .eq('user_id', user.id).eq('jlpt_level', level)
      .order('last_wrong_at', { ascending: false });
    if (error) throw error;
    return {
      user,
      records: (data || []).map(row => ({
        id: row.kanji + '-' + row.question_type,
        kanji: row.kanji,
        type: row.question_type,
        chosen: row.chosen_answer,
        correct: row.correct_answer,
        wrongCount: row.wrong_count,
        retryCorrectCount: row.retry_correct_count,
        resolved: row.resolved,
        firstWrong: row.first_wrong_at,
        lastWrong: row.last_wrong_at,
        lastCorrect: row.last_correct_at
      }))
    };
  }

  async function save(level, records) {
    const user = await getUser();
    if (!user || !Array.isArray(records) || !records.length) return { saved: false, reason: 'signed-out' };
    const rows = records.map(item => ({
      user_id: user.id,
      jlpt_level: level,
      kanji: item.kanji,
      question_type: item.type,
      chosen_answer: item.chosen || '',
      correct_answer: item.correct || '',
      wrong_count: Math.max(1, Number(item.wrongCount) || 1),
      retry_correct_count: Math.max(0, Number(item.retryCorrectCount) || 0),
      resolved: !!item.resolved,
      first_wrong_at: item.firstWrong || new Date().toISOString(),
      last_wrong_at: item.lastWrong || new Date().toISOString(),
      last_correct_at: item.lastCorrect || null
    }));
    const { error } = await db.from(TABLE).upsert(rows, {
      onConflict: 'user_id,jlpt_level,kanji,question_type'
    });
    if (error) throw error;
    return { saved: true };
  }

  async function remove(level, kanji, type) {
    const user = await getUser();
    if (!user) return { deleted: false, reason: 'signed-out' };
    const { error } = await db.from(TABLE).delete()
      .eq('user_id', user.id).eq('jlpt_level', level)
      .eq('kanji', kanji).eq('question_type', type);
    if (error) throw error;
    return { deleted: true };
  }

  async function clear(level) {
    const user = await getUser();
    if (!user) return { deleted: false, reason: 'signed-out' };
    const { error } = await db.from(TABLE).delete()
      .eq('user_id', user.id).eq('jlpt_level', level);
    if (error) throw error;
    return { deleted: true };
  }

  async function signIn() {
    const next = location.origin + location.pathname + location.search + location.hash;
    const { error } = await db.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: next, queryParams: { prompt: 'select_account' } }
    });
    if (error) throw error;
  }

  window.PratamaAcademy = { ready: true, db, getUser, load, save, remove, clear, signIn };
})();
