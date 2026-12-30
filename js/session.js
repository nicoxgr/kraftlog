// Structure of a workout or template: sets, supersets, hints from last time, what follows a finished set.
// Pure functions, tested in tools/check.mjs.
//
// Workout  { id, name, start, end, note, tpl?, items: [item] }
// item     { k, ex, note?, ss?, rest?, sides?, goal?: [lo, hi], sets: [set],
//            pos?: place in the plan (1, 2, …), was?: planned exercise when another one replaced it for this workout }
// set      { t, w, r, r2?, mini?: [reps], p?, s, d, fail?, rir?, tempo?, note?, done: timestamp,
//            targets: gw (weight), lo, hi (reps), gs (seconds), gd (metres), gr (RIR), auto: gw was calculated }
// Template { id, name, folder, order, note?, items: [{ ex, ss?, rest?, note?, sides?, sets: [{ t, w?, lo?, hi?, s?, d?, rir?, tempo? }] }] }

import { uid } from './format.js';
import { TYPES, FIELDS, MAIN, isWork, filled, roundTo } from './calc.js';

const cls = (s) => (s.t === 'w' ? 'w' : TYPES[s.t]?.drop ? 'd' : 'n');
const clean = (o) => { for (const k in o) if (o[k] === undefined || o[k] === null || o[k] === '' || o[k] === false) delete o[k]; return o; };
export const clone = (x) => JSON.parse(JSON.stringify(x));
export const newItem = (ex, sets = [], extra = {}) => clean({ k: uid(), ex, ...extra, sets });

/** Fields of a set in this item. Sides logged separately add a second rep column. */
export const fieldsOf = (it, kind) => (it.sides && FIELDS[kind].includes('r') ? [...FIELDS[kind], 'r2'] : FIELDS[kind]);

// ---------- Start ----------
export const emptyWorkout = (name = 'Training', now = Date.now()) => ({ id: uid('w-'), name, start: now, items: [] });

export function fromTemplate(t, now = Date.now()) {
  return clean({ id: uid('w-'), name: t.name, start: now, tpl: t.id, note: '', items: t.items.map((it, i) => newItem(it.ex, it.sets.map((s) => clean({ t: s.t || 'n', gw: s.w, lo: s.lo, hi: s.hi, gs: s.s, gd: s.d, gr: s.rir, tempo: s.tempo })), { ss: it.ss, rest: it.rest, note: it.note, sides: it.sides, pos: i + 1 })) });
}
/** The same workout again: same exercises, set types and targets, values come back as hints. With a template that one stays the plan. */
export function fromWorkout(w, now = Date.now()) {
  const kept = w.tpl && w.items.some((it) => it.pos);
  return clean({ id: uid('w-'), name: w.name, start: now, tpl: w.tpl, items: w.items.map((it, i) => newItem(it.ex, it.sets.map((s) => clean({ t: s.t, lo: s.lo, hi: s.hi, gr: s.gr, tempo: s.tempo })), { ss: it.ss, rest: it.rest, sides: it.sides, pos: kept ? it.pos : i + 1, was: kept ? it.was : undefined })) });
}
/**
 * Template from a finished workout. goalOf(ex) returns the default rep range, used where the workout has no targets.
 * Planned weights and times come from the old template, a finished workout no longer has them.
 */
