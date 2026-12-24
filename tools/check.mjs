// Fast checks without a browser: syntax, data, animations, texts, service worker and the training maths.
// Usage: node tools/check.mjs [--part]     --part: missing animations and previews are only counted, not an error
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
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
const code = [...walk('js/'), ...walk('data/'), ...walk('tools/'), 'sw.js'].filter((f) => /\.m?js$/.test(f));
for (const f of code) { const r = spawnSync(process.execPath, ['--check', ROOT + f], { encoding: 'utf8' }); must(!r.status, `${f}: ${r.stderr.split('\n').slice(0, 4).join(' ')}`); }

const { EXERCISES, BY_ID, MUSCLES, GEAR, PARTS } = await import('../data/exercises.js');
const { PLANS, planDays } = await import('../data/plans.js');
const { ARTICLES } = await import('../data/wissen/index.js');
const { DEFAULTS } = await import('../data/defaults.js');
const { SPRITES } = await import('../data/sprites.js');
const { APP_VERSION } = await import('../js/version.js');
const C = await import('../js/calc.js'), X = await import('../js/session.js'), F = await import('../js/format.js'), V = await import('../js/csv.js');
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
test('finishing drops open sets', () => { const w = X.emptyWorkout('A', 1000); w.items = [mk('a', 3), mk('b', 2)]; w.items[0].sets[0] = { t: 'n', w: 50, r: 8, gw: 50, lo: 8, hi: 12, done: 5 }; const f = X.finished(w, 9e5); assert.equal(f.items.length, 1); assert.deepEqual(f.items[0].sets, [{ t: 'n', w: 50, r: 8, lo: 8, hi: 12, done: 5 }]); assert.equal(f.end, 9e5); });
test('plates', () => { assert.deepEqual(C.plates(102.5, 20), { plates: [25, 15, 1.25], left: 0 }); assert.deepEqual(C.plates(21, 20), { plates: [], left: 1 }); assert.equal(C.plates(10, 20).left, -10); });
test('warm-up', () => assert.deepEqual(C.warmup(100, { bar: 20 }), [{ w: 40, r: 10 }, { w: 60, r: 6 }, { w: 80, r: 3 }]));
test('one rep max', () => { assert.equal(Math.round(C.e1rm(100, 10)), 133); assert.equal(C.e1rm(100, 1), 100); assert.equal(C.e1rm(100, 25), 0); });
test('progression', () => {
  const s = (w, r) => ({ t: 'n', w, r, done: 1 });
  assert.deepEqual(C.advise('w', [8, 12], [s(80, 12), s(80, 12)], 2.5), { dir: 'up', w: 82.5, from: 80 });
  assert.equal(C.advise('w', [8, 12], [s(80, 12), s(80, 10)], 2.5).dir, 'hold'); assert.equal(C.advise('w', [8, 12], [s(80, 5), s(80, 4)], 2.5).dir, 'down'); assert.equal(C.advise('t', [8, 12], [s(80, 5)], 2.5), null);
});
test('records', () => {
  const r = new C.Records('w'), s = (w, x, t = 'n') => ({ t, w, r: x, done: 1 });
  assert.equal(r.add([s(80, 8)]).size, 0);
  const a = s(82.5, 8); assert.deepEqual(r.add([s(100, 5, 'w'), a]).get(a), ['e1rm', 'weight']);
  const b = s(80, 9); assert.deepEqual(r.add([b]).get(b), ['rep']); assert.equal(r.add([s(80, 9)]).size, 0);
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

console.log(`${n} checks, ${bad ? `${bad} failed` : 'all fine'}${open ? `, ${open} still open` : ''}`);
process.exit(bad ? 1 : 0);
