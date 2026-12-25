// CSV import (Strong, Kraftlog) and export. No DOM, no storage: takes text, returns records.

import { uid } from './format.js';
import { TYPES } from './calc.js';

export function parseCSV(text) {
  text = text.replace(/^﻿/, '');
  const first = text.slice(0, text.indexOf('\n') < 0 ? undefined : text.indexOf('\n'));
  const sep = [',', ';', '\t'].map((c) => [c, first.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += c; }
    else if (c === '"') quoted = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.length > 1 || r[0]);
}

const COLS = {
  date: ['datum', 'date'], name: ['workout-name', 'workout name', 'trainingsname'], dur: ['dauer', 'duration', 'workout duration', 'dauer (sek.)', 'duration (sec)'],
  ex: ['name der übung', 'exercise name', 'übung'], order: ['reihenfolge festlegen', 'set order', 'satzreihenfolge', 'satz'], w: ['gewicht', 'weight', 'gewicht (kg)', 'weight (kg)', 'gewicht (lbs)', 'weight (lbs)', 'gewicht (lb)', 'weight (lb)'], unit: ['weight unit', 'gewichtseinheit'],
  r: ['wiederh.', 'reps', 'wiederholungen'], d: ['entfernung', 'distance', 'distance (meters)', 'entfernung (meter)'], s: ['sekunden', 'seconds'], note: ['notizen', 'notes'], wnote: ['workout-notizen', 'workout notes'], rpe: ['rpe'],
};
const PAUSE = /^(ruhezeit|rest timer|rest|pause)$/i;
const n = (s) => { const x = parseFloat(String(s ?? '').replace(',', '.')); return Number.isFinite(x) ? x : 0; };
/** "1h 20min", "44min", "1h", "4800" -> milliseconds */
function duration(s) {
  const h = /(\d+)\s*h/.exec(s), m = /(\d+)\s*m/.exec(s), sec = /(\d+)\s*s/.exec(s);
  if (!h && !m && !sec) return n(s) * 1000;
  return ((h ? +h[1] * 3600 : 0) + (m ? +m[1] * 60 : 0) + (sec ? +sec[1] : 0)) * 1000;
}

/** The id behind an exercise name. Unknown names become own exercises, the columns in use decide their kind. */
function exercises(rows, get, resolve) {
  const map = new Map(), customs = [], use = new Map();
  for (const r of rows) {
    const u = use.get(get(r, 'ex')) || { w: 0, r: 0, d: 0, s: 0 };
    if (!PAUSE.test(get(r, 'order'))) for (const k of 'wrds') if (n(get(r, k)) > 0) u[k]++;
    use.set(get(r, 'ex'), u);
  }
  const idFor = (name) => {
    if (map.has(name)) return map.get(name);
    let id = resolve(name);
    if (!id) {
      const u = use.get(name), help = u.w && /assisted|unterstützt/i.test(name), kind = u.r ? (help ? 'a' : u.w ? 'w' : 'r') : u.d ? (u.w ? 'dw' : 'd') : u.s ? (u.w ? 'tw' : 't') : 'w';
      const gear = /barbell|langhantel/i.test(name) ? 'lh' : /dumbbell|kurzhantel/i.test(name) ? 'kh' : /cable|kabel/i.test(name) ? 'ka' : /machine|maschine/i.test(name) ? 'ma' : 'so';
      id = uid('c-');
      customs.push({ id, name, gear, primary: [], secondary: [], kind });
    }
    map.set(name, id);
    return id;
  };
  return { idFor, customs, result: (out) => ({
    workouts: [...out.values()].map((w) => ({ ...w, name: w.name.trim(), items: w.items.filter((it) => it.sets.length) })).filter((w) => w.items.length).sort((a, b) => b.start - a.start),
    customs, known: [...map].filter(([, id]) => !customs.some((c) => c.id === id)), unknown: customs.map((c) => c.name),
  }) };
}

/** Reads the CSV from exportCSV below, nothing gets lost except targets and rest times. */
function importOwn(rows, head, resolve) {
  const at = { id: 'id', date: 'datum', name: 'workout', dur: 'dauer (min)', ex: 'übung', ss: 'supersatz', order: 'satz', t: 'satztyp', w: 'gewicht (kg)', r: 'wiederholungen', r2: 'wiederholungen rechts', mini: 'mini-sätze', p: 'teilwiederholungen', fail: 'versagen', rir: 'rir', s: 'sekunden', d: 'meter', tempo: 'tempo', note: 'notiz', inote: 'übungsnotiz', wnote: 'workout-notiz' };
  const get = (r, k) => (r[head.indexOf(at[k])] ?? '').trim(), { idFor, result } = exercises(rows, get, resolve), out = new Map(), types = Object.fromEntries(Object.entries(TYPES).map(([k, t]) => [t.name.toLowerCase(), k]));
  let last = 0;
  for (const r of rows) {
    const start = new Date(get(r, 'date').replace(' ', 'T')).getTime(), name = get(r, 'ex');
    if (!name || !Number.isFinite(start)) continue;
    const key = /^[\w-]{1,60}$/.test(get(r, 'id')) ? get(r, 'id') : `s-${start}`;
    let w = out.get(key);
    if (!w) out.set(key, w = { id: key, name: get(r, 'name') || 'Training', start, end: start + n(get(r, 'dur')) * 60000, note: get(r, 'wnote'), items: [] });
    const id = idFor(name), no = n(get(r, 'order'));
    let it = w.items.at(-1);
    if (!it || it.ex !== id || no <= last) { it = { k: uid(), ex: id, sets: [] }; if (n(get(r, 'ss'))) it.ss = n(get(r, 'ss')); if (get(r, 'inote')) it.note = get(r, 'inote'); w.items.push(it); }
    last = no;
    const s = { t: types[get(r, 't').toLowerCase()] || 'n', done: start };
    for (const k of ['w', 'r', 'r2', 'p', 's', 'd', 'rir']) if (get(r, k) !== '') s[k] = n(get(r, k));
    if (s.r2 !== undefined) it.sides = true;
    if (get(r, 'mini')) s.mini = get(r, 'mini').split('+').map(n);
    if (/^ja$/i.test(get(r, 'fail'))) s.fail = true;
    for (const k of ['tempo', 'note']) if (get(r, k)) s[k] = get(r, k);
    it.sets.push(s);
  }
  return result(out);
}

