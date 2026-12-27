/* ============ Money Tracker · chmura (Supabase) + logowanie frazą ============
   Fraza → klucz konta: z frazy liczymy SHA-256 i z niego powstają login i hasło.
   Frazy nie zapisujemy nigdzie. Dane trzymamy w tabeli public.vaults (SQL: supabase.sql).
   ========================================================================== */
window.MTCloud = (() => {
  'use strict';

  const SUPABASE_URL = 'https://xnokagbjdmcrmkzohmjv.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_vdpNdLQYQOYf2gVPnlBSwA_6as6MOEs';

  const STORE_KEY = 'money-tracker-cloud-v1';

  /* ---------- Pomocnicze ---------- */
  const $id = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const httpErr = (message, status) => { const e = new Error(message); e.status = status || 0; return e; };

  const normPhrase = s => String(s == null ? '' : s).trim().toLowerCase().split(/\s+/).filter(Boolean).join(' ');

  /* ---------- SHA-256 (czysty JS, działa też bez HTTPS) ---------- */
  const SHA_K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);

  function sha256Hex(input) {
    const msg = new TextEncoder().encode(input);
    const len = msg.length;
    const total = ((len + 9 + 63) >> 6) << 6;
    const buf = new Uint8Array(total);
    buf.set(msg);
    buf[len] = 0x80;
    const dv = new DataView(buf.buffer);
    const bits = len * 8;
    dv.setUint32(total - 8, Math.floor(bits / 0x100000000), false);
    dv.setUint32(total - 4, bits >>> 0, false);
    const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
    const w = new Uint32Array(64);
    const rr = (x, n) => (x >>> n) | (x << (32 - n));
    for (let off = 0; off < total; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (let i = 0; i < 64; i++) {
        const S1 = rr(e, 6) ^ rr(e, 11) ^ rr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + SHA_K[i] + w[i]) >>> 0;
        const S0 = rr(a, 2) ^ rr(a, 13) ^ rr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    return Array.from(H, x => x.toString(16).padStart(8, '0')).join('');
  }

  function derive(phrase) {
    const hex = sha256Hex('money-tracker-v1|' + normPhrase(phrase));
    return { email: hex.slice(0, 32) + '@gmail.com', password: 'mt1.' + hex };
  }

  /* ---------- Stan chmury (localStorage) ---------- */
  let bridge = null;       // { getState, applyState, toast }
  let meta = loadMeta();
  let syncTimer = 0;
  let busyPromise = null;
  let again = false;
  let lastPullAt = 0;
  let lastError = '';
  let connecting = false;

  function emptyMeta() {
    return { email: '', user_id: '', access_token: '', refresh_token: '', expires_at: 0, lastSyncAt: '', dirty: false };
  }

  function loadMeta() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const m = JSON.parse(raw);
        if (m && typeof m === 'object') return { ...emptyMeta(), ...m };
      }
    } catch (e) { /* brak/uszkodzone — zaczynamy od zera */ }
    return emptyMeta();
  }

  function saveMeta() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(meta)); } catch (e) { /* brak miejsca */ }
  }

  const connected = () => !!meta.access_token;
  const say = msg => { if (bridge && typeof bridge.toast === 'function') bridge.toast(msg); };

  /* ---------- Formatowanie czasu ---------- */
  function fmtWhen(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    const n = new Date();
    const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(d);
    if (d.toDateString() === n.toDateString()) return `today ${time}`;
    return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(d);
  }

  /* ---------- Wskaźnik w nagłówku ---------- */
  function setStatus(tone, text, title) {
    const chip = $id('cloudChip');
    if (!chip) return;
    chip.dataset.tone = tone;
    const t = $id('cloudChipText');
    if (t) t.textContent = text;
    chip.title = title || '';
    const st = $id('cloudStatusText');
    if (st && connected()) st.textContent = lastError || (busyPromise || meta.dirty ? 'Syncing…' : 'All saved');
    const rs = $id('cloudRowSync');
    if (rs && meta.lastSyncAt) rs.textContent = fmtWhen(meta.lastSyncAt);
  }

  function applyIdleStatus() {
    if (!connected()) {
      setStatus('local', 'Local storage', 'Data is saved in this browser. Click to turn on cloud sync.');
    } else if (lastError && !busyPromise) {
      setStatus('error', 'Cloud: error', lastError + ' Click to try again.');
    } else if (busyPromise || meta.dirty) {
      setStatus('syncing', 'Syncing…', 'Data is being sent to the cloud.');
    } else {
      setStatus('ok', 'Cloud ✓', 'Data saved in the cloud' + (meta.lastSyncAt ? ' · ' + fmtWhen(meta.lastSyncAt) : '') + '. Click to manage.');
    }
  }

  /* ---------- HTTP (Supabase Auth + REST) ---------- */
  async function call(path, opts = {}) {
    const { method = 'GET', body, token, headers = {}, keepalive = false } = opts;
    const h = { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + (token || SUPABASE_KEY), ...headers };
    if (body !== undefined) h['Content-Type'] = 'application/json';
    let res;
    try {
      res = await fetch(SUPABASE_URL + path, {
        method,
        headers: h,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        keepalive: !!keepalive,
      });
    } catch (e) {
      throw httpErr('No connection to the cloud. Check your internet and try again.', 0);
    }
    const text = await res.text();
    let data = null;
    if (text) { try { data = JSON.parse(text); } catch (e) { data = null; } }
    if (!res.ok) {
      const msg = (data && (data.msg || data.message || data.error_description || data.error)) || ('Cloud error (' + res.status + ')');
      throw httpErr(String(msg), res.status);
    }
    return data;
  }

  const sessionFields = s => ({
    access_token: s.access_token || '',
    refresh_token: s.refresh_token || '',
    expires_at: Number(s.expires_at) || (Math.floor(Date.now() / 1000) + (Number(s.expires_in) || 3600)),
    user_id: (s.user && s.user.id) || '',
  });

  async function getVault() {
    const rows = await call('/rest/v1/vaults?select=data,updated_at&user_id=eq.' + encodeURIComponent(meta.user_id), { token: meta.access_token });
    return Array.isArray(rows) ? rows : [];
  }

  async function pushVault(keepalive = false) {
    const snapshot = JSON.stringify(bridge.getState());
    const res = await call('/rest/v1/vaults?on_conflict=user_id', {
      method: 'POST',
      token: meta.access_token,
      body: [{ user_id: meta.user_id, data: JSON.parse(snapshot), updated_at: new Date().toISOString() }],
      headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
      keepalive,
    });
    const saved = Array.isArray(res) ? res[0] : res;
    meta.lastSyncAt = (saved && saved.updated_at) || new Date().toISOString();
    if (JSON.stringify(bridge.getState()) !== snapshot) {
      // dane zmieniły się w trakcie wysyłania — wyślemy je jeszcze raz
      meta.dirty = true;
      saveMeta();
      scheduleSync(300);
    } else {
      meta.dirty = false;
      saveMeta();
    }
  }

  function applyCloud(row) {
    try { bridge.applyState(row.data); } catch (e) { /* niepoprawne dane w chmurze — zostawiamy lokalne */ }
    meta.lastSyncAt = row.updated_at;
    meta.dirty = false;
    saveMeta();
  }

  async function ensureToken() {
    if (!meta.access_token) throw httpErr('No cloud session.', 401);
    const now = Math.floor(Date.now() / 1000);
    if (meta.expires_at && meta.expires_at - 90 > now) return;
    if (!meta.refresh_token) throw httpErr('Session expired. Connect again with your phrase.', 401);
    let s;
    try {
      s = await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: meta.refresh_token } });
    } catch (e) {
      if (e.status === 400 || e.status === 401) throw httpErr('Session expired. Connect again with your phrase.', 401);
      throw e;
    }
    meta = { ...meta, ...sessionFields(s) };
    saveMeta();
  }

  function dropSession() {
    meta = { ...meta, access_token: '', refresh_token: '', expires_at: 0 };
    saveMeta();
  }

  async function syncNow(opts = {}) {
    if (!connected()) { applyIdleStatus(); return; }
    if (busyPromise) { again = true; return busyPromise; }
    lastPullAt = Date.now();
    busyPromise = (async () => {
      try {
        await ensureToken();
        if (meta.dirty || opts.forcePush) {
          await pushVault(!!opts.keepalive);
        } else if (opts.pull !== false) {
          const rows = await getVault();
          if (!rows.length) await pushVault();
          else if (rows[0].updated_at !== meta.lastSyncAt) {
            if (meta.dirty) await pushVault();
            else { applyCloud(rows[0]); if (opts.notify) say('Data updated from the cloud'); }
          }
        }
        lastError = '';
      } catch (e) {
        lastError = (e && e.message) || 'Could not connect to the cloud.';
        if (e && e.status === 401 && connected()) {
          dropSession();
          say('Cloud session expired. Connect again with your phrase.');
        } else if (opts.notify) {
          say(lastError);
        }
      } finally {
        busyPromise = null;
        applyIdleStatus();
      }
      if (again) { again = false; scheduleSync(400); }
    })();
    applyIdleStatus();
    return busyPromise;
  }

  function scheduleSync(delay = 900) {
    if (!connected()) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => { syncTimer = 0; syncNow({ pull: false }); }, delay);
  }

  // zapis w chmurze od razu, gdy aplikacja jest zamykana lub chowana w tle
  function flushSync() {
    if (!connected()) return;
    if (!meta.dirty && !syncTimer) return;
    clearTimeout(syncTimer);
    syncTimer = 0;
    if (busyPromise) {
      busyPromise.finally(() => { if (meta.dirty) flushSync(); });
      return;
    }
    lastPullAt = Date.now();
    syncNow({ pull: false, forcePush: true, keepalive: true });
  }

  /* ---------- Połączenie frazą ---------- */
  async function startWithSession(session, email) {
    const sameAccount = meta.email === email && meta.user_id === session.user_id;
    meta = {
      ...emptyMeta(),
      ...meta,
      ...session,
      email,
      dirty: sameAccount ? !!meta.dirty : false,
    };
    lastError = '';
    saveMeta();
    busyPromise = Promise.resolve();
    applyIdleStatus();
    try {
      const rows = await getVault();
      if (!rows.length) {
        await pushVault();
        say('Data saved in the cloud');
      } else if (!sameAccount) {
        applyCloud(rows[0]);
        say('Data loaded from the cloud');
      } else if (meta.dirty) {
        await pushVault();
        say('Synced with the cloud');
      } else if (rows[0].updated_at !== meta.lastSyncAt) {
        applyCloud(rows[0]);
        say('Data updated from the cloud');
      }
    } catch (e) {
      lastError = (e && e.message) || 'Could not load data from the cloud.';
      throw e;
    } finally {
      busyPromise = null;
      applyIdleStatus();
    }
  }

  async function handleConnect() {
    if (connecting) return;
    const errEl = $id('cloudError');
    const inp = $id('cloudPhrase');
    const btn = $id('cloudSubmit');
    const phrase = inp ? inp.value : '';
    errEl.textContent = '';
    errEl.classList.remove('show');
    if (inp) inp.classList.remove('invalid');
    const norm = normPhrase(phrase);
    if (norm.split(' ').length < 2 || norm.length < 10) {
      errEl.textContent = 'Enter at least 2 words (at least 10 characters in total).';
      errEl.classList.add('show');
      if (inp) { inp.classList.add('invalid'); inp.focus(); }
      return;
    }
    connecting = true;
    if (btn) { btn.disabled = true; btn.textContent = 'Connecting…'; }
    try {
      const { email, password } = derive(phrase);
      let session = null;
      try {
        session = await call('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } });
      } catch (e) {
        if (e.status !== 400 && e.status !== 401) throw e;
        // konto jeszcze nie istnieje? spróbuj je założyć
        let su;
        try {
          su = await call('/auth/v1/signup', { method: 'POST', body: { email, password } });
        } catch (e2) {
          if (e2.status === 429 || /rate limit|confirm/i.test(e2.message || '')) {
            throw httpErr('A new account needs email confirmation. Turn off "Confirm email" in Supabase (Authentication → Sign In / Providers → Email), save, and try again.', 400);
          }
          throw e2;
        }
        if (su && su.access_token) {
          session = su;
        } else if (su && Array.isArray(su.identities) && su.identities.length === 0) {
          throw httpErr('This phrase does not match any account. Check the spelling and try again.', 400);
        } else {
          throw httpErr('A new account needs email confirmation. Turn off "Confirm email" in Supabase (Authentication → Sign In / Providers → Email) and try again.', 400);
        }
      }
      await startWithSession(sessionFields(session), email);
      closeCloud();
    } catch (e) {
      errEl.textContent = (e && e.message) || 'Could not connect to the cloud.';
      errEl.classList.add('show');
      if (inp) inp.classList.add('invalid');
    } finally {
      connecting = false;
      if (btn) { btn.disabled = false; btn.textContent = 'Connect'; }
    }
  }

  /* ---------- Ręczna synchronizacja i wylogowanie ---------- */
  async function runManualSync() {
    const b = document.querySelector('[data-cloud="sync"]');
    if (b) { b.disabled = true; b.textContent = 'Syncing…'; }
    lastError = '';
    await syncNow({ pull: true, forcePush: !!meta.dirty });
    renderModal();
    say(lastError || 'Synced with the cloud');
  }

  async function doLogout() {
    const token = meta.access_token;
    const b = document.querySelector('[data-cloud="logout"]');
    if (b) b.disabled = true;
    if (meta.dirty && connected()) {
      try { await syncNow({ forcePush: true }); } catch (e) { /* i tak wylogowujemy */ }
    }
    meta = { ...emptyMeta(), email: meta.email, user_id: meta.user_id, lastSyncAt: meta.lastSyncAt };
    lastError = '';
    saveMeta();
    closeCloud();
    applyIdleStatus();
    say('Signed out of the cloud. Data stays in this browser.');
    if (token) call('/auth/v1/logout', { method: 'POST', token }).catch(() => {});
  }

  /* ---------- Okno chmury ---------- */
  const EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/></svg>';

  function renderModal() {
    const modal = $id('cloudModal');
    if (!modal) return;
    const body = $id('cloudBody');
    const foot = $id('cloudFoot');
    const err = $id('cloudError');
    if (err) { err.textContent = ''; err.classList.remove('show'); }
    if (connected()) {
      $id('cloudTitle').textContent = 'Cloud';
      body.innerHTML = `
        <p class="field-hint cloud-lead">Your data is in the cloud. Every change is saved here and on other devices connected with the same phrase.</p>
        <div class="cloud-facts">
          <div><span>Account</span><b>${esc(String(meta.email).split('@')[0].slice(0, 8))}…</b></div>
          <div><span>Last sync</span><b id="cloudRowSync">${esc(fmtWhen(meta.lastSyncAt))}</b></div>
          <div><span>Status</span><b id="cloudStatusText">${esc(lastError || (busyPromise || meta.dirty ? 'Syncing…' : 'All saved'))}</b></div>
        </div>
        <p class="field-hint">Signing out does not delete data — it stays in this browser and in the cloud.</p>`;
      foot.innerHTML = '<button type="button" class="btn ghost" data-cloud="logout">Sign out</button><button type="button" class="btn primary" data-cloud="sync">Sync now</button>';
    } else {
      $id('cloudTitle').textContent = 'Cloud sign-in with a phrase';
      body.innerHTML = `
        <p class="field-hint cloud-lead">Enter your phrase to save data in the cloud and open it on your phone and computer.</p>
        <div class="field"><label for="cloudPhrase">Sign-in phrase</label>
          <div class="phrase-wrap"><input id="cloudPhrase" name="phrase" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="e.g. green tiger reads a book"><button type="button" class="icon-act" data-cloud="peek" aria-label="Show phrase" title="Show phrase">${EYE}</button></div>
        </div>
        <p class="field-hint">A phrase is a few words that are easy to remember. It becomes the key to your account — we never save it anywhere. The same phrase on another device opens the same data.</p>`;
      foot.innerHTML = '<button type="button" class="btn ghost" data-cloud="close">Cancel</button><button type="submit" class="btn primary" id="cloudSubmit">Connect</button>';
    }
  }

  function openCloud() {
    const modal = $id('cloudModal');
    if (!modal) return;
    renderModal();
    if (typeof modal.showModal === 'function') { if (!modal.open) modal.showModal(); }
    else modal.setAttribute('open', '');
    requestAnimationFrame(() => {
      const inp = $id('cloudPhrase');
      if (inp) inp.focus();
    });
  }

  function closeCloud() {
    const modal = $id('cloudModal');
    if (!modal) return;
    if (typeof modal.close === 'function') { if (modal.open) modal.close(); }
    else modal.removeAttribute('open');
  }

  /* ---------- Zdarzenia ---------- */
  function bindEvents() {
    document.addEventListener('click', e => {
      if (e.target.closest('#cloudChip')) { openCloud(); return; }
      const b = e.target.closest('[data-cloud]');
      if (!b) return;
      const a = b.dataset.cloud;
      if (a === 'close') closeCloud();
      else if (a === 'peek') {
        const inp = $id('cloudPhrase');
        if (!inp) return;
        const show = inp.type === 'password';
        inp.type = show ? 'text' : 'password';
        b.classList.toggle('on', show);
        b.setAttribute('aria-label', show ? 'Hide phrase' : 'Show phrase');
        b.title = show ? 'Hide phrase' : 'Show phrase';
        inp.focus();
      } else if (a === 'sync') runManualSync();
      else if (a === 'logout') doLogout();
    });

    document.addEventListener('submit', e => {
      if (e.target && e.target.id === 'cloudForm') {
        e.preventDefault();
        if (!connected()) handleConnect();
      }
    });

    const modal = $id('cloudModal');
    if (modal) {
      modal.addEventListener('click', e => { if (e.target === modal) closeCloud(); });
      modal.addEventListener('cancel', e => { e.preventDefault(); closeCloud(); });
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { flushSync(); return; }
      if (!connected()) return;
      const now = Date.now();
      if (now - lastPullAt < 5000) return;
      syncNow({ pull: true, notify: false });
    });

    // zamknięcie karty / aplikacji na telefonie: wyślij zmiany od razu
    window.addEventListener('pagehide', flushSync);
    window.addEventListener('beforeunload', flushSync);
    document.addEventListener('freeze', flushSync);

    window.addEventListener('online', () => {
      if (!connected()) return;
      if (meta.dirty || lastError) syncNow({ pull: true, notify: false });
    });
  }

  /* ---------- Podłączenie do aplikacji ---------- */
  function attach(b) {
    bridge = b;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindEvents);
    else bindEvents();
    applyIdleStatus();
    if (connected()) {
      lastPullAt = Date.now();
      syncNow({ pull: true }).catch(() => {});
    }
    return {
      onLocalChange() {
        if (!connected()) {
          // znamy konto, ale jesteśmy wylogowani — zapamiętaj zmianę do wysłania po połączeniu
          if (meta.email) { meta.dirty = true; saveMeta(); }
          return;
        }
        meta.dirty = true;
        saveMeta();
        applyIdleStatus();
        scheduleSync(900);
      },
      syncNow: () => syncNow({ pull: true }),
      isConnected: connected,
    };
  }

  return { attach, sha256Hex, derive, _syncNow: () => syncNow({ pull: true }) };
})();