export function toTemplate(w, goalOf, kindOf, old) {
  const left = clone(old?.items || []), take = (list, ok) => { const i = list.findIndex(ok); return i < 0 ? undefined : list.splice(i, 1)[0]; };
  return clean({ id: old?.id, order: old?.order, folder: old?.folder, name: old?.name || w.name, note: old?.note, items: w.items.map((it) => {
    const was = take(left, (x) => x.ex === it.ex), kind = kindOf(it.ex), has = (f) => FIELDS[kind].includes(f);
    return clean({ ex: it.ex, ss: it.ss, rest: it.rest, sides: it.sides, note: was?.note, sets: it.sets.map((s) => {
      const o = was && take(was.sets, (x) => (x.t || 'n') === s.t), g = s.lo ? [s.lo, s.hi] : cls(s) === 'n' ? goalOf(it.ex, s.t) : null, plan = (a, b, c) => a ?? b ?? (was ? undefined : c);
      return clean({ t: s.t, w: s.auto ? undefined : s.gw ?? o?.w, lo: has('r') ? g?.[0] : undefined, hi: has('r') ? g?.[1] : undefined, s: has('s') ? plan(s.gs, o?.s, s.s) : undefined, d: has('d') ? plan(s.gd, o?.d, s.d) : undefined, rir: s.gr, tempo: s.tempo });
    }) });
  }) });
}
/** A template in the shape of a workout and back, so the same editor works for both. */
export const openTemplate = (t) => { const w = fromTemplate(t); return { ...w, id: t.id, note: t.note || '', folder: t.folder, order: t.order }; };
export const closeTemplate = (d) => clean({ id: d.id, name: d.name, folder: d.folder, order: d.order, note: d.note, items: d.items.map((it) => clean({ ex: it.ex, ss: it.ss, rest: it.rest, sides: it.sides, note: it.note, sets: it.sets.map((s) => clean({ t: s.t, w: s.gw, lo: s.lo, hi: s.hi, s: s.gs, d: s.gd, rir: s.gr, tempo: s.tempo })) })) });
/** True when the exercises, set counts or set types differ from the template. Swaps and the order count for one workout only. */
export function differs(w, t) {
  const sig = (items) => items.map((it) => `${it.ex}|${it.ss || ''}|${it.sets.map((s) => s.t || 'n').join('')}`).join(';');
  return sig(planned(w).items) !== sig(t.items);
}

// ---------- Plan and reality ----------
/** Sorts by the first finished set. Supersets stay together, places in the plan are only kept when something was different.
 *  tidied: time of "tick off the rest". Nobody knows when those exercises were done, so they stay behind the one before them. */
export function byTime(w, tidied) {
  let prev = 0;
  const first = (it) => { const t = Math.min(...it.sets.map((s) => s.done || Infinity)); return (prev = t === tidied ? prev : t); }, order = (a, b) => (a.at === b.at ? 0 : a.at - b.at), blocks = [];
  for (let i = 0; i < w.items.length;) {
    const [, b] = groupAt(w.items, i), l = w.items.slice(i, b + 1).map((it) => ({ it, at: first(it) })).sort(order);
    blocks.push({ l, at: l[0].at }); i = b + 1;
  }
  w.items = tidyGroups(blocks.sort(order).flatMap((x) => x.l.map((y) => y.it)));
  if (!reordered(w) && !w.items.some((it) => it.was)) for (const it of w.items) delete it.pos;
  return w;
}
/** True when the exercises were done in another order than planned. */
export const reordered = (w) => { const l = w.items.flatMap((it) => it.pos || []); return l.some((p, i) => i && p < l[i - 1]); };
/** The workout as the plan had it: planned exercises in the planned order. Added exercises stay behind the one before them. */
export function planned(w) {
  const rows = []; let at = 0;
  for (const { was, ...it } of clone(w.items)) {
    at = it.pos || at;
    // swapped halfway: both parts are one exercise in the plan
    const ex = was || it.ex, half = it.pos && rows.find((r) => r.it.pos === it.pos && r.it.ex === ex);
    if (half) half.it.sets.push(...it.sets); else rows.push({ at, it: { ...it, ex } });
  }
  return { ...w, items: tidyGroups(rows.sort((a, b) => a.at - b.at).map((r) => r.it)) };
}

// ---------- Hints ----------
/** Previous session of an exercise split over the blocks of the current workout (the same exercise may appear twice). */
export function prevFor(items, i, last) {
  if (!last) return [];
  const nth = items.slice(0, i).filter((x) => x.ex === items[i].ex).length;
  return last.items ? (last.items[nth] || (nth ? { sets: [] } : last.items[0])).sets : last.sets;
}

/**
 * Grey values for the empty cells: { prev, w, r, r2, s, d }. Reps and time come from last time, the weight
 * follows what was entered further up as long as last time those sets had the same weight.
 */
