// Checks a backup file before anything gets replaced. No DOM, no storage, tested in tools/check.mjs.

import { TYPES, FIELDS } from './calc.js';

const ID = /^[\w-]{1,60}$/, num = Number.isFinite, str = (x) => typeof x === 'string', opt = (ok) => (x) => x === undefined || x === null || ok(x);
const list = (ok) => (x) => Array.isArray(x) && x.every(ok), obj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x), id = (x) => str(x) && ID.test(x);
const flag = (x) => typeof x === 'boolean', has = (o) => (x) => str(x) && Object.hasOwn(o, x);
/** Every listed field has to pass its test. */
const shape = (fields) => (x) => obj(x) && Object.entries(fields).every(([k, ok]) => ok(x[k]));
const nums = (...keys) => Object.fromEntries(keys.map((k) => [k, opt(num)]));

const set = shape({ t: opt(has(TYPES)), mini: opt(list(num)), tempo: opt(str), note: opt(str), ...nums('w', 'r', 'r2', 'p', 's', 'd', 'rir', 'done', 'gw', 'lo', 'hi', 'gs', 'gd', 'gr') });
const item = shape({ ex: id, k: opt(id), note: opt(str), sets: list(set), was: opt(id), ...nums('ss', 'rest', 'pos') });
const RECORD = {
  workouts: shape({ id, name: str, note: opt(str), tpl: opt(id), start: num, end: num, items: list(item) }),
  templates: shape({ id, name: str, note: opt(str), folder: opt(id), order: opt(num), items: list(item) }),
  folders: shape({ id, name: str, order: opt(num) }),
  customs: shape({ id, name: str, gear: id, kind: has(FIELDS), primary: list(id), secondary: opt(list(id)), like: opt(id) }),
  prefs: (x) => obj(x) && id(x.id) && Object.values(x).every((v) => num(v) || str(v) || flag(v) || list(num)(v)),
  measures: shape({ id, type: id, date: num, value: num }),
};
const same = (a, b) => (Array.isArray(b) ? list((x) => num(x) || id(x))(a) : obj(b) ? obj(a) && Object.values(a).every(num) : num(b) ? num(a) : typeof a === typeof b && (!str(a) || id(a)));

/** Returns the usable part of a backup: { workouts, templates, ..., settings }. Throws when something in it is broken. */
export function checkBackup(data, defaults) {
  if (data?.app !== 'kraftlog' || !Array.isArray(data.workouts)) throw new Error('Das ist kein Kraftlog-Backup.');
  if (data.format > 1) throw new Error('Das Backup stammt aus einer neueren Version. Aktualisiere erst die App.');
  const out = { settings: {} };
  for (const [k, ok] of Object.entries(RECORD)) {
    out[k] = data[k] ?? [];
    if (!list(ok)(out[k])) throw new Error('Das Backup ist beschädigt. Deine Daten bleiben, wie sie sind.');
  }
  for (const k in defaults) if (obj(data.settings) && Object.hasOwn(data.settings, k) && same(data.settings[k], defaults[k])) out.settings[k] = data.settings[k];
  return out;
}
