// Fast checks without a browser: syntax, data, animations, texts, service worker and the training maths.
// Usage: node tools/check.mjs [--part]     --part: missing animations and previews are only counted, not an error
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createServer, request } from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { ROOT } from './serve.mjs';

const part = process.argv.includes('--part');
let bad = 0, open = 0, n = 0;
const fail = (what) => { bad++; console.log(`  ✗ ${what}`); };
const must = (cond, what) => { n++; if (!cond) fail(what); return !!cond; };
const todo = (cond, what) => { if (part && !cond) { open++; return false; } return must(cond, what); };
const test = (name, fn) => { n++; try { fn(); } catch (e) { fail(`${name}: ${e.message.split('\n').slice(0, 6).join(' | ')}`); } };
const section = (s) => console.log(s);
const walk = (d) => readdirSync(ROOT + d).flatMap((f) => { const q = `${d}${f}`; return statSync(ROOT + q).isDirectory() ? walk(`${q}/`) : [q]; });

section('Syntax');
const code = [...walk('js/'), ...walk('data/'), ...walk('tools/'), ...walk('server/'), 'sw.js'].filter((f) => /\.m?js$/.test(f));
for (const f of code) { const r = spawnSync(process.execPath, ['--check', ROOT + f], { encoding: 'utf8' }); must(!r.status, `${f}: ${r.stderr.split('\n').slice(0, 4).join(' ')}`); }

const { EXERCISES, BY_ID, MUSCLES, GEAR, PARTS } = await import('../data/exercises.js');
const { PLANS, planDays } = await import('../data/plans.js');
const { ARTICLES } = await import('../data/wissen/index.js');
const { DEFAULTS } = await import('../data/defaults.js');
const { SPRITES } = await import('../data/sprites.js');
const { APP_VERSION } = await import('../js/version.js');
const C = await import('../js/calc.js'), X = await import('../js/session.js'), F = await import('../js/format.js'), V = await import('../js/csv.js'), B = await import('../js/backup.js'), A = await import('../js/similar.js');
const groups = [...new Set(EXERCISES.map((e) => e.group))];

/** Dashes that stand in for a comma. Ranges like 8–12 and minus signs are fine. */
const dash = (s) => /\s[–—]\s|[a-zäöüß)]—|—[a-zäöüß(]/i.test(s);
const strings = (o, out = []) => { if (typeof o === 'string') out.push(o); else if (o && typeof o === 'object') Object.values(o).forEach((x) => strings(x, out)); return out; };

section('Catalogue');
{
  const ids = new Set(), names = new Map();
  for (const e of EXERCISES) {
    must(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.id) && !ids.has(e.id), `id ${e.id}`); ids.add(e.id);
    for (const x of [e.name, ...e.names]) { const k = F.fold(x); must(!names.has(k) || names.get(k) === e.id, `name "${x}" used by ${names.get(k)} and ${e.id}`); names.set(k, e.id); }
    must(e.primary.length && [...e.primary, ...e.secondary].every((m) => MUSCLES[m]), `${e.id}: muscles ${[...e.primary, ...e.secondary]}`);
    must(GEAR[e.gear], `${e.id}: gear ${e.gear}`); must(C.FIELDS[e.kind], `${e.id}: kind ${e.kind}`); must(PARTS[e.part] || e.part === undefined, `${e.id}: part ${e.part}`);
    must(!dash(e.name), `${e.id}: dash in the name`);
  }
}

section('Texts');
for (const g of groups) {
  if (!must(existsSync(`${ROOT}data/texts/${g}.js`), `data/texts/${g}.js is missing`)) continue;
  const T = (await import(`../data/texts/${g}.js`)).default, own = EXERCISES.filter((e) => e.group === g);
  for (const id of Object.keys(T)) must(BY_ID[id]?.group === g, `texts/${g}: unknown id ${id}`);
  for (const e of own) {
    const t = T[e.id];
    if (!must(t, `${e.id}: no text`)) continue;
    must(t.steps?.length >= 3 && t.cues?.length >= 2 && t.errors?.length >= 2 && t.errors.every((x) => x.length === 2 && x.every(Boolean)) && t.tip, `${e.id}: text is incomplete`);
    must(t.range?.length === 2 && t.range[0] > 0 && t.range[0] <= t.range[1] && t.rest >= 0, `${e.id}: range or rest`);
    for (const s of strings(t)) must(!dash(s), `${e.id}: dash in "${s.slice(0, 70)}"`);
    must(DEFAULTS[e.id]?.join() === [...t.range, t.rest].join(), `${e.id}: data/defaults.js is outdated, run node tools/build.mjs defaults`);
  }
}

section('Animations');
{
  const { Clip } = await import('../js/anim/clip.js'), { loadMove } = await import('../js/anim/moves/index.js');
  const missing = {};
  for (const e of EXERCISES) {
    let def; try { def = await loadMove(e.group, e.id); } catch { /* reported below */ }
    if (!todo(def, `${e.id}: no animation`)) { missing[e.group] = (missing[e.group] || 0) + 1; continue; }
    try {
      const c = new Clip(def);
      must(c.miss <= 0.006, `${e.id}: a hand or foot misses its target by ${(c.miss * 1000).toFixed(0)} mm`);
      must(c.low >= -0.015, `${e.id}: ${(-c.low * 1000).toFixed(0)} mm below the floor`);
      must(c.duration >= 1 && c.duration <= 13, `${e.id}: cycle of ${c.duration} s`);
      const cam = c.camera(1); must(cam.dist > 1 && cam.dist < 9, `${e.id}: camera distance ${cam.dist}`);
    } catch (x) { fail(`${e.id}: ${x.message}`); }
  }
  if (Object.keys(missing).length) console.log('  open:', missing);
  for (const g of groups) { const s = SPRITES[g], count = EXERCISES.filter((e) => e.group === g).length; if (todo(s && existsSync(`${ROOT}img/ex/${g}.webp`), `sprite ${g} is missing`)) must(s[1] === Math.ceil(count / s[0]), `sprite ${g} does not match the catalogue`); }
}

