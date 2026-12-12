// ============================================================
// Alpha Fuel — backend for the player logging site
// Paste this into Extensions → Apps Script in your Google Sheet.
// ============================================================

// 1) CHANGE THIS to your own team code. Players type it once.
const TEAM_CODE = 'CHANGE-ME';

// 2) Defaults for players without their own goal on the Roster tab.
const DEFAULT_KCAL = 3000;
const DEFAULT_PROTEIN = 150;

const LOG = 'Log';
const ROSTER = 'Roster';
const HEAD = ['Timestamp', 'Player name', 'Date', 'Meal', 'What did you eat?', 'Calories', 'Protein (g)', 'Entry ID'];

// Run this ONCE from the editor (select "setup", click Run).
function setup() {
  const ss = SpreadsheetApp.getActive();
  let log = ss.getSheetByName(LOG);
  if (!log) {
    log = ss.insertSheet(LOG, 0);
    log.appendRow(HEAD);
    log.setFrozenRows(1);
  }
  log.getRange('C:C').setNumberFormat('@'); // keep dates as plain yyyy-mm-dd text
  let r = ss.getSheetByName(ROSTER);
  if (!r) {
    r = ss.insertSheet(ROSTER);
    r.appendRow(['Player', 'Calorie goal', 'Protein goal']);
    r.setFrozenRows(1);
  }
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

const p2_ = n => ('0' + n).slice(-2);
function ymd_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  v = String(v || '').trim();
  let m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return m[1] + '-' + p2_(m[2]) + '-' + p2_(m[3]);
  m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return m[3] + '-' + p2_(m[1]) + '-' + p2_(m[2]);
  return '';
}
function addDays_(s, n) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

function roster_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(ROSTER);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues()
    .filter(r => String(r[0]).trim())
    .map(r => ({ name: String(r[0]).trim(), k: Number(r[1]) || DEFAULT_KCAL, p: Number(r[2]) || DEFAULT_PROTEIN }));
}

function rows_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(LOG);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 8).getValues().map(r => ({
    n: String(r[1]).trim(), d: ymd_(r[2]) || ymd_(r[0]), m: String(r[3]), w: String(r[4]),
    k: Number(r[5]) || 0, p: Number(r[6]) || 0, id: String(r[7])
  })).filter(r => r.n && r.d);
}

function doGet() {
  return out_({ ok: true, note: 'Alpha Fuel backend is running.' });
}

function doPost(e) {
  let b = {};
  try { b = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'bad' }); }
  if (String(b.code || '').trim().toUpperCase() !== TEAM_CODE.toUpperCase()) return out_({ ok: false, error: 'code' });

  const roster = roster_();
  const names = roster.map(r => r.name);
  if (b.action === 'roster') return out_({ ok: true, roster: names });
  if (names.length && names.indexOf(b.player) < 0) return out_({ ok: false, error: 'player' });

  if (b.action === 'get') return out_(summary_(b, roster));

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = SpreadsheetApp.getActive().getSheetByName(LOG);
    if (b.action === 'add') {
      const clean = s => { s = String(s || '').slice(0, 120).trim(); return /^[=+\-@]/.test(s) ? "'" + s : s; };
      const num = (v, max) => Math.max(0, Math.min(max, Math.round(Number(v) || 0)));
      if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date || '')) return out_({ ok: false, error: 'date' });
      const id = String(b.id || Utilities.getUuid()).replace(/[^a-z0-9-]/gi, '').slice(0, 40);
      sh.appendRow([new Date(), b.player, b.date, clean(b.meal), clean(b.what), num(b.kcal, 5000), num(b.protein, 400), id]);
      return out_({ ok: true, id });
    }
    if (b.action === 'del') {
      const n = sh.getLastRow() - 1;
      if (n < 1) return out_({ ok: true });
      const vals = sh.getRange(2, 2, n, 7).getValues(); // B..H
      for (let i = vals.length - 1; i >= 0; i--) {
        if (String(vals[i][6]) === String(b.id) && String(vals[i][0]).trim() === b.player) { sh.deleteRow(i + 2); break; }
      }
      return out_({ ok: true });
    }
    return out_({ ok: false, error: 'action' });
  } finally {
    lock.releaseLock();
  }
}

// Weekly points (Mon–Sun): 1 for logging, +2 for hitting calories, +1 for hitting protein.
function summary_(b, roster) {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(b.date || '') ? b.date : ymd_(new Date());
  const rows = rows_();
  const goals = {};
  roster.forEach(r => goals[r.name] = r);
  const names = roster.length ? roster.map(r => r.name) : Array.from(new Set(rows.map(r => r.n)));
  const g = n => goals[n] || { k: DEFAULT_KCAL, p: DEFAULT_PROTEIN };

  const T = {};
  rows.forEach(r => { const t = T[r.n + '|' + r.d] || (T[r.n + '|' + r.d] = { k: 0, p: 0, c: 0 }); t.k += r.k; t.p += r.p; t.c++; });
  const tot = (n, d) => T[n + '|' + d] || { k: 0, p: 0, c: 0 };

  const wd = new Date(date + 'T00:00:00Z').getUTCDay();
  const mon = addDays_(date, -((wd + 6) % 7));
  const days = [];
  for (let d = mon; d <= date; d = addDays_(d, 1)) days.push(d);

  let teamHit = 0;
  const board = names.map(n => {
    const G = g(n);
    let pts = 0, hit = 0;
    days.forEach(d => { const t = tot(n, d); if (t.c) { pts += 1; if (t.k >= G.k) { pts += 2; hit++; } if (t.p >= G.p) pts += 1; } });
    teamHit += hit;
    let streak = 0, d = date;
    if (tot(n, d).k < G.k) d = addDays_(d, -1);
    while (tot(n, d).k >= G.k && streak < 366) { streak++; d = addDays_(d, -1); }
    const td = tot(n, date);
    return { name: n, pts, hit, streak, today: td.c > 0, todayHit: td.k >= G.k };
  });
  board.sort((a, b2) => b2.pts - a.pts || b2.streak - a.streak || a.name.localeCompare(b2.name));

  const res = { ok: true, date, board, team: { hit: teamHit, possible: names.length * days.length, days: days.length } };
  if (b.player) {
    const G = g(b.player);
    res.mine = { goal: G, items: rows.filter(r => r.n === b.player && r.d === date).map(r => ({ id: r.id, m: r.m, w: r.w, k: r.k, p: r.p })) };
  }
  return res;
}
