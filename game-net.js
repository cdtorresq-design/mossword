/* ============================================================
   MOSSWORD — global leaderboard sync (Google Sheets + Google sign-in)
   ------------------------------------------------------------
   One-time setup (see README):
     1. Google Sheet + apps-script/Code.gs deployed as a web app
        (anyone may access) → paste its /exec URL into ENDPOINT.
     2. Google Cloud Console → OAuth client ID (Web application)
        with JS origin https://cdtorresq-design.github.io
        → paste the client ID into OAUTH_CLIENT_ID.

   Security model: uploads carry a Google access token. The Sheet
   backend verifies the token and only accepts writes whose Google
   account (sub) matches the claimed row id — nobody can update
   another player's score without their Google login.
   ============================================================ */
(function () {
  'use strict';

  const M = window.Mossword;
  const App = window.MosswordApp;
  const C = App.core;
  const V = App.views;

  const {
    SKILLS, SKILL_ORDER, STYLES, STYLE_ORDER, icon, fmt
  } = M;
  const { $, esc, saveNow, showToast, formatDuration } = C;

  /* PASTE YOUR DEPLOYED APPS SCRIPT WEB-APP URL HERE (ends in /exec): */
  const ENDPOINT = '';

  /* PASTE YOUR GOOGLE CLOUD OAUTH WEB CLIENT ID HERE (required to sync): */
  const OAUTH_CLIENT_ID = '';

  /* When true, the camp is locked until the player signs in with Google.
     Requires OAUTH_CLIENT_ID to be set (otherwise the gate explains what's missing). */
  const REQUIRE_LOGIN = true;

  const AUTH_KEY = 'mossword-auth';
  const SUBMIT_MIN_MS = 90 * 1000;   // at most one upload every 90s while playing
  const HEARTBEAT_MS = 10 * 60 * 1000; // re-upload even without changes, keeps "last seen" fresh
  const BOARD_TTL = 30 * 1000;       // board cache lifetime
  const BOARD_MAX = 100;             // rows shown
  const NAME_MAX = 20;
  const ID_RE = /^[A-Za-z0-9_-]{6,32}$/;

  function clientId() { return String(NET.clientIdOverride || OAUTH_CLIENT_ID || '').trim(); }

  const NET = {
    endpointUrl: ENDPOINT,
    lastSubmit: 0,
    lastSig: null,
    lastSynced: 0,
    lastError: null,
    syncing: false,
    authBusy: false,
    renewFailed: false,
    boardCache: null,
    boardAt: 0,
    boardLoading: false,
    cloudSavedAt: 0,
    render: null, // game-ui assigns a rerender hook
    onAuthChange: null // game-ui assigns a gate/refresh hook
  };

  App.net = NET;

  /* ------------------------------------------------------------
     Google identity (OAuth 2.0 token client + userinfo)
     ------------------------------------------------------------ */

  const AUTH = { sub: null, email: '', name: '', picture: '', exp: 0, token: '', out: false };

  function persistAuth() {
    // Profile is persisted; the access token itself never is — it is
    // renewed silently (or re-requested on sign-in) whenever needed.
    try {
      localStorage.setItem(AUTH_KEY, JSON.stringify({
        sub: AUTH.sub, email: AUTH.email, name: AUTH.name, picture: AUTH.picture, exp: AUTH.exp, out: AUTH.out
      }));
    } catch (err) { /* storage can be blocked */ }
  }
  function restoreAuth() {
    try {
      const raw = localStorage.getItem(AUTH_KEY);
      if (!raw) return;
      const a = JSON.parse(raw);
      if (a && typeof a === 'object') {
        AUTH.sub = ID_RE.test(String(a.sub || '')) ? String(a.sub) : null;
        AUTH.email = String(a.email || '').slice(0, 80);
        AUTH.name = String(a.name || '').slice(0, 60);
        AUTH.picture = /^https:\/\//.test(String(a.picture || '')) ? String(a.picture) : '';
        AUTH.exp = Number(a.exp) || 0;
        AUTH.out = a.out === true;
        AUTH.token = ''; // tokens never persist; they are renewed silently or on sign-in
      }
    } catch (err) { /* corrupted auth blob is ignored */ }
  }
  restoreAuth();

  function signedIn() { return !!(AUTH.sub && clientId() && !AUTH.out); }

  // Login-gate helpers (game-ui builds the gate screen from these).
  function gateReason() {
    if (!REQUIRE_LOGIN) return null;
    if (!clientId()) return 'unlinked';
    if (!signedIn()) return 'signin';
    return null;
  }
  function gateActive() { return gateReason() !== null; }
  function tokenValid() { return !!(AUTH.token && AUTH.exp && Date.now() < AUTH.exp - 30000); }

  let tokenClient = null;
  let pendingTokenCb = null;

  function withGis(cb) {
    if (window.google && window.google.accounts && window.google.accounts.oauth2) { cb(); return; }
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.defer = true;
    s.onload = () => cb();
    s.onerror = () => { NET.authBusy = false; if (pendingTokenCb) { const f = pendingTokenCb; pendingTokenCb = null; f(false); } };
    document.head.appendChild(s);
  }

  function ensureTokenClient() {
    withGis(() => {
      if (!window.google || !window.google.accounts || !window.google.accounts.oauth2) {
        NET.authBusy = false;
        if (pendingTokenCb) { const f = pendingTokenCb; pendingTokenCb = null; f(false); }
        return;
      }
      if (!tokenClient) {
        tokenClient = window.google.accounts.oauth2.initTokenClient({
          client_id: clientId(),
          scope: 'openid email profile',
          callback: onTokenResponse
        });
      }
      if (pendingTokenCb) {
        const f = pendingTokenCb;
        try {
          // Keep pendingTokenCb set — onTokenResponse consumes it when the
          // access token arrives (the GIS callback is asynchronous).
          tokenClient.requestAccessToken({ prompt: f.interactive ? 'select_account' : '' });
        } catch (err) {
          pendingTokenCb = null;
          NET.authBusy = false;
          f(false);
        }
      }
    });
  }

  function onTokenResponse(resp) {
    const cb = pendingTokenCb;
    pendingTokenCb = null;
    if (!resp || !resp.access_token) {
      // Renewal refused (session gone): drop the stale token and park
      // uploads until the player clicks sign-in again.
      AUTH.token = '';
      AUTH.exp = 0;
      persistAuth();
      NET.renewFailed = true;
      NET.authBusy = false;
      if (cb) cb(false);
      return;
    }
    AUTH.token = resp.access_token;
    AUTH.exp = Date.now() + (Number(resp.expires_in) || 3500) * 1000;
    fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { Authorization: `Bearer ${AUTH.token}` } })
      .then((r) => r.json())
      .then((info) => {
        if (!info || !info.sub) throw new Error('userinfo');
        AUTH.sub = String(info.sub);
        AUTH.email = String(info.email || '').slice(0, 80);
        AUTH.name = String(info.name || '').slice(0, 60);
        AUTH.picture = /^https:\/\//.test(String(info.picture || '')) ? String(info.picture) : '';
        persistAuth();
        bindIdentity();
        NET.renewFailed = false;
        NET.authBusy = false;
        if (cb) cb(true);
      })
      .catch(() => {
        NET.renewFailed = true;
        NET.authBusy = false;
        if (cb) cb(false);
      });
  }

  // interactive=true pops the Google chooser; false tries a silent renewal.
  function requestToken(interactive, cb) {
    if (!clientId()) { cb(false); return; }
    if (NET.authBusy) { cb(false); return; }
    NET.authBusy = true;
    pendingTokenCb = Object.assign(function (ok) { cb(ok); }, { interactive });
    ensureTokenClient();
  }

  function bindIdentity() {
    const st = C.state;
    st.net = st.net || { name: '', sync: true };
    if (AUTH.sub && st.net.id !== AUTH.sub) {
      st.net.id = AUTH.sub;
      saveNow();
    }
  }

  function authChanged() {
    if (typeof NET.onAuthChange === 'function') NET.onAuthChange(signedIn());
  }

  function signIn() {
    if (!clientId()) {
      showToast('info', 'Sign-in not linked yet', 'The guild keeper needs to add a Google OAuth client ID first (see README).');
      authChanged();
      if (NET.render) NET.render();
      return;
    }
    requestToken(true, (ok) => {
      if (ok) {
        AUTH.out = false;
        persistAuth();
        showToast('sparkle', 'Signed in', `Welcome, ${AUTH.name || AUTH.email}. Only your Google account can update your score now.`);
        authChanged();
        submit(true);
      } else {
        showToast('info', 'Sign-in did not finish', 'Google sign-in was closed or blocked. Try again in a moment.');
        authChanged();
      }
      if (NET.render) NET.render();
    });
  }

  function signOut() {
    try {
      if (window.google && window.google.accounts && window.google.accounts.oauth2 && AUTH.token) {
        window.google.accounts.oauth2.revoke(AUTH.token, () => {});
      }
    } catch (err) { /* revocation is best-effort */ }
    AUTH.token = '';
    AUTH.exp = 0;
    AUTH.out = true; // stay signed out until the player explicitly signs back in
    persistAuth();
    NET.lastSynced = 0;
    NET.cloudSavedAt = 0;
    showToast('info', 'Signed out', 'Your progress stays on this device; your board row keeps waiting for you.');
    authChanged();
    if (NET.render) NET.render();
  }

  /* ------------------------------------------------------------
     Score digest & upload
     ------------------------------------------------------------ */

  function endpoint() { return String(NET.endpointUrl || '').trim(); }

  function playerName() {
    const st = C.state;
    const n = String((st.net && st.net.name) || '').trim();
    return (n || (signedIn() && AUTH.name ? AUTH.name : 'Nameless Guild')).slice(0, NAME_MAX);
  }

  function localId() {
    const st = C.state;
    st.net = st.net || { name: '', sync: true };
    if (!ID_RE.test(String(st.net.id || ''))) {
      let id = '';
      const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
      for (let i = 0; i < 10; i++) id += chars[Math.floor(Math.random() * chars.length)];
      st.net.id = id;
      saveNow();
    }
    return st.net.id;
  }

  function skillLevels(st) {
    const out = {};
    SKILL_ORDER.forEach((id) => { out[id] = (st.skills[id] && st.skills[id].level) || 1; });
    return out;
  }

  function styleLevels(st) {
    const out = {};
    STYLE_ORDER.forEach((id) => { out[id] = (st.combat.skills[id] && st.combat.skills[id].level) || 1; });
    return out;
  }

  function digest() {
    const st = C.state;
    const skills = skillLevels(st);
    let totalLevel = 0;
    SKILL_ORDER.forEach((id) => { totalLevel += skills[id]; });
    return {
      id: signedIn() ? AUTH.sub : localId(),
      name: playerName(),
      totalLevel,
      combatRank: M.combatRank(st),
      kills: st.stats.kills,
      goldEarned: st.stats.goldEarned,
      items: st.stats.items,
      skills,
      styles: styleLevels(st),
      updated: Date.now()
    };
  }

  function signature(d) {
    return [d.id, d.name, d.totalLevel, d.combatRank, d.kills, d.goldEarned, d.items, STYLE_ORDER.map((id) => d.styles[id]).join('.')].join('|');
  }

  function saveBlob() {
    try { return JSON.stringify(C.state); } catch (err) { return ''; }
  }

  async function submit(force, reason) {
    const url = endpoint();
    if (!url) return false;
    const st = C.state;
    if (!st.net || st.net.sync === false) return false;
    if (!signedIn()) return false; // uploads require a verified Google identity
    const now = Date.now();
    if (!force && now - NET.lastSubmit < SUBMIT_MIN_MS) return false;
    if (!force && NET.lastSig !== null && signature(digest()) === NET.lastSig && now - NET.lastSubmit < HEARTBEAT_MS) return false;

    if (!tokenValid()) {
      if (reason === 'unload' || NET.renewFailed || NET.authBusy) return false;
      const ok = await new Promise((res) => requestToken(false, res));
      if (!ok || !tokenValid()) return false;
    }

    NET.lastSubmit = now;
    NET.syncing = true;
    try {
      await fetch(url, {
        method: 'POST',
        mode: 'cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(Object.assign({ action: 'submit', v: 3, token: AUTH.token, save: saveBlob() }, digest())),
        keepalive: reason === 'unload'
      });
      NET.lastSynced = now;
      NET.lastError = null;
      NET.lastSig = signature(digest());
      NET.cloudSavedAt = now;
      return true;
    } catch (err) {
      NET.lastError = 'offline';
      return false;
    } finally {
      NET.syncing = false;
    }
  }

  // Called from the 200ms game loop: uploads when something changed (throttled),
  // or as a slow heartbeat so "last seen" stays fresh.
  function tick() {
    if (!endpoint() || !signedIn()) return;
    const st = C.state;
    if (!st.net || st.net.sync === false) return;
    if (NET.renewFailed && !tokenValid()) return; // wait for an explicit sign-in click
    const now = Date.now();
    if (now - NET.lastSubmit < SUBMIT_MIN_MS) return;
    const sig = signature(digest());
    if (NET.lastSig !== null && sig === NET.lastSig && now - NET.lastSubmit < HEARTBEAT_MS) return;
    submit(false);
  }

  /* ------------------------------------------------------------
     Cloud save: fetch your own save blob from the Sheet and apply it.
     ------------------------------------------------------------ */

  function cloudInfo(cb) {
    const url = endpoint();
    if (!url || !signedIn() || !tokenValid()) { if (cb) cb(null, 'unavailable'); return; }
    const cbName = `mwLoad${Math.random().toString(36).slice(2, 9)}`;
    const script = document.createElement('script');
    let done = false;
    const timer = setTimeout(() => finish(null, 'timeout'), 9000);
    function finish(data, err) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (script.parentNode) script.parentNode.removeChild(script);
      try { delete window[cbName]; } catch (e) { window[cbName] = undefined; }
      if (cb) cb(data, err);
    }
    window[cbName] = (data) => {
      if (!data || !data.ok) { finish(null, 'bad-response'); return; }
      finish({ save: data.save || '', updated: data.updated || '' }, null);
    };
    script.onerror = () => finish(null, 'network');
    script.src = `${url}?action=load&id=${encodeURIComponent(AUTH.sub)}&token=${encodeURIComponent(AUTH.token)}&callback=${cbName}`;
    document.head.appendChild(script);
  }

  function applyCloudSave(blob) {
    try {
      const parsed = JSON.parse(blob);
      if (!parsed || parsed.version !== 2 || !parsed.skills || !parsed.inventory) return false;
      C.state = parsed;
      C.runtime.nodeHp = {};
      bindIdentity();
      saveNow();
      NET.lastSig = null;
      NET.lastSubmit = 0;
      return true;
    } catch (err) {
      return false;
    }
  }

  /* ------------------------------------------------------------
     Board fetching (JSONP — works everywhere Apps Script does)
     ------------------------------------------------------------ */

  function fetchBoard(cb) {
    const url = endpoint();
    if (!url) { if (cb) cb(null, 'not-configured'); return; }
    const now = Date.now();
    if (NET.boardCache && now - NET.boardAt < BOARD_TTL) { if (cb) cb(NET.boardCache, null); return; }
    NET.boardLoading = true;
    const cbName = `mwBoard${Math.random().toString(36).slice(2, 9)}`;
    const script = document.createElement('script');
    let done = false;
    const timer = setTimeout(() => finish(null, 'timeout'), 9000);
    function finish(board, err) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      NET.boardLoading = false;
      if (script.parentNode) script.parentNode.removeChild(script);
      try { delete window[cbName]; } catch (e) { window[cbName] = undefined; }
      if (cb) cb(board, err);
    }
    window[cbName] = (data) => {
      if (!data || !data.ok || !Array.isArray(data.board)) { finish(null, 'bad-response'); return; }
      NET.boardCache = data.board;
      NET.boardAt = Date.now();
      finish(data.board, null);
    };
    script.onerror = () => finish(null, 'network');
    script.src = `${url}?action=board&callback=${cbName}`;
    document.head.appendChild(script);
  }

  function refreshBoard(force) {
    if (force) { NET.boardCache = null; NET.boardAt = 0; }
    fetchBoard((board, err) => {
      if (err) NET.lastError = err;
      else NET.lastError = null;
      if (board && NET.render && C.route === 'leaderboard') NET.render();
    });
  }

  function sortedBoard(rows) {
    return rows.slice().sort((a, b) =>
      (num(b.totalLevel) - num(a.totalLevel)) ||
      (num(b.combatRank) - num(a.combatRank)) ||
      (num(b.kills) - num(a.kills)) ||
      String(a.name || '').localeCompare(String(b.name || '')));
    function num(v) { return Number(v) || 0; }
  }

  function agoText(iso) {
    const t = Date.parse(iso);
    if (!Number.isFinite(t)) return 'unknown';
    const ms = Math.max(0, Date.now() - t);
    if (ms < 90 * 1000) return 'just now';
    return `${formatDuration(ms)} ago`;
  }

  /* ------------------------------------------------------------
     Player-side actions
     ------------------------------------------------------------ */

  function saveName() {
    const input = $('#net-name-input');
    if (!input) return;
    const value = String(input.value || '').trim().slice(0, NAME_MAX);
    C.state.net = C.state.net || { id: localId(), sync: true };
    C.state.net.name = value;
    saveNow();
    showToast('sparkle', 'Guild name saved', value ? `The board now knows you as “${value}”.` : 'Showing your Google name (or “Nameless Guild”).');
    sfxAndRender();
    if (signedIn()) submit(true);
  }

  function toggleSync() {
    const st = C.state;
    st.net = st.net || { id: localId(), name: '', sync: true };
    st.net.sync = !(st.net.sync !== false);
    saveNow();
    if (st.net.sync) {
      showToast('sparkle', 'Leaderboard syncing on', signedIn() ? 'Your progress will appear on the global board.' : 'Sign in with Google to start uploading.');
    } else {
      showToast('info', 'Leaderboard syncing off', 'Your progress stays on this device only.');
    }
    sfxAndRender();
  }

  function sfxAndRender() {
    if (typeof C.sfx === 'function') C.sfx('select');
    if (NET.render) NET.render();
  }

  /* ------------------------------------------------------------
     View
     ------------------------------------------------------------ */

  function boardRowHtml(row, place, isYou) {
    const medal = place === 1 ? 'gold' : place === 2 ? 'silver' : place === 3 ? 'bronze' : '';
    const detailBits = [];
    const skills = row.skills && typeof row.skills === 'object' ? row.skills : {};
    const styles = row.styles && typeof row.styles === 'object' ? row.styles : {};
    SKILL_ORDER.forEach((id) => { if (num(skills[id]) > 1) detailBits.push(`${SKILLS[id].short || SKILLS[id].name} ${num(skills[id])}`); });
    STYLE_ORDER.forEach((id) => { if (num(styles[id]) > 1) detailBits.push(`${STYLES[id].name} ${num(styles[id])}`); });
    return `<li class="board-row ${isYou ? 'is-you' : ''}" style="--medal:var(--board-${medal}, var(--moss))">
      <span class="board-rank">${place <= 3 ? icon('sparkle') : ''}<b>${place}</b></span>
      <div class="board-who">
        <strong>${esc(String(row.name || 'Nameless Guild').slice(0, NAME_MAX))}${isYou ? '<em class="worn-tag">You</em>' : ''}</strong>
        <small>${detailBits.length ? esc(detailBits.slice(0, 5).join(' · ')) : 'Fresh at the guild'}</small>
      </div>
      <span class="board-stat"><b>${fmt(num(row.totalLevel))}</b><small>total lvl</small></span>
      <span class="board-stat"><b>${fmt(num(row.combatRank))}</b><small>combat</small></span>
      <span class="board-stat"><b>${fmt(num(row.kills))}</b><small>kills</small></span>
      <span class="board-stat"><b>${fmt(num(row.goldEarned))}</b><small>gold</small></span>
      <span class="board-when">${esc(agoText(row.updated))}</span>
    </li>`;
    function num(v) { return Math.max(0, Math.floor(Number(v)) || 0); }
  }

  function authCardHtml() {
    if (!clientId()) {
      return `<div class="board-auth is-unlinked">
        <span class="board-auth-icon">${icon('info')}</span>
        <div><strong>Sign-in not linked yet</strong>
        <span>The keeper needs to add a Google OAuth client ID (see README) before progress can be uploaded.</span></div>
      </div>`;
    }
    if (signedIn()) {
      const avatar = AUTH.picture ? `<img class="board-avatar" src="${esc(AUTH.picture)}" alt="" width="38" height="38" referrerpolicy="no-referrer">` : `<span class="board-avatar board-avatar-fallback">${icon('check')}</span>`;
      return `<div class="board-auth is-signed-in">
        ${avatar}
        <div><strong>${esc(AUTH.name || 'Google account')}</strong><span>${esc(AUTH.email)}</span></div>
        <button class="btn btn-ghost btn-sm" type="button" data-action="net-sign-out">Sign out</button>
      </div>`;
    }
    return `<div class="board-auth">
      <span class="board-auth-icon">${icon('pack')}</span>
      <div><strong>Claim your score</strong>
      <span>Sign in so only your Google account can update this guild's row — nobody can type their way onto your progress.</span></div>
      <button class="btn btn-primary btn-sm" type="button" data-action="net-sign-in">${icon('sparkle')} Sign in with Google</button>
    </div>`;
  }

  function boardView() {
    const st = C.state;
    const syncing = st.net && st.net.sync !== false;
    const canSync = syncing && signedIn();
    const rows = NET.boardCache ? sortedBoard(NET.boardCache).slice(0, BOARD_MAX) : null;
    const meId = signedIn() ? AUTH.sub : (st.net && st.net.id);
    const allRows = NET.boardCache ? sortedBoard(NET.boardCache) : [];
    const myPlace = meId ? allRows.findIndex((r) => String(r.id) === String(meId)) + 1 : 0;

    let listHtml;
    if (!endpoint()) {
      listHtml = `<div class="board-empty">${icon('info')}<div><strong>The noticeboard isn't connected yet.</strong>
        <p>The guild keeper needs to link this camp to a Google Sheet. Steps live in the game's README — paste the Apps Script URL into <code>game-net.js</code>.</p></div></div>`;
    } else if (NET.boardLoading && !rows) {
      listHtml = `<div class="board-empty is-loading">${icon('hourglass')}<div><strong>Summoning the board…</strong><p>Riding a raven to the Sheet and back.</p></div></div>`;
    } else if (NET.lastError && !rows) {
      listHtml = `<div class="board-empty is-error">${icon('info')}<div><strong>Couldn't reach the board.</strong>
        <p>The guild keeper's Sheet didn't answer. It will retry next time you open this page.</p>
        <button class="btn btn-ghost btn-sm" type="button" data-action="net-refresh">${icon('clock')} Try again</button></div></div>`;
    } else if (!rows || rows.length === 0) {
      listHtml = `<div class="board-empty">${icon('sparkle')}<div><strong>No scores yet.</strong><p>Sign in, keep playing, and your guild will be the first name on the board.</p></div></div>`;
    } else {
      listHtml = `<ol class="board-rows">${rows.map((row, i) => boardRowHtml(row, i + 1, String(row.id) === String(meId))).join('')}</ol>`;
    }

    return `<div class="view-board">
      <div class="skill-top">
        <button class="crumb" type="button" data-view="camp">${icon('arrowLeft')} Camp</button>
        <div class="skill-title">
          <span class="skill-title-icon board-title-icon" aria-hidden="true">${icon('swords')}</span>
          <div><h1>Global Leaderboard</h1><p>Every guild that plays Mossword, ranked by total gathering level.</p></div>
        </div>
        <div class="skill-level-card board-summary-card">
          <div class="inv-totals" aria-label="Your board entry">
            <div><span>Your place</span><strong>${myPlace ? `#${myPlace}` : canSync ? '…' : '—'}</strong></div>
            <div><span>Total level</span><strong>${fmt(myDigestLevel())}</strong></div>
            <div><span>Combat rank</span><strong>${fmt(M.combatRank(st))}</strong></div>
            <div><span>Kills</span><strong>${fmt(st.stats.kills)}</strong></div>
            <div><span>Gold earned</span><strong>${fmt(st.stats.goldEarned)}</strong></div>
          </div>
        </div>
      </div>

      <div class="board-layout">
        <section class="panel board-panel" aria-labelledby="board-title">
          <div class="panel-heading">
            <h3 id="board-title">The noticeboard</h3>
            <button class="btn btn-ghost btn-sm" type="button" data-action="net-refresh" ${endpoint() ? '' : 'disabled'}>${icon('clock')} Refresh</button>
          </div>
          ${listHtml}
        </section>

        <section class="panel board-side" aria-labelledby="board-side-title">
          <div class="panel-heading"><h3 id="board-side-title">Your entry</h3></div>
          ${authCardHtml()}
          <div class="board-sync ${canSync ? 'is-on' : 'is-off'}">
            <span class="board-sync-dot" aria-hidden="true"></span>
            <div>
              <strong>${canSync ? 'Syncing on' : syncing ? 'Waiting for sign-in' : 'Syncing off'}</strong>
              <span data-net-synced>${syncedText()}</span>
            </div>
            <button class="btn ${canSync ? 'btn-ghost' : 'btn-primary'} btn-sm" type="button" data-action="net-toggle-sync" aria-pressed="${canSync}">${canSync ? 'Pause syncing' : syncing ? 'Turn syncing on' : 'Turn syncing on'}</button>
          </div>
          ${(endpoint() && signedIn()) ? `<div class="board-cloud">
            <div><strong>Cloud save</strong><span>${NET.cloudSavedAt ? `Saved ${agoText(new Date(NET.cloudSavedAt).toISOString())}` : 'Saved with your next upload'}</span></div>
            <button class="btn btn-ghost btn-sm" type="button" data-action="net-restore">${icon('clock')} Restore</button>
          </div>` : ''}
          <div class="board-name">
            <label for="net-name-input">Guild name on the board</label>
            <div class="board-name-row">
              <input id="net-name-input" class="board-input" type="text" maxlength="${NAME_MAX}" value="${esc(String(st.net.name || ''))}" placeholder="${esc(playerName())}" autocomplete="off">
              <button class="btn btn-gold btn-sm" type="button" data-action="net-save-name">${icon('check')} Save</button>
            </div>
            <small>Up to ${NAME_MAX} letters. Your row is locked to your Google account — scores upload only with a verified sign-in.</small>
          </div>
          <p class="board-tip">${icon('info')} While signed in and syncing, your progress uploads automatically about once a minute while you play, plus whenever you return from being away. Local saves stay in this browser either way.</p>
        </section>
      </div>
    </div>`;
  }

  function myDigestLevel() {
    const skills = skillLevels(C.state);
    let total = 0;
    SKILL_ORDER.forEach((id) => { total += skills[id]; });
    return total;
  }

  function syncedText() {
    if (!endpoint()) return 'Board not linked yet';
    if (!clientId()) return 'Google sign-in not linked yet';
    if (!signedIn()) return 'Sign in with Google to sync';
    if (!tokenValid() && !AUTH.token) return NET.renewFailed ? 'Session expired — sign in again' : 'Renewing sign-in…';
    if (!NET.lastSynced) return NET.lastError ? 'Not uploaded yet — will retry' : 'Will upload as you play';
    return `Last upload ${agoText(new Date(NET.lastSynced).toISOString())}`;
  }

  /* Test / ops helpers */
  NET.submit = submit;
  NET.tick = tick;
  NET.digest = digest;
  NET.refresh = refreshBoard;
  NET.saveName = saveName;
  NET.toggleSync = toggleSync;
  NET.signIn = signIn;
  NET.signOut = signOut;
  NET.signedIn = signedIn;
  NET.gateActive = gateActive;
  NET.gateReason = gateReason;
  NET.cloudInfo = cloudInfo;
  NET.applyCloudSave = applyCloudSave;
  NET.authState = () => ({ sub: AUTH.sub, email: AUTH.email, name: AUTH.name, exp: AUTH.exp, hasToken: !!AUTH.token, renewFailed: NET.renewFailed, out: AUTH.out });
  NET.restoreAuth = restoreAuth;
  NET.setEndpoint = (url) => { NET.endpointUrl = String(url || '').trim(); NET.boardCache = null; NET.boardAt = 0; };
  NET.setClientId = (id) => { NET.clientIdOverride = String(id || '').trim(); };
  NET.boardView = boardView;
  NET.syncedText = syncedText;
  NET.testFeed = (rows) => { NET.boardCache = rows; NET.boardAt = Date.now(); if (NET.render && C.route === 'leaderboard') NET.render(); };
  NET._auth = AUTH; // exposed for automated checks only

  Object.assign(V, { boardView });
})();
