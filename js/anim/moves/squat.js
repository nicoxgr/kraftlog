// Squats, leg presses, leg extensions, lunges.

import { Vector3 } from '../../../vendor/three.module.min.js';
import { Rig, DIM } from '../rig.js';
import { stand, sit, onBench, mix, mirror, downUp, upDown, clamp, sin, cos, timeline, track } from './lib.js';

// ---------- helpers for the whole section ----------

const probe = new Rig(); // scratch rig, used by drive() to find out where a pose puts a point

/** Moves the hips forward or back so that a point of the figure stays at world z. With the bar as that point
 *  the bar travels straight up and down over the middle of the foot, like it should. */
const plumb = (p, z, point) => { p.pelvis.p[2] += z - point(probe.solve(p)).z; };

/** Arms hanging straight down from wherever the shoulders are, neutral grip. out = distance of the hands from the shoulder joint. */
const hang = (p, { out = 0.1, reach = 0.648, fwd = 0 } = {}) => {
  const { uarmL: { p: l }, uarmR: { p: r } } = probe.solve(p).b, y = Math.sqrt(reach * reach - out * out - fwd * fwd);
  const arm = (x, s) => ({ grip: [x + out, s.y - y, s.z + fwd], thumb: [0, 0, 1], pole: [0.5, 0, -1] });
  p.armL = arm(l.x, l); p.armR = arm(-r.x, r);
};

/** World point of the elbow crease, `d` in front of the joint. */
const crook = (rig, side, d = 0.075) => rig.at('elbowH' + side, [0, 0, d]);

/** Nearly straight arms held out in front. angle: 0 = hanging, 90 = horizontal, seen from outside and independent of the trunk. */
const armsTo = (p, angle, { out = 0, len = 0.635 } = {}) => {
  const s = probe.solve(p).b.uarmL.p, S = sin(angle), C = cos(angle), x = p.pelvis.p[0];
  p.arms = { grip: [s.x - x + out, s.y - len * C, s.z + len * S], thumb: [-0.15 * S, S, C], pole: [0.5, -S, -C] };
  if (x) { p.armL = mix(p.arms, { grip: [p.arms.grip[0] + x, p.arms.grip[1], p.arms.grip[2]] }); p.armR = mix(p.arms, { grip: [p.arms.grip[0] - x, p.arms.grip[1], p.arms.grip[2]] }); delete p.arms; }
};

/** Keeps the hips low enough for the legs to reach the floor, with the knees never fully locked. */
const softKnees = (p, max = 0.848) => {
  for (const f of [(p.legL || p.legs).foot, p.legR ? p.legR.foot : null]) if (f) {
    const [x, y, z] = p.pelvis.p, dx = Math.abs(f[0]) - DIM.hip[0], dz = z - f[2];
    p.pelvis.p[1] = Math.min(y, f[1] + DIM.ankle + Math.sqrt(max * max - dx * dx - dz * dz));
  }
};

/** Ankle joint of a leg given by its sole, as [y, z]. */
const ankleOf = ({ foot: [, y, z], pitch = 0, tip = 0 }) => {
  const a = pitch + tip;
  return [y - DIM.ball * sin(pitch) + DIM.ankle * cos(a) + DIM.ball * sin(a), z + DIM.ball * cos(pitch) + DIM.ankle * sin(a) - DIM.ball * cos(a)];
};
/** Lowers the hips until both legs reach their feet, whatever the feet do. max: longest distance from hip to ankle, so the knees stay soft. */
const reachFeet = (p, max = 0.848) => {
  const { thighL, thighR } = probe.solve(p).b; let over = 0;
  for (const [h, leg, s] of [[thighL.p, p.legL || p.legs, 1], [thighR.p, p.legR || p.legs, -1]]) {
    const [y, z] = ankleOf(leg), dx = h.x - s * leg.foot[0], dz = h.z - z;
    over = Math.max(over, h.y - y - Math.sqrt(Math.max(0, max * max - dx * dx - dz * dz)));
  }
  p.pelvis.p[1] -= over;
};

/** Marks for both sides: the same movement of `len` seconds once for the left and once for the right leg. */
const bothSides = (marks, len) => [...marks.map(([t, l]) => [t, l]), ...marks.map(([t, l]) => [t + len, l])];

// share of the body weight and centre of mass per bone
const MASS = [['head', 0.08, [0, 0.08, 0.02]], ['chest', 0.27, [0, 0.08, 0]], ['pelvis', 0.21, [0, 0.05, 0]],
  ...['L', 'R'].flatMap((s) => [['farm' + s, 0.05, [0, 0, 0]], ['thigh' + s, 0.11, [0, -0.19, 0]], ['shin' + s, 0.06, [0, -0.2, 0]]])];
/** Moves the hips so that the centre of mass, including `load` (share of body weight) at a point of the figure, stays over the middle of the foot. */
const balance = (p, { z = 0.05, x, load = 0, at, arms } = {}) => {
  for (let i = 0; i < 5; i++) {
    arms?.(p);
    const rig = probe.solve(p), c = rig.at('pelvis').set(0, 0, 0); let m = 0;
    for (const [n, w, o] of MASS) { c.addScaledVector(rig.at(n, o), w); m += w; }
    if (load) { c.addScaledVector(at(rig), load); m += load; }
    c.divideScalar(m);
    p.pelvis.p[2] += (z - c.z) * 1.1; if (x !== undefined) p.pelvis.p[0] += (x - c.x) * 1.1;
  }
  arms?.(p);
};

/** Plates on a horn along X, from the inside out. */
const loadPlates = (k, s, x, y, z, parent, radii = [0.2, 0.2]) => {
  k.rod([s * (x - 0.05), y, z], [s * (x + radii.length * 0.046 + 0.06), y, z], 0.022, 'steel', parent);
  radii.forEach((r, i) => { const px = s * (x + 0.022 + i * 0.046); k.disc([px, y, z], r, 0.04, [1, 0, 0], 'rubber', parent); k.disc([px, y, z], r * 0.4, 0.045, [1, 0, 0], 'accent', parent); });
};

// ---------- free squats ----------

/** Where the bar rests on the body. */
const HOLD = {
  high: { space: 'chest', grip: [0.42, 0.24, -0.125], thumb: [-1, 0, 0], pole: [0.3, -1, -0.25] },   // on the traps
  low: { space: 'chest', grip: [0.46, 0.18, -0.15], thumb: [-1, 0, 0], pole: [0.3, -0.7, -0.8] },    // on the rear delts
  front: { space: 'chest', grip: [0.27, 0.235, 0.09], thumb: [-1, 0, 0], pole: [0.12, 0.1, 1] },     // front rack, elbows high
  safety: { space: 'chest', grip: [0.11, 0.2, 0.245], thumb: [0, 0.25, -1], pole: [0.3, -1, 0] },     // on the handles in front of the shoulders
  over: { thumb: [-1, 0, 0], fingers: [0, 0.98, -0.17], pole: [1, -0.6, -0.2] },                     // overhead, the height follows in drive()
  zercher: { el: 28, az: 6, rot: -8, elbow: 118, pro: -30 },                                         // in the crook of the elbows
};

/** Safety squat bar: pads over the shoulders, two handles in front of them, sleeves cranked forward and down. It lies still on the trunk. */
const YOKE = [0, 0.262, -0.105];
function safetyBar(k) {
  const g = k.groupAt(), [, y, z] = YOKE, drop = [0, y - 0.085, z + 0.085];
  k.rod([-0.52, y, z], [0.52, y, z], 0.0165, 'steel', g);
  for (const s of [-1, 1]) {
    k.tube([[s * 0.11, y, z], [s * 0.11, y + 0.03, z + 0.09], [s * 0.11, y + 0.005, z + 0.2], [s * 0.11, 0.2, 0.2], [s * 0.11, 0.2, 0.33]], 0.0145, 'steel', g);
    k.tube([[s * 0.11, y - 0.005, z + 0.01], [s * 0.11, y + 0.03, z + 0.09], [s * 0.11, y + 0.003, z + 0.19]], 0.036, 'dark', g);
    k.tube([[s * 0.5, y, z], [s * 0.6, y, z], [s * 0.655, ...drop.slice(1)], [s * 0.7, ...drop.slice(1)]], 0.0165, 'steel', g);
    k.rod([s * 0.68, ...drop.slice(1)], [s * 1.03, ...drop.slice(1)], 0.024, 'steel', g); loadPlates(k, s, 0.7, drop[1], drop[2], g, [0.225, 0.19]);
  }
  k.tube([[-0.13, y - 0.004, z - 0.004], [0, y - 0.004, z - 0.006], [0.13, y - 0.004, z - 0.004]], 0.036, 'dark', g);
  k.onAfter((rig) => { g.position.copy(rig.b.chest.p); g.quaternion.copy(rig.b.chest.q); });
}

