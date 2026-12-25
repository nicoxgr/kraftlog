// Training maths without any DOM or storage: set types, volume, records, progression, plates, warm-up.

/**
 * Set types. mini: takes mini sets after the first block (12+4+3), rest: pause before the mini set in seconds,
 * drop: follows the set above without a break, count: share of a full set in the weekly volume.
 */
export const TYPES = {
  n: { name: 'Normaler Satz', tag: '', count: 1, info: 'Ein gerader Arbeitssatz.' },
  w: { name: 'Aufwärmsatz', tag: 'W', count: 0, info: 'Zählt nicht zu Volumen und Rekorden.' },
  d: { name: 'Dropsatz', tag: 'D', count: 0.5, drop: true, info: 'Gewicht runter und ohne Pause weiter.' },
  top: { name: 'Top-Satz', tag: 'T', count: 1, info: 'Der schwerste Satz des Tages.' },
  bo: { name: 'Back-off-Satz', tag: 'B', count: 1, info: 'Nach dem Top-Satz mit 10 bis 15 % weniger.' },
  rp: { name: 'Rest-Pause', tag: 'RP', count: 1, mini: true, rest: 20, info: 'Nach dem Satz 15 bis 20 s Pause, dann Mini-Sätze.' },
  my: { name: 'Myo-Reps', tag: 'MR', count: 1, mini: true, rest: 15, info: 'Aktivierungssatz, danach Mini-Sätze mit 3 bis 5 Wdh.' },
  cl: { name: 'Cluster', tag: 'CL', count: 1, mini: true, rest: 20, info: 'Schwere Blöcke mit kurzen Pausen im Satz.' },
  am: { name: 'AMRAP', tag: 'A', count: 1, info: 'So viele saubere Wiederholungen wie möglich.' },
  lp: { name: 'Lengthened Partials', tag: 'LP', count: 1, info: 'Teilwiederholungen in der gedehnten Position.' },
  ec: { name: 'Exzentrisch betont', tag: 'EX', count: 1, info: 'Langsames Ablassen, 3 bis 5 Sekunden.' },
  bf: { name: 'Blood Flow Restriction', tag: 'BFR', count: 1, info: 'Leichtes Gewicht mit Staubinde, hohe Wiederholungen.' },
};
export const TYPE_KEYS = Object.keys(TYPES);

/** Input columns per exercise kind. */
export const FIELDS = { w: ['w', 'r'], b: ['w', 'r'], a: ['w', 'r'], r: ['r'], t: ['s'], tw: ['w', 's'], d: ['d', 's'], dw: ['w', 'd'] };
/** The field that makes a set count as entered. */
export const MAIN = { w: 'r', b: 'r', a: 'r', r: 'r', t: 's', tw: 's', d: 's', dw: 'd' };

export const isWork = (s) => s.t !== 'w';
/** Mean of both sides when they are logged separately. */
export const sideReps = (s) => (s.r2 === undefined || s.r2 === null ? s.r || 0 : ((s.r || 0) + s.r2) / 2);
export const reps = (s) => sideReps(s) + (s.mini || []).reduce((a, b) => a + b, 0);
export const setVolume = (s, kind) => (kind === 'w' || kind === 'b' ? (s.w || 0) * reps(s) : 0);
export const filled = (s, kind) => (s[MAIN[kind]] || 0) > 0;

/** Estimated one rep max (Epley). Only the first block counts, above 20 reps the formula is worthless. */
export function e1rm(w, r) {
  if (!(w > 0) || !(r > 0) || r > 20) return 0;
  return r === 1 ? w : w * (1 + r / 30);
}
/** Weight for a number of reps at a given one rep max. */
export const weightFor = (max, r) => (r <= 1 ? max : max / (1 + r / 30));

export function totals(workout, exOf) {
  let volume = 0, sets = 0, rep = 0;
  for (const it of workout.items) {
    const e = exOf(it.ex);
    for (const s of it.sets) if (s.done && isWork(s)) { volume += setVolume(s, e.kind); sets++; rep += reps(s); }
  }
  return { volume, sets, reps: rep };
}

