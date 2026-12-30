// Posts from the private repository: tips for the user and changes they can take over with one tap.
// Nothing happens on its own. Pure functions without DOM and storage, used by the app and by tools/coach.mjs.
//
// File   { app: 'kraftlog-coach', format: 1, posts: [post] }
// Post   { id, date: 'YYYY-MM-DD', title, text, changes?: [change] }    id starts with a digit, text has paragraphs
// Change { op: 'replace', from, to, template? }                         one exercise by another, without template everywhere
//        { op: 'add', template, ex, after?, n, range?, rest? }          new exercise in a template
//        { op: 'sets', template, ex, n, range?, rest? }                 number of work sets
//        { op: 'remove', template, ex }
//        { op: 'create', name, folder?, items: [{ ex, n, range?, rest? }] }
//        { op: 'note', ex, text }                                       pinned note of an exercise, empty text removes it
// template: id or name, range: [from, to] in reps, seconds or metres, rest: seconds

import { TYPES, FIELDS } from './calc.js';
import { clone } from './session.js';
import { num, plural } from './format.js';

const ID = /^[\w-]{1,60}$/, POST = /^\d[\w-]{0,59}$/, text = (max) => (x) => typeof x === 'string' && x.trim() !== '' && x.length <= max, opt = (ok) => (x) => x === undefined || ok(x);
const id = (x) => typeof x === 'string' && ID.test(x), int = (lo, hi) => (x) => Number.isInteger(x) && x >= lo && x <= hi, obj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
/** Only the listed fields, each has to pass its test. A misspelt field must not get lost silently. */
const shape = (f) => (x) => obj(x) && Object.keys(x).every((k) => k === 'op' || Object.hasOwn(f, k)) && Object.entries(f).every(([k, ok]) => ok(x[k]));
const range = opt((x) => Array.isArray(x) && x.length === 2 && x.every(int(1, 3600)) && x[0] <= x[1]), name = text(60), work = { ex: id, n: int(1, 12), range, rest: opt(int(0, 900)) };
const OPS = {
  replace: shape({ from: id, to: id, template: opt(name) }), add: shape({ template: name, after: opt(id), ...work }), sets: shape({ template: name, ...work }), remove: shape({ template: name, ex: id }),
  create: shape({ name, folder: opt(name), items: (x) => Array.isArray(x) && x.length > 0 && x.length <= 30 && x.every(shape(work)) }), note: shape({ ex: id, text: (x) => typeof x === 'string' && x.length <= 400 }),
};
const good = (c) => obj(c) && Object.hasOwn(OPS, c.op) && OPS[c.op](c), day = (x) => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x) && !Number.isNaN(Date.parse(x));

/** Posts of the file, newest first. broken: this version cannot carry out the changes. Throws when it is another file. */
export function readPosts(data) {
  if (data?.app !== 'kraftlog-coach' || !Array.isArray(data.posts)) throw new Error('Das ist keine Datei mit Tipps.');
  const seen = new Set();
  return data.posts.filter((p) => obj(p) && typeof p.id === 'string' && POST.test(p.id) && day(p.date) && text(120)(p.title) && text(6000)(p.text) && !seen.has(p.id) && seen.add(p.id))
    .map((p) => { const l = p.changes ?? []; return { id: p.id, date: p.date, title: p.title, text: p.text, changes: Array.isArray(l) ? l : [], broken: data.format > 1 || !Array.isArray(l) || !l.every(good) }; })
    .sort((a, b) => (a.date === b.date ? (a.id < b.id ? 1 : -1) : a.date < b.date ? 1 : -1));
}

const counts = (s) => s.t !== 'w' && !TYPES[s.t]?.drop, low = (x) => x.trim().toLowerCase();
/** Keeps supersets together that still have a partner. */
const tidy = (items) => { for (const it of items) if (it.ss && items.filter((x) => x.ss === it.ss).length < 2) delete it.ss; };

/**
 * What the changes of a post do to the current state, without touching it.
 * state: { workouts, templates, folders, prefs: Map, active }, exercise(id): null when unknown, goalOf(id): default range, uid(prefix)
 * rows: [{ ex?, title, sub, state, skip }]  sub always holds, state only fits the moment, skip: why nothing happens
 * ops:  [[store, id, record or null]], items: { key of the item in the running workout: exercise }
 */
