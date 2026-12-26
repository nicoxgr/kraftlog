// App state: in memory, mirrored to IndexedDB. The running workout is also written to localStorage
// on every change, so nothing gets lost when iOS closes the app.

import { EXERCISES, BY_ID } from '../data/exercises.js';
import { loadAll, write } from './db.js';
import { uid, fold, DAY } from './format.js';
import { Records, isWork, JUMP } from './calc.js';
import { checkBackup } from './backup.js';

const DEFAULTS = {
  theme: 'auto', effort: 'rir', hints: true, sound: true, awake: true, autoRest: true, warmRest: 60, dropPercent: 20, goalPerWeek: 4,
  plates: [25, 20, 15, 10, 5, 2.5, 1.25], bars: { lh: 20, sz: 10, sm: 20 }, lastBackup: 0, pinned: [],
  coach: {}, // posts by id: 1 taken over, 2 read, 0 declined
};
const ACTIVE = 'kraftlog-active', LAST = 'kraftlog-last';

export const S = { workouts: [], templates: [], folders: [], customs: new Map(), prefs: new Map(), measures: [], settings: { ...DEFAULTS }, active: null, ready: false };
const bus = new EventTarget();
/** type: 'data' (stored records changed), 'active' (running workout started or ended), 'sync' (changed from outside the page), 'settings', 'error' */
export const on = (type, fn) => { bus.addEventListener(type, fn); return () => bus.removeEventListener(type, fn); };
export const emit = (type, detail) => bus.dispatchEvent(new CustomEvent(type, { detail }));

const save = (...ops) => write(ops).then(() => true, (e) => { console.error(e); emit('error', e); return false; });
const local = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };

export async function init() {
  const d = await loadAll();
  S.workouts = d.workouts.sort((a, b) => b.start - a.start);
  S.templates = d.templates.sort((a, b) => a.order - b.order);
  S.folders = d.folders.sort((a, b) => a.order - b.order);
  S.customs = new Map(d.customs.map((e) => [e.id, e]));
  S.prefs = new Map(d.prefs.map((p) => [p.id, p]));
  S.measures = d.measures.sort((a, b) => a.date - b.date);
  Object.assign(S.settings, d.kv.find((r) => r.id === 'settings')?.value);
  S.active = local(ACTIVE);
  const last = local(LAST);
  if (last?.items) saveWorkout(last); // the app was closed before the database had it
  S.ready = true;
  if (S.workouts.length || S.active) persist();
}
/** A second window shows the same running workout. */
globalThis.window?.addEventListener('storage', (e) => {
  if (e.key !== ACTIVE) return;
  const was = S.active; S.active = local(ACTIVE);
  if (!was !== !S.active) emit('active');
  if (S.active) emit('sync'); else setTimeout(() => init().then(() => { emit('data'); emit('sync'); }), 500);
});
/** Asks the browser not to evict the data. */
export const persist = () => navigator.storage?.persist?.().catch(() => {});

// ---------- Exercises ----------
const GONE = (id) => ({ id, group: null, name: 'Gelöschte Übung', en: '', names: [], gear: 'so', primary: [], secondary: [], kind: 'w', uni: false, tag: null, step: 2.5, custom: true });
const expand = (c) => ({ group: null, en: '', names: [], secondary: [], uni: false, tag: null, step: 2.5, ...c, custom: true });
export const exercise = (id) => BY_ID[id] || (S.customs.has(id) ? expand(S.customs.get(id)) : GONE(id));
export const allExercises = () => [...EXERCISES, ...[...S.customs.values()].map(expand)].filter((e) => !e.gone);
export function saveCustom(c) { c.id ||= uid('c-'); S.customs.set(c.id, c); save(['customs', 'put', c]); emit('data'); return c; }
export const customUsed = (id) => [S.active, ...S.templates].some((x) => x?.items.some((it) => it.ex === id)) || historyOf(id).length > 0;
/** Keeps the record when it is still used somewhere, only hides it from the lists. */
export function removeCustom(id) {
  if (customUsed(id)) { saveCustom({ ...S.customs.get(id), gone: true }); return; }
  S.customs.delete(id); save(['customs', 'delete', id]); emit('data');
}
export const pref = (id) => S.prefs.get(id) || {};
export function setPref(id, patch) {
  const p = { ...pref(id), ...patch, id };
  for (const k in p) if (p[k] === null || p[k] === undefined) delete p[k];
  S.prefs.set(id, p); save(['prefs', 'put', p]); emit('data', { keep: true });
}
export const jumpOf = (e) => pref(e.id).jump ?? JUMP[e.gear] ?? 2.5;
export const barOf = (e) => pref(e.id).bar ?? S.settings.bars[e.gear] ?? 0;

