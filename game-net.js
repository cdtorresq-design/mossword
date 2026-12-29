/* ============================================================
   MOSSWORD — global leaderboard sync (Google Sheets backend)
   ------------------------------------------------------------
   One-time setup (5 minutes, see README):
     1. Create a Google Sheet, open Extensions → Apps Script,
        paste apps-script/Code.gs, save.
     2. Deploy → New deployment → Web app → Execute as: me,
        Who has access: Anyone. Copy the /exec URL.
     3. Paste that URL into ENDPOINT below and push.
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
  const { $, esc, clamp, saveNow, showToast, formatDuration } = C;

  /* PASTE YOUR DEPLOYED APPS SCRIPT WEB-APP URL HERE (ends in /exec): */
  const ENDPOINT = '';

  const SUBMIT_MIN_MS = 90 * 1000;   // at most one upload every 90s while playing
  const HEARTBEAT_MS = 10 * 60 * 1000; // re-upload even without changes, keeps "last seen" fresh
  const BOARD_TTL = 30 * 1000;       // board cache lifetime
  const BOARD_MAX = 100;             // rows shown
  const NAME_MAX = 20;

  const NET = {
    endpointUrl: ENDPOINT,
    lastSubmit: 0,
    lastSig: null,
    lastSynced: 0,
    lastError: null,
    syncing: false,
    boardCache: null,
    boardAt: 0,
    boardLoading: false,
    render: null // game-ui assigns a rerender hook
  };

  App.net = NET;

  function endpoint() { return String(NET.endpointUrl || '').trim(); }

  function playerName() {
    const st = C.state;
    const n = String((st.net && st.net.name) || '').trim();
    return (n || 'Nameless Guild').slice(0, NAME_MAX);
  }

  function myId() {
    const st = C.state;
    if (!st.net || !/^[a-z0-9]{6,16}$/.test(String(st.net.id || ''))) {
      st.net = st.net || { name: '', sync: true };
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
      id: myId(),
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

  async function submit(force, reason) {
    const url = endpoint();
    if (!url) return false;
    const st = C.state;
    if (!st.net || st.net.sync === false) return false;
    const now = Date.now();
    if (!force && now - NET.lastSubmit < SUBMIT_MIN_MS) return false;
    if (!force && NET.lastSig !== null && signature(digest()) === NET.lastSig && now - NET.lastSubmit < HEARTBEAT_MS) return false;
    NET.lastSubmit = now;
    NET.syncing = true;
    try {
      await fetch(url, {
        method: 'POST',
        mode: 'cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(Object.assign({ action: 'submit', v: 1 }, digest())),
        keepalive: reason === 'unload'
      });
      NET.lastSynced = now;
      NET.lastError = null;
      NET.lastSig = signature(digest());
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
    if (!endpoint()) return;
    const st = C.state;
    if (!st.net || st.net.sync === false) return;
    const now = Date.now();
    if (now - NET.lastSubmit < SUBMIT_MIN_MS) return;
    const sig = signature(digest());
    if (NET.lastSig !== null && sig === NET.lastSig && now - NET.lastSubmit < HEARTBEAT_MS) return;
    submit(false);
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
    C.state.net = C.state.net || { id: myId(), sync: true };
    C.state.net.name = value;
    saveNow();
    showToast('sparkle', 'Guild name saved', value ? `The board now knows you as “${value}”.` : 'Showing as “Nameless Guild” until you pick a name.');
    sfxAndRender();
    submit(true);
  }

  function toggleSync() {
    const st = C.state;
    st.net = st.net || { id: myId(), name: '', sync: true };
    st.net.sync = !(st.net.sync !== false);
    saveNow();
    if (st.net.sync) {
      showToast('sparkle', 'Leaderboard syncing on', 'Your progress will appear on the global board.');
      submit(true);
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
    function num(v) { return Math.max(0, Math.floor(Number(v) || 0)); }
  }

  function boardView() {
    const st = C.state;
    const syncing = st.net && st.net.sync !== false;
    const rows = NET.boardCache ? sortedBoard(NET.boardCache).slice(0, BOARD_MAX) : null;
    const meId = st.net && st.net.id;
    const allRows = NET.boardCache ? sortedBoard(NET.boardCache) : [];
    const myPlace = allRows.findIndex((r) => String(r.id) === String(meId)) + 1;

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
      listHtml = `<div class="board-empty">${icon('sparkle')}<div><strong>No scores yet.</strong><p>Be the first name on the board — keep playing and your progress uploads on its own.</p></div></div>`;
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
            <div><span>Your place</span><strong>${myPlace ? `#${myPlace}` : syncing ? '…' : '—'}</strong></div>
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
          <div class="board-sync ${syncing ? 'is-on' : 'is-off'}">
            <span class="board-sync-dot" aria-hidden="true"></span>
            <div>
              <strong>${syncing ? 'Syncing on' : 'Syncing off'}</strong>
              <span data-net-synced>${syncedText()}</span>
            </div>
            <button class="btn ${syncing ? 'btn-ghost' : 'btn-primary'} btn-sm" type="button" data-action="net-toggle-sync" aria-pressed="${syncing}">${syncing ? 'Pause syncing' : 'Join the board'}</button>
          </div>
          <div class="board-name">
            <label for="net-name-input">Guild name on the board</label>
            <div class="board-name-row">
              <input id="net-name-input" class="board-input" type="text" maxlength="${NAME_MAX}" value="${esc(String(st.net.name || ''))}" placeholder="Nameless Guild" autocomplete="off">
              <button class="btn btn-gold btn-sm" type="button" data-action="net-save-name">${icon('check')} Save</button>
            </div>
            <small>Up to ${NAME_MAX} letters. Scores carry a random ID, not your Google or IP details.</small>
          </div>
          <p class="board-tip">${icon('info')} While syncing is on, your progress uploads automatically about once a minute while you play, plus whenever you return from being away. The board ranks guilds by total gathering level, then combat rank.</p>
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
  NET.setEndpoint = (url) => { NET.endpointUrl = String(url || '').trim(); NET.boardCache = null; NET.boardAt = 0; };
  NET.boardView = boardView;
  NET.syncedText = syncedText;
  NET.testFeed = (rows) => { NET.boardCache = rows; NET.boardAt = Date.now(); if (NET.render && C.route === 'leaderboard') NET.render(); };

  Object.assign(V, { boardView });
})();