/**
 * Reads a Strong export. resolve(name) returns a catalogue id or null.
 * Returns { workouts, customs, known: [[name, id]], unknown: [name] }.
 */
export function importStrong(text, resolve) {
  const rows = parseCSV(text), head = (rows.shift() || []).map((h) => h.trim().toLowerCase());
  if (head.includes('satztyp') && head.includes('mini-sätze')) return importOwn(rows, head, resolve);
  const col = Object.fromEntries(Object.entries(COLS).map(([k, names]) => [k, head.findIndex((h) => names.includes(h))]));
  if (col.date < 0 || col.ex < 0 || col.order < 0) throw new Error('Die Datei sieht nicht nach einem Export aus Strong aus.');
  const get = (r, k) => (col[k] < 0 ? '' : (r[col[k]] ?? '').trim());
  if (col.w < 0) throw new Error('In der Datei fehlt die Spalte mit dem Gewicht.');
  const { idFor, result } = exercises(rows, get, resolve), out = new Map(), pounds = /lb/i.test(head[col.w]);

  for (const r of rows) {
    const date = get(r, 'date'), name = get(r, 'ex');
    if (!date || !name) continue;
    const start = new Date(date.replace(' ', 'T')).getTime();
    if (!Number.isFinite(start)) continue;
    let w = out.get(start);
    if (!w) {
      const len = duration(get(r, 'dur'));
      out.set(start, w = { id: `s-${start}`, name: get(r, 'name') || 'Training', start, end: start + len, note: get(r, 'wnote'), items: [] });
    }
    const id = idFor(name), order = get(r, 'order');
    let it = w.items.at(-1);
    // a new block starts when the exercise changes or the set numbers begin again
    if (!it || it.ex !== id || (order === '1' && it.sets.some((s) => s.t === 'n'))) { it = { k: uid(), ex: id, sets: [] }; w.items.push(it); }
    if (PAUSE.test(order)) { if (n(get(r, 's')) > 0) it.rest ??= n(get(r, 's')); continue; }
    if (/^(notiz|note)$/i.test(order)) { it.note = get(r, 'note'); continue; }
    const lb = pounds || /lb/i.test(get(r, 'unit')) ? 0.45359237 : 1;
    const s = { t: /^w/i.test(order) ? 'w' : /^d/i.test(order) ? 'd' : 'n', done: start };
    const set = { w: Math.round(n(get(r, 'w')) * lb * 100) / 100, r: n(get(r, 'r')), d: n(get(r, 'd')), s: n(get(r, 's')) };
    for (const k in set) if (set[k] > 0) s[k] = set[k];
    if (/^f/i.test(order)) { s.fail = true; s.rir = 0; }
    const rpe = n(get(r, 'rpe'));
    if (rpe > 0) s.rir = Math.max(0, 10 - rpe);
    if (get(r, 'note')) s.note = get(r, 'note');
    if (s.w || s.r || s.d || s.s) it.sets.push(s);
  }
  return result(out);
}

/** All sets as CSV for a spreadsheet. */
export function exportCSV(workouts, exOf, types) {
  const q = (x) => { const s = String(x ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const p = (x) => String(x).padStart(2, '0');
  const stamp = (t) => { const d = new Date(t); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`; };
  const lines = [['Datum', 'Workout', 'Dauer (min)', 'Übung', 'Supersatz', 'Satz', 'Satztyp', 'Gewicht (kg)', 'Wiederholungen', 'Wiederholungen rechts', 'Mini-Sätze', 'Teilwiederholungen', 'Versagen', 'RIR', 'Sekunden', 'Meter', 'Tempo', 'Notiz', 'Übungsnotiz', 'Workout-Notiz', 'ID']];
  for (const w of [...workouts].reverse()) for (const it of w.items) it.sets.forEach((s, i) => {
    if (!s.done) return;
    lines.push([stamp(w.start), w.name, Math.round((w.end - w.start) / 60000), exOf(it.ex).name, it.ss || '', i + 1, types[s.t]?.name || '', s.w ?? '', s.r ?? '', s.r2 ?? '', (s.mini || []).join('+'), s.p ?? '', s.fail ? 'ja' : '', s.rir ?? '', s.s ?? '', s.d ?? '', s.tempo || '', s.note || '', it.note || '', w.note || '', w.id]);
  });
  return '﻿' + lines.map((l) => l.map(q).join(',')).join('\n');
}