export function hints(sets, prevSets) {
  const pool = { w: [], d: [], n: [] }, seen = { w: 0, d: 0, n: 0 };
  for (const s of prevSets || []) pool[cls(s)].push(s);
  const prev = sets.map((s) => pool[cls(s)][seen[cls(s)]++] || null);
  const lastOf = {};
  return sets.map((s, j) => {
    const c = cls(s), p = prev[j], above = lastOf[c], o = { prev: p };
    if (s.gw !== undefined) o.w = s.gw;
    else if (c !== 'w' && above && above.s.w !== undefined && (!p || !above.p || p.w === above.p.w)) o.w = above.s.w;
    else o.w = p?.w ?? (c === 'w' ? undefined : above?.o.w);
    o.r = p?.r; o.r2 = p?.r2 ?? p?.r;
    if (!p && above && c === 'n') { o.r = above.s.r ?? above.o.r; o.r2 = above.s.r2 ?? o.r; }
    // a fixed number is a plan of its own, for example in a calculated warm-up
    if (s.lo && s.lo === s.hi && (c === 'w' || o.r === undefined)) o.r = o.r2 = s.lo;
    o.s = s.gs ?? p?.s ?? above?.o.s; o.d = s.gd ?? p?.d ?? above?.o.d;
    for (const k of ['w', 'r', 'r2', 's', 'd']) if (o[k] === undefined) delete o[k];
    if (c !== 'w') lastOf[c] = { s, p, o };
    return o;
  });
}
/** Fills empty fields from the hint. Returns false when the main value is still missing. */
export function fill(set, hint, fields, kind) {
  for (const f of fields) if (set[f] === undefined && hint[f] !== undefined) set[f] = hint[f];
  return filled(set, kind);
}

// ---------- Supersets ----------
/** Index range [from, to] of the superset an item belongs to. */
export function groupAt(items, i) {
  const ss = items[i].ss;
  if (!ss) return [i, i];
  let a = i, b = i;
  while (items[a - 1]?.ss === ss) a--;
  while (items[b + 1]?.ss === ss) b++;
  return [a, b];
}
export const inGroup = (items, i) => { const [a, b] = groupAt(items, i); return b > a; };
/** Removes markers of groups with a single member and numbers the groups from 1. */
export function tidyGroups(items) {
  let n = 0, i = 0;
  while (i < items.length) {
    const [a, b] = groupAt(items, i);
    if (b > a) { n++; for (let k = a; k <= b; k++) items[k].ss = -n; } else delete items[i].ss;
    i = b + 1;
  }
  for (const it of items) if (it.ss) it.ss = -it.ss;
  return items;
}
/** Joins items[i] with the one before or after it. */
export function link(items, i, j) {
  const [a, b] = [Math.min(i, j), Math.max(i, j)], id = 1000 + a;
  const [from] = groupAt(items, a), [, to] = groupAt(items, b);
  for (let k = from; k <= to; k++) items[k].ss = id;
  return tidyGroups(items);
}
export function unlink(items, i) {
  const [, b] = groupAt(items, i);
  // the ones behind it stay together
  for (let k = i + 1; k <= b; k++) items[k].ss = 2000;
  delete items[i].ss;
  return tidyGroups(items);
}

// ---------- After a set ----------
/** Round of a set in its item: drops belong to the set above, warm-ups come before round 0. */
const roundOf = (sets, j) => sets.slice(0, j + 1).filter((s) => cls(s) === 'n').length - 1;
/** Open sets of an item. Warm-ups are over once a work set is done. */
const todo = (it) => { const cold = !it.sets.some((s) => s.done && cls(s) !== 'w'); return it.sets.flatMap((s, x) => (s.done || (cls(s) === 'w' && !cold) ? [] : [x])); };

/**
 * What follows after items[i].sets[j] was ticked off: { rest: bool, next: [i, j] | null }.
 * No break before a drop and between the exercises of a superset round.
 */