// ---------- Settings ----------
export function setSetting(patch) { Object.assign(S.settings, patch); save(['kv', 'put', { id: 'settings', value: S.settings }]); emit('settings'); }

// ---------- Log ----------
let index = null;
on('data', (e) => { if (!e.detail?.keep) index = null; });
/** Per exercise: sessions in chronological order, records so far. badges: set -> [record types]. */
function logIndex() {
  if (index) return index;
  const byEx = new Map(), badges = new Map();
  for (let i = S.workouts.length - 1; i >= 0; i--) {
    const w = S.workouts[i];
    // an exercise can appear twice in one workout, that still is one session
    const grouped = new Map();
    for (const it of w.items) { if (!grouped.has(it.ex)) grouped.set(it.ex, []); grouped.get(it.ex).push(it); }
    for (const [ex, items] of grouped) {
      const sets = items.flatMap((it) => it.sets);
      if (!sets.some((s) => s.done)) continue;
      let r = byEx.get(ex);
      if (!r) byEx.set(ex, r = { list: [], rec: new Records(exercise(ex).kind) });
      for (const [s, k] of r.rec.add(sets)) badges.set(s, k);
      r.list.push({ workout: w, items, sets });
    }
  }
  return (index = { byEx, badges });
}
/** Sessions of an exercise, newest first: { workout, items, sets } */
export const historyOf = (ex) => [...(logIndex().byEx.get(ex)?.list || [])].reverse();
export const recordsOf = (ex) => logIndex().byEx.get(ex)?.rec || new Records(exercise(ex).kind);
export const badgesOf = (set) => logIndex().badges.get(set) || [];
export const usedExercises = () => [...logIndex().byEx.entries()].map(([id, r]) => ({ id, count: r.list.length, last: r.list.at(-1).workout.start }));
/** Last session of an exercise, preferably with real work sets. skip: id of the workout being edited. */
export function lastSession(ex, skip, before = Infinity) {
  const l = logIndex().byEx.get(ex)?.list || [];
  for (let i = l.length - 1; i >= 0; i--) if (l[i].workout.id !== skip && l[i].workout.start < before && l[i].sets.some((s) => s.done && isWork(s))) return l[i];
  return null;
}
export const workoutById = (id) => S.workouts.find((w) => w.id === id);

/** A copy stays in localStorage until the database has confirmed the workout. */
export function saveWorkout(w) {
  S.workouts = [w, ...S.workouts.filter((x) => x.id !== w.id)].sort((a, b) => b.start - a.start);
  try { localStorage.setItem(LAST, JSON.stringify(w)); } catch { /* full, the database still gets it */ }
  save(['workouts', 'put', w]).then((ok) => { if (ok) forget(w.id); }); emit('data');
}
const forget = (id) => { if (!id || local(LAST)?.id === id) localStorage.removeItem(LAST); };
export function removeWorkout(id) { forget(id); S.workouts = S.workouts.filter((w) => w.id !== id); save(['workouts', 'delete', id]); emit('data'); }
/** Adds many workouts at once (import). Existing ones are skipped, known by id or start. Returns the number of new ones. */
export async function addWorkouts(list, customs = []) {
  const at = (w) => Math.floor(w.start / 1000), have = new Set(S.workouts.flatMap((w) => [w.id, at(w)])), fresh = list.filter((w) => !have.has(w.id) && !have.has(at(w)));
  for (const c of customs) S.customs.set(c.id, c);
  S.workouts = [...fresh, ...S.workouts].sort((a, b) => b.start - a.start);
  await write([...customs.map((c) => ['customs', 'put', c]), ...fresh.map((w) => ['workouts', 'put', w])]);
  persist(); emit('data');
  return fresh.length;
}

