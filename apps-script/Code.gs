/**
 * MOSSWORD — global leaderboard backend (Google Sheets + Apps Script)
 * ------------------------------------------------------------------
 * One-time setup:
 *   1. Create a new Google Sheet at sheets.google.com
 *      (suggested name: "Mossword leaderboard").
 *   2. Extensions → Apps Script. Delete the sample code and paste
 *      this whole file. Press Ctrl/Cmd+S.
 *   3. Deploy → New deployment → select type: Web app.
 *        Description:  mossword leaderboard
 *        Execute as:   Me (your account)
 *        Who has access: Anyone
 *      Click Deploy, authorise, and copy the Web app URL
 *      (ends in /exec).
 *   4. Paste that URL into ENDPOINT at the top of game-net.js and
 *      push the game (or call
 *      MosswordApp.net.setEndpoint('<url>') in the console to test).
 *
 * The Sheet keeps ONE row per player (updated in place), so it stays
 * tidy forever. Columns:
 *   id | name | totalLevel | combatRank | kills | goldEarned | items
 *   | skills | styles | updated
 */

var SHEET_NAME = 'scores';
var COLUMNS = ['id', 'name', 'totalLevel', 'combatRank', 'kills', 'goldEarned', 'items', 'skills', 'styles', 'updated'];

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(COLUMNS);
    sh.setFrozenRows(1);
  }
  return sh;
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// GET  → the full board. Also supports JSONP: ?action=board&callback=mwBoardX
function doGet(e) {
  var sh = sheet_();
  var values = sh.getDataRange().getValues();
  var header = values.shift();
  var board = values.map(function (row) {
    var o = {};
    header.forEach(function (h, i) { o[h] = row[i]; });
    o.skills = parseJson_(o.skills, {});
    o.styles = parseJson_(o.styles, {});
    ['totalLevel', 'combatRank', 'kills', 'goldEarned', 'items'].forEach(function (k) { o[k] = Number(o[k]) || 0; });
    o.updated = o.updated instanceof Date ? o.updated.toISOString() : String(o.updated || '');
    o.name = String(o.name || 'Nameless Guild').slice(0, 20);
    return o;
  });
  var payload = { ok: true, board: board };
  var cb = e && e.parameter && e.parameter.callback;
  if (cb) {
    cb = String(cb).replace(/[^A-Za-z0-9_.]/g, '').slice(0, 40);
    return ContentService.createTextOutput(cb + '(' + JSON.stringify(payload) + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return out_(payload);
}

// POST { action:'submit', id, name, totalLevel, ... } → upsert one row.
function doPost(e) {
  var sh = sheet_();
  try {
    var body = JSON.parse(e.postData.contents);
    if (!body || body.action !== 'submit' || !/^[a-z0-9]{6,16}$/i.test(String(body.id || ''))) {
      return out_({ ok: false, error: 'bad request' });
    }
    var values = sh.getDataRange().getValues();
    var header = values.shift();
    var idCol = header.indexOf('id');
    var record = COLUMNS.map(function (col) {
      switch (col) {
        case 'id': return String(body.id).toLowerCase();
        case 'name': return String(body.name || 'Nameless Guild').slice(0, 20);
        case 'skills': return JSON.stringify(sanitizeObj_(body.skills));
        case 'styles': return JSON.stringify(sanitizeObj_(body.styles));
        case 'updated': return new Date(Number(body.updated) || Date.now()).toISOString();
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
