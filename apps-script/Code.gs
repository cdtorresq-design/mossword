/**
 * MOSSWORD — global leaderboard backend (Google Sheets + Apps Script)
 * ------------------------------------------------------------------
 * Account system, Melvor-style:
 *   • Players register with EMAIL + PASSWORD (stored as a salted,
 *     stretched SHA-256 hash — never the raw password).
 *   • Progress uploads carry a SESSION TOKEN issued at login; the
 *     backend only accepts writes from the row's own session, so
 *     progress is tied to the email account and nobody can update
 *     someone else's row.
 *   • "Sign in with Google" remains available as an alternative; those
 *     accounts are verified via Google's tokeninfo endpoint.
 *
 * One-time setup:
 *   1. Create a Google Sheet (e.g. "Mossword leaderboard").
 *   2. Extensions → Apps Script, paste this file, save.
 *   3. Deploy → New deployment → Web app (Execute as: Me,
 *      Who has access: Anyone). Copy the /exec URL → ENDPOINT in
 *      game-net.js.
 *   4. Optional: Google Cloud OAuth client ID (Web application, JS
 *      origin https://cdtorresq-design.github.io) → OAUTH_CLIENT_ID
 *      here and in game-net.js. Re-deploy a new version after edits.
 *
 * Password reset: edit the row in the Sheet (clear salt/hash/session)
 * or delete it so the player can register again.
 *
 * The Sheet keeps ONE row per player:
 *   id | email | salt | hash | session | created | name | totalLevel
 *   | combatRank | kills | goldEarned | items | skills | styles
 *   | updated | save
 * email/salt/hash/session/save are private — never returned publicly.
 */

var SHEET_NAME = 'scores';
var COLUMNS = ['id', 'email', 'salt', 'hash', 'session', 'created', 'name', 'totalLevel', 'combatRank', 'kills', 'goldEarned', 'items', 'skills', 'styles', 'updated', 'save'];
var PRIVATE = { email: true, salt: true, hash: true, session: true, save: true };
var ITERATIONS = 2000;
var MIN_PASSWORD = 6;

/* OAuth client ID for the Google sign-in option (Mossword Web client). */
var OAUTH_CLIENT_ID = '820113261656-uqu6bqo5qb5dvk2sqnukl0ikj0da14ld.apps.googleusercontent.com';

var SPREADSHEET_ID = '1TlrgA9YFHwiwpGEjHVW6QzNmerlEFcs81tloET6obW4';

function sheet_() {
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(COLUMNS);
    sh.setFrozenRows(1);
  }
  ensureColumns_(sh);
  return sh;
}

function ensureColumns_(sh) {
  var last = Math.max(sh.getLastColumn(), 1);
  var header = sh.getRange(1, 1, 1, last).getValues()[0];
  COLUMNS.forEach(function (col) {
    if (header.indexOf(col) < 0) {
      last += 1;
      sh.insertColumnAfter(last - 1);
      sh.getRange(1, last).setValue(col);
      header.push(col);
    }
  });
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function jsonpable_(payload, cb) {
  if (cb) {
    cb = String(cb).replace(/[^A-Za-z0-9_.]/g, '').slice(0, 40);
    return ContentService.createTextOutput(cb + '(' + JSON.stringify(payload) + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return out_(payload);
}

function emailOk_(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '')) && String(email).length <= 80;
}

function passwordOk_(password) {
  return typeof password === 'string' && password.length >= MIN_PASSWORD && password.length <= 128;
}

function toHex_(bytes) {
  return bytes.map(function (b) { var h = (b & 0xff).toString(16); return h.length < 2 ? '0' + h : h; }).join('');
}

function hashPassword_(password, salt) {
  var s = String(salt) + ':' + String(password);
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8);
  for (var i = 1; i < ITERATIONS; i++) {
    digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, toHex_(digest) + ':' + String(salt), Utilities.Charset.UTF_8);
  }
  return toHex_(digest);
}