// ---------- Templates ----------
export const templateById = (id) => S.templates.find((t) => t.id === id);
export const folderById = (id) => S.folders.find((f) => f.id === id);
export function saveTemplate(t) {
  t.id ||= uid('t-'); t.order ??= (S.templates.at(-1)?.order ?? 0) + 1;
  S.templates = [...S.templates.filter((x) => x.id !== t.id), t].sort((a, b) => a.order - b.order);
  save(['templates', 'put', t]); emit('data', { keep: true });
  return t;
}
export function removeTemplate(id) { S.templates = S.templates.filter((t) => t.id !== id); save(['templates', 'delete', id]); emit('data', { keep: true }); }
export function saveFolder(f) {
  f.id ||= uid('f-'); f.order ??= (S.folders[0]?.order ?? 1) - 1; // new folders come first
  S.folders = [...S.folders.filter((x) => x.id !== f.id), f].sort((a, b) => a.order - b.order);
  save(['folders', 'put', f]); emit('data', { keep: true });
  return f;
}
export function removeFolder(id, withTemplates) {
  S.folders = S.folders.filter((f) => f.id !== id);
  const mine = S.templates.filter((t) => t.folder === id);
  if (withTemplates) S.templates = S.templates.filter((t) => t.folder !== id); else for (const t of mine) t.folder = null;
  save(['folders', 'delete', id], ...mine.map((t) => (withTemplates ? ['templates', 'delete', t.id] : ['templates', 'put', t]))); emit('data', { keep: true });
}
export function reorder(kind, ids) {
  ids.forEach((id, i) => { const x = S[kind].find((r) => r.id === id); if (x) x.order = i + 1; });
  S[kind].sort((a, b) => a.order - b.order);
  save(...S[kind].map((x) => [kind, 'put', x])); emit('data', { keep: true });
}
const plain = (name) => name.trim().toLowerCase();
/** The template a workout belongs to. Imported history and workouts of a deleted template are matched by name. */
export const templateOf = (w) => (w.tpl && templateById(w.tpl)) || S.templates.find((t) => plain(t.name) === plain(w.name || ''));
/** Last time a template was trained, 0 if never. */
export const lastRun = (id) => S.workouts.find((w) => templateOf(w)?.id === id)?.start || 0;
/**
 * The template that comes next, out of the folder trained last: the following one if it is still new, otherwise the one that has waited longest.
 * Templates not used for six weeks count as retired. Without any history simply the first.
 */
export function nextTemplate() {
  const last = S.workouts.find(templateOf);
  if (!last) return S.templates.length > 1 ? S.templates[0] : null;
  const t = templateOf(last), row = S.templates.filter((x) => (x.folder || null) === (t.folder || null)), after = row[(row.indexOf(t) + 1) % row.length];
  if (row.length < 2) return null;
  if (!lastRun(after.id)) return after;
  const due = row.filter((x) => x !== t).map((x) => [lastRun(x.id), x]).filter(([at]) => at > last.start - 42 * DAY).sort((a, b) => a[0] - b[0]);
  return due[0]?.[1] || after;
}

// ---------- Several records at once ----------
const ORDER = { workouts: (a, b) => b.start - a.start, templates: (a, b) => a.order - b.order, folders: (a, b) => a.order - b.order };
/**
 * ops: [[store, id, record or null]], items: { key of an item in the running workout: exercise }. All or nothing.
 * Resolves with the same kind of input that takes it back.
 */