/** Rack in front of the lifter, who has stepped back from it. The hooks point towards the figure. */
function squatRack(k, { z = 0.95, w = 1.16, hooks = 1.36 } = {}) {
  for (const s of [-1, 1]) {
    k.beam([s * w / 2, 0, z], [s * w / 2, 2.2, z], 0.06);
    k.beam([s * w / 2, 0.03, z - 0.3], [s * w / 2, 0.03, z + 0.5], 0.06);
    k.box(0.045, 0.022, 0.1, [s * w / 2, hooks, z - 0.075], { m: 'accent' }); k.box(0.045, 0.06, 0.016, [s * w / 2, hooks + 0.025, z - 0.12], { m: 'accent' });
  }
  k.beam([-w / 2, 0.03, z + 0.5], [w / 2, 0.03, z + 0.5], 0.06); k.beam([-w / 2, 2.2, z], [w / 2, 2.2, z], 0.06);
}

/** Smith machine with the plates outside the frame. */
function smithRack(k, z) {
  const bar = k.smith({ z, plates: [] });
  for (const s of [-1, 1]) loadPlates(k, s, 0.735, 0, 0, bar, [0.2]);
}

/** Barbell squat. bar: resting place (see HOLD), depth: hip height at the bottom, lean: trunk angle at the bottom,
 *  gear: 'bar' (rack) | 'smith', line: where the bar travels, 0.045 = middle of the foot, box: height of a box to sit on, seq: own sequence. */
function backSquat({ w = 0.17, yaw = 20, depth = 0.4, lean = 40, top = 7, bar = 'high', gear = 'bar', line = 0.045, box, seq } = {}) {
  const legs = { foot: [w, 0, 0], yaw }, arms = HOLD[bar], x = 0.47;
  const rest = bar === 'over' ? (rig) => rig.b.uarmL.p : bar === 'safety' ? (rig) => rig.at('chest', [0, YOKE[1] - 0.05, YOKE[2] + 0.05]) : bar === 'zercher' ? (rig) => crook(rig, 'L').add(crook(rig, 'R')).multiplyScalar(0.5) : (rig) => rig.gripMid();
  return {
    view: { yaw: 62, pitch: 8, pad: 0.26 },
    poses: {
      a: stand(w, { pelvis: { r: [top, 0, 0] }, legs, arms }),
      b: { pelvis: { p: [0, depth, -0.2], r: [lean, 0, 0] }, spine: [2, 0, 0], chest: [-6, 0, 0], neck: [4 - lean * 0.5, 0, 0], legs, arms },
    },
    seq: seq || downUp('Hüfte und Knie beugen', 'Kraftvoll aufstehen', { d: 1.8, u: 1.3 }),
    drive(p) {
      plumb(p, line, rest); softKnees(p);
      if (bar === 'over') { const s = probe.solve(p).b.uarmL.p; p.arms = { ...arms, grip: [x, s.y + Math.sqrt(0.65 ** 2 - (x - s.x) ** 2), s.z] }; }
    },
    gear(k) {
      if (gear === 'smith') smithRack(k, line);
      else { squatRack(k, { hooks: bar === 'zercher' ? 1.05 : 1.33 }); if (bar === 'zercher') k.looseBar(rest); else if (bar === 'safety') safetyBar(k); else k.barbell(bar === 'over' ? { plates: [0.19] } : {}); }
      if (box) k.plyo({ w: 0.46, h: box, d: 0.36, at: [0, 0, -0.36] });
    },
  };
}

/** Squats without a barbell. hold: 'free' (arms swing forward), 'sides' (dumbbells hanging), 'goblet' (dumbbell in front of the chest). */
function freeSquat({ hold = 'free', w = 0.16, yaw = 20, depth = 0.37, lean = 32 } = {}) {
  const legs = { foot: [w, 0, 0], yaw }, goblet = hold === 'goblet';
  // both palms carry the upper head of the dumbbell, the lower one rests against the breastbone
  const cup = { arms: { space: 'chest', palm: [0.052, 0.115, 0.225], thumb: [0.8, 0.1, 0.5], fingers: [-0.35, 0.35, 1], pole: [0.35, -1, 0.1] }, hands: 'open' };
  const arms = hold === 'sides' ? (p) => hang(p, { out: 0.13 }) : hold === 'free' ? (p) => armsTo(p, p.arm, { out: 0.02 }) : null;
  return {
    view: { yaw: 54, pitch: 8, pad: 0.13 },
    poses: {
      a: mix(stand(w, { pelvis: { r: [3, 0, 0] }, legs, arm: 4 }), goblet ? { arms: null } : {}, goblet ? cup : { hands: hold === 'free' ? 'open' : 'fist' }),
      b: mix({ pelvis: { p: [0, depth, -0.2], r: [lean, 0, 0] }, spine: [2, 0, 0], chest: [-6, 0, 0], neck: [2 - lean * 0.5, 0, 0], legs, arm: 88 }, goblet ? cup : { hands: hold === 'free' ? 'open' : 'fist' }),
    },
    seq: hold === 'free' ? downUp('Hüfte tief zwischen die Füße', 'Durch die Fersen aufstehen', { d: 1.6, u: 1.1 })
      : goblet ? downUp('Brust aufrecht, tief absetzen', 'Kraftvoll aufstehen', { d: 1.8, u: 1.2 }) : downUp('Hüfte und Knie beugen', 'Kraftvoll aufstehen', { d: 1.8, u: 1.2 }),
    drive(p) { balance(p, { arms, load: hold === 'free' ? 0 : 0.3, at: (rig) => rig.gripMid() }); softKnees(p); arms?.(p); },
    gear(k) {
      if (goblet) k.sharedDumbbell({ axis: (rig) => rig.dir('chest', [0, 1, 0]), offset: (rig) => rig.at('chest', [0, 0.05, 0.225]).sub(rig.gripMid()) });
      else if (hold === 'sides') k.dumbbells();
    },
  };
}

/** Straight line from the knees to the head, leaning back while the knees travel forward over the toes. */
function sissySquat() {
  const w = 0.098;
  return {
    view: { yaw: 70, pitch: 8, pad: 0.16, alt: 20 },
    poses: { a: { shin: 4, lean: 2, tip: 16 }, b: { shin: 63, lean: 52, tip: 56 } },
    drive(p) {
      // chain from the ball of the foot upwards
      const ank = [DIM.ankle * cos(p.tip) + DIM.ball * sin(p.tip), DIM.ball - DIM.ball * cos(p.tip) + DIM.ankle * sin(p.tip)];
      const knee = [ank[0] + DIM.shin * cos(p.shin), ank[1] + DIM.shin * sin(p.shin)];
      p.pelvis = { p: [0, knee[0] + DIM.thigh * cos(p.lean), knee[1] - DIM.thigh * sin(p.lean)], r: [-p.lean, 0, 0] };
      Object.assign(p, { spine: [0, 0, 0], chest: [0, 0, 0], neck: [p.lean * 0.45, 0, 0] });
      p.legs = { foot: [w, 0, 0], yaw: 0, tip: p.tip, pole: [0, 0.1, 1] };
      p.armR = { grip: [0.36, 1.08, 0.26], thumb: [0, 1, 0], pole: [0.5, -1, -0.5] };
      p.armL = { space: 'chest', palm: [-0.05, 0.1, 0.15], thumb: [0, 1, 0.1], fingers: [-1, 0.25, 0.1], pole: [0.8, -1, 0.2] }; p.handL = 'open';
    },
    seq: downUp('Knie vor, Körper zurücklehnen', 'Aus den Knien hochdrücken', { d: 2, u: 1.4, hold: 0.4, holdLabel: 'Hüfte bleibt gestreckt' }),
    gear(k) { k.rod([-0.36, 0, 0.26], [-0.36, 1.7, 0.26], 0.02); k.disc([-0.36, 0.015, 0.26], 0.17, 0.03, [0, 1, 0], 'dark'); k.disc([-0.36, 1.7, 0.26], 0.028, 0.03, [0, 1, 0], 'dark'); },
  };
}

/** Kneeling, the straight body leans back out of the knees. */
function reverseNordic({ lean = 52 } = {}) {
  const mat = 0.018, knee = mat + 0.052;
  return {
    view: { yaw: 66, pitch: 9, pad: 0.12, alt: 20 },
    poses: { a: { lean: 0 }, b: { lean } },
    drive(p) {
      p.pelvis = { p: [0, knee + DIM.thigh * cos(p.lean), -DIM.thigh * sin(p.lean)], r: [-p.lean, 0, 0] };
      Object.assign(p, { spine: [0, 0, 0], chest: [0, 0, 0], neck: [p.lean * 0.35, 0, 0], hands: 'open' });
      p.legs = { el: 0, az: 90, rot: 0, knee: 90 + p.lean, ankle: 72 };
      const cross = { space: 'chest', thumb: [0, 1, 0.1], pole: [0.9, -1, 0.3] };
      p.armL = { ...cross, palm: [-0.1, 0.13, 0.15], fingers: [-1, 0.45, -0.1] }; p.armR = { ...cross, palm: [-0.1, 0.1, 0.19], fingers: [-1, 0.45, -0.1] };
    },
    seq: downUp('Gestreckt nach hinten lehnen', 'Aus den Oberschenkeln aufrichten', { d: 2.4, u: 1.5, hold: 0.4, holdLabel: 'Po fest, Hüfte gestreckt' }),
    gear(k) { k.floorMat({ at: [0, 0, -0.2], d: 1.1 }); },
  };
}