export function plan(changes, { workouts, templates, folders, prefs, active }, { exercise, goalOf, uid }) {
  const now = { workouts: new Map(workouts.map((x) => [x.id, x])), templates: new Map(templates.map((x) => [x.id, x])), folders: new Map(folders.map((x) => [x.id, x])), prefs: new Map(prefs) }, ops = new Map(), items = {};
  const put = (store, key, rec) => { if (rec) now[store].set(key, rec); else now[store].delete(key); ops.set(`${store} ${key}`, [store, key, rec]); };
  const find = (ref) => now.templates.get(ref) || [...now.templates.values()].find((t) => low(t.name) === low(ref)), called = (x) => exercise(x)?.name || 'Gelöschte Übung', short = (x) => called(x).replace(/ \(.+\)$/, '');
  const has = (ex, f) => FIELDS[exercise(ex).kind].includes(f), unit = (ex) => (!exercise(ex) || has(ex, 'r') ? 'Wdh.' : has(ex, 's') ? 's' : 'm');
  const amount = (c) => `${plural(c.n, 'Satz', 'Sätze')}${c.range ? ` mit ${c.range[0] === c.range[1] ? num(c.range[0]) : `${num(c.range[0])}–${num(c.range[1])}`} ${unit(c.ex)}` : ''}${c.rest !== undefined ? `, ${num(c.rest)} s Pause` : ''}`;
  const target = (ex, r) => (has(ex, 'r') ? { lo: r[0], hi: r[1] } : has(ex, 's') ? { s: r[1] } : { d: r[1] });
  const item = (c) => { const r = c.range || (has(c.ex, 'r') ? goalOf(c.ex) : null); return { ex: c.ex, ...(c.rest !== undefined ? { rest: c.rest } : {}), sets: Array.from({ length: c.n }, () => ({ t: 'n', ...(r && target(c.ex, r)) })) }; };

  const RUN = {
    replace(c) {
      const row = { ex: c.to, title: called(c.to), sub: `Statt ${called(c.from)}${c.template ? ` in „${find(c.template)?.name || c.template}“` : ''}` }, a = exercise(c.from), t = c.template && find(c.template);
      if (!exercise(c.to)) return { ...row, skip: 'Die Übung gibt es hier nicht' };
      if (a && a.kind !== exercise(c.to).kind) return { ...row, skip: 'Die Übungen werden unterschiedlich gemessen' };
      if (c.template && !t) return { ...row, skip: 'Die Vorlage gibt es nicht mehr' };
      const uses = (x) => x.items.some((it) => it.ex === c.from || it.was === c.from), to = (id) => (id === c.from ? c.to : id);
      const swap = (x) => ({ ...x, items: x.items.map(({ was, ...it }) => { const ex = to(it.ex), plan = to(was); return { ...it, ex, ...(plan && plan !== ex ? { was: plan } : {}) }; }) });
      const w = t ? [] : [...now.workouts.values()].filter(uses), tpl = (t ? [t] : [...now.templates.values()]).filter(uses), live = t ? [] : (active?.items || []).filter((it) => (items[it.k] || it.ex) === c.from);
      if (!w.length && !tpl.length && !live.length) return { ...row, skip: 'Schon so' };
      for (const x of w) put('workouts', x.id, swap(x));
      for (const x of tpl) put('templates', x.id, swap(x));
      for (const it of live) items[it.k] = c.to;
      if (!t) {
        const p = now.prefs.get(c.from);
        if (p) { put('prefs', c.to, { ...p, ...now.prefs.get(c.to), id: c.to }); put('prefs', c.from, null); }
      }
      return { ...row, state: t ? '' : `ändert ${[w.length && plural(w.length, 'Training', 'Trainings'), tpl.length && plural(tpl.length, 'Vorlage', 'Vorlagen'), live.length && 'das laufende Training'].filter(Boolean).join(', ')}` };
    },
    add(c) {
      const t = find(c.template), row = { ex: c.ex, title: called(c.ex), sub: `Neu in „${t?.name || c.template}“: ${amount(c)}` };
      if (!exercise(c.ex)) return { ...row, skip: 'Die Übung gibt es hier nicht' };
      if (!t) return { ...row, skip: 'Die Vorlage gibt es nicht mehr' };
      if (t.items.some((it) => it.ex === c.ex)) return { ...row, skip: 'Schon drin' };
      const list = clone(t.items); let at = c.after ? list.findIndex((it) => it.ex === c.after) : -1;
      if (at >= 0) while (list[at].ss && list[at + 1]?.ss === list[at].ss) at++;
      const pos = at < 0 ? list.length : at + 1; list.splice(pos, 0, item(c));
      put('templates', t.id, { ...t, items: list });
      return { ...row, state: pos ? `nach ${short(list[pos - 1].ex)}` : '' };
    },
    sets(c) {
      const t = find(c.template), row = { ex: c.ex, title: called(c.ex), sub: `In „${t?.name || c.template}“: ${amount(c)}` }, i = t ? t.items.findIndex((it) => it.ex === c.ex) : -1;
      if (!t) return { ...row, skip: 'Die Vorlage gibt es nicht mehr' };
      if (i < 0) return { ...row, skip: 'Die Übung ist nicht mehr in der Vorlage' };
      if (!exercise(c.ex)) return { ...row, skip: 'Die Übung gibt es hier nicht' };
      const list = clone(t.items), it = list[i], was = it.sets.filter(counts).length;
      if (!was) return { ...row, skip: 'Hier gibt es keine normalen Sätze' };
      for (let n = was; n > c.n; n--) it.sets.splice(it.sets.findLastIndex(counts), 1);
      for (let n = was; n < c.n; n++) { const last = it.sets.findLastIndex(counts); it.sets.splice(last + 1, 0, clone(it.sets[last])); }
      if (c.range) for (const s of it.sets) if (counts(s)) Object.assign(s, target(c.ex, c.range));
      if (c.rest !== undefined) it.rest = c.rest;
      if (JSON.stringify(list) === JSON.stringify(t.items)) return { ...row, skip: 'Schon so' };
      put('templates', t.id, { ...t, items: list });
      return { ...row, state: was === c.n ? '' : `bisher ${num(was)}` };
    },
    remove(c) {
      const t = find(c.template), row = { ex: c.ex, title: called(c.ex), sub: `Raus aus „${t?.name || c.template}“` };
      if (!t) return { ...row, skip: 'Die Vorlage gibt es nicht mehr' };
      if (!t.items.some((it) => it.ex === c.ex)) return { ...row, skip: 'Schon so' };
      const list = clone(t.items).filter((it) => it.ex !== c.ex); tidy(list); put('templates', t.id, { ...t, items: list });
      return row;
    },
    create(c) {
      const row = { title: c.name, sub: `Neue Vorlage: ${c.items.map((x) => `${num(x.n)} × ${short(x.ex)}`).join(', ')}` };
      if (c.items.some((x) => !exercise(x.ex))) return { ...row, skip: 'Eine Übung daraus gibt es hier nicht' };
      if (find(c.name)) return { ...row, skip: 'Eine Vorlage mit diesem Namen gibt es schon' };
      let f = c.folder && [...now.folders.values()].find((x) => low(x.name) === low(c.folder));
      if (c.folder && !f) { f = { id: uid('f-'), name: c.folder, order: Math.min(1, ...[...now.folders.values()].map((x) => x.order ?? 0)) - 1 }; put('folders', f.id, f); }
      const t = { id: uid('t-'), name: c.name, order: Math.max(0, ...[...now.templates.values()].map((x) => x.order ?? 0)) + 1, ...(f ? { folder: f.id } : {}), items: c.items.map(item) };
      put('templates', t.id, t);
      return row;
    },
    note(c) {
      const row = { ex: c.ex, title: called(c.ex), sub: c.text ? `Notiz: ${c.text}` : 'Notiz löschen' }, was = now.prefs.get(c.ex)?.note || '';
      if (!exercise(c.ex)) return { ...row, skip: 'Die Übung gibt es hier nicht' };
      if (was === c.text) return { ...row, skip: 'Schon so' };
      const p = { ...now.prefs.get(c.ex), id: c.ex, note: c.text }; if (!c.text) delete p.note; put('prefs', c.ex, p);
      return { ...row, state: was ? `ersetzt „${was}“` : '' };
    },
  };
  const rows = changes.map((c) => ({ state: '', skip: '', ...RUN[c.op](c) }));
  return { rows, ops: [...ops.values()], items };
}
