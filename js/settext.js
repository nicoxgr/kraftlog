// How sets, targets and records read as text. No DOM.

import { num, clock, dist, date } from './format.js';
import { TYPES, bests, RECORDS, e1rm, sideReps } from './calc.js';

export const repText = (s) => {
  const main = s.r2 !== undefined && s.r2 !== null ? `${num(s.r ?? 0, 0)}/${num(s.r2, 0)}` : num(s.r ?? 0, 0);
  return [main, ...(s.mini || [])].join('+') + (s.p ? ` + ${s.p} TW` : '');
};
export const effortText = (rir, mode = 'rir') => (rir === undefined || rir === null || mode === 'off' ? '' : mode === 'rpe' ? `RPE ${num(10 - rir, 1)}` : `RIR ${num(rir, 1)}`);

/** "80 kg × 8". unit: false leaves out the unit (previous column). */
export function setText(s, kind, unit = true) {
  const u = unit ? ' kg' : '';
  switch (kind) {
    case 'w': return s.w ? `${num(s.w)}${u} × ${repText(s)}` : `${repText(s)} Wdh.`;
    case 'b': return s.w ? `+${num(s.w)}${u} × ${repText(s)}` : `${repText(s)} Wdh.`;
    case 'a': return s.w ? `−${num(s.w)}${u} × ${repText(s)}` : `${repText(s)} Wdh.`;
    case 'r': return `${repText(s)} Wdh.`;
    case 't': return clock(s.s || 0);
    case 'tw': return `${s.w ? `${num(s.w)}${u} × ` : ''}${clock(s.s || 0)}`;
    case 'd': return [s.d ? dist(s.d) : '', s.s ? clock(s.s) : ''].filter(Boolean).join(' in ');
    case 'dw': return `${s.w ? `${num(s.w)}${u} × ` : ''}${dist(s.d || 0)}`;
    default: return '';
  }
}
/** Everything beyond the numbers: effort, failure, tempo, note. */
export const setExtras = (s, mode) => [s.fail ? 'bis Versagen' : effortText(s.rir, mode), s.tempo ? `Tempo ${s.tempo}` : '', s.note || ''].filter(Boolean);

/** Range with unit for a kind: "8–12 Wdh.", "30–60 s", "10–20 min" */
export function goalText([lo, hi], kind, unit = true) {
  const r = lo === hi ? num(lo, 0) : `${num(lo, 0)}–${num(hi, 0)}`;
  return unit ? `${r} ${{ t: 's', tw: 's', d: 'min', dw: 'm' }[kind] || 'Wdh.'}` : r;
}

/** Best set of a session for a one line summary. */
export function topSet(sets, kind) {
  const b = bests(sets, kind);
  return (b.e1rm || b.weight || b.assist || b.reps || b.time || b.distance || b.volume)?.set || sets.find((s) => s.done) || null;
}

/** Value of a record as text. */
export function recordText(key, value) {
  switch (key) {
    case 'e1rm': case 'weight': return `${num(value, 1)} kg`;
    case 'volume': return `${num(value, 0)} kg`;
    case 'reps': return `${num(value, 0)} Wdh.`;
    case 'assist': return `−${num(1000 - value)} kg`;
    case 'time': return clock(value);
    case 'distance': return dist(value);
    case 'pace': return `${num(value * 3.6, 1)} km/h`;
    default: return num(value);
  }
}
/** Short sentence for a badge: what was achieved with this set. */
export function badgeText(key, s, kind) {
  if (key === 'e1rm') return `${RECORDS.e1rm}: ${num(e1rm(s.w, sideReps(s)), 1)} kg`;
  if (key === 'rep') return `Meiste Wdh. mit ${num(s.w)} kg: ${num(sideReps(s), 1)}`;
  const v = bests([{ ...s, done: 1 }], kind)[key]?.value;
  return `${RECORDS[key]}${v ? `: ${recordText(key, v)}` : ''}`;
}

/** Workout as plain text for the share menu. */
export function workoutText(w, exOf) {
  const out = [w.name, date(w.start, 'long'), ''];
  for (const it of w.items) {
    const e = exOf(it.ex); let n = 0;
    out.push(`${it.ss ? `[Supersatz ${String.fromCharCode(64 + it.ss)}] ` : ''}${e.name}`);
    for (const s of it.sets) { const t = TYPES[s.t]; out.push(`${s.t === 'n' || !t.tag ? `Satz ${++n}` : t.name}: ${[setText(s, e.kind), ...setExtras(s)].join(', ')}`); }
    if (it.note) out.push(`Notiz: ${it.note}`);
    out.push('');
  }
  if (w.note) out.push(w.note);
  return out.join('\n').trim();
}