/** One-legged squat on the left leg, the right one is stretched out in front. */
function pistolSquat({ depth = 0.32 } = {}) {
  const legL = { foot: [0.07, 0, 0], yaw: 6 };
  const arms = (p) => armsTo(p, p.arm);
  return {
    view: { yaw: 62, pitch: 8, pad: 0.13, alt: 10 },
    poses: {
      a: { pelvis: { p: [0.04, 0.932, 0], r: [2, 0, 0] }, spine: [0, 0, 0], chest: [-2, 0, 0], neck: [0, 0, 0], legL, legR: { el: 24, az: 4, rot: 4, knee: 8, ankle: -4 }, arm: 30, hands: 'open' },
      b: { pelvis: { p: [0.04, depth, -0.25], r: [22, 0, 0] }, spine: [16, 0, 0], chest: [10, 0, 0], neck: [-26, 0, 0], legL, legR: { el: 116, az: 3, rot: 4, knee: 4, ankle: -8 }, arm: 88, hands: 'open' },
    },
    seq: downUp('Auf einem Bein tief absenken', 'Aus der Ferse hochdrücken', { d: 2.1, u: 1.5, hold: 0.3 }),
    drive(p) { balance(p, { x: 0.075, arms }); softKnees(p); arms(p); },
  };
}

/** Sliding down a wall and holding with thighs parallel to the floor. */
function wallSit() {
  const z = DIM.thigh, legs = { foot: [0.12, 0, z], yaw: 6 }, wall = -0.125;
  const body = (y, o) => mix({ pelvis: { p: [0, y, 0], r: [0, 0, 0] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], legs, arms: { el: 7, az: 90, rot: 0, elbow: 10, pro: 10 }, hands: 'open' }, o);
  const low = DIM.ankle + DIM.shin + 0.002;
  return {
    view: { yaw: 60, pitch: 8, pad: 0.14, alt: 20 },
    poses: { a: body(0.8), b: body(low), c: body(low, { chest: [-1.5, 0, 0], arms: { shrug: 3, el: 8.5 } }) },
    seq: [['b', 1.8, 'An der Wand herabrutschen'], ['c', 1.6, 'Knie im rechten Winkel halten'], ['b', 1.6, 'Rücken fest an die Wand'], ['c', 1.6, 'Ruhig weiteratmen'], ['b', 1.6, 'Ruhig weiteratmen'], ['a', 1.5, 'Wieder hochschieben']],
    thumb: 1.8,
    gear(k) { k.box(1.15, 2.05, 0.07, [0, 1.025, wall - 0.035], { m: 'mat' }); k.box(1.15, 0.09, 0.085, [0, 0.045, wall - 0.03], { m: 'dark' }); },
  };
}

// ---------- squat machines ----------

/** Back pad, shoulder pads and handles of a hack or pendulum squat in trunk coordinates: origin between the hips, Y along the spine, Z to the front. */
function cradle(k, parent) {
  k.pad(0.32, 0.075, 0.9, [0, 0.35, -0.16], { rot: [90, 0, 0], parent });
  k.box(0.2, 0.86, 0.04, [0, 0.35, -0.215], { parent });
  for (const s of [-1, 1]) {
    k.pad(0.125, 0.075, 0.24, [s * 0.142, 0.605, -0.02], { parent });
    k.box(0.11, 0.03, 0.22, [s * 0.142, 0.656, -0.03], { m: 'dark', parent });
    k.tube([[s * 0.15, 0.66, -0.1], [s * 0.255, 0.655, -0.02], [s * 0.27, 0.645, 0.1], [s * 0.27, 0.645, 0.25]], 0.015, 'steel', parent);
  }
}
const CRADLE_ARMS = { space: 'chest', grip: [0.27, 0.375, 0.18], thumb: [0, 0, -1], pole: [0.45, -1, 0.35] };

/** Footplate that tilts the toes up by `tilt`. p = sole under the ankles. */
function footplate(k, [y, z], tilt, { w = 0.72, d = 0.56 } = {}) {
  const g = k.groupAt([0, y, z], [-tilt, 0, 0]);
  k.box(w, 0.03, d, [0, -0.016, 0.08], { m: 'dark', parent: g });
  for (const s of [-1, 1]) k.box(0.03, 0.05, d, [s * (w / 2 + 0.015), -0.012, 0.08], { parent: g });
  return g;
}

/** Hack squat: the back pad slides on two inclined rails, the feet stand on a tilted plate. rail: angle of the rails, travel: way of the sled. */
function hackSquat({ rail = 48, travel = 0.53, w = 0.17, yaw = 16 } = {}) {
  const tilt = 28, F = [0.24, 0.3]; // plate angle and sole of the feet [y, z]
  const T = [sin(rail), -cos(rail)], N = [cos(rail), sin(rail)]; // up along the rails, away from the back pad
  const A = [F[0] + DIM.ankle * cos(tilt), F[1] - DIM.ankle * sin(tilt)];
  const H = [A[0] + 0.79 * T[0] - 0.19 * N[0], A[1] + 0.79 * T[1] - 0.19 * N[1]]; // hips with the legs nearly straight
  const at = (x, t, n) => [x, H[0] + t * T[0] + n * N[0], H[1] + t * T[1] + n * N[1]]; // rail coordinates from there
  const body = { spine: [0, 0, 0], chest: [0, 0, 0], neck: [10, 0, 0], arms: CRADLE_ARMS, legs: { foot: [w, F[0], F[1]], yaw, pitch: -tilt } };
  let sled;
  return {
    view: { yaw: 66, pitch: 9, pad: 0.2, alt: 135 },
    poses: { a: mix(body, { s: 0 }), b: mix(body, { s: travel }) },
    drive(p) { sled.set(-p.s); p.pelvis = { p: at(0, -p.s, 0), r: [rail - 90, 0, 0] }; },
    seq: downUp('Tief beugen, Rücken am Polster', 'Über den ganzen Fuß drücken', { d: 1.9, u: 1.3 }),
    gear(k) {
      sled = k.slide(at(0, 0, 0), [0, ...T]);
      const g = k.groupAt([0, 0, 0], [rail - 90, 0, 0], sled.group);
      cradle(k, g);
      for (const s of [-1, 1]) {
        k.beam([s * 0.2, -0.02, -0.25], [s * 0.2, 0.74, -0.25], 0.05, 'dark', g);
        for (const t of [0.02, 0.7]) k.disc([s * 0.27, t, -0.275], 0.04, 0.05, [1, 0, 0], 'dark', g);
        loadPlates(k, s, 0.4, 0.4, -0.27, g); k.beam([s * 0.2, 0.4, -0.27], [s * 0.36, 0.4, -0.27], 0.045, 'dark', g);
        // rails, their feet and the rear uprights
        const low = at(s * 0.27, -0.78, -0.33), high = at(s * 0.27, 0.86, -0.33);
        k.beam(low, high, 0.055); k.beam([s * 0.27, 0.03, F[1] + 0.35], [s * 0.27, 0.03, high[2] - 0.1], 0.06);
        k.beam([s * 0.27, 0.03, high[2] + 0.06], [high[0], high[1] - 0.05, high[2] + 0.06], 0.055);
        k.beam([s * 0.27, 0.03, F[1] + 0.27], [s * 0.27, F[0] + 0.12, F[1] + 0.27], 0.055);
      }
      for (const p of [at(0, 0.84, -0.33), [0, 0.03, F[1] + 0.35], [0, 0.03, at(0, 0.86, -0.33)[2] - 0.1]]) k.beam([-0.27, p[1], p[2]], [0.27, p[1], p[2]], 0.055);
      footplate(k, F, tilt);
    },
  };
}

/** Point about which a turn by `deg` (front goes down) carries a to b, both as [y, z]. */
const pivotOf = (a, b, deg) => {
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = [b[0] - a[0], b[1] - a[1]], f = 0.5 / Math.tan(deg * Math.PI / 360);
  return [m[0] + d[1] * f, m[1] + d[0] * f];
};