export async function commit({ ops, items = {} }) {
  await write(ops.map(([s, id, r]) => (r ? [s, 'put', r] : [s, 'delete', id])));
  const back = ops.map(([s, id]) => [s, id, (S[s] instanceof Map ? S[s].get(id) : S[s].find((x) => x.id === id)) || null]), was = {};
  for (const s of new Set(ops.map((o) => o[0]))) {
    const mine = new Map(ops.filter((o) => o[0] === s).map(([, id, r]) => [id, r])), fresh = [...mine.values()].filter(Boolean);
    if (S[s] instanceof Map) { const m = new Map(S[s]); for (const [id, r] of mine) if (r) m.set(id, r); else m.delete(id); S[s] = m; } else S[s] = [...S[s].filter((x) => !mine.has(x.id)), ...fresh].sort(ORDER[s]);
  }
  for (const it of S.active?.items || []) if (Object.hasOwn(items, it.k)) { was[it.k] = it.ex; it.ex = items[it.k]; }
  if (Object.keys(was).length) saveActive();
  emit('data');
  return { ops: back, items: was };
}

// ---------- Measurements ----------
export function saveMeasure(m) { m.id ||= uid('m-'); S.measures = [...S.measures.filter((x) => x.id !== m.id), m].sort((a, b) => a.date - b.date); save(['measures', 'put', m]); emit('data', { keep: true }); }
export function removeMeasure(id) { S.measures = S.measures.filter((m) => m.id !== id); save(['measures', 'delete', id]); emit('data', { keep: true }); }
export const measuresOf = (type) => S.measures.filter((m) => m.type === type);

// ---------- Running workout ----------
export function setActive(w) {
  const was = !!S.active;
  S.active = w; saveActive();
  if (was !== !!w) emit('active');
}
export function saveActive() {
  try { if (S.active) localStorage.setItem(ACTIVE, JSON.stringify(S.active)); else localStorage.removeItem(ACTIVE); } catch (e) { emit('error', e); }
}

// ---------- Backup ----------
export function backup() {
  return { app: 'kraftlog', format: 1, created: Date.now(), workouts: S.workouts, templates: S.templates, folders: S.folders, customs: [...S.customs.values()], prefs: [...S.prefs.values()], measures: S.measures, settings: S.settings };
}
/** Throws with a message for the user when the file is not usable. */
export const readBackup = (data) => checkBackup(data, DEFAULTS);
export async function restore(data) {
  const d = readBackup(data), ops = [];
  for (const s of ['workouts', 'templates', 'folders', 'customs', 'prefs', 'measures']) { ops.push([s, 'clear']); for (const r of d[s]) ops.push([s, 'put', r]); }
  ops.push(['kv', 'put', { id: 'settings', value: { ...DEFAULTS, ...d.settings } }]);
  await write(ops);
  const keep = S.active; forget(); keepDraft(null);
  Object.assign(S.settings, DEFAULTS);
  await init();
  S.active = keep; saveActive();
  emit('data'); emit('settings');
}
// ---------- Unsaved edit ----------
/** Last template or workout with unsaved changes { key: page, doc }, so it survives when iOS closes the app. */
export const readDraft = () => { try { return JSON.parse(localStorage.getItem('kraftlog-draft')); } catch { return null; } };
export const keepDraft = (d) => { try { if (d) localStorage.setItem('kraftlog-draft', JSON.stringify(d)); else localStorage.removeItem('kraftlog-draft'); } catch { /* storage blocked */ } };

export async function wipe() {
  await write(['workouts', 'templates', 'folders', 'customs', 'prefs', 'measures', 'kv'].map((s) => [s, 'clear']));
  Object.assign(S, { workouts: [], templates: [], folders: [], customs: new Map(), prefs: new Map(), measures: [], settings: { ...DEFAULTS } });
  forget(); keepDraft(null); setActive(null); emit('data'); emit('settings');
}

/** Finds a catalogue exercise by German, English or alias name. */
let names = null;
export function byName(name) {
  names ||= new Map(EXERCISES.flatMap((e) => [e.name, ...e.names].map((n) => [fold(n), e.id])));
  const key = fold(name).trim();
  return names.get(key) || [...S.customs.values()].find((c) => fold(c.name) === key)?.id || null;
}
