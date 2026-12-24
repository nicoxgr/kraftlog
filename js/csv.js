// CSV import (Strong, Kraftlog) and export. No DOM, no storage: takes text, returns records.

import { uid } from './format.js';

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
  ex: ['name der übung', 'exercise name', 'übung'], order: ['reihenfolge festlegen', 'set order', 'satzreihenfolge', 'satz'], w: ['gewicht', 'weight', 'gewicht (kg)', 'weight (kg)'], unit: ['weight unit', 'gewichtseinheit'],
  r: ['wiederh.', 'reps', 'wiederholungen'], d: ['entfernung', 'distance', 'distance (meters)', 'entfernung (meter)'], s: ['sekunden', 'seconds'], note: ['notizen', 'notes'], wnote: ['workout-notizen', 'workout notes'], rpe: ['rpe'],
};
const n = (s) => { const x = parseFloat(String(s ?? '').replace(',', '.')); return Number.isFinite(x) ? x : 0; };
/** "1h 20min", "44min", "1h", "4800" -> milliseconds */
function duration(s) {
  const h = /(\d+)\s*h/.exec(s), m = /(\d+)\s*m/.exec(s), sec = /(\d+)\s*s/.exec(s);
  if (!h && !m && !sec) return n(s) * 1000;
  return ((h ? +h[1] * 3600 : 0) + (m ? +m[1] * 60 : 0) + (sec ? +sec[1] : 0)) * 1000;
}

/**
 * Reads a Strong export. resolve(name) returns a catalogue id or null.
 * Returns { workouts, customs, known: [[name, id]], unknown: [name] }.
 */
export function importStrong(text, resolve) {
  const rows = parseCSV(text), head = (rows.shift() || []).map((h) => h.trim().toLowerCase());
  const col = Object.fromEntries(Object.entries(COLS).map(([k, names]) => [k, head.findIndex((h) => names.includes(h))]));
  if (col.date < 0 || col.ex < 0 || col.order < 0) throw new Error('Die Datei sieht nicht nach einem Export aus Strong aus.');
  const get = (r, k) => (col[k] < 0 ? '' : (r[col[k]] ?? '').trim());
  const map = new Map(), customs = [], unknown = [], out = new Map();

  // the columns in use decide what kind of exercise an unknown one is
  const use = new Map();
  for (const r of rows) {
    const u = use.get(get(r, 'ex')) || { w: 0, r: 0, d: 0, s: 0 };
    if (!/^(ruhezeit|rest timer|rest|pause)$/i.test(get(r, 'order'))) for (const k of 'wrds') if (n(get(r, k)) > 0) u[k]++;
    use.set(get(r, 'ex'), u);
  }
  const idFor = (name) => {
    if (map.has(name)) return map.get(name);
    let id = resolve(name);
    if (!id) {
      const u = use.get(name), kind = u.r ? (u.w ? 'w' : 'r') : u.d ? (u.w ? 'dw' : 'd') : u.s ? (u.w ? 'tw' : 't') : 'w';
      const gear = /barbell|langhantel/i.test(name) ? 'lh' : /dumbbell|kurzhantel/i.test(name) ? 'kh' : /cable|kabel/i.test(name) ? 'ka' : /machine|maschine/i.test(name) ? 'ma' : 'so';
      id = uid('c-');
      customs.push({ id, name, gear, primary: [], secondary: [], kind });
      unknown.push(name);
    }
    map.set(name, id);
    return id;
  };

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
    if (/^(ruhezeit|rest timer|rest|pause)$/i.test(order)) { if (n(get(r, 's')) > 0) it.rest ??= n(get(r, 's')); continue; }
    if (/^(notiz|note)$/i.test(order)) { it.note = get(r, 'note'); continue; }
    const lb = /lb/i.test(get(r, 'unit')) ? 0.45359237 : 1;
    const s = { t: /^w/i.test(order) ? 'w' : /^d/i.test(order) ? 'd' : 'n', done: start };
    const set = { w: Math.round(n(get(r, 'w')) * lb * 100) / 100, r: n(get(r, 'r')), d: n(get(r, 'd')), s: n(get(r, 's')) };
    for (const k in set) if (set[k] > 0) s[k] = set[k];
    if (/^f/i.test(order)) { s.fail = true; s.rir = 0; }
    const rpe = n(get(r, 'rpe'));
    if (rpe > 0) s.rir = Math.max(0, 10 - rpe);
    if (get(r, 'note')) s.note = get(r, 'note');
    if (s.w || s.r || s.d || s.s) it.sets.push(s);
  }
  const workouts = [...out.values()].map((w) => ({ ...w, name: w.name.trim(), items: w.items.filter((it) => it.sets.length) })).filter((w) => w.items.length).sort((a, b) => b.start - a.start);
  return { workouts, customs, known: [...map].filter(([, id]) => !customs.some((c) => c.id === id)), unknown };
}

/** All sets as CSV for a spreadsheet. */
export function exportCSV(workouts, exOf, types) {
  const q = (x) => { const s = String(x ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const p = (x) => String(x).padStart(2, '0');
  const stamp = (t) => { const d = new Date(t); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`; };
  const lines = [['Datum', 'Workout', 'Dauer (min)', 'Übung', 'Supersatz', 'Satz', 'Satztyp', 'Gewicht (kg)', 'Wiederholungen', 'Wiederholungen rechts', 'Mini-Sätze', 'Teilwiederholungen', 'Versagen', 'RIR', 'Sekunden', 'Meter', 'Tempo', 'Notiz', 'Übungsnotiz', 'Workout-Notiz']];
  for (const w of [...workouts].reverse()) for (const it of w.items) it.sets.forEach((s, i) => {
    if (!s.done) return;
    lines.push([stamp(w.start), w.name, Math.round((w.end - w.start) / 60000), exOf(it.ex).name, it.ss || '', i + 1, types[s.t]?.name || '', s.w ?? '', s.r ?? '', s.r2 ?? '', (s.mini || []).join('+'), s.p ?? '', s.fail ? 'ja' : '', s.rir ?? '', s.s ?? '', s.d ?? '', s.tempo || '', s.note || '', it.note || '', w.note || '']);
  });
  return '﻿' + lines.map((l) => l.map(q).join(',')).join('\n');
}