/** Pendulum squat: the back pad hangs on a long arm that turns about an axle behind the lifter, so the trunk gets more upright on the way down. */
function pendulumSquat({ w = 0.15, yaw = 14, turn = 30, lean = 24 } = {}) {
  const tilt = 28, F = [0.3, 0.3];
  const A = [F[0] + DIM.ankle * cos(tilt), F[1] - DIM.ankle * sin(tilt)];
  const top = [A[0] + 0.74, A[1] - 0.38], low = [A[0] + 0.19, A[1] - 0.345], P = pivotOf(top, low, turn), h = [0, top[0] - P[0], top[1] - P[1]];
  const body = { spine: [0, 0, 0], chest: [0, 0, 0], neck: [6, 0, 0], arms: CRADLE_ARMS, legs: { foot: [w, F[0], F[1]], yaw, pitch: -tilt } };
  let arm;
  return {
    view: { yaw: 66, pitch: 9, pad: 0.2, alt: 135 },
    poses: { a: mix(body, { k: 0 }), b: mix(body, { k: turn }) },
    drive(p) { arm.set(p.k); p.pelvis = { p: arm.world(h).toArray(), r: [p.k - lean, 0, 0] }; },
    seq: downUp('Knie vor, tief absenken', 'Über den ganzen Fuß drücken', { d: 1.9, u: 1.3 }),
    gear(k) {
      arm = k.lever([0, ...P]);
      const g = k.groupAt(h, [-lean, 0, 0], arm.group), pad = (x, y, z) => [x, h[1] + y * cos(lean) + z * sin(lean), h[2] - y * sin(lean) + z * cos(lean)];
      cradle(k, g);
      for (const s of [-1, 1]) {
        k.beam([s * 0.2, -0.02, -0.25], [s * 0.2, 0.74, -0.25], 0.05, 'dark', g);
        k.beams([[s * 0.2, 0, -0.3], [s * 0.2, 0, 0], pad(s * 0.2, 0.05, -0.25)], 0.06, 'dark', arm.group); k.beam([s * 0.2, 0, 0], pad(s * 0.2, 0.6, -0.25), 0.045, 'dark', arm.group);
        loadPlates(k, s, 0.3, 0.13, 0.42, arm.group); loadPlates(k, s, 0.3, 0, -0.32, arm.group, [0.14]);
        k.disc([s * 0.255, 0, 0], 0.055, 0.05, [1, 0, 0], 'accent', arm.group);
        // frame
        k.beam([s * 0.33, 0.03, F[1] + 0.35], [s * 0.33, 0.03, P[1] - 0.45], 0.06); k.beam([s * 0.33, 0.03, P[1] - 0.3], [s * 0.33, P[0], P[1]], 0.06); k.beam([s * 0.33, 0.03, P[1] + 0.3], [s * 0.33, P[0], P[1]], 0.06);
        k.beam([s * 0.33, 0.03, F[1] + 0.27], [s * 0.33, F[0] + 0.12, F[1] + 0.27], 0.055);
      }
      k.rod([-0.36, ...P], [0.36, ...P], 0.024);
      for (const z of [F[1] + 0.35, P[1] - 0.45]) k.beam([-0.33, 0.03, z], [0.33, 0.03, z], 0.06);
      footplate(k, F, tilt);
    },
  };
}

/** Belt squat: the weight hangs from a hip belt on a lever that swings in the gap between two foot boards. */
function beltSquat({ w = 0.2, yaw = 20, depth = 0.42, lean = 30 } = {}) {
  const h = 0.3, rope = 0.36, P = [0.52, 0.95]; // board height, chain length, lever axle [y, z]
  const legs = { foot: [w, h, 0], yaw }, arms = { grip: [0.3, 1.2, 0.34], thumb: [0, 0, 1], pole: [0.7, -0.6, -0.8] };
  const belt = (rig) => rig.at('pelvis', [0, 0.03, 0.15]);
  let arm;
  return {
    view: { yaw: 58, pitch: 9, pad: 0.16, alt: 110 },
    poses: {
      a: stand(w, { pelvis: { p: [0, h + 0.93, -0.03], r: [4, 0, 0] }, legs, arms: null }),
      b: { pelvis: { p: [0, h + depth, -0.24], r: [lean, 0, 0] }, spine: [2, 0, 0], chest: [-6, 0, 0], neck: [2 - lean * 0.5, 0, 0], legs },
    },
    drive(p) {
      p.arms = arms; softKnees(p);
      const b = belt(probe.solve(p)), dy = b.y - rope - P[0], dz = P[1] - b.z;
      arm.set(Math.atan2(dy, dz) * 180 / Math.PI); p.reach = Math.hypot(dy, dz);
    },
    seq: downUp('Hüfte und Knie beugen', 'Durch die Fersen aufstehen', { d: 1.8, u: 1.2 }),
    gear(k) {
      for (const s of [-1, 1]) {
        k.box(0.36, 0.035, 0.66, [s * 0.3, h - 0.018, 0.08], { m: 'dark' });
        for (const z of [-0.2, 0.36]) k.beam([s * 0.44, 0, z], [s * 0.44, h - 0.03, z], 0.05);
        k.beam([s * 0.44, 0.03, -0.35], [s * 0.44, 0.03, 1.1], 0.06); k.beam([s * 0.16, h - 0.06, -0.24], [s * 0.16, h - 0.06, 0.4], 0.05);
        k.beam([s * 0.3, 0.03, 0.62], [s * 0.3, 1.19, 0.62], 0.055); k.rod([s * 0.3, 1.2, 0.62], [s * 0.3, 1.2, 0.2], 0.018); // hand rails
        k.beam([s * 0.1, 0.03, P[1]], [s * 0.1, P[0], P[1]], 0.05);
      }
      k.beam([-0.44, 0.03, 0.62], [0.44, 0.03, 0.62], 0.06); k.beam([-0.44, 0.03, P[1]], [0.44, 0.03, P[1]], 0.06); k.beam([-0.3, 1.02, 0.62], [0.3, 1.02, 0.62], 0.05);
      k.rod([-0.13, ...P], [0.13, ...P], 0.022);
      // lever with the plates behind the boards
      arm = k.lever([0, ...P]);
      k.beam([0, 0, 0.05], [0, 0, -1.5], 0.055, 'dark', arm.group); for (const s of [-1, 1]) loadPlates(k, s, 0.06, 0, -1.42, arm.group);
      // belt around the hips and the chain down to the lever
      const g = k.groupAt(), ring = [];
      for (let i = 0; i <= 16; i++) ring.push([0.165 * sin(i * 22.5), 0, 0.005 + 0.135 * cos(i * 22.5)]);
      const o = k.tube(ring, 0.013, 'rubber', g); o.scale.y = 3.4; o.position.y = 0.03;
      const chain = k.rod([0, 0, 0], [0, 1, 0], 0.009);
      k.onAfter((rig, pose) => { g.position.copy(rig.b.pelvis.p); g.quaternion.copy(rig.b.pelvis.q); const b = belt(rig); chain.userData.setEnds(b, arm.world([0, 0.02, -pose.reach])); });
    },
  };
}

/** 45 degree leg press: the footplate rides on two rails that rise away from the seat, its face looks down at the lifter.
 *  w: half foot distance, high: feet higher on the plate, single: left leg only, the right foot stands on the floor. */