function randomToken_(len) {
  var chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  var out = '';
  for (var i = 0; i < (len || 40); i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
  return out;
}

function findRow_(sh, key) {
  var want = String(key || '').toLowerCase();
  if (!want) return null;
  var values = sh.getDataRange().getValues();
  var header = values.shift();
  var emailCol = header.indexOf('email');
  var idCol = header.indexOf('id');
  for (var i = 0; i < values.length; i++) {
    var email = String(values[i][emailCol]).toLowerCase();
    var id = String(values[i][idCol]).toLowerCase();
    if (email === want || (idCol >= 0 && id === want)) {
      return { row: i + 2, header: header, data: values[i] };
    }
  }
  return null;
}

/* GET
   ?action=board               → the public board (also JSONP via &callback=)
   ?action=load&id&token       → your own cloud save (session or Google token) */
function doGet(e) {
  var params = (e && e.parameter) || {};
  if (params.action === 'load') return loadSave_(params);

  var sh = sheet_();
  var values = sh.getDataRange().getValues();
  var header = values.shift();
  var board = values.map(function (row) {
    var o = {};
    header.forEach(function (h, i) {
      if (PRIVATE[h]) return; // private columns stay in the Sheet
      o[h] = row[i];
    });
    o.skills = parseJson_(o.skills, {});
    o.styles = parseJson_(o.styles, {});
    ['totalLevel', 'combatRank', 'kills', 'goldEarned', 'items'].forEach(function (k) { o[k] = Number(o[k]) || 0; });
    o.updated = o.updated instanceof Date ? o.updated.toISOString() : String(o.updated || '');
    o.name = String(o.name || 'Nameless Guild').slice(0, 20);
    return o;
  });
  var payload = { ok: true, board: board };
  return jsonpable_(payload, params.callback);
}

/* Return the caller's own cloud save. Email accounts use their session
   token; Google accounts use a fresh Google access token. */
function loadSave_(params) {
  var sh = sheet_();
  var found = findRow_(sh, params.id);
  if (!found) return jsonpable_({ ok: true, save: '', updated: '' }, params.callback);
  var header = found.header;
  var sessionCol = header.indexOf('session');
  var saveCol = header.indexOf('save');
  var updatedCol = header.indexOf('updated');
  var authOk = false;
  if (found.data[sessionCol] && String(params.token) === String(found.data[sessionCol])) authOk = true;
  if (!authOk) {
    var ginfo = verifyGoogle_(params.token);
    if (ginfo && String(ginfo.email || '').toLowerCase() === String(found.data[header.indexOf('email')]).toLowerCase()) authOk = true;
  }
  if (!authOk) return jsonpable_({ ok: false, error: 'unauthorized' }, params.callback);
  var save = saveCol >= 0 ? String(found.data[saveCol] || '') : '';
  var updated = updatedCol >= 0 ? found.data[updatedCol] : '';
  updated = updated instanceof Date ? updated.toISOString() : String(updated || '');
  return jsonpable_({ ok: true, save: save.slice(0, 48000), updated: updated }, params.callback);
}

/* POST actions:
   register {email, password, name}  → creates the account, returns session
   login    {email, password}        → verifies, returns session + cloud save
   logout   {email, token}           → clears the session
   submit   {id, token, name, ...}   → verified upsert (session or Google token) */
function doPost(e) {
  // Serialize all writes: two overlapping submits (two tabs, unload+tick)
  // both used to miss the not-yet-appended row and create duplicates.
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sh = sheet_();
    var body = JSON.parse(e.postData.contents);
    var action = body && body.action;
    if (action === 'register') return doRegister_(sh, body);
    if (action === 'login') return doLogin_(sh, body);
    if (action === 'logout') return doLogout_(sh, body);
    if (action === 'submit') return doSubmit_(sh, body);
    return out_({ ok: false, error: 'unknown action' });
  } catch (err) {
    return out_({ ok: false, error: String(err && err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (e2) { /* noop */ }
  }
}

function doRegister_(sh, body) {
  var email = String(body.email || '').trim().toLowerCase();
  if (!emailOk_(email)) return out_({ ok: false, error: 'Enter a valid email address.' });
  if (!passwordOk_(body.password)) return out_({ ok: false, error: 'Password must be at least ' + MIN_PASSWORD + ' characters.' });
  if (findRow_(sh, email)) return out_({ ok: false, error: 'That email is already registered. Sign in instead.' });
  var salt = randomToken_(16);
  var hash = hashPassword_(body.password, salt);
  var session = randomToken_(40);
  var name = String(body.name || email.split('@')[0]).replace(/[<>]/g, '').slice(0, 20) || 'Nameless Guild';
  var record = COLUMNS.map(function (col) {
    switch (col) {
      case 'id': return randomToken_(12);
      case 'email': return email;
      case 'salt': return salt;
      case 'hash': return hash;
      case 'session': return session;
      case 'created': return new Date().toISOString();
      case 'name': return name;
      case 'updated': return new Date().toISOString();
      case 'save': return '';
      default: return 0;
    }
  });
  sh.appendRow(record);
  return out_({ ok: true, id: record[COLUMNS.indexOf('id')], token: session, name: name, save: '', updated: '' });
}

function doLogin_(sh, body) {
  var email = String(body.email || '').trim().toLowerCase();
  if (!emailOk_(email)) return out_({ ok: false, error: 'Enter a valid email address.' });
  var found = findRow_(sh, email);
  if (!found) return out_({ ok: false, error: 'No account with that email. Create one first.' });
  var header = found.header;
  var saltCol = header.indexOf('salt');
  var hashCol = header.indexOf('hash');
  var sessionCol = header.indexOf('session');
  var nameCol = header.indexOf('name');
  var saveCol = header.indexOf('save');
  var updatedCol = header.indexOf('updated');
  if (!found.data[saltCol] || !found.data[hashCol]) {
    return out_({ ok: false, error: 'That account has no password set. Ask the keeper to reset it.' });
  }
  if (hashPassword_(body.password, found.data[saltCol]) !== String(found.data[hashCol])) {
    return out_({ ok: false, error: 'Wrong password. Try again.' });
  }
  var session = randomToken_(40);
  sh.getRange(found.row, sessionCol + 1).setValue(session);
  var save = saveCol >= 0 ? String(found.data[saveCol] || '') : '';
  var updated = updatedCol >= 0 ? found.data[updatedCol] : '';
  updated = updated instanceof Date ? updated.toISOString() : String(updated || '');
  return out_({
    ok: true,
    id: String(found.data[header.indexOf('id')]),
    token: session,
    name: String(found.data[nameCol] || 'Nameless Guild').slice(0, 20),
    save: save.slice(0, 48000),
    updated: updated
  });
}

function doLogout_(sh, body) {
  var found = findRow_(sh, body.email);
  if (found) {
    var sessionCol = found.header.indexOf('session');
    sh.getRange(found.row, sessionCol + 1).setValue('');
  }
  return out_({ ok: true });
}

function doSubmit_(sh, body) {
  if (!body || !/^[A-Za-z0-9_.@-]{6,80}$/.test(String(body.id || ''))) {
    return out_({ ok: false, error: 'bad request' });
  }
  var found = findRow_(sh, body.id);
  if (!found) {
    // Google accounts: no email row exists yet → create one from the token
    var ginfo = verifyGoogle_(body.token);
    if (!ginfo) return out_({ ok: false, error: 'unauthorized' });
    if (String(ginfo.email || '').toLowerCase() !== String(body.id).toLowerCase()) {
      return out_({ ok: false, error: 'identity mismatch' });
    }
    writeScore_(sh, null, body, ginfo.email);
    return out_({ ok: true });
  }
  var header = found.header;
  var sessionCol = header.indexOf('session');
  var authOk = false;
  if (found.data[sessionCol] && String(body.token) === String(found.data[sessionCol])) authOk = true;
  if (!authOk) {
    var g2 = verifyGoogle_(body.token);
    if (g2 && String(g2.email || '').toLowerCase() === String(found.data[header.indexOf('email')]).toLowerCase()) authOk = true;
  }
  if (!authOk) return out_({ ok: false, error: 'unauthorized' });
  writeScore_(sh, found, body, null);
  return out_({ ok: true });
}

function writeScore_(sh, found, body, googleEmail) {
  var header = found ? found.header : COLUMNS;
  var rowAt = found ? found.row : -1;
  var email = found ? String(found.data[header.indexOf('email')]) : String(googleEmail || body.id);
  var record = COLUMNS.map(function (col) {
    switch (col) {
      case 'id': return String(body.id);
      case 'email': return email;
      case 'salt': return found ? found.data[header.indexOf('salt')] || '' : '';
      case 'hash': return found ? found.data[header.indexOf('hash')] || '' : '';
      case 'session': return found ? found.data[header.indexOf('session')] || '' : '';
      case 'created': return found ? found.data[header.indexOf('created')] || '' : new Date().toISOString();
      case 'name': return String(body.name || 'Nameless Guild').slice(0, 20);
      case 'skills': return JSON.stringify(sanitizeObj_(body.skills));
      case 'styles': return JSON.stringify(sanitizeObj_(body.styles));
      case 'updated': return new Date(Number(body.updated) || Date.now()).toISOString();
      case 'save': return sanitizeSave_(body.save);
      default: return Math.max(0, Math.floor(Number(body[col]) || 0));
    }
  });
  if (rowAt > 0) sh.getRange(rowAt, 1, 1, COLUMNS.length).setValues([record]);
  else sh.appendRow(record);
}

/* Maintenance: keep ONE row per player id — the one with the newest
   `updated`. Run once from the editor (Run ▸ dedupeRows) to clean up
   duplicate rows created before the write lock existed. Safe to re-run. */
function dedupeRows() {
  var sh = sheet_();
  var values = sh.getDataRange().getValues();
  var header = values.shift();
  var idCol = header.indexOf('id');
  var updCol = header.indexOf('updated');
  var best = {};
  var rowsToDelete = [];
  values.forEach(function (row, i) {
    var key = String(row[idCol]).toLowerCase();
    var upd = row[updCol] instanceof Date ? row[updCol].getTime() : (Date.parse(row[updCol]) || 0);
    if (!best[key]) { best[key] = { upd: upd, rowIndex: i + 2 }; return; }
    if (upd > best[key].upd) {
      rowsToDelete.push(best[key].rowIndex);
      best[key] = { upd: upd, rowIndex: i + 2 };
    } else {
      rowsToDelete.push(i + 2);
    }
  });
  rowsToDelete.sort(function (a, b) { return b - a; }).forEach(function (r) { sh.deleteRow(r); });
  Logger.log('dedupeRows: deleted ' + rowsToDelete.length + ' duplicate rows; kept ' + Object.keys(best).length + ' players.');
  return { deleted: rowsToDelete.length, kept: Object.keys(best).length };
}

/* Google OAuth token check (for the "Sign in with Google" option). */
function verifyGoogle_(token) {
  if (!token || String(token).length > 4096) return null;
  try {
    var resp = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?access_token=' + encodeURIComponent(String(token)), { muteHttpExceptions: true });
    if (resp.getResponseCode() !== 200) return null;
    var info = JSON.parse(resp.getContentText());
    if (!info || !info.sub) return null;
    if (Number(info.expires_in) <= 0) return null;
    if (OAUTH_CLIENT_ID && info.aud && info.aud !== OAUTH_CLIENT_ID) return null;
    return info;
  } catch (err) {
    return null;
  }
}

function sanitizeObj_(obj) {
  var out = {};
  if (obj && typeof obj === 'object') {
    Object.keys(obj).slice(0, 12).forEach(function (k) {
      if (/^[a-z]{3,12}$/i.test(k)) out[k] = Math.max(0, Math.min(999, Math.floor(Number(obj[k]) || 0)));
    });
  }
  return out;
}

function parseJson_(v, fallback) {
  if (v === null || v === undefined || v === '') return fallback;
  try {
    var o = JSON.parse(v);
    return (o && typeof o === 'object') ? o : fallback;
  } catch (err) {
    return fallback;
  }
}
