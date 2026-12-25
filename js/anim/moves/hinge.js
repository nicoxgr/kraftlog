// Deadlifts, hamstrings, glutes, hip machines.

import { SphereGeometry, Vector3 } from '../../../vendor/three.module.min.js';
import { Rig, DIM, lerpPose } from '../rig.js';
import { stand, mix, sit, prone, lerp, clamp, downUp, upDown, sin, cos } from './lib.js';

// ---------- helpers for the whole section ----------

const probe = new Rig(); // scratch rig, used by drive() to find out where a pose puts a point

/** Smooth value at u through keys [u, value]. Never overshoots and stays still between equal keys. */
const track = (u, keys) => {
  const n = keys.length - 1;
  if (u <= keys[0][0]) return keys[0][1];
  if (u >= keys[n][0]) return keys[n][1];
  let i = 0; while (u > keys[i + 1][0]) i++;
  const rise = (j) => (keys[j + 1][1] - keys[j][1]) / (keys[j + 1][0] - keys[j][0]);
  const slope = (j) => { if (j === 0 || j === n) return rise(j ? n - 1 : 0); const a = rise(j - 1), b = rise(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  const h = keys[i + 1][0] - keys[i][0], t = (u - keys[i][0]) / h, v = 1 - t;
  return v * v * (1 + 2 * t) * keys[i][1] + t * t * (3 - 2 * t) * keys[i + 1][1] + h * t * v * (v * slope(i) - t * slope(i + 1));
};

/** Moves the hips forward or back so that a point of the figure stays at world z, e.g. a bar over the middle of the foot. */
const plumb = (p, z, point) => { p.pelvis.p[2] += z - point(probe.solve(p)).z; };

/** Keeps the hips low enough for flat feet, with the knees never fully locked. max: longest distance from hip to ankle. */
const softKnees = (p, max = 0.848) => {
  for (const f of [(p.legL || p.legs).foot, p.legR?.foot]) if (f) {
    const [x, y, z] = p.pelvis.p, dx = Math.abs(f[0]) - DIM.hip[0] - x * Math.sign(f[0]), dz = z - f[2];
    p.pelvis.p[1] = Math.min(y, f[1] + DIM.ankle + Math.sqrt(max * max - dx * dx - dz * dz));
  }
};

/** Height of a hand that hangs from the shoulder on a long arm, with the hand at x (outwards) and z in the world. */
const hangY = (p, x, z, reach) => { const s = probe.solve(p).b.uarmL.p; return s.y - Math.sqrt(reach * reach - (x - s.x) ** 2 - (z - s.z) ** 2); };

/** Points along a line of the body through y / z that leans like a pelvis pitch (0 = standing, 90 = face down, -90 = on the back, sitting thigh = -90).
 *  l = distance towards the feet, n = distance in front of the line. A pad with rot [90 + pitch, 0, 0] lies flat against this line. */
const along = (y, z, pitch) => (l, n = 0, x = 0) => [x, y - l * cos(pitch) - n * sin(pitch), z - l * sin(pitch) + n * cos(pitch)];

/** Axle [y, z] of a lever whose end passes through three points [y, z]. */
const axleOf = ([a, b], [c, d], [e, f]) => {
  const p = a * a + b * b, q = c * c + d * d, r = e * e + f * f, n = 2 * (a * (d - f) + c * (f - b) + e * (b - d));
  return [(p * (d - f) + q * (f - b) + r * (b - d)) / n, (p * (e - c) + q * (a - e) + r * (c - a)) / n];
};

/** [y, z] of the hip crease in front of the figure, `thick` away from the hip joint and with the same distance to trunk and thighs. */
const creaseOf = (p, thick) => {
  const rig = probe.solve(p), [, y, z] = p.pelvis.p, q = rig.b.shinL.p, a = p.pelvis.r[0], b = Math.atan2(z - q.z, y - q.y) * 180 / Math.PI;
  return along(y, z, (a + b) / 2)(-0.01, thick / cos((a - b) / 2)).slice(1);
};

/** Trunk that rolls up from the floor vertebra by vertebra: the upper back stays flatter than the hips, the shoulders stay at [y, z]. lift: angle of the pelvis. */
const rollUp = (lift, [sy, sz], o) => {
  const p = mix({ pelvis: { p: [0, 0, 0], r: [-90 - lift, 0, 0] }, spine: [lift * 0.12, 0, 0], chest: [lift * 0.15, 0, 0], neck: [lift * 1.03 + 5, 0, 0] }, o);
  const q = probe.solve(p).at('chest', [0, 0.213, 0]); p.pelvis.p = [0, sy - q.y, sz - q.z];
  return p;
};

/** Continuous movement on a clock instead of a few poses. marks: [second, label of the phase that ends there], the state at the last second must be the one at 0.
 *  now(pose) = clock time in drive(), without the easing that the clip adds to every phase. */
const timeline = (marks) => {
  const T = [0, ...marks.map((m) => m[0])];
  return {
    poses: Object.fromEntries(T.map((t, i) => ['t' + i, { t }])), seq: marks.map(([t, label], i) => ['t' + (i + 1), t - T[i], label]),
    now({ t }) { let i = 0; while (i < T.length - 2 && t > T[i + 1]) i++; const d = T[i + 1] - T[i]; return T[i] + d * (0.5 - Math.sin(Math.asin(1 - 2 * clamp((t - T[i]) / d)) / 3)); },
  };
};

/** Arms crossed on the chest, the right one on top. */
const CROSS = {
  armL: { space: 'chest', thumb: [0.6, 0.75, 0.1], palm: [-0.11, 0.16, 0.112], fingers: [-0.8, 0.6, -0.35], pole: [0.7, -1, 0.35] },
  armR: { space: 'chest', thumb: [0.6, 0.75, 0.1], palm: [-0.115, 0.11, 0.14], fingers: [-0.85, 0.45, -0.5], pole: [0.7, -1, 0.95] }, hands: 'open',
};

/** Plates on a horn along X, from the inside out. */
const loadPlates = (k, s, x, y, z, parent, radii = [0.2, 0.2]) => {
  k.rod([s * (x - 0.05), y, z], [s * (x + radii.length * 0.046 + 0.06), y, z], 0.022, 'steel', parent);
  radii.forEach((r, i) => { const px = s * (x + 0.022 + i * 0.046); k.disc([px, y, z], r, 0.04, [1, 0, 0], 'rubber', parent); k.disc([px, y, z], r * 0.4, 0.045, [1, 0, 0], 'accent', parent); });
};

/** Half rack at z in front of the lifter, or behind him with dir = -1. hooks: height of the bar hooks, arms: height of the top of the safety arms,
 *  which reach over to z = to. x: sideways offset. */
function halfRack(k, { z = 0.62, dir = 1, w = 1.12, h = 2.2, x = 0, hooks, arms, to = -0.3 } = {}) {
  for (const s of [-1, 1]) {
    const X = x + s * w / 2;
    k.beam([X, 0, z], [X, h, z], 0.06);
    k.beam([X, 0.03, z - dir * 0.3], [X, 0.03, z + dir * 0.45], 0.06);
    if (hooks) { k.box(0.045, 0.022, 0.1, [X, hooks, z - dir * 0.075], { m: 'accent' }); k.box(0.045, 0.06, 0.016, [X, hooks + 0.025, z - dir * 0.12], { m: 'accent' }); }
    if (arms) {
      const len = Math.abs(z - to);
      k.box(0.05, 0.05, len, [X, arms - 0.031, (z + to) / 2], { m: 'dark' });
      k.box(0.052, 0.012, len - 0.04, [X, arms - 0.006, (z + to) / 2 - dir * 0.01], { m: 'rubber' });
      k.box(0.05, 0.05, 0.016, [X, arms + 0.004, to], { m: 'accent' });
      k.beam([X, arms - 0.22, z - dir * 0.03], [X, arms - 0.05, z - dir * 0.2], 0.035, 'dark');
    }
  }
  const back = z + dir * 0.45;
  k.beam([x - w / 2, 0.03, back], [x + w / 2, 0.03, back], 0.06); k.beam([x - w / 2, h, z], [x + w / 2, h, z], 0.06);
}

/** Smith machine with the plates outside the frame. */
function smithRack(k, z) {
  const bar = k.smith({ z, plates: [] });
  for (const s of [-1, 1]) loadPlates(k, s, 0.735, 0, 0, bar, [0.2]);
}

/** Hexagonal trap bar that stays level and follows the raised handles. rise: handles above the frame, x: half distance of the handles. */
function trapBar(k, { x, rise }) {
  const g = k.groupAt(), hex = [[0.6, 0], [x, 0.37], [-x, 0.37], [-0.6, 0], [-x, -0.37], [x, -0.37], [0.6, 0]].map(([a, b]) => [a, 0, b]);
  hex.slice(1).forEach((q, i) => { k.rod(hex[i], q, 0.017, 'steel', g); const c = k.disc(q, 0.017, 0.034, [0, 1, 0], 'steel', g); c.castShadow = false; });
  for (const s of [-1, 1]) {
    k.rod([s * x, 0, -0.37], [s * x, 0, 0.37], 0.015, 'steel', g);
    k.tube([[s * x, 0, -0.13], [s * x, rise * 0.85, -0.115], [s * x, rise, -0.09], [s * x, rise, 0.09], [s * x, rise * 0.85, 0.115], [s * x, 0, 0.13]], 0.0145, 'steel', g);
    k.rod([s * x, rise, -0.065], [s * x, rise, 0.065], 0.0165, 'dark', g);
    k.rod([s * 0.6, 0, 0], [s * 0.94, 0, 0], 0.024, 'steel', g);
    [0.225, 0.19].forEach((r, i) => { const w = i ? 0.032 : 0.045, px = s * (0.672 + i * 0.044); k.disc([px, 0, 0], r, w, [1, 0, 0], 'rubber', g); k.disc([px, 0, 0], r * 0.45, w * 1.12, [1, 0, 0], 'dark', g); k.disc([px, 0, 0], r * 0.36, w * 1.18, [1, 0, 0], 'accent', g); });
  }
  k.onAfter((rig) => { g.position.copy(rig.gripMid()); g.position.y -= rise; });
}

// ---------- deadlifts ----------

const PLATE = 0.225; // radius of the big plates, height of a bar on the floor

/** Phases of a pull from the floor (or from supports) and of a hinge that starts standing. */
const fromFloor = ({ up = 'Boden wegdrücken', top = 'Aufrecht stehen, Gesäß anspannen', down = 'Hüfte zuerst zurückschieben', set = 'Rücken gerade, Spannung aufbauen' } = {}, { u = 1.5, hold = 0.45, d = 1.7, rest = 0.55 } = {}) =>
  [['b', u, up], ['b', hold, top], ['a', d, down], ['a', rest, set]];
const fromStanding = ({ down = 'Hüfte weit zurückschieben', low = 'Dehnung spüren, Rücken gerade', up = 'Hüfte nach vorn bringen', top = 'Oben Gesäß anspannen' } = {}, { d = 2.3, hold = 0.35, u = 1.3, rest = 0.45 } = {}) =>
  [['a', d, down], ['a', hold, low], ['b', u, up], ['b', rest, top]];

/** Every lift with the weight hanging from long arms. The only free number of a pose is `u`: 0 = lowest point, 1 = standing upright.
 *  path: [u, hip height, hip z, weight z, lean]. The height of the weight follows from shoulder and arm length, so the arms stay long and nothing
 *  drifts apart. low: height of the weight at u = 0, this decides about the lean there (the lean in the path is only the first guess).
 *  w / yaw / foot: stance, grip: half grip width, thumb: direction of the hand (see README), flex: longest distance hip to ankle, smaller = softer knees. */
function deadlift({ path, low, w = 0.125, yaw = 12, foot = 0, grip = 0.25, thumb = [-1, 0, 0], pole = [0.35, 0, -1], reach = 0.645, flex = 0.8525, start = 'floor', seq, gear, view, still }) {
  const keys = path.map((k) => [...k]), at = (u, i) => track(u, keys.map((k) => [k[0], k[i]]));
  const body = (u, lean = at(u, 4)) => {
    const p = { pelvis: { p: [0, at(u, 1), at(u, 2)], r: [lean, 0, 0] }, spine: [0, 0, 0], chest: [-2 + 2 * u, 0, 0], neck: [-lean * 0.36, 0, 0], legs: { foot: [w, 0, foot], yaw } };
    softKnees(p, flex);
    return p;
  };
  if (low !== undefined) {
    let a = 15, b = 120; // the further the trunk leans, the lower the hands
    for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (hangY(body(0, m), grip, keys[0][3], reach) > low) a = m; else b = m; }
    keys[0][4] = a;
  }
  const poses = start === 'floor' ? { a: { u: 0 }, b: { u: 1 } } : { b: { u: 1 }, a: { u: 0 } };
  return {
    view: { yaw: 55, pitch: 8, pad: 0.24, alt: 90, ...view },
    poses, seq: seq || (start === 'floor' ? fromFloor() : fromStanding()),
    drive: (p) => { const z = at(p.u, 3); Object.assign(p, body(p.u)); p.arms = { grip: [grip, hangY(p, grip, z, reach), z], thumb, pole }; },
    gear: gear || ((k) => k.barbell()),
    thumb: still ?? (start === 'floor' ? 0.62 : 1.75),
  };
}

// ---------- the other hip hinges ----------

/** Bow with the bar on the upper back. lean: trunk angle at the bottom. In the poses `line` = z of the bar (0.045 = middle of the foot), `reach` = longest distance hip to ankle. */
function goodMorning({ lean = 72, w = 0.16, yaw = 14, } = {}) {
  const legs = { foot: [w, 0, 0], yaw }, arms = { space: 'chest', grip: [0.42, 0.24, -0.125], thumb: [-1, 0, 0], pole: [0.3, -1, -0.25] };
  return {
    view: { yaw: 58, pitch: 8, pad: 0.26, alt: 90 },
    poses: {
      a: stand(w, { pelvis: { p: [0, 0.932, 0], r: [8, 0, 0] }, legs, arms, line: 0.005, reach: 0.852 }),
      b: { pelvis: { p: [0, 0.932, -0.3], r: [lean, 0, 0] }, spine: [0, 0, 0], chest: [-3, 0, 0], neck: [-lean * 0.36, 0, 0], legs, arms, line: 0.045, reach: 0.812 },
    },
    seq: downUp('Hüfte weit zurückschieben', 'Hüfte nach vorn bringen', { d: 2.2, u: 1.3, hold: 0.35, top: 0.45, holdLabel: 'Dehnung spüren, Rücken gerade' }),
    drive: (p) => { plumb(p, p.line, (rig) => rig.gripMid()); softKnees(p, p.reach); },
    gear: (k) => { k.barbell({ plates: [0.19, 0.14] }); halfRack(k, { z: 0.95, hooks: 1.36, arms: 0.84, to: -0.06 }); },
  };
}

/** Romanian deadlift on the left leg, dumbbell in the right hand, the left hand rests on the safety arm of a rack. lean: trunk angle at the bottom,
 *  rail: x and height of that support. */
function singleLegRdl({ lean = 76, back = -0.2, flex = 0.835, rail = [0.44, 0.99] } = {}) {
  const [rx, ry] = rail, rest = (z) => ({ palm: [rx - 0.005, ry + 0.002, z], fingers: [0.12, -0.12, 1], thumb: [-1, 0, 0.1], pole: [1, 0.1, -0.7] });
  const legL = { foot: [0.09, 0, 0], yaw: 6 };
  return {
    view: { yaw: 66, pitch: 8, pad: 0.17, alt: 130, at: [0, 0.86, -0.12] },
    poses: {
      a: { pelvis: { p: [0.07, 0.93, 0], r: [3, 0, 0] }, spine: [0, 0, 0], chest: [-2, 0, 0], neck: [0, 0, 0], legL, legR: { el: 3, az: 180, rot: 4, knee: 34, ankle: 4 }, armL: rest(0.4), handL: 'open', down: 0 },
      b: { pelvis: { p: [0.05, 0.93, back], r: [lean, 0, 0] }, spine: [0, 0, 0], chest: [-3, 0, 0], neck: [-lean * 0.36, 0, 0], legL, legR: { el: 0, az: 180, rot: 0, knee: 5, ankle: 6 }, armL: rest(0.52), handL: 'open', down: 1 },
    },
    seq: downUp('Freies Bein lang nach hinten', 'Hüfte nach vorn bringen', { d: 2.2, u: 1.4, hold: 0.4, top: 0.4, holdLabel: 'Becken gerade halten' }),
    drive(p) {
      const [x, y, z] = p.pelvis.p, d = p.down;
      p.pelvis.p[1] = Math.min(y, DIM.ankle + Math.sqrt(flex * flex - (x + DIM.hip[0] - p.legL.foot[0]) ** 2 - z * z));
      // the dumbbell starts in front of the free thigh and ends close to the shin of the standing leg
      const s = probe.solve(p).b.uarmR.p, X = -0.19 + 0.12 * d, Z = 0.14 - 0.06 * d;
      p.armR = { grip: [-X, s.y - Math.sqrt(0.64 ** 2 - (X - s.x) ** 2 - (Z - s.z) ** 2), Z], thumb: [-0.8, 0, 0.6], pole: [0.4, 0, -1] };
    },
    gear: (k) => { k.dumbbells({ sides: 'R', r: 0.066, w: 0.075 }); halfRack(k, { z: 0.98, x: rx - 0.56, hooks: 1.36, arms: ry, to: 0.24 }); },
    thumb: 2,
  };
}

/** Back extension on a 45° roman chair, arms crossed on the chest. All parts are placed along the line of the legs:
 *  l = distance from the hip joint towards the feet, n = distance in front of that line. */
function backExtension({ line = 45, low = 122, hip = 0.96 } = {}) {
  const at = along(hip, 0, line);
  const foot = at(0.848 + DIM.ankle, 0, 0.1), legs = { foot, yaw: 6, pitch: line, pole: [0.1, 0.2, 1] };
  return {
    view: { yaw: 66, pitch: 9, pad: 0.12, alt: 100, at: [0, 0.86, -0.2] },
    poses: {
      a: { pelvis: { p: [0, hip, 0], r: [line, 0, 0] }, spine: [0, 0, 0], chest: [-2, 0, 0], neck: [-4, 0, 0], legs, ...CROSS },
      b: { pelvis: { p: [0, hip, 0], r: [low, 0, 0] }, spine: [4, 0, 0], chest: [3, 0, 0], neck: [-10, 0, 0], legs, ...CROSS },
    },
    seq: downUp('Oberkörper langsam absenken', 'Aufrichten bis zur geraden Linie', { d: 2.2, u: 1.5, hold: 0.35, top: 1, holdLabel: 'Dehnung spüren' }).map((q, i) => (i === 3 ? [q[0], q[1], 'Oben halten, nicht überstrecken'] : q)),
    gear(k) {
      for (const s of [-1, 1]) {
        k.pad(0.16, 0.07, 0.27, at(0.225, 0.083 + 0.035, s * 0.095), { rot: [90 + line, 0, 0] });
        k.beam(at(0.2, 0.17, s * 0.1), at(0.3, 0.17, 0), 0.04, 'dark');
        // handles in front of the hip pads
        k.tube([at(0.3, 0.17, s * 0.1), at(0.32, 0.2, s * 0.27), at(0.27, 0.28, s * 0.29), at(0.18, 0.37, s * 0.29)], 0.014, 'steel');
        k.rod(at(0.26, 0.29, s * 0.29), at(0.17, 0.38, s * 0.29), 0.019, 'rubber');
      }
      // slide of the hip pad, main tube along the legs, foot plate with the roller behind the ankles
      k.beam(at(0.28, 0.16), at(0.94, 0.16), 0.07);
      k.box(0.46, 0.03, 0.34, at(0.848 + DIM.ankle + 0.017, 0.06), { rot: [line, 0, 0], m: 'dark' });
      k.beam(at(0.94, 0.16), at(0.94, -0.12), 0.05);
      k.beam(at(0.95, -0.14), at(0.7, -0.14), 0.045); k.roller(at(0.76, -0.074), 0.44, 0.05);
      const [, fy, fz] = at(0.94, 0.16), front = 0.52, rear = -0.98;
      k.beam([0, 0.035, rear], [0, 0.035, front], 0.07);
      k.beam(at(0.33, 0.17), [0, 0.05, 0.3], 0.07); k.beam([0, fy, fz], [0, 0.05, fz + 0.02], 0.07);
      for (const z of [rear, front]) { k.box(0.62, 0.06, 0.08, [0, 0.032, z]); for (const s of [-1, 1]) k.box(0.05, 0.064, 0.085, [s * 0.3, 0.032, z], { m: 'rubber' }); }
      k.disc(at(0.42, 0.16, 0.05), 0.022, 0.05, [1, 0, 0], 'accent');
    },
  };
}

/** Cable pull through: the back faces the tower, the rope runs between the legs. In the poses `theta` = angle of the long arms (negative = towards the tower). */
function pullThrough({ w = 0.21, yaw = 18, pulley = [0.12, -1.2] } = {}) {
  const legs = { foot: [w, 0, 0], yaw }, x = 0.05, reach = 0.635;
  return {
    view: { yaw: 62, pitch: 9, pad: 0.1, alt: 100, at: [0, 0.84, -0.32], include: [[0, 0, -1.42], [0, 1.3, -1.42]] },
    poses: {
      a: { pelvis: { p: [0, 0.93, 0.01], r: [5, 0, 0] }, spine: [0, 0, 0], chest: [-3, 0, 0], neck: [0, 0, 0], legs, theta: 9, tilt: 14 },
      b: { pelvis: { p: [0, 0.87, -0.3], r: [66, 0, 0] }, spine: [0, 0, 0], chest: [-3, 0, 0], neck: [-24, 0, 0], legs, theta: -41, tilt: -8 },
    },
    seq: downUp('Hüfte weit zurückschieben', 'Hüfte nach vorn schieben', { d: 2, u: 1.2, hold: 0.35, top: 0.7, holdLabel: 'Hände zwischen den Beinen' }).map((q, i) => (i === 3 ? [q[0], q[1], 'Aufrecht, Gesäß anspannen'] : q)),
    drive(p) {
      softKnees(p, 0.838);
      const s = probe.solve(p).b.uarmL.p, l = Math.sqrt(reach * reach - (x - s.x) ** 2);
      p.arms = { grip: [x, s.y - l * cos(p.theta), s.z + l * sin(p.theta)], thumb: [0, sin(p.tilt), cos(p.tilt)], pole: [0.8, 0, -0.6] };
    },
    gear(k) {
      let hands; k.onAfter((rig) => { hands = rig.gripMid(); });
      const t = k.tower({ at: [0, 0, pulley[1] - 0.2], pulley: pulley[0], h: 2.05 });
      k.cable(t, k.attachment('rope', { towards: () => (hands ? t.point.clone().sub(hands) : t.point.clone().setY(0)) }));
    },
    thumb: 2.1,
  };
}

/** Kettlebell with a handle wide enough for two hands. The bell hangs in line with the arms. */
function twoHandBell(k, r = 0.1) {
  const g = k.groupAt(), y = -r - 0.05, ball = k.disc([0, y, 0], r, r * 2, [0, 0, 1], 'rubber', g);
  ball.geometry.dispose(); ball.geometry = new SphereGeometry(r, 28, 20);
  k.disc([0, y - r * 0.93, 0], r * 0.5, 0.02, [0, 1, 0], 'rubber', g);
  for (const s of [-1, 1]) k.disc([0, y, s * r * 0.97], r * 0.5, 0.012, [0, 0, 1], 'accent', g);
  k.tube([[-0.066, y + 0.06, 0], [-0.093, -0.045, 0], [-0.078, 0, 0], [0.078, 0, 0], [0.093, -0.045, 0], [0.066, y + 0.06, 0]], 0.0155, 'steel', g);
  const up = new Vector3(0, 1, 0), mid = (rig) => rig.b.uarmL.p.clone().add(rig.b.uarmR.p).multiplyScalar(0.5);
  k.onAfter((rig) => { const h = rig.gripMid(); g.position.copy(h); g.quaternion.setFromUnitVectors(up, mid(rig).sub(h).normalize()); });
}

/** Two-handed kettlebell swing on a clock. The hips drive the bell, so they are straight before the arms arrive at the top, and on the way down
 *  the arms fall first. arm: angle of the long arms (negative = through the legs), up: 0 = hinged, 1 = standing. */
function kettlebellSwing({ w = 0.222, yaw = 20 } = {}) {
  const legs = { foot: [w, 0, 0], yaw }, x = 0.043, reach = 0.632, len = 2.3;
  const line = timeline([[0.95, 'Hüfte explosiv strecken'], [1.2, 'Aufrecht, Gesäß fest'], [1.7, 'Arme zuerst fallen lassen'], [len, 'Hüfte weit zurückschieben']]);
  const arm = [[0, -46], [0.12, -44], [0.45, 6], [1, 85], [1.12, 85], [1.72, 12], [2.18, -43], [len, -46]];
  const up = [[0, 0], [0.12, 0.05], [0.62, 1], [1.45, 1], [2.18, 0.05], [len, 0]];
  return {
    view: { yaw: 68, pitch: 8, pad: 0.16, alt: 25 },
    poses: line.poses, seq: line.seq, thumb: 1.05,
    drive(p) {
      const t = line.now(p), u = track(t, up), th = track(t, arm);
      Object.assign(p, { pelvis: { p: [0, lerp(0.79, 0.93, u), lerp(-0.3, 0, u)], r: [lerp(64, -1, u), 0, 0] }, spine: [0, 0, 0], chest: [-3, 0, 0], neck: [lerp(-22, 0, u), 0, 0], legs });
      softKnees(p);
      const s = probe.solve(p).b.uarmL.p, l = Math.sqrt(reach * reach - (x - s.x) ** 2);
      p.arms = { grip: [x, s.y - l * cos(th), s.z + l * sin(th)], thumb: [-1, 0, 0], pole: [0.8, 0.1, -0.3] };
    },
    gear: (k) => twoHandBell(k),
  };
}

// ---------- leg curls ----------

/** One leg curl machine per kind. hip: [y, z] of the hip joint, trunk / thigh: their pitch as in along(), range: knee flexion from start to end.
 *  The lever turns about the knees, so gear only builds the frame around the figure. T = along the thigh, B = along the trunk (l negative = up the back). */
const CURL = {
  lying: {
    hip: [0.8, 0.02], trunk: 101, thigh: 82, range: [6, 126],
    pose: { spine: [-2, 0, 0], chest: [-2, 0, 0], neck: [-14, 0, 0], arms: { grip: [0.25, 0.5, 0.74], thumb: [0, 1, 0.3], pole: [0.35, -1, -0.5] } },
    view: { yaw: 66, pitch: 10, pad: 0.14, alt: 112, at: [0, 0.66, -0.02] },
    seq: ['Fersen zum Gesäß ziehen', 'Hüfte bleibt auf dem Polster', 'Langsam ablassen'],
    gear(k, T, B, [, ky, kz]) {
      k.pad(0.42, 0.07, 0.44, B(-0.24, 0.155), { rot: [90 + this.trunk, 0, 0] }); k.pad(0.42, 0.07, 0.33, T(0.185, 0.112), { rot: [90 + this.thigh, 0, 0] });
      const f = B(-0.36, 0.21), r = T(0.2, 0.17);
      k.beam(B(-0.44, 0.215), B(-0.02, 0.215), 0.06); k.beam(T(-0.02, 0.17), T(0.33, 0.17), 0.06);
      k.beam([0, 0.03, -0.62], [0, 0.03, 0.72], 0.07); k.beam([0, 0.05, f[2] + 0.1], f, 0.07); k.beam([0, 0.05, r[2] - 0.08], r, 0.07);
      for (const z of [-0.6, 0.7]) { k.box(0.62, 0.06, 0.08, [0, 0.032, z]); for (const s of [-1, 1]) k.box(0.05, 0.064, 0.085, [s * 0.3, 0.032, z], { m: 'rubber' }); }
      k.beams([T(0.3, 0.17), T(0.3, 0.17, 0.275), [0.275, ky, kz]], 0.045);
      for (const s of [-1, 1]) { // handles in front of the shoulders
        k.beams([[0, 0.36, 0.55], [s * 0.25, 0.36, 0.74]], 0.035, 'dark'); k.rod([s * 0.25, 0.37, 0.7], [s * 0.25, 0.58, 0.763], 0.016, 'rubber');
      }
      k.beam([0, 0.05, 0.6], [0, 0.37, 0.55], 0.05);
      return k.stack({ at: [-0.62, 0, 0.12], yaw: 90, h: 1.35 });
    },
  },
  seated: {
    hip: [0.728, 0], trunk: -20, thigh: -90, range: [4, 112],
    pose: { spine: [0, 0, 0], neck: [14, 0, 0], arms: { grip: [0.235, 0.86, 0.315], thumb: [-1, 0, 0], pole: [1, -0.5, -0.4] } },
    view: { yaw: 66, pitch: 9, pad: 0.1, alt: 90, include: [[0.29, 0, 0.6], [-0.29, 0, 0.6], [0.21, 0, -0.9], [-0.21, 0, -0.9], [0, 1.48, -0.83]] },
    seq: ['Fersen unter den Sitz ziehen', 'Oberschenkel bleiben fest', 'Bis fast gestreckt zurück'],
    gear(k, T, B, [, ky, kz]) {
      const y = ky - 0.108;
      k.pad(0.44, 0.08, 0.38, [0, y - 0.04, 0.1]); k.pad(0.44, 0.08, 0.66, B(-0.34, -0.158), { rot: [90 + this.trunk, 0, 0] });
      for (const s of [-1, 1]) {
        k.beam([s * 0.29, 0.03, -0.42], [s * 0.29, 0.03, 0.6]); k.beam([s * 0.29, 0.03, 0.42], [s * 0.29, ky, kz], 0.05); k.beam([s * 0.29, 0.03, -0.32], [s * 0.29, y - 0.05, -0.16], 0.05);
        k.beam([s * 0.29, y - 0.06, -0.2], [s * 0.29, y - 0.06, kz], 0.05);
        k.beam([s * 0.29, y - 0.06, 0.24], [s * 0.31, ky + 0.13, 0.315], 0.035, 'dark'); // yoke of the thigh roller
        k.rod([s * 0.19, ky + 0.13, 0.315], [s * 0.285, ky + 0.13, 0.315], 0.017, 'rubber'); // grip beside it
      }
      k.beam([-0.29, y - 0.1, 0.02], [0.29, y - 0.1, 0.02], 0.05); k.beam([-0.29, 0.03, -0.42], [0.29, 0.03, -0.42]); k.beam(B(-0.62, -0.215), [0, 0.05, -0.42], 0.055);
      k.rod([-0.31, ky + 0.13, 0.315], [0.31, ky + 0.13, 0.315], 0.014); k.roller([0, ky + 0.13, 0.315], 0.36, 0.06);
      return k.stack({ at: [0, 0, -0.78], h: 1.45 });
    },
  },
  standing: {
    single: true, hip: [0.985, 0], trunk: 24, thigh: 3, range: [8, 112],
    pose: { spine: [2, 0, 0], chest: [-2, 0, 0], neck: [-8, 0, 0], legR: { foot: [0.1, 0.06, -0.02], yaw: 6 }, arms: { grip: [0.24, 1.14, 0.5], thumb: [0, 1, 0.45], pole: [0.8, -1, -0.3] } },
    view: { yaw: 70, pitch: 8, pad: 0.08, alt: 125, include: [[0.21, 0, 0.87], [-0.21, 0, 0.87], [0.28, 0, -0.44], [-0.28, 0, -0.44]] },
    seq: ['Linke Ferse hochziehen', 'Oberschenkel bleibt am Polster', 'Langsam ablassen'],
    gear(k, T, B, [, ky, kz]) {
      k.pad(0.36, 0.07, 0.36, B(-0.26, 0.168), { rot: [90 + this.trunk, 0, 0] }); k.pad(0.17, 0.07, 0.2, T(0.27, 0.107, 0.1), { rot: [90 + this.thigh, 0, 0] }); // the thigh pad is only there for the working leg
      k.box(0.24, 0.06, 0.42, [-0.13, 0.03, 0.02], { m: 'dark' }); // step for the standing leg
      k.beam([0, 0.03, -0.4], [0, 0.03, 0.75], 0.07); k.beam([0, 0.05, 0.36], [0, 1.08, 0.36], 0.07); k.beam([0, 1.08, 0.36], B(-0.26, 0.2), 0.05); k.beams([[0, T(0.27)[1], 0.36], T(0.27, 0.25, 0.1), T(0.27, 0.14, 0.1)], 0.045);
      k.box(0.56, 0.06, 0.08, [0, 0.032, -0.4]);
      k.beams([[0, ky - 0.1, 0.36], [0.24, ky - 0.1, 0.3], [0.24, ky, kz]], 0.045);
      for (const s of [-1, 1]) { k.beam([0, 1.06, 0.38], [s * 0.24, 1.06, 0.464], 0.035, 'dark'); k.rod([s * 0.24, 1.05, 0.46], [s * 0.24, 1.23, 0.54], 0.016, 'rubber'); }
      return k.stack({ at: [0, 0, 0.72], yaw: 180, h: 1.45 });
    },
  },
};
function legCurl({ kind = 'lying' } = {}) {
  const m = CURL[kind], [hy, hz] = m.hip, T = along(hy, hz, m.thigh), knee = T(DIM.thigh), [lo, hi] = m.range;
  const body = mix({ pelvis: { p: [0, hy, hz], r: [m.trunk, 0, 0] } }, m.pose), [up, hold, down] = m.seq;
  let lever, stack;
  return {
    view: m.view,
    poses: { a: mix(body, { k: lo }), b: mix(body, { k: hi }) },
    drive(p) {
      const leg = { el: m.trunk - m.thigh, az: 0, rot: 0, knee: p.k, ankle: -4 };
      if (m.single) p.legL = leg; else p.legs = leg;
      lever.set(m.thigh + p.k); stack.lift(0.32 * (p.k - lo) / (hi - lo));
    },
    seq: upDown(up, down, { u: 1.2, d: 2, hold: 0.45, rest: 0.35, holdLabel: hold }),
    gear(k) {
      stack = m.gear(k, T, along(hy, hz, m.trunk), knee);
      // lever in the frame of a shin that hangs straight down: arm outside of the left calf, roller behind the ankles
      const x = m.single ? 0.215 : 0.245, w = m.single ? 0.2 : 0.42;
      lever = k.lever(knee);
      k.disc([x, 0, 0], 0.045, 0.035, [1, 0, 0], 'accent', lever.group);
      k.beams([[x, 0, 0], [x, -0.08, -0.1], [x, -0.345, -0.1]], 0.032, 'frame', lever.group);
      k.roller([x - 0.02 - w / 2, -0.345, -0.1], w, 0.05, lever.group); k.rod([x - 0.03, -0.345, -0.1], [x + 0.02, -0.345, -0.1], 0.015, 'steel', lever.group);
    },
  };
}

/** Leg curl on the back with the heels on a big ball. In the poses `lift` = how far the hips are above the shoulders (degrees), `z` = place of the ball.
 *  The legs are turned about the hips until heel or calf touch the ball. */
function ballCurl({ r = 0.275 } = {}) {
  const S = [0.134, -0.5], arms = { palm: [0.46, 0.008, -0.02], fingers: [0.35, 0, 1], thumb: [-1, 0, 0.35], pole: [1, 0, -0.3] };
  let ball;
  return {
    view: { yaw: 68, pitch: 10, pad: 0.07, alt: 110, include: [[0.35, 0, -1], [-0.35, 0, -1], [0, r, 0.83 + r], [0, 0, 0.83 + r]] },
    poses: { a: { lift: 23, k: 6, z: 0.83, ankle: -6 }, b: { lift: 50, k: 84, z: 0.46, ankle: 14 } },
    drive(p) {
      Object.assign(p, rollUp(p.lift, S, { arms, hands: 'open' }));
      const c = [r, p.z], gap = (rig, bone, y, z, own) => { const q = rig.at(bone, [0, y, z]); return Math.hypot(q.y - c[0], q.z - c[1]) - r - own; };
      let lo = -20, hi = 120;
      for (let i = 0; i < 22; i++) {
        const el = (lo + hi) / 2; p.legs = { el, az: 0, rot: 0, knee: p.k, ankle: p.ankle };
        const rig = probe.solve(p), d = Math.min(gap(rig, 'footL', -0.045, -0.03, 0.037), ...[0.15, 0.22, 0.29, 0.36, 0.4].map((l) => gap(rig, 'shinL', -l, 0, l > 0.33 ? 0.045 : 0.06)));
        if (d > 0) hi = el; else lo = el;
      }
      ball.position.set(0, r, p.z); ball.rotation.x = p.z / r;
    },
    seq: upDown('Fersen zum Gesäß ziehen', 'Ball langsam ausrollen', { u: 1.3, d: 1.9, hold: 0.4, rest: 0.4, holdLabel: 'Hüfte hoch halten' }).map((q, i) => (i === 3 ? [q[0], q[1], 'Körper bleibt gestreckt'] : q)),
    gear(k) { k.floorMat({ at: [0, 0, -0.42], d: 1.15 }); ball = k.ball({ r }); },
  };
}

// ---------- hip thrusts ----------

/** Flat bench standing crosswise, z = its front edge. */
function crossBench(k, { y, z = 0, w = 0.3, len = 1.1 }) {
  k.pad(len, 0.07, w, [0, y - 0.035, z - w / 2]); k.box(len * 0.8, 0.04, 0.06, [0, y - 0.09, z - w / 2]);
  for (const s of [-1, 1]) { k.beam([s * len * 0.36, 0.05, z - w / 2], [s * len * 0.36, y - 0.08, z - w / 2], 0.06); k.box(0.06, 0.05, 0.42, [s * len * 0.36, 0.026, z - w / 2]); }
}

/** Hip thrust with the shoulder blades on a support. The trunk turns about that support, its pitch `lean` is the only free number of the poses.
 *  load: 'none' (arms crossed), 'bar' or 'machine' (plate loaded lever with a hip pad, the back pad turns with the trunk).
 *  single: only the left foot is on the floor, the right thigh keeps its angle in the hip. */
function hipThrust({ load = 'none', single = false, w = single ? 0.05 : 0.16, yaw = single ? 3 : 14 } = {}) {
  const machine = load === 'machine', low = -42, top = -91;
  const [ey, ez] = machine ? [0.47, -0.05] : [0.42, 0], behind = machine ? 0.165 : 0.115; // turning point: edge of the bench or axle of the back pad
  const legs = machine ? { foot: [w, 0.1, 0.8], yaw, pitch: -14 } : { foot: [w, 0, 0.79], yaw };
  const thick = machine ? 0.145 : 0.13; // from the hip joint to the middle of the weight, measured across trunk and thighs
  const crease = (p) => creaseOf(p, thick);
  const body = (lean, neck = 0) => {
    const o = along(0, 0, lean)(-0.385, -behind);
    return { pelvis: { p: [0, ey - o[1], ez - o[2]], r: [lean, 0, 0] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [neck, 0, 0], ...(single ? { legL: legs, legR: { el: 92, az: 0, rot: 0, knee: 88, ankle: 4 } } : { legs }) };
  };
  const axle = axleOf(...[low, (low + top) / 2, top].map((l) => crease(body(l)))), reach = Math.hypot(crease(body(top))[0] - axle[0], crease(body(top))[1] - axle[1]);
  let lever, back;
  return {
    // with the bar further from the front, otherwise the near plate hides the hips
    view: load === 'bar' ? { yaw: 42, pitch: 14, pad: 0.05, alt: 90, include: [[1.05, 0.67, 0.38], [-1.05, 0.67, 0.38]] } : { yaw: 62, pitch: 10, pad: machine ? 0.15 : 0.09, alt: 90, include: machine ? [[0.33, 0, 1.09], [-0.33, 0, 1.09], [0.33, 0, -0.49], [0, 1.12, 0.45]] : [[0.55, 0.42, -0.3], [-0.55, 0.42, -0.3]] },
    poses: { a: { lean: low, neck: 14 }, b: { lean: top, neck: 36 } },
    drive(p) {
      Object.assign(p, body(p.lean, p.neck));
      if (load === 'none') return void Object.assign(p, CROSS);
      const [y, z] = crease(p);
      if (!machine) p.arms = { grip: [0.33, y, z], thumb: [-1, 0, 0], pole: [1, 0.05, -0.1] };
      else { p.arms = { grip: [0.36, 0.34, 0.25], thumb: [0, 0, 1], pole: [0.45, 0, -1] }; lever.set(-Math.atan2(y - axle[0], z - axle[1]) * 180 / Math.PI); back.rotation.x = (p.lean + 90) * Math.PI / 180; }
    },
    seq: upDown(single ? 'Über die Ferse hochdrücken' : 'Hüfte kraftvoll nach oben schieben', 'Kontrolliert absenken', { u: 1.1, d: 1.7, hold: 0.7, rest: 0.3, holdLabel: single ? 'Becken gerade halten' : 'Gesäß fest, Rippen tief' }),
    gear(k) {
      if (!machine) {
        crossBench(k, { y: ey });
        if (load === 'bar') { k.barbell(); const s = k.roller([0, 0, 0], 0.4, 0.042); k.onAfter((rig) => s.position.copy(rig.gripMid())); }
        return;
      }
      back = k.groupAt([0, ey, ez]); k.pad(0.46, 0.09, 0.32, [0, 0, 0], { parent: back }); k.box(0.3, 0.03, 0.2, [0, -0.055, 0], { parent: back });
      k.beam([0, 0.05, ez - 0.1], [0, ey - 0.06, ez], 0.08); k.beam([0, 0.035, -0.45], [0, 0.035, 1.05], 0.07);
      k.box(0.62, 0.03, 0.42, [0, 0.098, 0.87], { rot: [-14, 0, 0], m: 'dark' });
      for (const z of [-0.45, 1.05]) k.box(0.66, 0.06, 0.08, [0, 0.032, z]);
      k.beam([-0.5, 0.035, axle[1]], [0.5, 0.035, axle[1]], 0.06);
      lever = k.lever([0, ...axle]);
      for (const s of [-1, 1]) {
        k.beam([s * 0.505, 0.035, axle[1]], [s * 0.505, ...axle], 0.055); k.disc([s * 0.445, ...axle], 0.045, 0.07, [1, 0, 0], 'accent');
        k.beams([[s * 0.36, 0.035, axle[1]], [s * 0.36, 0.035, 0.25], [s * 0.36, 0.3, 0.25]], 0.04, 'dark'); k.rod([s * 0.36, 0.34, 0.18], [s * 0.36, 0.34, 0.33], 0.017, 'rubber'); k.beam([s * 0.36, 0.3, 0.25], [s * 0.36, 0.33, 0.25], 0.03, 'dark');
        k.beam([s * 0.43, 0, 0], [s * 0.43, 0, reach + 0.03], 0.04, 'frame', lever.group); k.beam([s * 0.43, 0, reach], [s * 0.43, 0.2, reach + 0.03], 0.036, 'frame', lever.group);
        loadPlates(k, s, 0.47, 0.2, reach + 0.03, lever.group, [0.17]);
      }
      k.rod([-0.43, 0, reach], [0.43, 0, reach], 0.018, 'steel', lever.group); k.roller([0, 0, reach], 0.42, 0.058, lever.group);
    },
  };
}

/** Glute bridge on the floor, the shoulders stay on the mat. In the poses `lift` = angle of the pelvis above the floor.
 *  frog: soles together, knees out, short range, a dumbbell lies across the hips. Otherwise a padded bar in the hip crease. */
function gluteBridge({ frog = false } = {}) {
  const S = [0.134, -0.5], mat = 0.018, r = 0.075, half = 0.165; // r / half: head and half length of the dumbbell
  const legs = frog ? { foot: [0.004, mat + 0.046, 0.32], yaw: 0, roll: -90, pole: [1, 0.75, 0] } : { foot: [0.15, mat, 0.36], yaw: 10 };
  let bell;
  return {
    view: frog ? { yaw: 38, pitch: 17, pad: 0.1, alt: 90 } : { yaw: 42, pitch: 15, pad: 0.06, alt: 90, include: [[1.02, 0.5, -0.1], [-1.02, 0.5, -0.1], [1.02, 0.03, -0.1]] },
    poses: frog ? { a: { lift: 3 }, b: { lift: 26 } } : { a: { lift: 0 }, b: { lift: 32 } },
    drive(p) {
      Object.assign(p, rollUp(p.lift, S, { legs }));
      if (!frog) { const [y, z] = creaseOf(p, 0.13); p.arms = { grip: [0.5, y, z], thumb: [-1, 0, 0], pole: [1, -0.4, 0.1] }; return; }
      const a = along(p.pelvis.p[1], p.pelvis.p[2], p.pelvis.r[0]), [, y, z] = a(-0.03, 0.12 + r);
      bell.position.set(0, y, z);
      p.arms = { palm: [half + 0.012, y, z], fingers: a(1, 0.25).map((v, i) => v - a(0)[i]), thumb: a(0, 1).map((v, i) => v - a(0)[i]), pole: [1, -0.6, -0.2] }; p.hands = 'open';
    },
    seq: frog ? upDown('Hüfte hochdrücken, Knie außen', 'Kurz und kontrolliert absenken', { u: 0.8, d: 1, hold: 0.6, rest: 0.25, holdLabel: 'Gesäß fest anspannen' })
      : upDown('Hüfte zur geraden Linie heben', 'Langsam absenken', { u: 1.1, d: 1.7, hold: 1, rest: 0.35, holdLabel: 'Oben halten, Gesäß anspannen' }),
    gear(k) {
      k.floorMat({ at: [0, 0, -0.18], d: 1.5 });
      if (frog) { bell = k.add(k.dumbbellMesh({ r, w: 0.095, handle: 2 * half - 0.19 })); bell.rotation.y = Math.PI / 2; return; }
      k.barbell(); const s = k.roller([0, 0, 0], 0.4, 0.042); k.onAfter((rig) => s.position.copy(rig.gripMid()));
    },
  };
}

// ---------- one leg against the cable ----------

const { atan2, hypot, tan, PI } = Math;
/** Long leg that swings out of the hip. front / side = its angle in the pelvis, seen from the side and from the front (negative = back, inwards). */
const swingLeg = (front, side, o) => { const z = tan(front * PI / 180), x = tan(side * PI / 180); return { el: atan2(hypot(x, z), 1) * 180 / PI, az: atan2(x, z) * 180 / PI, rot: 0, ...o }; };

const HIP_R = { armR: { space: 'pelvis', palm: [0.158, 0.08, 0.02], fingers: [0, -0.55, 0.85], thumb: [0, 0.85, 0.55], pole: [1, 0.1, -0.5] }, handR: 'open' };
const HIP_L = { armL: HIP_R.armR, handL: 'open' };
const STEP = 0.07; // low step under the standing leg, so the working leg swings past without touching the floor

/** The left ankle hangs on a low pulley. tower: foot of the tower and its yaw, rail: handle on the tower, as two points of the rod and the stand-offs to the frame,
 *  front / side / bend in the poses describe the working leg (see swingLeg). */
const CABLE_LEG = {
  back: {
    tower: { at: [0, 0, 1], yaw: 180 }, rail: [[-0.25, 1.16, 0.66], [0.25, 1.16, 0.66]], post: (p, s) => [s * 0.17, p[1], 0.98],
    body: { neck: [-6, 0, 0], arms: { grip: [0.17, 1.16, 0.66], thumb: [-1, 0, 0], pole: [0.6, -1, -0.2] } },
    a: { pelvis: { p: [-0.05, STEP + 0.925, -0.06], r: [24, 0, 0] }, front: 46, side: 0, bend: 10 }, b: { pelvis: { p: [-0.05, STEP + 0.925, -0.08], r: [30, 0, 0] }, front: -14, side: 2, bend: 8 },
    view: { yaw: 82, pitch: 8, pad: 0.08, alt: 140, include: [[0, 0, 1.12], [0, 1.7, 1.12]] },
    seq: ['Bein gestreckt nach hinten führen', 'Gesäß fest, kein Hohlkreuz', 'Langsam zurück nach vorn'],
  },
  out: {
    tower: { at: [-1, 0, 0.26], yaw: 90 }, rail: [[-0.66, 1.02, 0.09], [-0.66, 1.32, 0.09]], post: (p) => [-0.98, p[1], 0.09],
    body: { neck: [0, 0, 0], armR: { grip: [0.66, 1.16, 0.09], thumb: [0, 1, 0], pole: [0.2, -1, -0.5] }, ...HIP_L },
    a: { pelvis: { p: [-0.07, STEP + 0.928, 0], r: [2, 0, 0] }, front: 7, side: 0, bend: 6 }, b: { pelvis: { p: [-0.075, STEP + 0.928, 0], r: [2, 0, 4] }, front: 4, side: 36, bend: 4 },
    view: { yaw: 16, pitch: 8, pad: 0.08, alt: 100, include: [[-1.1, 0, 0.26], [-1.1, 1.7, 0.26]] },
    seq: ['Bein gestreckt zur Seite führen', 'Oberkörper bleibt aufrecht', 'Langsam zurück zur Mitte'],
  },
  in: {
    tower: { at: [1.08, 0, 0.1], yaw: -90 }, rail: [[0.7, 1.1, -0.07], [0.7, 1.4, -0.07]], post: (p) => [1.06, p[1], -0.07],
    body: { neck: [0, 0, 0], armL: { grip: [0.7, 1.25, -0.07], thumb: [0, 1, 0], pole: [0.2, -1, -0.4] }, ...HIP_R },
    a: { pelvis: { p: [-0.065, STEP + 0.928, 0], r: [2, 0, 0] }, front: 4, side: 33, bend: 4 }, b: { pelvis: { p: [-0.075, STEP + 0.928, 0], r: [2, 0, 0] }, front: 26, side: -13, bend: 6 },
    view: { yaw: -14, pitch: 8, pad: 0.08, alt: 30, include: [[1.18, 0, 0.1], [1.18, 1.7, 0.1]] },
    seq: ['Bein vor das Standbein ziehen', 'Becken bleibt gerade', 'Langsam zur Seite öffnen'],
  },
};
function cableLeg({ kind = 'back' } = {}) {
  const m = CABLE_LEG[kind], [up, hold, down] = m.seq;
  const body = mix({ spine: [0, 0, 0], chest: [-2, 0, 0], legR: { foot: [0.11, STEP, 0], yaw: 8 } }, m.body);
  return {
    view: m.view,
    poses: { a: mix(body, m.a), b: mix(body, m.b) },
    drive(p) { p.legL = swingLeg(p.front, p.side, { knee: p.bend, ankle: -4 }); },
    seq: upDown(up, down, { u: 1.2, d: 1.8, hold: 0.45, rest: 0.3, holdLabel: hold }),
    gear(k) {
      k.box(0.18, STEP, 0.36, [-0.12, STEP / 2, 0.055], { m: 'rubber' });
      const t = k.tower({ ...m.tower, pulley: 0.13, h: 1.95 }); k.cable(t, k.cuff('L'));
      k.rod(...m.rail, 0.0165, 'rubber');
      m.rail.forEach((p, i) => { const q = m.post(p, i ? 1 : -1); k.rod([q[0] === p[0] ? p[0] : kind === 'back' ? q[0] : p[0], p[1], p[2]], q, 0.013, 'dark'); });
    },
  };
}

/** Standing kickback machine: chest on a pad, the left foot pushes a plate back and up. The plate hangs on a lever and turns freely with the sole. */
function kickbackMachine({ lean = 44, plat = 0.09 } = {}) {
  const hip = [plat + 0.905, 0], at = along(...hip, lean), X = 0.098;
  /** Sole [y, z] and its pitch for a leg given by the angles of thigh and shin in the room (positive = forward). */
  const sole = (thigh, shin, pitch) => [hip[0] - DIM.thigh * cos(thigh) - DIM.shin * cos(shin) - DIM.ankle * cos(pitch), hip[1] + DIM.thigh * sin(thigh) + DIM.shin * sin(shin) - DIM.ankle * sin(pitch)];
  const [pa, pb] = [52, 46], A = sole(42, -58, pa), B = sole(-48, -56, pb);
  // axle on the middle perpendicular of both end points, beside the hips
  const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], d = [B[0] - A[0], B[1] - A[1]], P = [mid[0] - d[1] * 0.85, mid[1] + d[0] * 0.85];
  const R = hypot(A[0] - P[0], A[1] - P[1]), turn = ([y, z]) => -atan2(z - P[1], P[0] - y) * 180 / PI, from = turn(A), to = turn(B);
  const body = { pelvis: { p: [0, ...hip], r: [lean, 0, 0] }, spine: [0, 0, 0], chest: [-2, 0, 0], neck: [-14, 0, 0], legR: { foot: [0.1, plat, 0.05], yaw: 6 }, arms: { grip: [0.2, 1.17, 0.74], thumb: [-0.25, 1, 0.3], pole: [0.8, -1, 0] } };
  let lever, plate, stack;
  return {
    view: { yaw: 80, pitch: 9, pad: 0.08, alt: 130, include: [[0, 0, 1.2], [0, 1.4, 1.2]] },
    poses: { a: mix(body, { k: from, tilt: pa }), b: mix(body, { k: to, tilt: pb }) },
    drive(p) {
      lever.set(p.k); stack.lift(0.3 * (p.k - from) / (to - from));
      const q = lever.world([0, -R, 0]); plate.position.set(X, q.y, q.z); plate.rotation.x = p.tilt * PI / 180;
      p.legL = { foot: [X, q.y, q.z], yaw: 0, pitch: p.tilt, pole: [0.05, -0.2, 1] };
    },
    seq: upDown('Platte nach hinten wegdrücken', 'Knie langsam zur Brust', { u: 1.2, d: 1.8, hold: 0.45, rest: 0.3, holdLabel: 'Gesäß fest, Rücken gerade' }),
    gear(k) {
      k.pad(0.34, 0.08, 0.42, at(-0.34, 0.175), { rot: [90 + lean, 0, 0] });
      const c = at(-0.34, 0.24), F = 0.62; // post of the chest pad
      k.beam(c, [0, 0.86, F], 0.06); k.beam([0, 0.05, F], [0, 1.02, F], 0.08); k.beam([0, 1.0, F], [0, 1.0, 1.02], 0.06);
      for (const s of [-1, 1]) { k.beam([0, 1.0, F + 0.03], [s * 0.2, 1.06, 0.7], 0.035, 'dark'); k.rod([s * 0.21, 1.06, 0.705], [s * 0.185, 1.28, 0.775], 0.017, 'rubber'); }
      // platform for the standing leg, base frame, post of the axle on the far side
      k.box(0.26, plat, 0.44, [-0.12, plat / 2, 0.1], { m: 'dark' }); k.box(0.24, 0.006, 0.42, [-0.12, plat, 0.1], { m: 'rubber' });
      k.beam([-0.31, 0.035, -0.5], [-0.31, 0.035, F], 0.06); k.beam([-0.31, 0.035, F], [0.31, 0.035, F], 0.06); k.beam([0, 0.035, F], [0, 0.035, 1.05], 0.07); k.beam([-0.31, 0.035, -0.5], [0.05, 0.035, -0.5], 0.06);
      k.beam([-0.31, 0.05, P[1]], [-0.31, P[0], P[1]], 0.06); k.beam([-0.31, 0.05, P[1] + 0.42], [-0.31, P[0] - 0.15, P[1]], 0.045);
      k.rod([-0.34, ...P], [0.27, ...P], 0.024);
      stack = k.stack({ at: [0, 0, 1.12], yaw: 180, h: 1.45 });
      lever = k.lever([0, ...P]); const g = lever.group;
      k.disc([0.245, 0, 0], 0.05, 0.045, [1, 0, 0], 'accent', g); k.beam([0.245, 0.02, 0], [0.245, -R, 0], 0.042, 'frame', g); k.rod([0.245, -R, 0], [0.19, -R, 0], 0.018, 'steel', g);
      plate = k.groupAt([X, 0, 0]); k.box(0.17, 0.022, 0.32, [0, -0.012, 0.055], { m: 'dark', parent: plate }); k.box(0.03, 0.05, 0.1, [0.09, -0.01, 0], { m: 'dark', parent: plate });
    },
  };
}

// ---------- abductor and adductor machine ----------

/** Seated hip machine: both legs turn about upright axles under the hip joints. add: pads on the inside, the legs close. Otherwise the pads sit outside and the legs open.
 *  range: angle of each leg at the start and at the end (0 = straight ahead). */
function hipMachine({ add = false, range = add ? [48, 6] : [4, 42], lean = add ? -14 : -18 } = {}) {
  const seat = 0.5, hip = seat + 0.108, [from, to] = range, B = along(hip, 0, lean), side = add ? -1 : 1;
  const shin = 12, foot = [0, hip - DIM.shin * cos(shin) - DIM.ankle, DIM.thigh + DIM.shin * sin(shin)];
  const body = { pelvis: { p: [0, hip, 0], r: [lean, 0, 0] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [8, 0, 0], arms: { grip: [0.33, 0.62, 0.0], thumb: [0, 0.15, 1], pole: [0.8, 0, -1] } };
  let L, R, stack;
  return {
    view: { yaw: 32, pitch: 20, pad: 0.06, alt: 0, include: [[0.3, 0, 0.6], [-0.3, 0, 0.6], [0.2, 1.4, -0.85], [-0.2, 1.4, -0.85]] },
    poses: { a: mix(body, { k: from }), b: mix(body, { k: to }) },
    drive(p) {
      L.set(p.k); R.set(-p.k); stack.lift(0.28 * (p.k - from) / (to - from));
      p.legs = { foot: L.world(foot).toArray(), yaw: p.k, pole: L.dir([0, 0.4, 1]).toArray() };
    },
    seq: add ? upDown('Knie kraftvoll zusammendrücken', 'Langsam in die Dehnung öffnen', { u: 1.2, d: 1.9, hold: 0.45, rest: 0.4, holdLabel: 'Kurz zusammenhalten' })
      : upDown('Knie nach außen drücken', 'Langsam wieder schließen', { u: 1.2, d: 1.9, hold: 0.5, rest: 0.3, holdLabel: 'Außen kurz halten' }),
    gear(k) {
      k.pad(0.42, 0.08, 0.4, [0, seat - 0.04, 0.06]); k.pad(0.4, 0.08, 0.68, B(-0.35, -0.158), { rot: [90 + lean, 0, 0] });
      k.beam([0, 0.035, -0.8], [0, 0.035, 0.42], 0.07); k.beam([0, 0.05, 0.06], [0, seat - 0.08, 0.06], 0.09); k.beam(B(-0.62, -0.215), B(-0.05, -0.215), 0.05); k.beam([0, 0.05, -0.42], B(-0.32, -0.23), 0.06);
      k.box(0.5, 0.06, 0.08, [0, 0.032, 0.42]); k.beam([-0.33, seat - 0.13, -0.05], [0.33, seat - 0.13, -0.05], 0.05);
      for (const s of [-1, 1]) { // handles beside the seat
        k.beam([s * 0.33, seat - 0.13, -0.05], [s * 0.33, 0.6, -0.05], 0.035, 'dark'); k.rod([s * 0.33, 0.604, -0.09], [s * 0.33, 0.632, 0.09], 0.0165, 'rubber');
      }
      stack = k.stack({ at: [0, 0, -0.8], h: 1.45 });
      const arm = (s) => {
        const l = k.lever([s * DIM.hip[0], 0, 0], [0, 1, 0]), g = l.group, x = s * side * 0.092, h = seat - 0.15, z = 0.335;
        k.disc([0, h, 0], 0.045, 0.09, [0, 1, 0], 'accent', g); k.beam([0, h, 0], [0, h, z], 0.045, 'frame', g);
        k.beams([[0, h, z], [x, h, z], [x, hip - 0.06, z]], 0.036, 'frame', g); k.pad(0.17, 0.05, 0.22, [x, hip + 0.01, z], { rot: [0, 0, 90], parent: g });
        k.beams([[0, h, z], [0, foot[1] - 0.03, z], [0, foot[1] - 0.03, foot[2]]], 0.036, 'frame', g); k.box(0.13, 0.02, 0.3, [0, foot[1] - 0.012, foot[2] + 0.05], { m: 'dark', parent: g });
        return l;
      };
      L = arm(1); R = arm(-1);
    },
  };
}

// ---------- Nordic curl, glute ham raise ----------

/** The straight body tips forward about the knees while the feet are held. lean: 0 = upright on the knees, 90 = horizontal, hip = bend in the hips.
 *  bench: glute ham bench with footplate, round pads and crossed arms, otherwise on a mat with the hands ready to catch the body. */
function kneelingCurl({ bench = false } = {}) {
  const K = bench ? 0.88 : 0.15; // height of the knees
  const body = (lean, hip = 0) => {
    const d = bench ? 0.022 * clamp(1 - lean / 75) : 0, e = Math.asin(d / DIM.shin) * 180 / Math.PI; // upright, the knees settle on the round pad, the feet stay
    return {
      pelvis: { p: [0, K - d + DIM.thigh * cos(lean), DIM.thigh * sin(lean)], r: [lean + hip, 0, 0] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [-lean * 0.12, 0, 0],
      legs: { el: hip, az: 0, rot: 0, knee: 90 - lean + e, ankle: bench ? 4 - e : 78 },
    };
  };
  // open hands in front of the shoulders, `ready` = lean at which they touch the floor. From there they stay where they are.
  const hands = (lean) => probe.solve(body(lean)).at('chest', [0.25, 0.15, 0.4]);
  let ready = 30; while (!bench && hands(ready).y > 0.012) ready += 0.25;
  const floor = bench ? 0 : hands(ready).z;
  const [down, up] = [[['b', 3, 'Körper gerade, langsam ablassen'], ['b', 0.35, 'Mit den Händen abfangen'], ['a', 1.7, 'Abdrücken und zurückziehen'], ['a', 0.45, 'Hüfte gestreckt lassen']],
    [['b', 1.7, 'Gestreckt nach vorn absenken'], ['c', 1.1, 'Oberkörper hängen lassen'], ['c', 0.2, 'Dehnung spüren'], ['b', 1, 'Rumpf bis zur Geraden heben'], ['a', 1.5, 'Fersen anziehen, aufrichten'], ['a', 0.4, 'Oben Gesäß anspannen']]];
  return {
    view: bench ? { yaw: 66, pitch: 8, pad: 0.07, alt: 100, include: [[0.31, 0, -0.79], [-0.31, 0, -0.79], [0.31, 0, 0.59], [-0.31, 0, 0.59]] } : { yaw: 64, pitch: 9, pad: 0.13, alt: 100, include: [[-0.28, 0, -0.69], [0.28, 0, -0.69]] },
    poses: bench ? { a: { lean: 3, hip: 0 }, b: { lean: 88, hip: 0 }, c: { lean: 88, hip: 52 } } : { a: { lean: 2, hip: 0 }, b: { lean: 81, hip: 3 } },
    drive(p) {
      Object.assign(p, body(p.lean, p.hip));
      if (bench) return void Object.assign(p, CROSS);
      const e = 80 * clamp(1 - p.lean / ready), at = hands(p.lean);
      p.arms = { palm: p.lean < ready ? [0.25, at.y, at.z] : [0.25, 0.012, floor], fingers: [0, sin(e), cos(e)], thumb: [-1, 0, 0], pole: [0.8, -0.6, -0.8] }; p.hands = 'open';
    },
    seq: bench ? up : down,
    gear(k) {
      if (!bench) {
        k.pad(0.5, 0.06, 0.62, [0, 0.068, -0.2]); k.box(0.56, 0.036, 0.86, [0, 0.019, -0.26], { m: 'dark' });
        k.roller([0, K + 0.092, -0.325], 0.44, 0.045); k.rod([-0.27, K + 0.092, -0.325], [0.27, K + 0.092, -0.325], 0.014);
        for (const s of [-1, 1]) { k.beam([s * 0.27, 0.02, -0.325], [s * 0.27, K + 0.13, -0.325], 0.045); k.disc([s * 0.3, K + 0.092, -0.325], 0.025, 0.02, [1, 0, 0], 'accent'); }
        return;
      }
      // round split pad under the lower thighs, footplate with a pair of rollers around the ankles
      for (const s of [-1, 1]) {
        k.roller([s * 0.115, K - 0.064 - 0.12, 0.08], 0.19, 0.12);
        k.beam([s * 0.3, 0.035, 0.35], [s * 0.3, K - 0.02, 0.3], 0.045); k.rod([s * 0.3, K - 0.03, 0.27], [s * 0.3, K - 0.03, 0.44], 0.017, 'rubber'); // handles
      }
      k.rod([-0.21, K - 0.184, 0.08], [0.21, K - 0.184, 0.08], 0.03, 'dark');
      k.box(0.44, 0.4, 0.03, [0, K - 0.05, -0.525], { m: 'dark' });
      k.roller([0, K + 0.094, -0.36], 0.42, 0.05); k.roller([0, K - 0.094, -0.33], 0.42, 0.05);
      for (const s of [-1, 1]) k.beam([s * 0.23, K - 0.12, -0.52], [s * 0.23, K - 0.12, -0.3], 0.035); 
      for (const s of [-1, 1]) k.beam([s * 0.23, K - 0.12, -0.345], [s * 0.23, K + 0.115, -0.36], 0.035);
      k.beam([0, 0.05, -0.56], [0, K + 0.1, -0.56], 0.07); k.beam([0, 0.035, -0.75], [0, 0.035, 0.55], 0.07); k.beam([0, 0.05, 0.08], [0, K - 0.2, 0.08], 0.08); k.beam([0, 0.42, 0.08], [0, 0.42, -0.55], 0.05);
      k.beam([-0.3, 0.035, 0.35], [0.3, 0.035, 0.35], 0.05);
      for (const z of [-0.75, 0.55]) k.box(0.62, 0.06, 0.08, [0, 0.032, z]);
    },
  };
}

// ---------- reverse hyper, back machine ----------

/** Reverse hyper: the trunk lies on a high table, the legs swing a loaded pendulum that turns about the hip joints. swing: 0 = legs hang straight down, 90 = in line with the trunk. */
function reverseHyper({ H = 1.14 } = {}) {
  let pend;
  return {
    view: { yaw: 70, pitch: 8, pad: 0.15, alt: 112, include: [[0.31, 0, 0.69], [-0.31, 0, 0.69]] },
    poses: { a: { swing: -10, bend: 4 }, b: { swing: 88, bend: 2 } },
    drive(p) {
      const legs = { el: 90 - p.swing, az: 0, rot: 0, knee: p.bend, ankle: 12 };
      Object.assign(p, { pelvis: { p: [0, H, 0], r: [90, 0, 0] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [-12, 0, 0], legs, arms: { grip: [0.27, H - 0.5, 0.56], thumb: [0, 0, 1], pole: [0.7, 0, -1] } });
      pend.set(p.swing);
    },
    seq: upDown('Beine gestreckt anheben', 'Kontrolliert zurückpendeln', { u: 1.3, d: 1.7, hold: 0.45, rest: 0.25, holdLabel: 'Gesäß anspannen, kein Hohlkreuz' }),
    gear(k) {
      k.pad(0.4, 0.08, 0.53, [0, H - 0.165, 0.385]);
      k.beam([0, H - 0.22, 0.12], [0, H - 0.22, 0.66], 0.06); k.beam([0, H - 0.24, 0.62], [0, 0.05, 0.66], 0.08);
      for (const s of [-1, 1]) {
        k.beam([s * 0.31, H, 0], [s * 0.31, 0.05, 0.42], 0.06); k.beam([s * 0.31, H - 0.22, 0.1], [0, H - 0.22, 0.3], 0.05); k.beam([s * 0.31, 0.035, -0.35], [s * 0.31, 0.035, 0.66], 0.06);
        k.rod([s * 0.27, H - 0.5, 0.48], [s * 0.27, H - 0.5, 0.65], 0.017, 'rubber');
      }
      k.beam([-0.27, H - 0.5, 0.66], [0.27, H - 0.5, 0.66], 0.045, 'dark'); k.beam([-0.31, 0.035, 0.66], [0.31, 0.035, 0.66], 0.06);
      pend = k.lever([0, H, 0]); const g = pend.group;
      for (const s of [-1, 1]) {
        k.disc([s * 0.265, 0, 0], 0.045, 0.03, [1, 0, 0], 'accent', g);
        k.beams([[s * 0.265, 0, 0], [s * 0.265, -0.13, 0.13], [s * 0.265, -0.77, 0.13], [s * 0.265, -0.77, -0.095]], 0.036, 'frame', g);
        for (const x of [0.06, 0.105]) { k.disc([s * x, -0.5, 0.29], 0.16, 0.04, [1, 0, 0], 'rubber', g); k.disc([s * x, -0.5, 0.29], 0.064, 0.045, [1, 0, 0], 'accent', g); }
      }
      k.roller([0, -0.77, -0.095], 0.5, 0.05, g); k.beam([-0.265, -0.5, 0.13], [0.265, -0.5, 0.13], 0.036, 'frame', g); k.beam([0, -0.5, 0.13], [0, -0.5, 0.3], 0.036, 'frame', g); k.rod([-0.16, -0.5, 0.29], [0.16, -0.5, 0.29], 0.022, 'steel', g);
    },
  };
}

/** Seated back extension: the hips stay on the seat, the back pushes a roller backwards. The lever turns about the axle that keeps the roller at the same place of the back. */
function backMachine({ seat = 0.5 } = {}) {
  const hip = seat + 0.108, r = 0.06, touch = (p) => { const q = probe.solve(p).at('chest', [0, 0.1, -0.116 - r]); return [q.y, q.z]; };
  const body = { pelvis: { p: [0, hip, 0], r: [20, 0, 0] }, spine: [16, 0, 0], chest: [12, 0, 0], neck: [-8, 0, 0], legs: { foot: [0.13, 0.15, 0.5], yaw: 8, pitch: -20 }, ...CROSS };
  const end = mix(body, { pelvis: { r: [-10, 0, 0] }, spine: [-3, 0, 0], chest: [-4, 0, 0], neck: [10, 0, 0] });
  const half = lerpPose(body, end, 0.5), axle = axleOf(touch(body), touch(half), touch(end)), reach = Math.hypot(touch(end)[0] - axle[0], touch(end)[1] - axle[1]);
  const turn = (p) => { const [y, z] = touch(p); return Math.atan2(z - axle[1], y - axle[0]) * 180 / Math.PI; }, from = turn(body), to = turn(end);
  let lever, stack;
  return {
    view: { yaw: 66, pitch: 8, pad: 0.07, alt: 100, include: [[0.3, 0, 0.73], [-0.3, 0, 0.73], [0.21, 0, -0.95], [-0.21, 0, -0.95], [0, 1.48, -0.85]] },
    poses: { a: body, b: end },
    drive(p) { const t = turn(p); lever.set(t); stack.lift(0.3 * (t - from) / (to - from)); },
    seq: upDown('Rücken gegen das Polster strecken', 'Langsam nach vorn beugen', { u: 1.4, d: 2, hold: 0.5, rest: 0.35, holdLabel: 'Gestreckt stoppen, kein Hohlkreuz' }),
    gear(k) {
      k.pad(0.42, 0.08, 0.4, [0, seat - 0.04, 0.06]); k.pad(0.36, 0.06, 0.17, [0, hip + 0.09, -0.185], { rot: [84, 0, 0] });
      k.box(0.5, 0.03, 0.36, [0, 0.16, 0.565], { rot: [-20, 0, 0], m: 'dark' });
      for (const s of [-1, 1]) {
        k.beam([s * 0.3, 0.035, -0.5], [s * 0.3, 0.035, 0.7], 0.06); k.beam([s * 0.3, 0.035, axle[1] - 0.02], [s * 0.3, ...axle], 0.05); k.beam([s * 0.3, 0.05, 0.68], [s * 0.2, 0.18, 0.62], 0.04);
      }
      k.beam([-0.3, seat - 0.1, axle[1]], [0.3, seat - 0.1, axle[1]], 0.05); k.beam([0, 0.035, -0.5], [0, hip + 0.09, -0.225], 0.05); k.beam([-0.3, 0.035, -0.5], [0.3, 0.035, -0.5], 0.06); k.beam([-0.3, 0.035, 0.7], [0.3, 0.035, 0.7], 0.06);
      stack = k.stack({ at: [0, 0, -0.8], h: 1.45 });
      lever = k.lever([0, ...axle]); const g = lever.group;
      for (const s of [-1, 1]) { k.disc([s * 0.265, 0, 0], 0.045, 0.03, [1, 0, 0], 'accent', g); k.beam([s * 0.265, 0, 0], [s * 0.265, reach, 0], 0.036, 'frame', g); }
      k.roller([0, reach, 0], 0.44, r, g); k.rod([-0.28, reach, 0], [0.28, reach, 0], 0.016, 'steel', g);
    },
  };
}

export const MOVES = {
  deadlift, goodMorning, singleLegRdl, backExtension, pullThrough, kettlebellSwing, legCurl, ballCurl, hipThrust, gluteBridge, cableLeg, kickbackMachine, hipMachine,
  kneelingCurl, reverseHyper, backMachine,
};

const CONVENTIONAL = [[0, 0.6, -0.275, 0.102, 57], [0.42, 0.83, -0.25, 0.1, 52], [1, 0.94, 0, 0.108, 0]];
const ROMANIAN = [[0, 0.882, -0.235, 0.04, 72], [0.5, 0.9, -0.16, 0.055, 44], [1, 0.935, 0, 0.108, 0]];
const wideDb = { grip: 0.19, thumb: [-0.85, 0, 0.55] };

/** Exercise id -> [family, options] */
export const ANIM = {
  'kreuzheben': ['deadlift', { path: CONVENTIONAL, low: PLATE }],
  'sumo-kreuzheben': ['deadlift', { path: [[0, 0.51, -0.2, 0.08, 42], [0.45, 0.7, -0.17, 0.08, 36], [1, 0.88, -0.01, 0.095, 0]], low: PLATE, w: 0.42, yaw: 38, grip: 0.19, view: { yaw: 32, pitch: 10 }, seq: fromFloor({ up: 'Knie nach außen, Boden wegdrücken', set: 'Hüfte nah an die Stange' }) }],
  'trapbar-kreuzheben': ['deadlift', { path: [[0, 0.58, -0.23, 0.05, 40], [0.45, 0.78, -0.17, 0.045, 32], [1, 0.94, 0, 0.03, 0]], low: PLATE + 0.1, grip: 0.31, thumb: [0, 0, 1], gear: (k) => trapBar(k, { x: 0.31, rise: 0.1 }), seq: fromFloor({ up: 'Mit den Beinen hochdrücken', down: 'Hüfte und Knie beugen', set: 'Brust raus, Rahmen gerade' }) }],
  'gestrecktes-kreuzheben': ['deadlift', { path: [[0, 0.87, -0.29, 0.045, 88], [0.5, 0.905, -0.19, 0.05, 52], [1, 0.94, 0, 0.108, 0]], low: PLATE, flex: 0.849, seq: fromFloor({ up: 'Knie fast gestreckt lassen', set: 'Kurz absetzen, Rücken gerade' }) }],
  'rack-pull': ['deadlift', { path: [[0, 0.82, -0.25, 0.1, 52], [1, 0.94, 0, 0.108, 0]], low: 0.48, gear: (k) => { k.barbell(); halfRack(k, { z: -0.72, dir: -1, arms: 0.48 - 0.0142, to: 0.32 }); }, seq: fromFloor({ up: 'Hüfte nach vorn schieben', down: 'Kontrolliert zur Ablage zurück', set: 'Auf der Ablage Spannung aufbauen' }) }],
  'rumaenisches-kreuzheben-lh': ['deadlift', { path: ROMANIAN, start: 'top', grip: 0.27, flex: 0.843 }],
  'rumaenisches-kreuzheben-kh': ['deadlift', { path: [[0, 0.882, -0.235, 0.1, 72], [0.5, 0.9, -0.16, 0.11, 44], [1, 0.935, 0, 0.15, 0]], start: 'top', flex: 0.843, ...wideDb, gear: (k) => k.dumbbells({ r: 0.066, w: 0.075 }), view: { yaw: 62, pad: 0.13 } }],
  'rdl-smith': ['deadlift', { path: [[0, 0.88, -0.21, 0.105, 72], [0.5, 0.9, -0.14, 0.105, 44], [1, 0.935, 0, 0.105, 0]], start: 'top', grip: 0.27, flex: 0.843, foot: 0.05, gear: (k) => smithRack(k, 0.105), seq: fromStanding({ down: 'Hüfte gerade nach hinten schieben' }) }],
  'good-morning': ['goodMorning'],
  'rdl-einbeinig': ['singleLegRdl'],
  'rueckenstrecker': ['backExtension'],
  'beinbeuger-liegend': ['legCurl'],
  'beinbeuger-sitzend': ['legCurl', { kind: 'seated' }],
  'beinbeuger-stehend': ['legCurl', { kind: 'standing' }],
  'beinbeuger-ball': ['ballCurl'],
  'hip-thrust-lh': ['hipThrust', { load: 'bar' }],
  'hip-thrust-maschine': ['hipThrust', { load: 'machine' }],
  'hip-thrust-kg': ['hipThrust'],
  'hip-thrust-einbeinig': ['hipThrust', { single: true }],
  'glute-bridge-lh': ['gluteBridge'],
  'frog-pump': ['gluteBridge', { frog: true }],
  'pull-through': ['pullThrough'],
  'kettlebell-swing': ['kettlebellSwing'],
  'glute-kickback-kabel': ['cableLeg'],
  'abduktion-kabel': ['cableLeg', { kind: 'out' }],
  'adduktion-kabel': ['cableLeg', { kind: 'in' }],
  'glute-kickback-maschine': ['kickbackMachine'],
  'abduktoren-maschine': ['hipMachine'],
  'adduktoren-maschine': ['hipMachine', { add: true }],
  'nordic-curl': ['kneelingCurl'],
  'glute-ham-raise': ['kneelingCurl', { bench: true }],
  'reverse-hyper': ['reverseHyper'],
  'rueckenstrecker-maschine': ['backMachine'],
};