export function follow(items, i, j) {
  const it = items[i], after = it.sets[j + 1];
  if (after && !after.done && cls(after) === 'd') return { rest: false, next: [i, j + 1] };
  const [a, b] = groupAt(items, i), warm = cls(it.sets[j]) === 'w', open = [];
  for (let k = a; k <= b; k++) for (const x of todo(items[k])) open.push([k, x, roundOf(items[k].sets, x)]);
  const same = !warm && open.find(([k, , r]) => k > i && r <= roundOf(it.sets, j));
  if (same) return { rest: false, next: same.slice(0, 2) };
  // the round is over: the lowest open round from the top, warm-ups stay with their exercise
  const own = (o) => (warm && o[0] === i && o[2] < 0 ? 0 : 1);
  open.sort((x, y) => x[2] - y[2] || own(x) - own(y) || x[0] - y[0] || x[1] - y[1]);
  if (open.length) return { rest: true, next: open[0].slice(0, 2) };
  for (let n = 1; n <= items.length; n++) { const k = (b + n) % items.length, q = todo(items[k])[0]; if (q !== undefined) return { rest: true, next: [k, q] }; }
  return { rest: false, next: null };
}

// ---------- Sets ----------
/** Next set for the "+ Satz" button: like the last regular one, without values. */
export function nextSet(it) {
  const l = [...it.sets].reverse().find((s) => cls(s) === 'n');
  return clean({ t: l && !['top', 'am'].includes(l.t) ? l.t : 'n', lo: l?.lo, hi: l?.hi, gr: l?.gr, tempo: l?.tempo, gs: l?.gs, gd: l?.gd });
}
/** Weight p percent lighter. On assisted exercises that means more counterweight. */
const lighter = (w, p, step, assist) => Math.max(0, roundTo(w * (1 + (assist ? p : -p) / 100), step));
const dropTo = (w, p, step, assist) => (assist ? Math.max(lighter(w, p, step, true), roundTo(w + step, 0.01)) : Math.min(lighter(w, p, step), Math.max(0, roundTo(w - step, 0.01))));
/** Drops below set j. percent: less per drop. */
export function addDrops(it, j, count, percent, weight, step, assist) {
  let w = weight;
  const rows = [];
  for (let k = 0; k < count; k++) {
    if (w > 0) w = dropTo(w, percent, step, assist);
    rows.push(clean({ t: 'd', gw: w > 0 ? w : undefined, auto: true }));
  }
  it.sets.splice(j + 1, 0, ...rows);
  return rows.length;
}
/** Weights planned from set j on: drops and back-off sets follow the weight that was really used. auto marks them as calculated. */
export function retarget(it, j, percent, step, assist) {
  const s = it.sets[j];
  if (!(s?.w > 0) || !step) return;
  let w = s.w;
  for (let k = j + 1; it.sets[k] && cls(it.sets[k]) === 'd'; k++) {
    const d = it.sets[k];
    if (d.w === undefined && (d.gw === undefined || d.auto)) { d.gw = dropTo(w, percent, step, assist); d.auto = true; }
    w = d.w ?? d.gw;
  }
  if (s.t === 'top') for (const b of it.sets.slice(j + 1)) if (b.t === 'bo' && b.w === undefined && (b.gw === undefined || b.auto)) { b.gw = lighter(s.w, 12, step, assist); b.auto = true; }
}
/** Last set index including its drops, starting from set j. */
export function endOfChain(sets, j) { while (sets[j + 1] && cls(sets[j + 1]) === 'd') j++; return j; }

// ---------- Finish ----------
export const openSets = (w) => w.items.reduce((a, it) => a + it.sets.filter((s) => !s.done).length, 0);
export const doneSets = (w) => w.items.reduce((a, it) => a + it.sets.filter((s) => s.done).length, 0);
/** Removes open sets, empty exercises and helper fields. */
export function finished(w, now = Date.now()) {
  const out = clone(w);
  for (const k of ['rest', 'watch', 'pausedAt']) delete out[k];
  out.items = out.items.map(({ told, ...it }) => ({ ...it, sets: it.sets.filter((s) => s.done).map((s) => { for (const k of ['gw', 'gs', 'gd', 'auto']) delete s[k]; return s; }) })).filter((it) => it.sets.length);
  tidyGroups(out.items);
  out.end = Math.max(now, out.start + 60000);
  return out;
}
export const progress = (w) => { const all = w.items.flatMap((it) => it.sets); return { done: all.filter((s) => s.done).length, all: all.length }; };
export { cls, clean, isWork, MAIN };