function legPress({ w = 0.17, high = 0, yaw = 12, single = false } = {}) {
  const back = 32, y = 0.36, rail = 45, n = 0.12 + high; // backrest angle, seat height, angle of the rails, ankles above the line through the hips
  const pitch = -(90 + rail - 10), N = [cos(pitch), sin(pitch)];     // the top of the plate is tilted away a little, that spares the ankles
  const D = [sin(rail), cos(rail)], U = [cos(rail), -sin(rail)];     // up along the rails, across them towards the head, both [y, z]
  const body = onBench({ y, back, u: 0.05 }, { neck: [16, 0, 0], arms: { grip: [0.31, 0.44, 0.1], thumb: [0, 0, 1], pole: [0.7, 0, -1] } });
  const [, hy, hz] = body.pelvis.p, at = (x, s, m) => [x, hy + s * D[0] + m * U[0], hz + s * D[1] + m * U[1]]; // rail coordinates from the hips
  const far = Math.sqrt(0.845 ** 2 - n * n), near = Math.sqrt(0.5 ** 2 - n * n);
  let sled;
  return {
    view: { yaw: 104, pitch: 9, pad: 0.15, alt: 64, at: [0, 0.76, 0.42] }, // slightly from behind, the plates would hide the feet from the front
    poses: { a: mix(body, { sled: far }), b: mix(body, { sled: near, pelvis: { r: [back - 91, 0, 0] } }) },
    drive(p) {
      sled.set(p.sled);
      const a = at(w, p.sled, n), leg = { foot: [w, a[1] - DIM.ankle * N[0], a[2] - DIM.ankle * N[1]], pitch, yaw, pole: [0.3, 1, -0.6] };
      p.legL = leg; p.legR = single ? { foot: [0.17, 0, 0.56], yaw: 10 } : { ...leg };
    },
    seq: downUp(single ? 'Knie neben die Brust ziehen' : 'Schlitten kontrolliert absenken', single ? 'Becken gerade, Schlitten wegdrücken' : 'Über die ganze Sohle drücken', { d: 1.8, u: 1.2 }),
    gear(k) {
      sled = k.slide(at(0, 0, 0), [0, ...D]);
      const in_ = (x, s, m) => [x, s * D[0] + m * U[0], s * D[1] + m * U[1]]; // the same coordinates inside the sled
      const c = in_(0, 0, n), g = k.groupAt([0, c[1] - DIM.ankle * N[0], c[2] - DIM.ankle * N[1]], [pitch, 0, 0], sled.group); // local XZ plane is the footplate
      k.box(0.64, 0.03, 0.56, [0, -0.016, 0.02], { parent: g, m: 'dark' }); for (const s of [-1, 1]) k.box(0.03, 0.05, 0.56, [s * 0.335, -0.012, 0.02], { parent: g });
      for (const s of [-1, 1]) {
        k.beam(in_(s * 0.3, 0.17, -0.2), in_(s * 0.3, 0.2, 0.3), 0.05, 'dark', sled.group); k.beam(in_(s * 0.3, 0.17, -0.2), in_(s * 0.3, 0.42, -0.17), 0.05, 'dark', sled.group);
        k.beam(in_(s * 0.3, 0.42, -0.17), in_(s * 0.3, 0.2, 0.18), 0.04, 'dark', sled.group);
        for (const q of [0.17, 0.42]) k.disc(in_(s * 0.36, q, -0.15), 0.035, 0.05, [1, 0, 0], 'steel', sled.group);
        loadPlates(k, s, 0.47, ...in_(0, 0.3, -0.02).slice(1), sled.group); k.beam(in_(s * 0.3, 0.3, -0.02), in_(s * 0.44, 0.3, -0.02), 0.045, 'dark', sled.group);
        // rails, front posts, floor beams, grips beside the seat
        k.beam(at(s * 0.36, -0.42, -0.21), at(s * 0.36, 1.34, -0.21), 0.055);
        const top = at(s * 0.36, 1.32, -0.21); k.beam([s * 0.36, 0.03, top[2]], top, 0.055); k.beam([s * 0.36, 0.03, -0.45], [s * 0.36, 0.03, top[2] + 0.06], 0.06);
        k.rod([s * 0.31, 0.44, 0.02], [s * 0.31, 0.44, 0.19], 0.017, 'rubber'); k.beam([s * 0.31, 0.03, 0.02], [s * 0.31, 0.45, 0.02], 0.035);
      }
      const top = at(0, 1.32, -0.21); for (const p of [top, [0, 0.03, top[2] + 0.06]]) k.beam([-0.36, p[1], p[2]], [0.36, p[1], p[2]], 0.055);
      k.bench({ y, back, seat: 8, w: 0.38, seatLen: 0.3, backLen: 0.8 });
    },
  };
}

/** Horizontal leg press with a weight stack: the footplate stands still, the seat glides backwards on its rails. */
function seatedLegPress({ w = 0.15, yaw = 10, travel = 0.345 } = {}) {
  const back = 60, y = 0.42, pitch = -76, N = [cos(pitch), sin(pitch)];
  const body = onBench({ y, back }, { neck: [6, 0, 0], arms: { thumb: [0, 0.35, 1], pole: [0.7, -0.2, -1] } });
  const [, hy, hz] = body.pelvis.p, A = [hy + 0.08, hz + 0.482], F = [A[0] - DIM.ankle * N[0], A[1] - DIM.ankle * N[1]]; // ankles and soles, [y, z]
  const legs = { foot: [w, ...F], pitch, yaw, pole: [0.3, 1, -0.2] }, zf = F[1] + 0.2;
  let seat;
  return {
    view: { yaw: 66, pitch: 9, pad: 0.27, alt: 125, at: [0, 0.72, 0.3] },
    poses: { a: mix(body, { legs, s: 0 }), b: mix(body, { legs, s: travel }) },
    drive(p) { seat.set(-p.s); p.pelvis = { ...p.pelvis, p: [0, hy, hz - p.s] }; p.arms = { ...p.arms, grip: seat.world([0.29, y + 0.06, 0.13]).toArray() }; },
    seq: upDown('Beine gleichmäßig strecken', 'Langsam zurückgleiten', { u: 1.3, d: 2, hold: 0.3, holdLabel: 'Knie nicht durchdrücken' }),
    gear(k) {
      // moving seat with grips
      seat = k.slide([0, 0, 0], [0, 0, 1]); const g = seat.group, bk = (u, m) => [0, y + sin(back) * u + cos(back) * m, -cos(back) * u + sin(back) * m];
      k.pad(0.42, 0.08, 0.38, [0, y - 0.04, 0.17], { parent: g }); k.pad(0.4, 0.08, 0.78, bk(0.42, -0.04), { rot: [back, 0, 0], parent: g });
      k.box(0.3, 0.05, 0.42, [0, y - 0.105, 0.1], { parent: g }); k.box(0.34, 0.1, 0.5, [0, 0.265, 0.04], { m: 'dark', parent: g });
      k.beam([0, 0.3, -0.16], bk(0.62, -0.1), 0.06, 'frame', g);
      for (const s of [-1, 1]) {
        k.beam([s * 0.18, y - 0.1, 0.06], [s * 0.29, y - 0.1, 0.06], 0.035, 'dark', g); k.beam([s * 0.29, y - 0.11, 0.06], [s * 0.29, y + 0.035, 0.1], 0.035, 'dark', g);
        k.rod([s * 0.29, y + 0.025, 0.05], [s * 0.29, y + 0.1, 0.24], 0.017, 'rubber', g);
        // rails and foot of the frame
        k.beam([s * 0.12, 0.17, -0.62], [s * 0.12, 0.17, zf], 0.055); k.beam([s * 0.12, 0.03, -0.6], [s * 0.12, 0.17, -0.6], 0.055);
        k.beam([s * 0.24, 0.03, zf], [s * 0.24, F[0] + 0.32, zf + 0.02], 0.06); k.beam([s * 0.24, F[0] - 0.1, zf], [s * 0.24, F[0] - 0.1, F[1] + 0.04], 0.05); k.beam([s * 0.24, F[0] + 0.2, zf], [s * 0.24, F[0] + 0.2, F[1] + 0.09], 0.05);
      }
      k.box(0.62, 0.05, 0.07, [0, 0.026, -0.6]); k.box(0.62, 0.05, 0.07, [0, 0.026, zf]); k.beam([0, 0.03, -0.6], [0, 0.03, zf + 0.3], 0.06);
      const plate = k.groupAt([0, ...F], [pitch, 0, 0]); k.box(0.62, 0.03, 0.52, [0, -0.016, 0.05], { m: 'dark', parent: plate }); for (const s of [-1, 1]) k.box(0.03, 0.05, 0.52, [s * 0.325, -0.012, 0.05], { parent: plate });
      const stack = k.stack({ at: [0, 0, zf + 0.33], yaw: 90, h: 1.5 });
      k.cable({ point: new Vector3(0, 0.25, zf), stack }, () => seat.world([0, 0.25, 0.29]), { r: 0.006 });
    },
  };
}

/** Leg extension: a lever turning about the knee joint. */
function legExtension({ single = false } = {}) {
  const y = 0.62, knee = [0, 0.728, 0.435];
  const body = sit({ y, lean: -14 }, { spine: [4, 0, 0], neck: [6, 0, 0], arms: { grip: [0.32, 0.645, 0.03], thumb: [0, 0, 1], pole: [0.6, 0, -1] } });
  let lever, stack;
  return {
    view: { yaw: 66, pitch: 8, pad: 0.12, at: [0, 0.8, -0.02] },
    poses: { a: mix(body, { k: 96 }), b: mix(body, { k: 4 }) },
    drive(p) {
      const leg = { el: 90 + 14 - 14, az: 0, rot: 0, ankle: -8 };
      leg.el = 90 - 14; // thigh horizontal although the pelvis leans back
      p.legL = { ...leg, knee: p.k }; p.legR = { ...leg, knee: single ? 96 : p.k };
      lever.set(p.k); stack.lift(0.3 * (96 - p.k) / 92);
    },
    seq: upDown(single ? 'Linkes Bein strecken' : 'Beine strecken', 'Langsam ablassen', { hold: 0.5, holdLabel: 'Oben kurz anspannen' }),
    gear(k) {
      k.pad(0.44, 0.09, 0.42, [0, y - 0.05, 0.12]); k.pad(0.44, 0.09, 0.62, [0, y + 0.33, -0.21], { rot: [76, 0, 0] });
      for (const s of [-1, 1]) { k.beam([s * 0.27, 0.03, -0.35], [s * 0.27, 0.03, 0.55]); k.beam([s * 0.27, 0.03, 0.4], [s * 0.27, 0.72, 0.435]); k.beam([s * 0.27, 0.03, -0.3], [s * 0.27, 0.6, -0.2]); k.beam([s * 0.27, 0.56, -0.2], [s * 0.27, 0.56, 0.42]); }
      for (const s of [-1, 1]) { k.rod([s * 0.32, 0.645, -0.05], [s * 0.32, 0.645, 0.13], 0.016, 'rubber'); for (const z of [-0.06, 0.13]) k.beam([s * 0.27, 0.57, z], [s * 0.32, 0.65, z], 0.03); }
      stack = k.stack({ at: [0, 0, -0.62], yaw: 0, h: 1.4 });
      lever = k.lever(knee);
      k.beam([0.23, 0, 0], [0.23, -0.02, 0.34], 0.035, 'frame', lever.group); // straight leg: lever points forward (+Z)
      k.roller([0, 0.085, 0.34], 0.5, 0.048, lever.group);
      k.beam([0.23, -0.02, 0.34], [0.23, 0.085, 0.34], 0.03, 'frame', lever.group);
    },
  };
}