/** Best values of a list of sets, one entry per record type: { value, set }. */
export function bests(sets, kind) {
  const o = {};
  const put = (k, v, s) => { if (v > 0 && (!o[k] || v > o[k].value)) o[k] = { value: v, set: s }; };
  for (const s of sets) {
    if (!s.done || !isWork(s)) continue;
    const r = sideReps(s);
    if (kind === 'w' || kind === 'b') put('volume', setVolume(s, kind), s);
    if (s.t === 'lp') continue; // partials do not compare with full reps
    if (kind === 'w' || kind === 'b') put('weight', r > 0 ? s.w : 0, s);
    if (kind === 'w') put('e1rm', e1rm(s.w, r), s);
    if (kind === 'b' && !(s.w > 0)) put('reps', r, s);
    if (kind === 'r') put('reps', r, s);
    if (kind === 'a' && r > 0) put('assist', 1000 - (s.w || 0), s);
    if (kind === 't' || kind === 'tw') { put('time', s.s, s); if (kind === 'tw') put('weight', s.w, s); }
    if (kind === 'd' || kind === 'dw') { put('distance', s.d, s); if (kind === 'dw') put('weight', s.w, s); if (kind === 'd' && s.d >= 1000 && s.s) put('pace', s.d / s.s, s); }
  }
  return o;
}
export const RECORDS = {
  e1rm: 'Geschätztes 1RM', weight: 'Höchstes Gewicht', volume: 'Bestes Satzvolumen', reps: 'Meiste Wiederholungen', rep: 'Mehr Wiederholungen mit diesem Gewicht',
  assist: 'Geringste Unterstützung', time: 'Längste Zeit', distance: 'Größte Distanz', pace: 'Höchstes Tempo',
};
/** Record types that earn a badge. Set volume is only listed, it would trigger all the time. */
const BADGES = ['e1rm', 'weight', 'reps', 'rep', 'assist', 'time', 'distance', 'pace'];

/**
 * Running record keeper for one exercise. add() takes the sets of a session in chronological order
 * and returns a Map set -> [record types] for new records. The first session only sets the baseline.
 */
export class Records {
  constructor(kind) { this.kind = kind; this.best = {}; this.atWeight = new Map(); this.sessions = 0; }

  check(sets) {
    const out = new Map(), now = bests(sets, this.kind);
    if (!this.sessions) return { out, now };
    const mark = (s, k) => out.set(s, [...(out.get(s) || []), k]);
    for (const k of BADGES) if (now[k] && this.best[k] && now[k].value > this.best[k].value + 1e-9) mark(now[k].set, k);
    if (this.kind === 'w' || this.kind === 'b') {
      let top = null;
      for (const s of sets) {
        if (!s.done || !isWork(s) || s.t === 'lp' || !(s.w > 0)) continue;
        const r = sideReps(s), prev = this.atWeight.get(s.w);
        if (prev && r > prev && (!top || s.w > top.w || (s.w === top.w && r > sideReps(top)))) top = s;
      }
      if (top && !(out.get(top) || []).includes('e1rm')) mark(top, 'rep');
    }
    return { out, now };
  }

  add(sets) {
    const { out, now } = this.check(sets);
    if (!sets.some((s) => s.done && isWork(s))) return out;
    for (const [k, v] of Object.entries(now)) if (!this.best[k] || v.value > this.best[k].value) this.best[k] = v;
    for (const s of sets) if (s.done && isWork(s) && s.t !== 'lp' && s.w > 0) this.atWeight.set(s.w, Math.max(this.atWeight.get(s.w) || 0, sideReps(s)));
    this.sessions++;
    return out;
  }
}

/** Sets of the previous session aligned with the current ones: warm-ups with warm-ups, drops with drops, work sets with work sets. */
export function alignPrev(sets, prevSets) {
  const cls = (s) => (s.t === 'w' ? 'w' : TYPES[s.t]?.drop ? 'd' : 'n');
  const pool = { w: [], d: [], n: [] }, seen = { w: 0, d: 0, n: 0 };
  for (const s of prevSets || []) pool[cls(s)].push(s);
  return sets.map((s) => pool[cls(s)][seen[cls(s)]++] || null);
}

/** Usual jump to the next weight, by equipment. */
export const JUMP = { lh: 2.5, sz: 2.5, kh: 2, kb: 4, ka: 2.5, ma: 5, pl: 5, sm: 2.5, kg: 2.5, ba: 0, so: 2.5 };

/**
 * Double progression: first fill the rep range, then add weight.
 * goal: [lo, hi], last: work sets of the last session. Returns { dir: 'up'|'hold'|'down', w } or null.
 */
export function advise(kind, goal, last, jump) {
  if (!['w', 'b'].includes(kind) || !goal || !last) return null;
  const work = last.filter((s) => s.done && isWork(s) && !TYPES[s.t]?.drop && ['n', 'top', 'am'].includes(s.t) && sideReps(s) > 0);
  if (!work.length) return null;
  const w = Math.max(...work.map((s) => s.w || 0)), top = work.filter((s) => (s.w || 0) === w);
  if (kind === 'w' && !w) return null;
  const [lo, hi] = goal, step = Math.max(jump, 1), to = (dir, x) => (x === w || (kind === 'w' && !x) ? { dir: 'hold', w, from: w } : { dir, w: x, from: w });
  if (top.length >= Math.min(2, work.length) && top.every((s) => sideReps(s) >= hi)) return to('up', roundTo(w + jump, 0.25));
  if (w > 0 && top.every((s) => sideReps(s) < lo - 1)) return to('down', Math.max(0, Math.min(roundTo(w - step, 0.01), roundTo(w * 0.93, step))));
  return { dir: 'hold', w, from: w };
}

