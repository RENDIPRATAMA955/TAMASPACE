/* PRATAMA SPACE — Google authentication, public profiles and threaded community. */
(() => {
  'use strict';
  const config = window.PUSATKITA_SUPABASE_CONFIG || {};
  const ready = window.supabase && typeof window.supabase.createClient === 'function'
    && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(config.url || '')
    && typeof config.anonKey === 'string' && config.anonKey.length > 30;
  const $ = (id) => document.getElementById(id);
  const safeText = (value) => String(value || '').replace(/[<>]/g, '');
  const initials = (name) => (name || 'P').trim().split(/\s+/).slice(0, 2).map(x => x[0] || '').join('').toUpperCase();
  const dateLabel = (value) => new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
  if (!ready) {
    document.querySelectorAll('[data-community-status]').forEach(el => el.textContent = 'Supabase belum siap. Periksa konfigurasi koneksi.');
    return;
  }
  // Klien Supabase dipakai bersama dengan auth-gate.js (diisi di start()); cadangan: buat sendiri.
  let db = null;
  let session = null, me = null;
  const pendingCommentKeys = new Set();
  let commentLoadVersion = 0;

  const signIn = async () => {
    const shared = window.PratamaAuth;
    if (shared && shared.signIn) {
      const sharedError = await shared.signIn();
      if (sharedError) alert('Login Google gagal: ' + sharedError.message);
      return;
    }
    const next = location.origin + location.pathname.replace(/[^/]*$/, 'index.html') + '?welcome=login';
    const { error } = await db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: next, queryParams: { prompt: 'select_account' } } });
    if (error) alert('Login Google gagal: ' + error.message);
  };
  const signOut = async () => {
    const shared = window.PratamaAuth;
    if (shared && shared.signOut) { const sharedError = await shared.signOut(); if (sharedError) alert(sharedError.message); return; }
    const { error } = await db.auth.signOut(); if (error) alert(error.message); else location.href = 'index.html?welcome=logout';
  };
  const profileLink = (p) => 'profil.html?u=' + encodeURIComponent(p.username);
  const avatar = (p, size = '') => {
    const wrap = document.createElement('span'); wrap.className = 'community-avatar ' + size;
    if (p.avatar_url) { const img = document.createElement('img'); img.src = p.avatar_url; img.alt = ''; img.loading = 'lazy'; wrap.append(img); }
    else { wrap.textContent = initials(p.display_name); }
    return wrap;
  };
  const makeProfileAnchor = (p) => {
    const a = document.createElement('a'); a.className = 'community-author'; a.href = profileLink(p);
    a.append(avatar(p));
    const copy = document.createElement('span'); copy.className = 'community-author-copy';
    const name = document.createElement('strong'); name.textContent = p.display_name;
    const username = document.createElement('small'); username.textContent = '@' + p.username;
    copy.append(name, username); a.append(copy); return a;
  };

  // Tamu: hanya beberapa komentar teratas yang jelas; sisanya blur dengan ajakan login (tanpa data asli di bawah blur).
  async function loadGuestPreview(feed, requestVersion) {
    const { data, error } = await db.rpc('community_preview', { max_items: 3 });
    if (requestVersion !== commentLoadVersion) return;
    feed.replaceChildren();
    if (!error) {
      (data || []).forEach(row => {
        const card = document.createElement('article'); card.className = 'community-comment';
        const head = document.createElement('div'); head.className = 'community-comment-head';
        const author = document.createElement('span'); author.className = 'community-author';
        author.append(avatar(row));
        const copy = document.createElement('span'); copy.className = 'community-author-copy';
        const name = document.createElement('strong'); name.textContent = row.display_name || 'Pengguna';
        const username = document.createElement('small'); username.textContent = '@' + (row.username || 'user');
        copy.append(name, username); author.append(copy);
        const time = document.createElement('time'); time.textContent = dateLabel(row.created_at);
        head.append(author, time);
        const body = document.createElement('p'); body.className = 'community-comment-body'; body.textContent = row.content;
        card.append(head, body); feed.append(card);
      });
    }
    const locked = document.createElement('div'); locked.className = 'community-locked-feed';
    const ghosts = document.createElement('div'); ghosts.className = 'community-locked-ghosts'; ghosts.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 3; i++) {
      const ghost = document.createElement('div'); ghost.className = 'community-comment community-ghost';
      ghost.innerHTML = '<span class="ghost-line w40"></span><span class="ghost-line w100"></span><span class="ghost-line w70"></span>';
      ghosts.append(ghost);
    }
    const cta = document.createElement('div'); cta.className = 'community-locked-cta';
    const text = document.createElement('p'); text.textContent = 'Masuk dengan Google untuk membaca percakapan lengkap dan ikut berkomentar.';
    const button = document.createElement('button'); button.type = 'button'; button.className = 'community-locked-login'; button.textContent = 'Masuk dengan Google';
    button.addEventListener('click', signIn);
    cta.append(text, button); locked.append(ghosts, cta); feed.append(locked);
  }

  async function loadComments() {
    const feed = $('communityFeed'); if (!feed) return;
    const requestVersion = ++commentLoadVersion;
    if (!session) { await loadGuestPreview(feed, requestVersion); return; }
    const { data, error } = await db.from('community_comments')
      .select('id,author_id,parent_id,content,created_at,profiles(id,username,display_name,avatar_url)')
      .order('created_at', { ascending: true }).limit(300);
    // Abaikan hasil permintaan lama agar pemuatan yang tumpang tindih tidak menimpa tampilan terbaru.
    if (requestVersion !== commentLoadVersion) return;
    if (error) { feed.textContent = 'Komentar belum dapat dimuat. Jalankan SQL setup komunitas di Supabase.'; return; }
    feed.replaceChildren(); // kosongkan dulu supaya muat ulang tidak menggandakan komentar
    const uniqueRows = Array.from(new Map((data || []).map(row => [row.id, row])).values());
    const rows = uniqueRows, roots = rows.filter(row => !row.parent_id), replies = new Map();
    rows.filter(row => row.parent_id).forEach(row => { if (!replies.has(row.parent_id)) replies.set(row.parent_id, []); replies.get(row.parent_id).push(row); });
    if (!roots.length) { const empty = document.createElement('p'); empty.className = 'community-empty'; empty.textContent = 'Belum ada komentar. Mulai percakapan pertama.'; feed.append(empty); return; }
    roots.reverse().forEach(row => {
      const card = document.createElement('article'); card.className = 'community-comment';
      const head = document.createElement('div'); head.className = 'community-comment-head';
      const p = row.profiles || { username: 'user', display_name: 'Pengguna' };
      head.append(makeProfileAnchor(p));
      const time = document.createElement('time'); time.textContent = dateLabel(row.created_at); head.append(time);
      const body = document.createElement('p'); body.className = 'community-comment-body'; body.textContent = row.content;
      card.append(head, body);
      const actions = document.createElement('div'); actions.className = 'community-comment-actions';
      if (session) {
        const reply = document.createElement('button'); reply.type = 'button'; reply.textContent = 'Balas'; reply.addEventListener('click', () => showReplyForm(card, row.id)); actions.append(reply);
        if (session.user.id === row.author_id) { const del = document.createElement('button'); del.type = 'button'; del.textContent = 'Hapus'; del.addEventListener('click', () => deleteComment(row.id)); actions.append(del); }
      }
      card.append(actions);
      const childRows = replies.get(row.id) || [];
      if (childRows.length) {
        const list = document.createElement('div'); list.className = 'community-replies';
        childRows.forEach(child => {
          const item = document.createElement('div'); item.className = 'community-reply';
          const cp = child.profiles || { username: 'user', display_name: 'Pengguna' };
          const ch = document.createElement('div'); ch.className = 'community-comment-head'; ch.append(makeProfileAnchor(cp));
          const ct = document.createElement('time'); ct.textContent = dateLabel(child.created_at); ch.append(ct);
          const cb = document.createElement('p'); cb.className = 'community-comment-body'; cb.textContent = child.content;
          item.append(ch, cb);
          if (session && session.user.id === child.author_id) { const del = document.createElement('button'); del.className = 'community-inline-delete'; del.type = 'button'; del.textContent = 'Hapus balasan'; del.addEventListener('click', () => deleteComment(child.id)); item.append(del); }
          list.append(item);
        });
        card.append(list);
      }
      feed.append(card);
    });
  }

  function showReplyForm(card, parentId) {
    if (card.querySelector('.community-reply-form')) return;
    const form = document.createElement('form'); form.className = 'community-reply-form';
    const input = document.createElement('input'); input.maxLength = 1000; input.placeholder = 'Tulis balasan...'; input.required = true;
    const send = document.createElement('button'); send.type = 'submit'; send.textContent = 'Kirim';
    form.append(input, send); form.addEventListener('submit', async event => {
      event.preventDefault(); await sendComment(input.value, parentId, send);
    }); card.append(form); input.focus();
  }
  async function sendComment(content, parentId, button) {
    const text = content.trim();
    if (!text || !session) return;
    // Satu pengiriman aktif per form induk/balasan, termasuk jika submit terpanggil berulang.
    const requestKey = parentId || 'new-comment';
    if (pendingCommentKeys.has(requestKey)) return;
    pendingCommentKeys.add(requestKey);
    const originalLabel = button ? button.textContent : '';
    if (button) { button.disabled = true; button.textContent = 'Mengirim...'; }
    try {
      const { error } = await db.from('community_comments').insert({ author_id: session.user.id, parent_id: parentId || null, content: text });
      if (error) { alert('Komentar gagal dikirim: ' + error.message); return; }
      const composer = $('communityMessage');
      if (composer && !parentId) {
        composer.value = '';
        const count = $('communityCount'); if (count) count.textContent = '0 / 1000';
      }
      if (parentId && button) button.closest('.community-reply-form')?.remove();
      window.PratamaSound?.play(parentId ? 'message' : 'notification');
      await loadComments();
    } catch (error) {
      alert('Komentar belum dapat dipastikan terkirim. Periksa daftar komentar sebelum mencoba lagi.');
    } finally {
      pendingCommentKeys.delete(requestKey);
      if (button && button.isConnected) { button.disabled = false; button.textContent = originalLabel; }
    }
  }
  async function deleteComment(id) {
    if (!confirm('Hapus komentar ini?')) return;
    const { error } = await db.from('community_comments').delete().eq('id', id);
    if (error) { window.PratamaSound?.play('error'); alert('Komentar tidak dapat dihapus: ' + error.message); } else { window.PratamaSound?.play('close'); loadComments(); }
  }

  function mountHomeAccountAction() {
    const lead = document.querySelector('#asDashboard .as-lead');
    if (!lead || $('homeAccountAction')) return;
    const action = document.createElement('button');
    action.id = 'homeAccountAction';
    action.type = 'button';
    action.textContent = 'Keluar dari akun';
    action.style.cssText = 'display:none;padding:9px 16px;margin:0 0 14px;font-size:.78rem;border:1px solid rgba(255,255,255,.14);border-radius:12px;background:rgba(255,255,255,.06);color:inherit;font:inherit;cursor:pointer;';
    action.addEventListener('click', async () => {
      action.disabled = true;
      action.textContent = 'Keluar...';
      await signOut();
      action.disabled = false;
      action.textContent = 'Keluar dari akun';
    });
    lead.after(action);
    const render = () => {
      action.style.display = session ? 'block' : 'none';
    };
    window.addEventListener('community-auth-ready', render);
    render();
  }

  function mountGuestbook() {
    const feed = $('communityFeed'); if (!feed) return;
    const login = $('communityLogin'), composer = $('communityComposer'), form = $('communityForm');
    const gate = $('communityGate'), account = $('communityAccount');
    login?.addEventListener('click', signIn);
    $('communityLogout')?.addEventListener('click', signOut);
    $('communityMessage')?.addEventListener('input', e => { $('communityCount').textContent = e.target.value.length + ' / 1000'; });
    form?.addEventListener('submit', async event => { event.preventDefault(); await sendComment($('communityMessage').value, null, $('communitySend')); });
    const renderAuth = () => {
      const loggedIn = !!session;
      gate.hidden = loggedIn; composer?.classList.toggle('is-locked', !loggedIn);
      composer?.setAttribute('aria-disabled', String(!loggedIn));
      account.hidden = !loggedIn;
      if (loggedIn && me) { account.replaceChildren(makeProfileAnchor(me)); const out = document.createElement('button'); out.type = 'button'; out.textContent = 'Keluar'; out.addEventListener('click', signOut); account.append(out); }
      loadComments();
    };
    window.addEventListener('community-auth-ready', renderAuth);
    if (session !== null) renderAuth();
  }

  async function loadMyProfile() {
    if (!session) return null;
    let { data } = await db.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
    if (!data) {
      const meta = session.user.user_metadata || {};
      const base = (session.user.email || 'learner').split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 14) || 'learner';
      const candidate = (base.length < 3 ? 'learner' : base) + '_' + session.user.id.replace(/-/g, '').slice(0, 4);
      const inserted = await db.from('profiles').insert({ id: session.user.id, username: candidate, display_name: meta.full_name || meta.name || base, avatar_url: meta.avatar_url || null }).select().single();
      data = inserted.data;
    }
    return data;
  }

  async function mountProfile() {
    const root = $('profileCommunity'); if (!root) return;
    const login = $('profileLogin'); login?.addEventListener('click', signIn);
    const query = new URLSearchParams(location.search).get('u');
    let profile = null;
    if (query) {
      const result = await db.from('profiles').select('id,username,display_name,avatar_url,bio,points,level,created_at').ilike('username', query).maybeSingle();
      profile = result.data;
    } else if (session) profile = me;
    if (!profile) {
      $('profileGuest').hidden = false;
      if (query) $('profileGuestText').textContent = 'Profil dengan username tersebut tidak ditemukan.';
      else $('profileGuestText').textContent = 'Masuk dengan Google untuk membuat dan mengelola profil publikmu.';
      return;
    }
    $('profileGuest').hidden = true; $('profilePublic').hidden = false;
    $('profileAvatar').src = profile.avatar_url || '';
    $('profileAvatar').alt = 'Foto profil ' + profile.display_name;
    $('profileAvatar').hidden = !profile.avatar_url;
    $('profileAvatarFallback').hidden = !!profile.avatar_url;
    $('profileAvatarFallback').textContent = initials(profile.display_name);
    $('profileDisplayName').textContent = profile.display_name;
    $('profileUsername').textContent = '@' + profile.username;
    $('profileId').textContent = profile.id;
    $('profileBio').textContent = profile.bio || 'Belum ada bio.';
    $('profilePoints').textContent = String(profile.points || 0);
    $('profileLevel').textContent = profile.level || 'Pemula';
    $('profileJoined').textContent = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(new Date(profile.created_at));
    const owner = !!session && profile.id === session.user.id;
    $('profileEditor').hidden = !owner;
    if (!owner) return;
    $('editDisplayName').value = profile.display_name || '';
    $('editUsername').value = profile.username || '';
    $('editBio').value = profile.bio || '';
    $('profileEditForm').onsubmit = async event => {
      event.preventDefault();
      const username = $('editUsername').value.trim().toLowerCase();
      const display_name = $('editDisplayName').value.trim(), bio = $('editBio').value.trim();
      if (!/^[a-z0-9_]{3,20}$/.test(username)) { $('profileEditStatus').textContent = 'Username 3–20 karakter: huruf kecil, angka, dan garis bawah.'; return; }
      if (display_name.length < 2 || display_name.length > 40 || bio.length > 240) { $('profileEditStatus').textContent = 'Periksa panjang nama (2–40) dan bio (maksimal 240).'; return; }
      const button = $('profileSave'); button.disabled = true; $('profileEditStatus').textContent = 'Menyimpan...';
      const result = await db.from('profiles').update({ username, display_name, bio, updated_at: new Date().toISOString() }).eq('id', session.user.id);
      button.disabled = false;
      if (result.error) { $('profileEditStatus').textContent = result.error.code === '23505' ? 'Username sudah digunakan. Pilih username lain.' : 'Gagal menyimpan: ' + result.error.message; return; }
      $('profileEditStatus').textContent = 'Profil berhasil disimpan.'; location.href = 'profil.html';
    };
    $('profileAvatarFile').addEventListener('change', async event => {
      const file = event.target.files[0]; if (!file) return;
      if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 2 * 1024 * 1024) { $('profileEditStatus').textContent = 'Gunakan JPG, PNG, atau WebP maksimal 2 MB.'; return; }
      $('profileEditStatus').textContent = 'Mengunggah foto...';
      const path = session.user.id + '/' + Date.now() + '.' + file.type.split('/')[1];
      const upload = await db.storage.from('profile-avatars').upload(path, file, { upsert: true, contentType: file.type });
      if (upload.error) { $('profileEditStatus').textContent = 'Upload gagal: ' + upload.error.message; return; }
      const url = db.storage.from('profile-avatars').getPublicUrl(path).data.publicUrl;
      const saved = await db.from('profiles').update({ avatar_url: url, updated_at: new Date().toISOString() }).eq('id', session.user.id);
      if (saved.error) { $('profileEditStatus').textContent = 'Foto terunggah, tetapi profil gagal diperbarui.'; return; }
      $('profileAvatar').src = url; $('profileAvatar').hidden = false; $('profileAvatarFallback').hidden = true; $('profileEditStatus').textContent = 'Foto profil diperbarui.';
    });
  }

  async function mountSearch() {
    const form = $('profileSearchForm'); if (!form) return;
    form.addEventListener('submit', async event => {
      event.preventDefault(); const term = $('profileSearch').value.trim().replace(/^@/, '');
      if (!term) return;
      const { data, error } = await db.from('profiles').select('username,display_name,avatar_url').ilike('username', '%' + term + '%').limit(8);
      const results = $('profileSearchResults'); results.replaceChildren();
      if (error || !data?.length) { results.textContent = 'Pengguna tidak ditemukan.'; return; }
      data.forEach(p => { const a = makeProfileAnchor(p); a.classList.add('community-search-result'); a.href = profileLink(p); results.append(a); });
    });
  }

  // Pasang kontrol akun sejak awal; visibilitasnya mengikuti status sesi.
  mountHomeAccountAction();

  async function start() {
    db = window.PratamaAuth ? await window.PratamaAuth.ready : null;
    if (!db) db = window.supabase.createClient(config.url, config.anonKey);
    const { data } = await db.auth.getSession(); session = data.session;
    me = await loadMyProfile();
    window.dispatchEvent(new CustomEvent('community-auth-ready', { detail: { profile: me, user: session && session.user ? session.user : null, authEvent: 'INITIAL_SESSION' } }));
    mountGuestbook();
    await mountProfile();
    mountSearch();
    db.auth.onAuthStateChange(async (authEvent, next) => {
      session = next; me = await loadMyProfile();
      window.dispatchEvent(new CustomEvent('community-auth-ready', { detail: { profile: me, user: session && session.user ? session.user : null, authEvent } }));
      if ($('profileCommunity')) { $('profileCommunity').dataset.refresh = String(Date.now()); await mountProfile(); }
    });
  }
  start().catch(error => {
    document.querySelectorAll('[data-community-status]').forEach(el => el.textContent = 'Komunitas tidak dapat dimuat: ' + error.message);
  });
})();