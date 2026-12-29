/**
 * MOSSWORD — global leaderboard backend (Google Sheets + Apps Script)
 * ------------------------------------------------------------------
 * One-time setup:
 *   1. Create a new Google Sheet at sheets.google.com
 *      (suggested name: "Mossword leaderboard").
 *   2. Extensions → Apps Script. Delete the sample code and paste
 *      this whole file. Press Ctrl/Cmd+S.
 *   3. Deploy → New deployment → Web app.
 *        Description:  mossword leaderboard
 *        Execute as:   Me (your account)
 *        Who has access: Anyone
 *      Click Deploy, authorise, and copy the Web app URL
 *      (ends in /exec).
 *   4. Paste that URL into ENDPOINT in game-net.js and push.
 *
 * Sign-in (required for uploads):
 *   5. In Google Cloud Console create an OAuth 2.0 Client ID
 *      (Web application) with JS origin
 *      https://cdtorresq-design.github.io — paste the same client ID
 *      into OAUTH_CLIENT_ID below AND into game-net.js, then push.
 *      After changing code here: Deploy → Manage deployments →
 *      Edit (pencil) → Version: New → Deploy.
 *
 * Security: every upload must carry a Google access token. The token
 * is verified against Google's tokeninfo endpoint, and the write is
 * accepted only when the token's account (sub) matches the claimed
 * row id. Scores cannot be updated without the player's own Google
 * sign-in, so nobody can type their way onto someone else's row.
 * Cloud saves ("save" column) can only be READ back with a fresh
 * token for the same account.
 *
 * The Sheet keeps ONE row per player (updated in place):
 *   id | email | name | totalLevel | combatRank | kills | goldEarned
 *   | items | skills | styles | updated | save
 * The email and save columns are for the sheet owner / the owning
 * player only — neither is returned by the public board.
 */

var SHEET_NAME = 'scores';
var COLUMNS = ['id', 'email', 'name', 'totalLevel', 'combatRank', 'kills', 'goldEarned', 'items', 'skills', 'styles', 'updated', 'save'];

/* Optional but recommended: the OAuth Web client ID from step 5.
   When set, tokens minted for other apps are rejected. */
var OAUTH_CLIENT_ID = '';

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(COLUMNS);
    sh.setFrozenRows(1);
  }
  ensureColumns_(sh);
  return sh;
}

/* Older deployments may predate newer columns (e.g. "save"); add any
   missing headers so writes never break. */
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

/* GET
   ?action=board                → the public board (also JSONP via &callback=)
   ?action=load&id&token        → your own cloud save (token-verified) */
function doGet(e) {
  var params = (e && e.parameter) || {};
  if (params.action === 'load') return loadSave_(params);

  var sh = sheet_();
  var values = sh.getDataRange().getValues();
  var header = values.shift();
  var board = values.map(function (row) {
    var o = {};
    header.forEach(function (h, i) {
      if (h === 'email' || h === 'save') return; // private columns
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
  var cb = params.callback;
  if (cb) {
    cb = String(cb).replace(/[^A-Za-z0-9_.]/g, '').slice(0, 40);
    return ContentService.createTextOutput(cb + '(' + JSON.stringify(payload) + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return out_(payload);
}

/* Return the caller's own cloud save. Requires a fresh Google token
   whose account matches the requested id. */
function loadSave_(params) {
  var sh = sheet_();
  var info = verifyGoogle_(params.token);
  if (!info) return out_({ ok: false, error: 'unauthorized' });
  var id = String(params.id || '');
  if (!/^[A-Za-z0-9_-]{6,32}$/.test(id) || String(info.sub) !== id) {
    return out_({ ok: false, error: 'identity mismatch' });
  }
  var values = sh.getDataRange().getValues();
  var header = values.shift();
  var idCol = header.indexOf('id');
  var saveCol = header.indexOf('save');
  var updatedCol = header.indexOf('updated');
  for (var i = 0; i < values.length; i++) {
    if (String(values[i][idCol]) === id) {
      var save = saveCol >= 0 ? String(values[i][saveCol] || '') : '';
      var updated = updatedCol >= 0 ? values[i][updatedCol] : '';
      updated = updated instanceof Date ? updated.toISOString() : String(updated || '');
      if (!save) return out_({ ok: true, save: '', updated: '' });
      return jsonpable_({ ok: true, save: save.slice(0, 48000), updated: updated }, params.callback);
    }
  }
  return jsonpable_({ ok: true, save: '', updated: '' }, params.callback);
}

function jsonpable_(payload, cb) {
  if (cb) {
    cb = String(cb).replace(/[^A-Za-z0-9_.]/g, '').slice(0, 40);
    return ContentService.createTextOutput(cb + '(' + JSON.stringify(payload) + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return out_(payload);
}

/* POST { action:'submit', token, id, name, ..., save } → verified upsert. */
function doPost(e) {
  var sh = sheet_();
  try {
    var body = JSON.parse(e.postData.contents);
    if (!body || body.action !== 'submit' || !/^[A-Za-z0-9_-]{6,32}$/.test(String(body.id || ''))) {
      return out_({ ok: false, error: 'bad request' });
    }
    var info = verifyGoogle_(body.token);
    if (!info) return out_({ ok: false, error: 'unauthorized' });
    if (String(info.sub) !== String(body.id)) return out_({ ok: false, error: 'identity mismatch' });

    var values = sh.getDataRange().getValues();
    var header = values.shift();
    var idCol = header.indexOf('id');
    var record = COLUMNS.map(function (col) {
      switch (col) {
        case 'id': return String(body.id);
        case 'email': return String(info.email || '').slice(0, 80);
        case 'name': return String(body.name || 'Nameless Guild').slice(0, 20);
        case 'skills': return JSON.stringify(sanitizeObj_(body.skills));
        case 'styles': return JSON.stringify(sanitizeObj_(body.styles));
        case 'updated': return new Date(Number(body.updated) || Date.now()).toISOString();
        case 'save': return sanitizeSave_(body.save);
        default: return Math.max(0, Math.floor(Number(body[col]) || 0));
      }
    });
    var rowAt = -1;
    for (var i = 0; i < values.length; i++) {
      if (String(values[i][idCol]) === record[0]) { rowAt = i + 2; break; }
    }
    if (rowAt > 0) sh.getRange(rowAt, 1, 1, COLUMNS.length).setValues([record]);
    else sh.appendRow(record);
    return out_({ ok: true });
  } catch (err) {
    return out_({ ok: false, error: String(err && err.message || err) });
  }
}

/* Only accept well-formed Mossword saves, size-capped. */
function sanitizeSave_(save) {
  if (typeof save !== 'string') return '';
  if (save.length < 2 || save.length > 48000) return '';
  if (save.charAt(0) !== '{' || save.charAt(save.length - 1) !== '}') return '';
  if (save.indexOf('"version":2') < 0 && save.indexOf('"version": 2') < 0) return '';
  return save;
}

/* Verify a Google access token; returns {sub, email, ...} or null. */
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