// ---------- split squats and lunges ----------

/** Flat bench standing crosswise. z = front edge. */
function crossBench(k, { y, z, w = 0.29, len = 1.1 }) {
  k.pad(len, 0.07, w, [0, y - 0.035, z - w / 2]); k.box(len * 0.8, 0.04, 0.06, [0, y - 0.09, z - w / 2]);
  for (const s of [-1, 1]) { k.beam([s * len * 0.36, 0.05, z - w / 2], [s * len * 0.36, y - 0.08, z - w / 2], 0.06); k.box(0.06, 0.05, 0.42, [s * len * 0.36, 0.026, z - w / 2]); }
}

// lowest point of a lunge with the hips at z = 0: hip height, front ankle and ball of the rear foot, rear heel raised by 62 degrees
const LOW = { y: 0.525, front: 0.362, ball: -0.443, tip: 62 };

/** Split squat on the left leg, the feet stay where they are and the hips go straight down.
 *  bench: height of the bench under the rear instep (Bulgarian), smith: bar on guide rods instead of dumbbells, lean: trunk angle at the top and bottom. */
function splitSquat({ bench = 0, smith = false, lean = bench ? [8, 20] : [4, 8] } = {}) {
  const pose = (y, z, a, back) => ({
    pelvis: { p: [0, y, z], r: [a, 0, 0] }, spine: [0, 0, 0], chest: [-a * 0.2, 0, 0], neck: [-a * 0.4, 0, 0], back,
    legL: { foot: [0.11, 0, bench ? 0.375 : LOW.front], yaw: 5 }, ...(smith ? { arms: HOLD.high } : {}),
  });
  const line = -0.03; // guide rods of the smith machine
  return {
    view: { yaw: 66, pitch: 8, pad: smith ? 0.26 : 0.13, alt: 15 },
    poses: bench ? { a: pose(0.93, 0.07, lean[0], 150), b: pose(0.55, 0, lean[1], 157) } : { a: pose(0.93, 0.02, lean[0], 40), b: pose(LOW.y, 0, lean[1], LOW.tip) },
    drive(p) {
      if (bench) { // the instep lies on the bench: the steeper the foot, the higher the ankle above it
        const c = cos(p.back), s = sin(p.back), up = bench + 0.003 + Math.max(0.2 * s + 0.045 * c, 0.02 * s - 0.045 * c);
        p.legR = { foot: [0.11, up - DIM.ankle * c, -0.285 - DIM.ankle * s], pitch: p.back, yaw: 0, pole: [0.06, -0.5, 1] };
      }
      else p.legR = { foot: [0.11, 0, LOW.ball - DIM.ball], tip: p.back, yaw: 0 };
      if (smith) plumb(p, line, (rig) => rig.gripMid());
      reachFeet(p, 0.846);
      if (!smith) hang(p, { out: 0.12 });
    },
    seq: downUp(bench ? 'Hinteres Knie sinken lassen' : 'Senkrecht nach unten senken', 'Mit dem vorderen Bein hochdrücken', { d: 1.8, u: 1.2, hold: 0.3, holdLabel: smith ? 'Unten kurz bremsen' : 'Knie knapp über dem Boden' }),
    gear(k) {
      if (bench) crossBench(k, { y: bench, z: -0.31 });
      if (smith) smithRack(k, line); else k.dumbbells();
    },
  };
}

/** Lunges from standing, left and right in turn. back: step backwards instead of forwards, bar: barbell on the back instead of dumbbells. */
function lunge({ back = false, bar = false } = {}) {
  const len = 3.1, step = 0.93, x = 0.105;
  const tl = timeline(bothSides(back
    ? [[0.62, 'Weit nach hinten steigen'], [1.55, 'Hinteres Knie absenken'], [1.8, 'Vorderer Fuß bleibt fest'], [len, 'Aus dem Gesäß hochziehen']]
    : [[0.62, 'Langen Schritt nach vorn'], [1.55, 'Hinteres Knie absenken'], [1.8, 'Oberkörper bleibt aufrecht'], [len, 'Vorn kräftig zurückdrücken']], len));
  // pose with the left leg in front at second t
  const at = back ? (t) => ({
    pelvis: { p: [track(t, [0, 0], [0.3, 0.035], [0.62, 0.015], [1.55, 0], [1.8, 0], [2.3, 0.035], [2.75, 0]), track(t, [0, 0.932], [0.25, 0.92], [0.62, 0.81], [1.55, 0.53], [1.8, 0.53], [2.2, 0.76], [2.7, 0.925], [3, 0.932]), track(t, [0, -0.01], [0.2, -0.02], [0.62, -0.23], [1.55, -0.395], [1.8, -0.395], [2.2, -0.2], [2.7, -0.01])],
      r: [track(t, [0, 2], [0.62, 12], [1.55, 21], [1.8, 21], [2.7, 3], [3, 2]), 0, 0] },
    legL: { foot: [x, 0, 0], yaw: 6 },
    legR: { foot: [x, track(t, [0.1, 0], [0.34, 0.09], [0.62, 0], [2, 0], [2.3, 0.09], [2.6, 0]), track(t, [0.1, 0], [0.62, -0.96], [2, -0.96], [2.6, 0])], yaw: 4, tip: track(t, [0.05, 0], [0.3, 26], [0.62, 44], [1.55, 62], [1.8, 62], [2.15, 46], [2.45, 14], [2.62, 0]) },
  }) : (t) => ({
    pelvis: { p: [track(t, [0, 0], [0.25, -0.03], [0.62, 0], [2.1, 0], [2.4, -0.025], [2.75, 0]), track(t, [0, 0.932], [0.22, 0.922], [0.62, 0.8], [1.55, LOW.y], [1.8, LOW.y], [2.15, 0.72], [2.6, 0.915], [3, 0.932]), track(t, [0, -0.01], [0.2, 0.03], [0.62, 0.38], [1.55, step - LOW.front], [1.8, step - LOW.front], [2.15, 0.4], [2.65, 0], [3, -0.01])],
      r: [track(t, [0, 2], [0.62, 6], [1.55, 9], [1.8, 9], [2.3, 3], [3, 2]), 0, 0] },
    legL: { foot: [x, track(t, [0.1, 0], [0.34, 0.1], [0.6, 0.004], [0.72, 0], [2, 0], [2.3, 0.09], [2.62, 0]), track(t, [0.1, 0], [0.6, step], [2, step], [2.62, 0])], yaw: 5, pitch: track(t, [0.1, 0], [0.28, 12], [0.55, -14], [0.6, -10], [0.74, 0], [1.95, 0], [2.1, -8], [2.4, 4], [2.62, 0]) },
    legR: { foot: [x, 0, 0], yaw: 4, tip: track(t, [0.2, 0], [0.62, 30], [1.55, LOW.tip], [1.8, LOW.tip], [2.15, 40], [2.55, 4], [2.7, 0]) },
  });
  return {
    view: { yaw: 66, pitch: 8, pad: bar ? 0.3 : 0.15, alt: 15 }, thumb: 1.6,
    poses: tl.poses, seq: tl.seq,
    drive(p) { stepPose(p, at, tl.now(p), len); reachFeet(p); if (bar) p.arms = HOLD.high; else hang(p, { out: 0.12 }); },
    gear(k) { if (bar) k.barbell({ plates: [0.19, 0.16] }); else k.dumbbells(); },
  };
}

/** Fills p with the pose at second t of a movement that takes `len` seconds per side: first left, then mirrored. */
function stepPose(p, at, t, len) {
  const right = t > len, q = at(right ? t - len : t), a = q.pelvis.r[0];
  Object.assign(p, mix({ spine: [0, 0, 0], chest: [-a * 0.2, 0, 0], neck: [-a * 0.4, 0, 0] }, right ? mirror(q) : q));
}