export const roundTo = (x, step) => (step > 0 ? Math.round(Math.round(x / step) * step * 1000) / 1000 : x);

/** Plates for one side of the bar, heaviest first. left: what could not be loaded (both sides). */
export function plates(total, bar, stock = [25, 20, 15, 10, 5, 2.5, 1.25]) {
  let side = (total - bar) / 2;
  const out = [];
  if (side < -1e-9) return { plates: out, left: total - bar };
  for (const p of [...stock].sort((a, b) => b - a)) while (side >= p - 1e-9) { out.push(p); side -= p; }
  return { plates: out, left: Math.round(side * 2 * 1000) / 1000 };
}

/** Warm-up ramp to the first work set. Returns [{ w, r }]. */
export function warmup(target, { bar = 0, step = 2.5, sets = 3 } = {}) {
  const plan = { 1: [[0.6, 6]], 2: [[0.5, 8], [0.75, 4]], 3: [[0.4, 10], [0.6, 6], [0.8, 3]], 4: [[0.35, 10], [0.55, 6], [0.7, 4], [0.85, 2]] }[sets];
  const out = [];
  for (const [p, r] of plan) {
    const w = Math.max(bar, roundTo(target * p, step));
    if (w < target && (!out.length || w > out.at(-1).w)) out.push({ w, r });
  }
  return out;
}

/** Muscle groups for the weekly volume and the regions of the figure they cover. target: productive range in sets per week. */
export const GROUPS = [
  ['chest', 'Brust', ['chest', 'chestUpper', 'chestLower']],
  ['back', 'Rücken', ['lats', 'midback']],
  ['traps', 'Trapez', ['traps']],
  ['deltF', 'Vordere Schulter', ['shouldersFront']],
  ['deltS', 'Seitliche Schulter', ['shouldersSide']],
  ['deltR', 'Hintere Schulter', ['shouldersRear']],
  ['biceps', 'Bizeps', ['biceps']],
  ['triceps', 'Trizeps', ['triceps']],
  ['forearms', 'Unterarme', ['forearms']],
  ['quads', 'Quadrizeps', ['quads']],
  ['hams', 'Beinbeuger', ['hamstrings']],
  ['glutes', 'Gesäß', ['glutes']],
  ['adductors', 'Adduktoren', ['adductors']],
  ['calves', 'Waden', ['calves']],
  ['abs', 'Bauch', ['abs', 'obliques']],
  ['lowerback', 'Unterer Rücken', ['lowerback']],
];
/** Share of a set that a muscle group gets: 1 as prime mover, 0.5 as helper (fractional counting). */
export function shares(e) {
  const o = {};
  if (e.tag === 'cardio' || e.tag === 'reha') return o;
  for (const [id, , parts] of GROUPS) {
    if (parts.some((m) => e.primary.includes(m))) o[id] = 1;
    else if (parts.some((m) => e.secondary.includes(m))) o[id] = 0.5;
  }
  return o;
}
/** Weekly sets per muscle group. items: [{ ex, sets }]. planned: count sets that are not ticked off yet. */
export function muscleSets(items, exOf, planned = false) {
  const o = Object.fromEntries(GROUPS.map(([id]) => [id, 0]));
  for (const it of items) {
    const n = it.sets.reduce((a, s) => a + (planned || s.done ? TYPES[s.t]?.count ?? 1 : 0), 0);
    if (n) for (const [g, x] of Object.entries(shares(exOf(it.ex)))) o[g] += x * n;
  }
  return o;
}
/** Zones for sets per week, matching the volume article in data/wissen/volumen.js. */
export function zone(n) {
  if (n < 1) return { id: 'none', name: 'kein Reiz' };
  if (n < 4) return { id: 'low', name: 'wenig' };
  if (n < 10) return { id: 'ok', name: 'solide' };
  if (n <= 20) return { id: 'good', name: 'ideal' };
  return { id: 'high', name: 'sehr viel' };
}

/** Change along the straight line through [[timestamp, value]] in percent, null when there is too little data. */
export function trend(points, min = 4) {
  const P = points.filter((p) => p[1] > 0);
  if (P.length < min || P.at(-1)[0] - P[0][0] < 14 * 864e5) return null;
  const n = P.length, mx = P.reduce((a, p) => a + p[0], 0) / n, my = P.reduce((a, p) => a + p[1], 0) / n;
  const k = P.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / P.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
  const a = my + k * (P[0][0] - mx), b = my + k * (P.at(-1)[0] - mx);
  return a > 0 ? { pct: (b / a - 1) * 100, days: (P.at(-1)[0] - P[0][0]) / 864e5, perWeek: k * 6048e5 } : null;
}
