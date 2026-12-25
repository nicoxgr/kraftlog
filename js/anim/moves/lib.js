// Shared building blocks for the movement families.

import { DIM } from '../rig.js';

const rad = (d) => d * Math.PI / 180;
export const sin = (d) => Math.sin(rad(d)), cos = (d) => Math.cos(rad(d));
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** Deep merge into a new object. Arrays and primitives of later arguments win, `null` removes a key. */
export function mix(...parts) {
  const out = {};
  for (const p of parts) for (const [k, v] of Object.entries(p || {})) {
    if (v === null) delete out[k];
    else if (v && typeof v === 'object' && !Array.isArray(v)) out[k] = mix(out[k] && !Array.isArray(out[k]) ? out[k] : {}, v);
    else out[k] = v;
  }
  return out;
}

// ---------- base poses ----------

/** Relaxed standing, soft knees. w = half foot distance. */
export const stand = (w = 0.12, o = {}) => mix({
  pelvis: { p: [0, 0.932, -0.01], r: [2, 0, 0] }, spine: [0, 0, 0], chest: [-2, 0, 0], neck: [0, 0, 0],
  legs: { foot: [w, 0, 0], yaw: 10 }, arms: { el: 8, az: 80, elbow: 12, pro: 10 },
}, o);

/** Hip hinge while standing. lean = forward lean of the trunk, knee drop via `y`, hips shift back by `back`. */
export const hinge = (lean, { y = 0.88, back = 0.16, w = 0.12, yaw = 8 } = {}, o = {}) => mix({
  pelvis: { p: [0, y, -back], r: [lean, 0, 0] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [-lean * 0.35, 0, 0],
  legs: { foot: [w, 0, 0], yaw }, arms: { el: 8, az: 80, elbow: 12 },
}, o);

/** Sitting upright. y = height of the seat surface, z = hip position, knees in front. foot = [x, y, z]. */
export const sit = ({ y = 0.45, z = 0, lean = -4, foot = [0.16, 0, 0.42], yaw = 10 } = {}, o = {}) => mix({
  pelvis: { p: [0, y + 0.108, z], r: [lean, 0, 0] }, spine: [2, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0],
  legs: { foot, yaw }, arms: { el: 8, az: 80, elbow: 12 },
}, o);

/** Back against a backrest that leans `back` degrees from horizontal (0 = flat bench, 90 = upright).
 *  arch lifts the lower back while hips and shoulders stay on the pad.
 *  Matches kit.bench({ y, z, back }): the hinge is the corner between seat and backrest. */
export const onBench = ({ y = 0.45, z = 0, back = 0, u = 0.075, n = 0.116, arch = 0 } = {}, o = {}) => {
  const p = [0, y + sin(back) * u + cos(back) * n, z - cos(back) * u + sin(back) * n];
  return mix({ pelvis: { p, r: [back - 90 + arch, 0, 0] }, spine: [-arch * 0.8, 0, 0], chest: [-arch * 0.9, 0, 0], neck: [arch * 0.7 + 2, 0, 0], legs: { foot: [0.24, 0, z + 0.42], yaw: 12 } }, o);
};

/** Lying on the back on the floor or a flat surface at height y, head towards -Z. */
export const supine = (y = 0.02, o = {}) => onBench({ y, back: 0, u: 0 }, mix({ legs: { foot: [0.12, y, 0.4], yaw: 4 } }, o));

/** Lying face down, head towards +Z, surface at height y. */
export const prone = (y = 0.02, o = {}) => mix({
  pelvis: { p: [0, y + 0.112, 0], r: [90, 0, 0] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [-8, 0, 0],
  legs: { el: 3, az: 90, rot: 0, knee: 0, ankle: 65 }, arms: { el: 170, az: 60, elbow: 10 },
}, o);

/** Straight-body plank on forearms or hands. Feet on their toes at z = -len, shoulders above z = 0. h = height of the shoulders. */
export const plank = (h = 0.5, o = {}) => {
  // hip line from toes to shoulders
  const body = DIM.thigh + DIM.shin + DIM.spineY + DIM.chestY + 0.213;
  const ankle = 0.125, a = Math.asin((h - ankle) / body) * 180 / Math.PI;
  const legs = DIM.thigh + DIM.shin;
  return mix({
    pelvis: { p: [0, ankle + sin(a) * legs, -cos(a) * (body - legs)], r: [90 - a, 0, 0] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [-6, 0, 0],
    legs: { el: 4, az: 90, rot: 0, knee: 0, ankle: a + 6 - 8, toe: -62 },
  }, o);
};

// ---------- sequences: [target pose, seconds, label] ----------

/** Lowering first (presses, squats): a = top, b = bottom. */
export const downUp = (down = 'Absenken', up = 'Hochdrücken', { d = 1.7, u = 1.1, hold = 0.25, top = 0.4, holdLabel } = {}) =>
  [['b', d, down], ['b', hold, holdLabel || down], ['a', u, up], ['a', top, up]];
/** Lifting first (curls, rows, raises): a = stretched start, b = contracted. */
export const upDown = (up = 'Anheben', down = 'Langsam ablassen', { u = 1.1, d = 1.8, hold = 0.35, rest = 0.3, holdLabel } = {}) =>
  [['b', u, up], ['b', hold, holdLabel || up], ['a', d, down], ['a', rest, down]];
/** Static hold with a little breathing: a and b are almost the same. */
export const isometric = (label = 'Spannung halten', s = 2.2) => [['b', s, label], ['a', s, label]];

/** Alternating sides: runs seq for the left side, then mirrored. Needs poses a, b (left works) and c (right works). */
export const alternate = (up, down, { u = 1, d = 1.4, hold = 0.3, rest = 0.2 } = {}) =>
  [['b', u, `${up} (links)`], ['b', hold, `${up} (links)`], ['a', d, down], ['a', rest, down], ['c', u, `${up} (rechts)`], ['c', hold, `${up} (rechts)`], ['a', d, down], ['a', rest, down]];

// ---------- movements that never stop between two poses ----------

/** A continuous movement as one line of time instead of separate poses. marks: [second, label of the way there].
 *  The clip eases from pose to pose. now() undoes that, so the keys of the tracks decide about the speed and nothing stops at a mark. */
export const timeline = (marks) => {
  const T = [0, ...marks.map((m) => m[0])];
  return {
    poses: Object.fromEntries(T.map((t, i) => ['t' + i, { t }])),
    seq: marks.map(([t, label], i) => ['t' + (i + 1), t - T[i], label]),
    now({ t }) {
      let i = 0; while (i < T.length - 2 && t > T[i + 1]) i++;
      const d = T[i + 1] - T[i], u = clamp((t - T[i]) / d);
      return T[i] + d * (0.5 - Math.sin(Math.asin(1 - 2 * u) / 3));
    },
  };
};
/** Smooth value at time t through keys [second, value]. Stays exactly still between equal keys and never overshoots. */
export const track = (t, ...keys) => {
  const n = keys.length - 1;
  if (t <= keys[0][0]) return keys[0][1];
  if (t >= keys[n][0]) return keys[n][1];
  let i = 0; while (t > keys[i + 1][0]) i++;
  const rise = (j) => (keys[j + 1][1] - keys[j][1]) / (keys[j + 1][0] - keys[j][0]);
  const slope = (j) => { if (j === 0 || j === n) return 0; const a = rise(j - 1), b = rise(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  const h = keys[i + 1][0] - keys[i][0], u = (t - keys[i][0]) / h, v = 1 - u;
  return v * v * (1 + 2 * u) * keys[i][1] + u * u * (3 - 2 * u) * keys[i + 1][1] + h * u * v * (v * slope(i) - u * slope(i + 1));
};
/** Several tracks with common times: rows of [second, value, value, ...]. */
export const tracks = (t, rows) => rows[0].slice(1).map((_, i) => track(t, ...rows.map((r) => [r[0], r[i + 1]])));

/** Swaps left and right of a pose. */
export function mirror(p) {
  const o = { ...p };
  const flip = (a) => a && [a[0], -a[1], -a[2]];
  if (p.pelvis) o.pelvis = { p: p.pelvis.p && [-p.pelvis.p[0], p.pelvis.p[1], p.pelvis.p[2]], r: flip(p.pelvis.r || [0, 0, 0]) };
  for (const k of ['spine', 'chest', 'neck']) if (p[k]) o[k] = flip(p[k]);
  for (const k of ['arm', 'leg', 'hand']) { delete o[k + 'L']; delete o[k + 'R']; if (p[k + 'R']) o[k + 'L'] = p[k + 'R']; if (p[k + 'L']) o[k + 'R'] = p[k + 'L']; }
  return o;
}