/** Walking lunges. The figure stays in the picture, the floor with its cross lines moves backwards under it. */
function walkingLunge() {
  const len = 2.1, step = 0.93, x = 0.105, W = (t, ...keys) => { // keys of one step, continued by the step before and after
    const [f, off] = [(d) => keys.map(([s, v]) => [s + d * len, v]), keys.off || 0]; return track(t, ...f(-1), ...f(0), ...f(1)) + off; };
  const tl = timeline(bothSides([[0.55, 'Langen Schritt nach vorn'], [1.05, 'Hinteres Knie absenken'], [len, 'Hinteres Bein durchschwingen']], len));
  // way of the hips along the track, one step per `len`
  const hip = [[0, 0.03], [0.5, 0.36], [1.05, step - LOW.front], [1.2, step - LOW.front + 0.02], [1.6, 0.76]];
  const along = (t) => track(t, ...[-1, 0, 1].flatMap((n) => hip.map(([s, z]) => [s + n * len, z + n * step])));
  let lines;
  // left leg swings forward and lands, the right one is the standing leg and leaves the floor afterwards
  const at = (t) => ({
    pelvis: { p: [track(t, [0, -0.03], [0.5, 0], [1.4, 0], [len, 0.03]), W(t, [0, 0.905], [0.5, 0.79], [1.05, LOW.y], [1.2, LOW.y], [1.6, 0.76]), along(t) - step * t / len], r: [W(t, [0, 5], [1.05, 9], [1.2, 10], [1.5, 13]), 0, 0] },
    legL: { foot: [x, track(t, [0, 0.13], [0.3, 0.1], [0.5, 0.004], [0.62, 0]), track(t, [-0.3, -0.34], [0, 0.06], [0.5, step], [len, step]) - step * t / len], yaw: 5, pitch: track(t, [0, 8], [0.42, -14], [0.5, -10], [0.64, 0]) },
    legR: { foot: [x, track(t, [1.45, 0], [1.75, 0.09], [len, 0.13]), track(t, [1.45, 0], [1.8, 0.34 + 0.2], [len, step + 0.06], [len + 0.5, 2 * step]) - step * t / len], yaw: 4, tip: track(t, [0.1, 0], [0.5, 28], [1.05, LOW.tip], [1.25, LOW.tip], [1.55, 48], [2, 6], [len, 0]), pitch: track(t, [1.6, 0], [2, 8], [len, 8]) },
  });
  return {
    view: { yaw: 68, pitch: 9, pad: 0.13, alt: 15 }, thumb: 1.1,
    poses: tl.poses, seq: tl.seq,
    drive(p) { const t = tl.now(p); stepPose(p, at, t, len); reachFeet(p); hang(p, { out: 0.12 }); lines(step * t / len); },
    gear(k) {
      k.dumbbells();
      const n = 14, gap = step / 3, L = n * gap;
      k.box(0.95, 0.004, L, [0, 0, 0], { m: 'mat' });
      const bars = Array.from({ length: n }, () => { const b = k.box(0.95, 0.004, 0.022, [0, 0.0012, 0], { m: 'accent' }); b.castShadow = false; return b; });
      lines = (d) => bars.forEach((b, i) => { b.position.z = L / 2 - ((d + i * gap) % L); });
    },
  };
}

/** Side lunge: a wide step, the hips go back over the bent leg, the other leg stays long. */
function sideLunge() {
  const len = 3.3, x = 0.11, wide = 0.93;
  const tl = timeline(bothSides([[0.65, 'Großer Schritt zur Seite'], [1.7, 'Hüfte zurück, tief absenken'], [2.05, 'Anderes Bein bleibt lang'], [len, 'Zurück in den Stand drücken']], len));
  const at = (t) => {
    const deep = track(t, [0.3, 0], [1.7, 1], [2.05, 1], [2.75, 0]);
    return {
      pelvis: { p: [track(t, [0, 0], [0.2, -0.03], [0.65, 0.39], [1.7, 0.675], [2.05, 0.675], [2.4, 0.42], [2.85, 0]), track(t, [0, 0.932], [0.2, 0.925], [0.65, 0.82], [1.7, 0.52], [2.05, 0.52], [2.4, 0.74], [2.85, 0.925], [3.2, 0.932]), track(t, [0, -0.01], [0.65, -0.07], [1.7, -0.25], [2.05, -0.25], [2.85, -0.01])], r: [2 + 34 * deep, 0, 0] },
      legL: { foot: [track(t, [0.1, x], [0.62, wide], [2.2, wide], [2.75, x]), track(t, [0.1, 0], [0.36, 0.09], [0.62, 0], [2.2, 0], [2.5, 0.08], [2.75, 0]), 0], yaw: 6 + 8 * deep, pole: [0.4, 0.2, 1] },
      legR: { foot: [x, 0.012 * deep, 0], yaw: 4, roll: 15 * deep, pole: [0.05, 0.1, 1] },
    };
  };
  const arms = { space: 'chest', palm: [0.013, 0.16, 0.25], thumb: [0, 1, -0.2], fingers: [0, 0.4, 1], pole: [1, -1, -0.2] };
  return {
    view: { yaw: 24, pitch: 9, pad: 0.12, alt: 90 }, thumb: 1.8,
    poses: tl.poses, seq: tl.seq,
    drive(p) { stepPose(p, at, tl.now(p), len); reachFeet(p); p.arms = arms; p.hands = 'open'; },
  };
}

/** Step-up on the left leg, dumbbells at the sides. The right foot only follows and is set down on the box lightly. */
function stepUp({ h = 0.42 } = {}) {
  const x = 0.105, edge = -0.11, low = -0.37;
  const tl = timeline([[0.55, 'Gewicht über den oberen Fuß'], [1.6, 'Mit dem oberen Bein hochdrücken'], [2, 'Oben ganz strecken'], [3.7, 'Langsam kontrolliert absteigen'], [4, 'Oberen Fuß stehen lassen']]);
  return {
    view: { yaw: 98, pitch: 9, pad: 0.15, alt: 30 }, thumb: 1.1, // the box must not hide the lower foot
    poses: tl.poses, seq: tl.seq,
    drive(p) {
      const t = tl.now(p), a = track(t, [0, 10], [0.55, 25], [0.9, 22], [1.6, 2], [2, 2], [2.7, 18], [3.4, 23], [3.8, 10]);
      Object.assign(p, {
        pelvis: { p: [track(t, [0, 0], [0.55, 0.04], [1.2, 0.05], [1.65, 0], [2, 0], [2.4, 0.05], [3.2, 0.04], [3.8, 0]), track(t, [0, 0.905], [0.55, 0.915], [1.05, 1.14], [1.6, h + 0.932], [2, h + 0.932], [2.7, 1.14], [3.35, 0.93], [3.8, 0.905]), track(t, [0, -0.24], [0.55, -0.13], [1.05, -0.06], [1.6, -0.01], [2, -0.01], [2.7, -0.09], [3.35, -0.15], [3.8, -0.24])], r: [a, 0, 0] },
        spine: [0, 0, 0], chest: [-a * 0.2, 0, 0], neck: [-a * 0.4, 0, 0],
        legL: { foot: [x, h, 0], yaw: 5 },
        legR: { foot: [x, track(t, [0.6, 0], [0.9, 0.24], [1.15, h + 0.07], [1.35, h + 0.08], [1.58, h], [2.05, h], [2.25, h + 0.07], [2.45, h + 0.05], [2.85, 0.22], [3.3, 0]), track(t, [0.6, low], [0.9, low + 0.02], [1.15, -0.25], [1.58, 0], [2.05, 0], [2.45, -0.28], [2.8, low], [3.3, low])], yaw: 5,
          tip: track(t, [0.1, 0], [0.6, 40], [0.95, 26], [1.4, 0], [2.3, 0], [2.7, 26], [3.3, 36], [3.7, 0]) },
      });
      reachFeet(p); hang(p, { out: 0.12 });
    },
    gear(k) { k.dumbbells(); k.plyo({ w: 0.62, h, d: 0.44, at: [0, 0, edge + 0.22] }); },
  };
}

// ---------- jumps ----------

/** Feet under hips that may be too high for a flat sole: first the heels rise, then the feet leave the floor with the toes pointing down.
 *  On the way down the same happens in reverse, so the figure lands on the balls of the feet and the heels follow. */
const takeOff = (p, { x, y = 0, z = 0, yaw = 14, point = 50 }) => {
  const [, hy, hz] = p.pelvis.p, over = (tip) => { const [ay, az] = ankleOf({ foot: [x, y, z], tip }); return hy - ay - Math.sqrt(0.846 ** 2 - (x - DIM.hip[0]) ** 2 - (hz - az) ** 2); };
  let tip = 0, lift = 0, pitch = 0;
  if (over(0) > 0) {
    let lo = 0, hi = point; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (over(m) > 0) lo = m; else hi = m; }
    tip = hi; lift = Math.max(0, over(point));
    pitch = point * clamp(lift / 0.09); tip -= pitch * tip / point; // in the air the toes line up with the foot
  }
  p.legs = { foot: [x, y + lift + DIM.ball * sin(pitch), z + DIM.ball * (1 - cos(pitch))], pitch, tip, yaw };
};