section('Plans');
for (const p of PLANS) {
  const days = planDays(p);
  must(new Set(PLANS.map((q) => q.id)).size === PLANS.length, 'plan ids'); must(days.length && p.days >= 1 && p.days <= 7, `${p.id}: days`);
  for (const d of days) for (const it of d.items) { must(BY_ID[it.ex], `${p.id}: unknown exercise ${it.ex}`); must(it.sets.length && it.sets.every((s) => C.TYPES[s.t] && (!s.lo || s.lo <= s.hi)), `${p.id}: sets of ${it.ex}`); }
  for (const s of strings(p)) must(!dash(s.replace(/\|/g, '')), `${p.id}: dash in "${s.slice(0, 70)}"`);
}

section('Knowledge');
for (const a of ARTICLES) {
  const text = strings({ ...a, sources: null }), used = new Set(text.flatMap((s) => [...s.matchAll(/\[(\d+)\]/g)].map((m) => +m[1])));
  const have = a.sources.map((s, i) => s.n ?? i + 1);
  for (const u of used) must(have.includes(u), `${a.id}: source [${u}] is missing`);
  for (const h of have) must(used.has(h), `${a.id}: source [${h}] is never cited`);
  for (const s of a.sources) must(/^https:\/\//.test(s.url || s.link || (s.doi ? 'https://' : '')), `${a.id}: source without a link`);
  for (const s of text) must(!dash(s), `${a.id}: dash in "${s.slice(0, 70)}"`);
}

section('Interface texts');
for (const f of [...code.filter((f) => f.startsWith('js/')), 'index.html']) readFileSync(ROOT + f, 'utf8').split('\n').forEach((l, i) => { if (!/^\s*(\/\/|\*|\/\*)/.test(l)) must(!/[A-Za-zäöüß.] [–—] [A-Za-zäöü]/.test(l.replace(/\/\/.*$/, '')), `${f}:${i + 1}: dash in a text`); });

section('Service worker');
{
  const sw = readFileSync(`${ROOT}sw.js`, 'utf8'), list = [...(/const ASSETS = \[([\s\S]*?)\];/.exec(sw)?.[1] || '').matchAll(/'(.*?)'/g)].map((m) => m[1]);
  must(sw.includes(`const CACHE = 'kraftlog-${APP_VERSION}'`), 'cache name and js/version.js differ');
  const files = ['./', 'index.html', 'manifest.webmanifest', ...['css/', 'js/', 'data/', 'vendor/', 'img/', 'icons/'].filter((d) => existsSync(ROOT + d)).flatMap(walk)].filter((f) => !/\.(md|txt)$/.test(f));
  todo(!files.filter((f) => !list.includes(f)).length, `not in the precache: ${files.filter((f) => !list.includes(f)).slice(0, 5)} … run node tools/build.mjs sw`);
  must(!list.filter((f) => !files.includes(f)).length, `precached but gone: ${list.filter((f) => !files.includes(f))}`);
}

section('Training maths');
const mk = (ex, sets, ss) => X.newItem(ex, Array.from({ length: sets }, () => ({ t: 'n' })), { ss });
const run = (items) => { const out = []; for (let cur = [0, 0]; cur;) { items[cur[0]].sets[cur[1]].done = 1; const f = X.follow(items, ...cur); out.push(cur.join('') + (f.rest ? 'R' : '-')); cur = f.next; } return out.join(' '); };
test('order in a superset', () => assert.equal(run([mk('a', 3, 1), mk('b', 3, 1), mk('c', 2)]), '00- 10R 01- 11R 02- 12R 20R 21-'));
const plan = (ex, types, ss) => X.newItem(ex, types.split('').map((t) => ({ t })), { ss });
test('warm-ups in a superset come first and stay together', () => assert.equal(run([plan('a', 'wwnn', 1), plan('b', 'wwnn', 1)]), '00R 01R 10R 11R 02- 12R 03- 13-'));
test('a skipped warm-up does not come back', () => { const a = plan('a', 'wwnn'); a.sets[2].done = 1; assert.deepEqual(X.follow([a], 0, 2), { rest: true, next: [0, 3] }); a.sets[3].done = 1; assert.deepEqual(X.follow([a, mk('b', 1)], 0, 3), { rest: true, next: [1, 0] }); });
test('assisted drops need more counterweight', () => { const it = mk('a', 1); X.addDrops(it, 0, 2, 20, 30, 5, true); assert.deepEqual(it.sets.slice(1).map((s) => s.gw), [35, 40]); it.sets[0].w = 50; X.retarget(it, 0, 20, 5, true); assert.deepEqual(it.sets.slice(1).map((s) => s.gw), [60, 70]); });
test('drops follow without a break', () => { const it = mk('a', 2); X.addDrops(it, 0, 2, 20, 50, 2.5); assert.deepEqual(it.sets.map((s) => [s.t, s.gw]), [['n', undefined], ['d', 40], ['d', 32.5], ['n', undefined]]); assert.equal(run([it]), '00- 01- 02R 03-'); });
test('drops follow the weight that was used', () => { const it = mk('a', 1); X.addDrops(it, 0, 2, 20, 50, 2.5); it.sets[0].w = 60; X.retarget(it, 0, 20, 2.5); assert.deepEqual(it.sets.slice(1).map((s) => s.gw), [47.5, 37.5]); });
test('a planned drop weight stays', () => { const it = mk('a', 1); it.sets.push({ t: 'd', gw: 30 }); it.sets[0].w = 60; X.retarget(it, 0, 20, 2.5); assert.equal(it.sets[1].gw, 30); });
test('back-off sets follow the top set', () => { const it = X.newItem('a', [{ t: 'top', w: 100 }, { t: 'bo' }, { t: 'bo' }]); X.retarget(it, 0, 20, 2.5); assert.deepEqual(it.sets.slice(1).map((s) => s.gw), [87.5, 87.5]); });
test('hints', () => {
  const h = X.hints([{ t: 'w' }, { t: 'n', w: 82.5, r: 8 }, { t: 'n' }, { t: 'n' }], [{ t: 'w', w: 40, r: 10 }, { t: 'n', w: 80, r: 10 }, { t: 'n', w: 80, r: 9 }, { t: 'n', w: 70, r: 12 }]);
  assert.deepEqual(h.map((x) => [x.w, x.r]), [[40, 10], [80, 10], [82.5, 9], [70, 12]]);
});
test('joining and splitting supersets', () => {
  const g = ['a', 'b', 'c', 'd'].map((e) => mk(e, 1)), ss = () => g.map((x) => x.ss || 0).join('');
  X.link(g, 1, 2); assert.equal(ss(), '0110'); X.link(g, 2, 3); assert.equal(ss(), '0111'); X.unlink(g, 1); assert.equal(ss(), '0011'); X.unlink(g, 2); assert.equal(ss(), '0000');
});
test('template round trip', () => { const t = { id: 't', name: 'A', folder: 'f', order: 1, items: [{ ex: 'a', rest: 90, note: 'x', sides: true, sets: [{ t: 'n', w: 50, lo: 8, hi: 12, rir: 2, tempo: '3-1-1-0' }, { t: 'd' }] }, { ex: 'b', sets: [{ t: 'n', s: 45 }] }] }; assert.deepEqual(X.closeTemplate(X.openTemplate(t)), t); });
test('an updated template keeps its planned weights', () => {
  const old = { id: 't', name: 'A', folder: 'f', order: 2, items: [{ ex: 'a', note: 'x', sets: [{ t: 'n', w: 60, lo: 5, hi: 8 }, { t: 'n', w: 55, lo: 5, hi: 8 }] }] };
  const w = { name: 'Heute', items: [{ ex: 'a', sets: [{ t: 'n', w: 62.5, r: 8, lo: 5, hi: 8 }, { t: 'n', w: 55, r: 8, lo: 5, hi: 8 }, { t: 'n', w: 50, r: 9 }] }, { ex: 'b', sets: [{ t: 'n', w: 20, r: 12 }] }] };
  assert.deepEqual(X.toTemplate(w, () => [8, 12], () => 'w', old), { id: 't', order: 2, folder: 'f', name: 'A', items: [{ ex: 'a', note: 'x', sets: [{ t: 'n', w: 60, lo: 5, hi: 8 }, { t: 'n', w: 55, lo: 5, hi: 8 }, { t: 'n', lo: 8, hi: 12 }] }, { ex: 'b', sets: [{ t: 'n', lo: 8, hi: 12 }] }] });
});
const DAY1 = { id: 't', name: 'A', items: ['a', 'b', 'c', 'd'].map((ex) => ({ ex, sets: [{ t: 'n', w: 50, lo: 8, hi: 12 }, { t: 'n', w: 50, lo: 8, hi: 12 }] })) };
/** Runs the day. order: [exercise, set, exercise, …] in the order of the ticks, change(w) before that. */
const live = (order, change = () => {}) => { const w = X.fromTemplate(DAY1, 1000); change(w); order.forEach(([ex, j], n) => { w.items.find((it) => it.ex === ex).sets[j].done = 2000 + n; }); return X.byTime(X.finished(w, 9e5)); };
const all = (s) => [...s].flatMap((ex) => [[ex, 0], [ex, 1]]), ids = (w) => w.items.map((it) => it.ex).join('');
test('the usual order leaves no trace', () => { const w = live(all('abcd')); assert.equal(ids(w), 'abcd'); assert.ok(!X.reordered(w) && !X.differs(w, DAY1) && w.items.every((it) => it.pos === undefined)); });
test('another order is logged and not a change of the plan', () => { const w = live(all('cabd')); assert.equal(ids(w), 'cabd'); assert.ok(X.reordered(w)); assert.equal(ids(X.planned(w)), 'abcd'); assert.ok(!X.differs(w, DAY1)); assert.equal(ids(X.fromTemplate(DAY1)), 'abcd'); });
test('an exercise that was left out is not another order', () => { const w = live(all('acd')); assert.ok(!X.reordered(w) && X.differs(w, DAY1)); });
test('ticking everything off at once keeps the order', () => { const w = X.fromTemplate(DAY1, 1000); for (const it of w.items) for (const s of it.sets) s.done = 5000; assert.equal(ids(X.byTime(X.finished(w, 9e5))), 'abcd'); });
test('a superset moves as a block', () => { const w = live([['c', 0], ['d', 0], ['a', 0], ['c', 1], ['d', 1], ['a', 1], ['b', 0]], (x) => X.link(x.items, 2, 3)); assert.equal(ids(w), 'cdab'); assert.deepEqual(w.items.map((it) => it.ss || 0), [1, 1, 0, 0]); assert.deepEqual(w.items.map((it) => it.pos), [3, 4, 1, 2]); });
test('a replaced exercise counts as the planned one', () => {
  const w = live(all('axcd'), (x) => Object.assign(x.items[1], { ex: 'x', was: 'b' })); assert.equal(ids(w), 'axcd'); assert.ok(!X.reordered(w) && !X.differs(w, DAY1)); assert.equal(ids(X.planned(w)), 'abcd');
  w.items[0].sets.push({ t: 'n', done: 1 }); assert.ok(X.differs(w, DAY1)); assert.deepEqual(X.toTemplate(X.planned(w), () => [8, 12], () => 'w', DAY1).items.map((it) => [it.ex, it.sets.length, it.sets[0].w]), [['a', 3, 50], ['b', 2, 50], ['c', 2, 50], ['d', 2, 50]]);
});
test('replaced halfway is still one exercise of the plan', () => { const w = live([['a', 0], ['x', 0], ...all('bcd')], (x) => { const [s] = x.items[0].sets.splice(1, 1); x.items.splice(1, 0, X.newItem('x', [s], { pos: 1, was: 'a' })); }); assert.equal(ids(w), 'axbcd'); assert.ok(!X.differs(w, DAY1)); });
test('the same again keeps the plan of the template', () => { const w = live(all('cabd')), r = X.fromWorkout(w); assert.equal(ids(r), 'cabd'); assert.deepEqual(r.items.map((it) => it.pos), [3, 1, 2, 4]); assert.deepEqual(X.fromWorkout({ ...w, tpl: undefined }).items.map((it) => it.pos), [1, 2, 3, 4]); });
test('a forgotten exercise that is ticked off at the end keeps its place', () => { const w = X.fromTemplate(DAY1, 1000), t = { a: 5000, b: 2000, c: 5000, d: 3000 }; for (const it of w.items) for (const s of it.sets) s.done = t[it.ex]; assert.equal(ids(X.byTime(X.finished(w, 9e5), 5000)), 'abcd'); assert.ok(!X.reordered(X.byTime(X.finished(w, 9e5), 5000))); });
test('an old workout without places is only sorted', () => { const w = live(all('ba'), (x) => { for (const it of x.items) delete it.pos; }); assert.equal(ids(w), 'ba'); assert.ok(!X.reordered(w)); });
test('alternatives', () => {
  const of = (id, o) => A.alternatives(BY_ID[id], EXERCISES, o).map((e) => e.id), has = (id, ...l) => { const r = of(id, { n: 8 }); for (const x of l) assert.ok(r.includes(x), `${id}: ${x} is missing in ${r}`); };
  has('bankdruecken-lh', 'bankdruecken-kh', 'brustpresse-maschine'); has('latzug-breit', 'latzug-maschine', 'klimmzug'); has('beinpresse', 'beinpresse-horizontal', 'hackenschmidt', 'kniebeuge-smith'); has('seitheben-kabel', 'seitheben-kh', 'seitheben-maschine'); has('beinbeuger-sitzend', 'beinbeuger-liegend');
  for (const e of EXERCISES) for (const x of A.alternatives(e, EXERCISES)) assert.ok(x.id !== e.id && x.tag === e.tag, `${e.id}: ${x.id}`);
  assert.ok(!of('bankdruecken-lh', { skip: ['bankdruecken-kh'] }).includes('bankdruecken-kh'));
  const own = { id: 'c-1', name: 'Eigene', gear: 'ma', kind: 'w', primary: ['lats'], secondary: ['biceps'], uni: false, tag: null, group: null, like: 'latzug-breit', custom: true };
  assert.ok(A.alternatives(own, EXERCISES)[0].id.startsWith('latzug')); assert.ok(A.alternatives(BY_ID['latzug-breit'], [...EXERCISES, own], { uses: (id) => (id === 'c-1' ? 12 : 0) }).some((e) => e.id === 'c-1'));
});
test('finishing drops open sets', () => { const w = X.emptyWorkout('A', 1000); w.items = [mk('a', 3), mk('b', 2)]; w.items[0].sets[0] = { t: 'n', w: 50, r: 8, gw: 50, lo: 8, hi: 12, done: 5 }; const f = X.finished(w, 9e5); assert.equal(f.items.length, 1); assert.deepEqual(f.items[0].sets, [{ t: 'n', w: 50, r: 8, lo: 8, hi: 12, done: 5 }]); assert.equal(f.end, 9e5); });
test('plates', () => { assert.deepEqual(C.plates(102.5, 20), { plates: [25, 15, 1.25], left: 0 }); assert.deepEqual(C.plates(21, 20), { plates: [], left: 1 }); assert.equal(C.plates(10, 20).left, -10); });
test('warm-up', () => assert.deepEqual(C.warmup(100, { bar: 20 }), [{ w: 40, r: 10 }, { w: 60, r: 6 }, { w: 80, r: 3 }]));
test('one rep max', () => { assert.equal(Math.round(C.e1rm(100, 10)), 133); assert.equal(C.e1rm(100, 1), 100); assert.equal(C.e1rm(100, 25), 0); });
test('progression', () => {
  const s = (w, r) => ({ t: 'n', w, r, done: 1 });
  assert.deepEqual(C.advise('w', [8, 12], [s(80, 12), s(80, 12)], 2.5), { dir: 'up', w: 82.5, from: 80 });
  assert.equal(C.advise('w', [8, 12], [s(80, 12), s(80, 10)], 2.5).dir, 'hold'); assert.equal(C.advise('w', [8, 12], [s(80, 5), s(80, 4)], 2.5).dir, 'down'); assert.equal(C.advise('t', [8, 12], [s(80, 5)], 2.5), null);
  assert.equal(C.advise('w', [8, 12], [s(1, 5), s(1, 4)], 2.5).dir, 'hold', 'no advice to lift nothing'); assert.deepEqual(C.advise('b', [8, 12], [s(2.5, 5), s(2.5, 4)], 2.5), { dir: 'down', w: 0, from: 2.5 });
});
test('records', () => {
  const r = new C.Records('w'), s = (w, x, t = 'n') => ({ t, w, r: x, done: 1 });
  assert.equal(r.add([s(80, 8)]).size, 0);
  const a = s(82.5, 8); assert.deepEqual(r.add([s(100, 5, 'w'), a]).get(a), ['e1rm', 'weight']);
  const b = s(80, 9); assert.deepEqual(r.add([b]).get(b), ['rep']); assert.equal(r.add([s(80, 9)]).size, 0); assert.equal(r.add([s(80, 30, 'lp')]).size, 0, 'partials are no record');
});
test('volume', () => {
  assert.equal(C.setVolume({ w: 50, r: 10, mini: [3, 3] }, 'w'), 800);
  const m = C.muscleSets([{ ex: 'x', sets: [{ t: 'w', done: 1 }, { t: 'n', done: 1 }, { t: 'd', done: 1 }, { t: 'n' }] }], () => ({ primary: ['chest'], secondary: ['triceps'] }));
  assert.equal(m.chest, 1.5); assert.equal(m.triceps, 0.75); assert.equal(m.lats, undefined);
});
test('numbers and clock', () => { assert.equal(F.parseNum('82,5'), 82.5); assert.equal(F.clock(125), '2:05'); assert.equal(F.digitsToSec('130'), 90); assert.equal(F.secToDigits(90), '130'); assert.equal(F.num(82.5), '82,5'); });
test('week starts on Monday', () => { const w = new Date(F.weekStart(new Date(2026, 9, 25, 12).getTime())); assert.equal(w.getDay(), 1); assert.equal(w.getDate(), 19); });

section('CSV');
const names = new Map(EXERCISES.flatMap((e) => [e.name, ...e.names].map((x) => [F.fold(x), e.id]))), resolve = (x) => names.get(F.fold(x));
const DE = `﻿Datum,Workout-Name,Dauer,Name der Übung,Reihenfolge festlegen,Gewicht,Wiederh.,Entfernung,Sekunden,Notizen,Workout-Notizen,RPE
2026-03-02 18:00:00,"Push, schwer",1h 5min,Bench Press (Barbell),W,40.0,10.0,0,0.0,,"Zeile 1
Zeile ""2""",
2026-03-02 18:00:00,"Push, schwer",1h 5min,Bench Press (Barbell),1,80.0,8.0,0,0.0,,,8.5
2026-03-02 18:00:00,"Push, schwer",1h 5min,Bench Press (Barbell),Ruhezeit,,,,120.0,,,
2026-03-02 18:00:00,"Push, schwer",1h 5min,Bench Press (Barbell),F,80.0,7.0,0,0.0,,,
2026-03-02 18:00:00,"Push, schwer",1h 5min,Bench Press (Barbell),D,60.0,9.0,0,0.0,,,
2026-03-02 18:00:00,"Push, schwer",1h 5min,Mein Spezialzug (Kabel),1,25.0,12.0,0,0.0,,,
2026-03-04 18:00:00,Pull,44min,Mein Spezialzug (Kabel),1,27.5,12.0,0,0.0,,,`;
test('Strong export', () => {
  const r = V.importStrong(DE, resolve), w = r.workouts[1];
  assert.deepEqual([r.workouts.length, r.unknown, r.customs.length, r.customs[0].gear, r.customs[0].kind], [2, ['Mein Spezialzug (Kabel)'], 1, 'ka', 'w']);
  assert.equal(w.name, 'Push, schwer'); assert.equal(w.note, 'Zeile 1\nZeile "2"'); assert.equal(w.end - w.start, 65 * 6e4);
  assert.equal(BY_ID[w.items[0].ex]?.name, 'Bankdrücken (Langhantel)'); assert.equal(w.items[0].rest, 120);
  assert.deepEqual(w.items[0].sets.map((s) => [s.t, s.w, s.r, !!s.fail, s.rir]), [['w', 40, 10, false, undefined], ['n', 80, 8, false, 1.5], ['n', 80, 7, true, 0], ['d', 60, 9, false, undefined]]);
  assert.equal(r.workouts[0].items[0].ex, w.items[1].ex);
});
test('English export with semicolons and pounds', () => { const r = V.importStrong('Date;Workout Name;Exercise Name;Set Order;Weight;Weight Unit;Reps;Distance;Seconds;Notes;Workout Notes;RPE;Duration\n2026-03-02 18:00:00;Push;Squat (Barbell);1;220,5;lbs;5;0;0;;;;50m', resolve); assert.equal(r.unknown.length, 0); assert.equal(r.workouts[0].items[0].sets[0].w, 100.02); });
test('other files are refused', () => assert.throws(() => V.importStrong('a,b\n1,2', resolve), /Strong/));
test('export', () => { const r = V.importStrong(DE, resolve), out = V.parseCSV(V.exportCSV(r.workouts, (id) => BY_ID[id] || r.customs[0], C.TYPES)); assert.equal(out.length, 1 + 6); assert.equal(out[1][3], 'Bankdrücken (Langhantel)'); assert.ok(out.every((x) => x.length === out[0].length)); });
test('our own export comes back complete', () => {
  const ex = [BY_ID['bankdruecken-lh'], BY_ID['plank']], w = [{ id: 'w-1', name: 'Push, "A"', start: new Date(2026, 2, 2, 18).getTime(), end: new Date(2026, 2, 2, 19).getTime(), note: 'gut\nund schnell', items: [
    { ex: ex[0].id, note: 'eng', ss: 1, sets: [{ t: 'w', w: 40, r: 10, done: 1 }, { t: 'top', w: 82.5, r: 6, r2: 5, rir: 1.5, tempo: '3-1-1', done: 1 }, { t: 'my', w: 60, r: 12, mini: [4, 3], fail: true, note: 'zäh', done: 1 }, { t: 'd', w: 50, r: 8, p: 3, done: 1 }] },
    { ex: ex[1].id, ss: 1, sets: [{ t: 'n', s: 45, done: 1 }] }] }];
  const back = V.importStrong(V.exportCSV(w, (id) => BY_ID[id], C.TYPES), resolve).workouts, strip = (l) => l.map((x) => ({ name: x.name, start: x.start, end: x.end, note: x.note, items: x.items.map((it) => ({ ex: it.ex, note: it.note, ss: it.ss, sets: it.sets.map(({ done, ...s }) => { assert.ok(done); return s; }) })) }));
  const want = strip(w); want[0].items[0].sets[2].rir = back[0].items[0].sets[2].rir; assert.deepEqual(JSON.parse(JSON.stringify(strip(back))), JSON.parse(JSON.stringify(want)));
});
test('pounds in the header', () => assert.equal(V.importStrong('Date,Workout Name,Exercise Name,Set Order,Weight (lbs),Reps,Duration\n2026-03-02 18:00:00,Push,Squat (Barbell),1,220.5,5,50m', resolve).workouts[0].items[0].sets[0].w, 100.02));
test('a file without weights is refused', () => assert.throws(() => V.importStrong('Date,Workout Name,Exercise Name,Set Order,Reps,Duration\n2026-03-02 18:00:00,Pull,Pull Up,1,8,50m', resolve), /Gewicht/));

section('Backup');
{
  const base = () => ({ app: 'kraftlog', format: 1, workouts: [{ id: 'w-1', name: 'A', start: 1, end: 2, items: [{ ex: 'bankdruecken-lh', sets: [{ t: 'n', w: 80, r: 8, done: 1 }] }] }], templates: [], settings: { dropPercent: 25, fremd: 1 } }), def = { dropPercent: 20, sound: true };
  test('a good backup passes', () => { const r = B.checkBackup(base(), def); assert.equal(r.workouts.length, 1); assert.deepEqual(r.settings, { dropPercent: 25 }); assert.deepEqual(r.folders, []); });
  test('broken ones are refused', () => {
    assert.throws(() => B.checkBackup({ workouts: [] }, def), /kein Kraftlog/); assert.throws(() => B.checkBackup(null, def), /kein Kraftlog/); assert.throws(() => B.checkBackup({ ...base(), format: 2 }, def), /neueren Version/);
    for (const hurt of [(b) => { b.workouts[0].items = null; }, (b) => { b.workouts[0].id = '"><img>'; }, (b) => { b.workouts[0].items[0].sets[0].w = '80'; }, (b) => { b.workouts[0].items[0].sets[0].t = 'xx'; }, (b) => { b.templates = {}; }]) { const b = base(); hurt(b); assert.throws(() => B.checkBackup(b, def), /beschädigt/); }
  });
}

section('Tips');
{
  const { readPosts, plan } = await import('../js/coach.js');
  const file = (changes, more = {}) => ({ app: 'kraftlog-coach', format: 1, posts: [{ id: '2026-01-02-a', date: '2026-01-02', title: 'T', text: 'x', changes }], ...more });
  const s = (t = 'n') => ({ t, lo: 8, hi: 12 }), done = { t: 'n', w: 50, r: 10, done: 1 };
  const state = () => ({ workouts: [{ id: 'w-1', name: 'A', start: 1, end: 2, items: [{ ex: 'bankdruecken-lh', sets: [done] }] }, { id: 'w-2', name: 'B', start: 3, end: 4, items: [{ ex: 'plank', sets: [] }] }], folders: [{ id: 'f-1', name: 'Plan', order: 1 }], prefs: new Map([['bankdruecken-lh', { id: 'bankdruecken-lh', note: 'Sitz 4', rest: 90 }], ['bankdruecken-kh', { id: 'bankdruecken-kh', rest: 60 }]]), active: { items: [{ k: 'k1', ex: 'bankdruecken-lh', sets: [] }] },
    templates: [{ id: 't-1', name: 'Tag A', order: 1, items: [{ ex: 'bankdruecken-lh', ss: 1, sets: [s('w'), s(), s(), s('d')] }, { ex: 'plank', ss: 1, sets: [{ t: 'n', s: 40 }] }, { ex: 'beinpresse', sets: [s()] }] }] });
  const env = { exercise: (id) => BY_ID[id] || null, goalOf: (id) => DEFAULTS[id].slice(0, 2), uid: (p) => `${p}neu` }, run = (st, ...c) => { const before = JSON.stringify([st, [...st.prefs]]), p = readPosts(file(c))[0]; assert.ok(!p.broken, 'format'); const r = plan(p.changes, st, env); assert.equal(JSON.stringify([st, [...st.prefs]]), before, 'state is not touched'); return { ...r, get: (k, id) => r.ops.find((o) => o[0] === k && o[1] === id)?.[2] }; };
  test('file format', () => {
    assert.throws(() => readPosts({}), /Tipps/); assert.throws(() => readPosts(null), /Tipps/);
    const l = readPosts({ ...file([]), posts: [...file([]).posts, { id: '2026-02-01', date: '2026-02-01', title: 'neu', text: 'x' }, { id: '__proto__', date: '2026-02-01', title: 'x', text: 'x' }, { id: '2026-02-01', date: '2026-02-02', title: 'doppelt', text: 'x' }, { id: '3', date: 'morgen', title: 'x', text: 'x' }, null] });
    assert.deepEqual(l.map((p) => p.title), ['neu', 'T']);
    for (const c of [{ op: 'wipe' }, { op: 'constructor' }, { op: 'sets', template: 'Tag A', ex: 'plank' }, { op: 'sets', template: 'Tag A', ex: 'plank', n: 99 }, { op: 'sets', template: 'Tag A', ex: 'plank', n: 3, reps: 8 }, { op: 'add', template: 'Tag A', ex: '"><img>', n: 3 }, null]) assert.ok(readPosts(file([c]))[0].broken, JSON.stringify(c));
    assert.ok(readPosts(file([], { format: 2 }))[0].broken);
  });
  test('replace everywhere', () => {
    const r = run(state(), { op: 'replace', from: 'bankdruecken-lh', to: 'bankdruecken-kh' });
    assert.deepEqual(r.get('workouts', 'w-1').items[0], { ex: 'bankdruecken-kh', sets: [done] }); assert.equal(r.get('workouts', 'w-2'), undefined); assert.equal(r.get('templates', 't-1').items[0].ex, 'bankdruecken-kh');
    assert.deepEqual(r.get('prefs', 'bankdruecken-kh'), { id: 'bankdruecken-kh', note: 'Sitz 4', rest: 60 }); assert.equal(r.get('prefs', 'bankdruecken-lh'), null); assert.deepEqual(r.items, { k1: 'bankdruecken-kh' }); assert.match(r.rows[0].state, /1 Training, 1 Vorlage, das laufende/);
  });
  test('replace in one template', () => { const r = run(state(), { op: 'replace', from: 'bankdruecken-lh', to: 'bankdruecken-kh', template: 'tag a' }); assert.deepEqual(r.ops.map((o) => o[1]), ['t-1']); assert.deepEqual(r.items, {}); });
  test('sets', () => {
    const types = (r) => r.get('templates', 't-1').items[0].sets.map((x) => x.t).join(' ');
    let r = run(state(), { op: 'sets', template: 'Tag A', ex: 'bankdruecken-lh', n: 4, range: [6, 10] }); assert.equal(types(r), 'w n n n n d'); assert.deepEqual(r.get('templates', 't-1').items[0].sets.map((x) => x.lo), [8, 6, 6, 6, 6, 8]); assert.equal(r.rows[0].state, 'bisher 2');
    r = run(state(), { op: 'sets', template: 't-1', ex: 'bankdruecken-lh', n: 1 }); assert.equal(types(r), 'w n d'); r = run(state(), { op: 'sets', template: 't-1', ex: 'bankdruecken-lh', n: 2 }); assert.equal(r.rows[0].skip, 'Schon so'); assert.equal(r.ops.length, 0);
    r = run(state(), { op: 'sets', template: 'Tag A', ex: 'plank', n: 2, range: [30, 45] }); assert.deepEqual(r.get('templates', 't-1').items[1].sets, [{ t: 'n', s: 45 }, { t: 'n', s: 45 }]);
  });
  test('add, remove, create, note', () => {
    const r = run(state(), { op: 'add', template: 'Tag A', ex: 'beinstrecker', after: 'bankdruecken-lh', n: 3, rest: 90 }, { op: 'remove', template: 'Tag A', ex: 'plank' }, { op: 'create', name: 'Neu', folder: 'plan', items: [{ ex: 'beinpresse', n: 2, range: [5, 8] }] }, { op: 'note', ex: 'beinpresse', text: 'Sitz 3' }), t = r.get('templates', 't-1');
    assert.deepEqual(t.items.map((x) => x.ex), ['bankdruecken-lh', 'beinstrecker', 'beinpresse'], 'a superset is not split'); assert.equal(t.items[0].ss, undefined); assert.deepEqual([t.items[1].rest, t.items[1].sets.length, t.items[1].sets[0].lo], [90, 3, DEFAULTS.beinstrecker[0]]);
    const neu = r.get('templates', 't-neu'); assert.deepEqual([neu.folder, neu.order, neu.items[0].sets], ['f-1', 2, [{ t: 'n', lo: 5, hi: 8 }, { t: 'n', lo: 5, hi: 8 }]]); assert.equal(r.get('prefs', 'beinpresse').note, 'Sitz 3'); assert.ok(r.rows.every((x) => !x.skip));
    const def = { coach: {} }; B.checkBackup({ app: 'kraftlog', format: 1, workouts: [], templates: r.ops.filter((o) => o[0] === 'templates').map((o) => o[2]), prefs: r.ops.filter((o) => o[0] === 'prefs').map((o) => o[2]) }, def); assert.deepEqual(B.checkBackup({ app: 'kraftlog', format: 1, workouts: [], settings: { coach: { '2026-01-02-a': 1 } } }, def).settings.coach, { '2026-01-02-a': 1 });
  });
  test('what no longer fits is skipped', () => { const r = run(state(), { op: 'sets', template: 'Weg', ex: 'plank', n: 2 }, { op: 'add', template: 'Tag A', ex: 'plank', n: 2 }, { op: 'add', template: 'Tag A', ex: 'gibt-es-nicht', n: 2 }, { op: 'replace', from: 'bankdruecken-lh', to: 'plank' }, { op: 'create', name: 'tag a', items: [{ ex: 'plank', n: 1 }] }, { op: 'remove', template: 'Tag A', ex: 'kniebeuge-lh' }, { op: 'note', ex: 'plank', text: '' }); assert.ok(r.rows.every((x) => x.skip), JSON.stringify(r.rows)); assert.equal(r.ops.length, 0); });
}

section('Alarm service');
{
  // the real service in front of a stand-in for ntfy
  const got = [], ntfy = createServer(async (q, r) => { let b = ''; for await (const x of q) b += x; got.push(JSON.parse(b)); r.statusCode = got.length === 1 ? 503 : 200; r.end('{}'); });
  await new Promise((r) => { ntfy.listen(0, '127.0.0.1', r); });
  const start = (env) => spawn(process.execPath, [`${ROOT}server/alarm.mjs`], { env: { PATH: process.env.PATH, PORT: '0', NTFY_URL: `http://127.0.0.1:${ntfy.address().port}/`, ...env }, stdio: ['ignore', 'pipe', 'ignore'] });
  const code = await new Promise((r) => { start({ KRAFTLOG_TOPIC: 'kurz' }).on('exit', r); }); must(code === 2, 'a short topic is refused');
  const topic = 'test-topic-1234567890', proc = start({ KRAFTLOG_TOPIC: topic }), port = await new Promise((r) => { proc.stdout.on('data', (d) => { const p = /127\.0\.0\.1:(\d+)/.exec(d); if (p) r(p[1]); }); });
  const good = { origin: 'https://nicoxgr.github.io', 'tailscale-user-login': 'ich' }, call = (method, body, headers = good, path = '/alarm') => new Promise((done, no) => { const q = request({ host: '127.0.0.1', port, path, method, headers }, async (r) => { let t = ''; for await (const x of r) t += x; done({ status: r.statusCode, cors: r.headers['access-control-allow-origin'], body: t }); }); q.on('error', no); q.end(body && JSON.stringify(body)); });
  const wait = (ms) => new Promise((r) => { setTimeout(r, ms); }), dev = (x) => `device-${x}`;
  const hello = await call('GET'); must(hello.status === 200 && JSON.parse(hello.body).topic === topic && hello.cors === good.origin, 'tells the topic to the app');
  for (const h of [{ origin: good.origin }, { 'tailscale-user-login': 'ich' }, { ...good, origin: 'https://example.com' }]) { const r = await call('GET', null, h); must(r.status === 403 && !r.body.includes(topic) && (!r.cors || h.origin === good.origin), `refuses ${JSON.stringify(h)}`); }
  must((await call('GET', null, good, '/')).status === 404 && (await call('PUT')).status === 405, 'other paths and methods');
  for (const x of [null, {}, { id: 'x', n: 1, left: 1 }, { id: dev(1), n: '1', left: 1 }, { id: dev(1), n: 1 }, { id: dev(1), n: 1, left: -1 }, { id: dev(1), n: 1, left: 4e6 }, { id: 'a'.repeat(900), n: 1, left: 1 }]) must((await call('POST', x)).status === 400, `refuses ${JSON.stringify(x)?.slice(0, 60)}`);
  await call('POST', { id: dev(1), n: 5, left: 0 }); // rings, first answer of ntfy is an error
  await call('POST', { id: dev(2), n: 5, left: 0 }); await call('POST', { id: dev(2), n: 6, left: null }); // called off
  await call('POST', { id: dev(3), n: 6, left: null }); await call('POST', { id: dev(3), n: 5, left: 0 }); // overtaken
  await call('POST', { id: dev(4), n: 5, left: 0 }); await call('POST', { id: dev(4), n: 6, left: 60000 }); // moved
  await wait(1000); must(!got.length, 'waits a moment for a call-off'); await wait(2500);
  must(got.length === 2 && got.every((x) => x.topic === topic && x.priority === 5 && x.message === 'Pause vorbei' && Object.keys(x).length === 4), `rings once and tries again: ${JSON.stringify(got)}`);
  proc.kill(); ntfy.close();
}

console.log(`${n} checks, ${bad ? `${bad} failed` : 'all fine'}${open ? `, ${open} still open` : ''}`);
process.exit(bad ? 1 : 0);