/** Squat jump on the spot with an arm swing. */
function jumpSquat() {
  const tl = timeline([[0.7, 'In die Hocke, Arme zurück'], [1.22, 'Explosiv nach oben abspringen'], [1.75, 'Leise auf dem Vorfuß landen'], [2.6, 'Weich abfedern und aufrichten'], [3, 'Kurz sammeln, neu ausrichten']]);
  return {
    view: { yaw: 58, pitch: 7, pad: 0.17, alt: 10 }, thumb: 1.2,
    poses: tl.poses, seq: tl.seq,
    drive(p) {
      const t = tl.now(p), y = track(t, [0, 0.932], [0.65, 0.57], [0.72, 0.57], [0.97, 1.0], [1.22, 1.27], [1.46, 1.0], [1.72, 0.6], [1.84, 0.6], [2.6, 0.932]);
      const bend = clamp((0.96 - y) / 0.39), a = 2 + 41 * bend; // the trunk follows the hips: upright before the feet leave the floor
      Object.assign(p, { pelvis: { p: [0, y, -0.01 - 0.19 * bend], r: [a, 0, 0] }, spine: [0, 0, 0], chest: [-a * 0.15, 0, 0], neck: [-a * 0.4, 0, 0], hands: 'open' });
      takeOff(p, { x: 0.15 });
      const up = track(t, [0, 6], [0.62, -72], [0.72, -72], [1.05, 120], [1.22, 158], [1.72, 48], [1.9, 40], [2.6, 6]);
      armsTo(p, up, { out: 0.03, len: 0.635 + 0.06 * clamp((up - 90) / 60) }); // the shoulder blades add reach overhead
    },
  };
}

/** Jump onto a box, stand up, step down one foot at a time. */
function boxJump({ h = 0.5 } = {}) {
  const x = 0.13, edge = 0.4, on = 0.56; // front edge of the box, feet on top
  const tl = timeline([[0.65, 'Ausholen, Arme zurück'], [1.45, 'Hoch auf die Box springen'], [1.7, 'Leise mit ganzem Fuß landen'], [2.6, 'Hüfte strecken, aufrichten'], [3.75, 'Einen Fuß zurück absetzen'], [5, 'Zweiten Fuß nachstellen']]);
  return {
    view: { yaw: 62, pitch: 9, pad: 0.13, alt: 20 }, thumb: 1.18,
    poses: tl.poses, seq: tl.seq,
    drive(p) {
      const t = tl.now(p);
      const y = track(t, [0, 0.932], [0.6, 0.62], [0.68, 0.62], [0.92, 1.0], [1.14, 1.31], [1.3, 1.24], [1.5, 1.09], [1.66, 1.08], [2.4, h + 0.932], [2.7, h + 0.932], [3.1, 1.27], [3.7, 0.94], [4, 0.905], [4.8, 0.932]);
      const z = track(t, [0, -0.01], [0.6, -0.17], [0.68, -0.17], [0.92, 0.08], [1.3, 0.36], [1.5, 0.4], [1.66, 0.4], [2.4, on - 0.01], [2.7, on - 0.01], [3.1, 0.42], [3.7, 0.17], [4.1, 0.02], [4.8, -0.01]);
      const a = track(t, [0, 2], [0.6, 40], [0.68, 40], [0.92, 8], [1.05, 10], [1.3, 28], [1.5, 34], [1.66, 34], [2.4, 2], [2.7, 2], [3.1, 14], [3.7, 20], [4.2, 8], [4.8, 2]);
      Object.assign(p, { pelvis: { p: [0, y, z], r: [a, 0, 0] }, spine: [0, 0, 0], chest: [-a * 0.15, 0, 0], neck: [-a * 0.35, 0, 0], hands: 'open' });
      const jump = { y: track(t, [0.92, 0], [1.02, 0.3], [1.14, h + 0.09], [1.32, h]), z: track(t, [0.92, 0], [1.02, 0.03], [1.32, on]) };
      if (t < 0.92) takeOff(p, { x, yaw: 8 });
      else {
        const air = track(t, [0.92, 1], [1.12, 0]), foot = (y, z, tip) => ({ foot: [x, y, z], yaw: 8, tip });
        p.legL = foot(jump.y, jump.z, 34 * air); p.legR = foot(jump.y, jump.z, 34 * air);
        if (t > 2.7) { // down again: right foot first, over the edge and then to the floor
          p.legR = foot(track(t, [2.75, h], [2.95, h + 0.06], [3.12, h + 0.02], [3.4, 0.22], [3.7, 0]), track(t, [2.75, on], [3.12, 0.17], [3.4, 0.03], [3.7, 0]), track(t, [2.75, 0], [3.1, 24], [3.7, 34], [4, 0]));
          p.legL = foot(track(t, [3.85, h], [4.05, h + 0.06], [4.22, h + 0.02], [4.45, 0.2], [4.7, 0]), track(t, [3.85, on], [4.22, 0.17], [4.45, 0.03], [4.7, 0]), track(t, [3.85, 0], [4.2, 24], [4.6, 20], [4.8, 0]));
        }
        reachFeet(p);
      }
      armsTo(p, track(t, [0, 6], [0.6, -70], [0.68, -70], [0.98, 105], [1.2, 112], [1.5, 62], [1.66, 60], [2.4, 6], [3.1, 14], [3.7, 14], [4.6, 6]), { out: 0.04 });
    },
    gear(k) { k.plyo({ w: 0.7, h, d: 0.5, at: [0, 0, edge + 0.25] }); },
  };
}

export const MOVES = { backSquat, freeSquat, sissySquat, reverseNordic, pistolSquat, wallSit, hackSquat, pendulumSquat, beltSquat, legPress, seatedLegPress, legExtension, splitSquat, lunge, walkingLunge, sideLunge, stepUp, jumpSquat, boxJump };

/** Exercise id -> [family, options] */
export const ANIM = {
  'kniebeuge-lh': ['backSquat'],
  'kniebeuge-lowbar': ['backSquat', { bar: 'low', w: 0.21, yaw: 26, depth: 0.43, lean: 50, top: 12 }],
  'kniebeuge-pause': ['backSquat', { depth: 0.38, seq: downUp('Hüfte und Knie beugen', 'Explosiv aufstehen', { d: 1.8, hold: 2.2, u: 1.2, holdLabel: 'Unten Spannung halten' }) }],
  'frontkniebeuge': ['backSquat', { bar: 'front', w: 0.17, yaw: 24, depth: 0.37, lean: 20, top: 2 }],
  'kniebeuge-safety-bar': ['backSquat', { bar: 'safety', lean: 34, top: 5 }],
  'ueberkopfkniebeuge': ['backSquat', { bar: 'over', w: 0.19, yaw: 26, depth: 0.4, lean: 30, top: 2, seq: downUp('Tief setzen, Arme bleiben lang', 'Stange über dem Mittelfuß halten', { d: 2, u: 1.4 }) }],
  'box-squat': ['backSquat', { bar: 'low', w: 0.27, yaw: 30, depth: 0.478, lean: 46, top: 10, box: 0.37, seq: downUp('Hüfte weit nach hinten setzen', 'Von der Box aufstehen', { d: 2, hold: 0.8, u: 1.2, holdLabel: 'Kurz sitzen, Spannung halten' }) }],
  'zercher-kniebeuge': ['backSquat', { bar: 'zercher', w: 0.2, yaw: 26, depth: 0.42, lean: 26, top: 5, line: 0.09 }],
  'kniebeuge-smith': ['backSquat', { gear: 'smith', depth: 0.42, lean: 26, line: -0.095 }],
  'hackenschmidt': ['hackSquat'],
  'pendelkniebeuge': ['pendulumSquat'],
  'belt-squat': ['beltSquat'],
  'goblet-squat': ['freeSquat', { hold: 'goblet', w: 0.17, yaw: 26, depth: 0.35, lean: 20 }],
  'kniebeuge-kh': ['freeSquat', { hold: 'sides', w: 0.14, yaw: 14, depth: 0.42, lean: 32 }],
  'kniebeuge-kg': ['freeSquat'],
  'sissy-squat': ['sissySquat'],
  'reverse-nordic': ['reverseNordic'],
  'pistol-squat': ['pistolSquat'],
  'wandsitz': ['wallSit'],
  'jump-squat': ['jumpSquat'],
  'beinpresse': ['legPress'],
  'beinpresse-horizontal': ['seatedLegPress'],
  'beinpresse-einbeinig': ['legPress', { single: true, w: 0.13, yaw: 8 }],
  'beinstrecker': ['legExtension'],
  'beinstrecker-einbeinig': ['legExtension', { single: true }],
  'split-squat': ['splitSquat'],
  'bulgarian-split-squat': ['splitSquat', { bench: 0.42 }],
  'bulgarian-split-squat-smith': ['splitSquat', { bench: 0.42, smith: true, lean: [4, 10] }],
  'ausfallschritt-kh': ['lunge'],
  'ausfallschritt-lh': ['lunge', { bar: true }],
  'ausfallschritt-gehend': ['walkingLunge'],
  'ausfallschritt-rueckwaerts': ['lunge', { back: true }],
  'seitlicher-ausfallschritt': ['sideLunge'],
  'step-up': ['stepUp'],
  'box-jump': ['boxJump'],
};
