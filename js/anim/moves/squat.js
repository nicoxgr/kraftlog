// Squats, leg presses, leg extensions, lunges.

import { Rig, DIM } from '../rig.js';
import { stand, sit, onBench, mix, downUp, upDown, sin, cos } from './lib.js';

// ---------- helpers for the whole section ----------

const probe = new Rig(); // scratch rig, used by drive() to find out where a pose puts a point

/** Moves the hips forward or back so that a point of the figure stays at world z. With the bar as that point
 *  the bar travels straight up and down over the middle of the foot, like it should. */
const plumb = (p, z, point) => { p.pelvis.p[2] += z - point(probe.solve(p)).z; };

/** Arms hanging straight down from wherever the shoulders are, neutral grip. out = distance of the hands from the shoulder joint. */
const hang = (p, { out = 0.1, reach = 0.648, fwd = 0 } = {}) => {
  const s = probe.solve(p).b.uarmL.p, y = Math.sqrt(reach * reach - out * out - fwd * fwd);
  p.arms = { grip: [s.x + out, s.y - y, s.z + fwd], thumb: [0, 0, 1], pole: [0.5, 0, -1] };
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
  zercher: { el: 28, az: 6, rot: -8, elbow: 118, pro: -30 },                                         // in the crook of the elbows
};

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
  const legs = { foot: [w, 0, 0], yaw }, arms = HOLD[bar];
  const rest = bar === 'zercher' ? (rig) => crook(rig, 'L').add(crook(rig, 'R')).multiplyScalar(0.5) : (rig) => rig.gripMid();
  return {
    view: { yaw: 62, pitch: 8, pad: 0.26 },
    poses: {
      a: stand(w, { pelvis: { r: [top, 0, 0] }, legs, arms }),
      b: { pelvis: { p: [0, depth, -0.2], r: [lean, 0, 0] }, spine: [2, 0, 0], chest: [-6, 0, 0], neck: [4 - lean * 0.5, 0, 0], legs, arms },
    },
    seq: seq || downUp('Hüfte und Knie beugen', 'Kraftvoll aufstehen', { d: 1.8, u: 1.3 }),
    drive(p) { plumb(p, line, rest); softKnees(p); },
    gear(k) {
      if (gear === 'smith') smithRack(k, line);
      else { squatRack(k, { hooks: bar === 'zercher' ? 1.05 : 1.33 }); if (bar === 'zercher') k.looseBar(rest); else k.barbell(); }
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
  const legs = { foot: [w, h, 0], yaw }, arms = { grip: [0.3, 1.2, 0.36], thumb: [0, 0, 1], pole: [0.7, -0.6, -0.8] };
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

/** 45 degree leg press: the feet follow a sliding footplate. */
function legPress({ w = 0.17, high = 0, yaw = 12, single = false } = {}) {
  const back = 38, y = 0.36; // backrest angle and seat height
  const body = onBench({ y, z: 0, back, u: 0.05 }, { neck: [14, 0, 0], arms: { palm: [0.3, 0.42, 0.12], thumb: [0, 0, 1], fingers: [0, -1, 0], pole: [0.6, 0, -1] } });
  const ang = 45, plate = 90 - ang; // the sled moves up and away at 45 degrees
  let sled;
  const P0 = [0, 0.62, 0.42];
  const drive = (p) => {
    sled.set(p.sled);
    const f = sled.world([w, 0.06 + high, 0.0]);
    const leg = { foot: f.toArray(), pitch: -(90 - plate) + 0, yaw, pole: [0.35, 1, -0.2] };
    p.legL = leg; p.legR = { ...leg };
    if (single) p.legR = { foot: [0.2, 0, 0.62], yaw: 12 };
  };
  return {
    view: { yaw: 68, pitch: 10, pad: 0.24, alt: 140 },
    poses: { a: mix(body, { sled: 0.38 }), b: mix(body, { sled: 0.0, pelvis: { r: [back - 90 - 2, 0, 0] } }) },
    drive, seq: downUp('Schlitten kontrolliert absenken', 'Über die ganze Sohle drücken', { d: 1.8, u: 1.2 }),
    gear(k) {
      sled = k.slide(P0, [0, 1, 1]);
      const g = k.groupAt([0, 0, 0], [-(90 - plate), 0, 0], sled.group); // local XZ plane is the footplate
      k.box(0.62, 0.03, 0.5, [0, -0.016, 0.05], { parent: g, m: 'dark' });
      for (const s of [-1, 1]) { k.rod([s * 0.31, -0.03, 0.05], [s * 0.62, -0.03, 0.05], 0.02, 'steel', g); k.disc([s * 0.5, -0.03, 0.05], 0.2, 0.05, [1, 0, 0], 'rubber', g); k.disc([s * 0.5, -0.03, 0.05], 0.08, 0.056, [1, 0, 0], 'accent', g); }
      for (const s of [-1, 1]) { k.beam([s * 0.34, 0.12, -0.12], [s * 0.34, 1.32, 1.08], 0.05); k.beam([s * 0.34, 0, 1.0], [s * 0.34, 1.24, 1.0], 0.05); }
      k.beam([-0.34, 0.03, 1], [0.34, 0.03, 1]); k.beam([-0.34, 1.28, 1.04], [0.34, 1.28, 1.04]);
      k.bench({ y, back, seat: 8, w: 0.36, seatLen: 0.3, backLen: 0.8 });
      for (const s of [-1, 1]) k.rod([s * 0.3, 0.42, 0.04], [s * 0.3, 0.42, 0.2], 0.016, 'dark');
    },
  };
}

/** Leg extension: a lever turning about the knee joint. */
function legExtension({ single = false } = {}) {
  const y = 0.62, knee = [0, 0.728, 0.435];
  const body = sit({ y, lean: -14 }, { spine: [4, 0, 0], neck: [6, 0, 0], arms: { palm: [0.29, 0.62, 0.02], thumb: [0, 0, 1], fingers: [0, -1, 0], pole: [0.6, 0, -1] } });
  let lever;
  return {
    view: { yaw: 66, pitch: 8, pad: 0.16 },
    poses: { a: mix(body, { k: 96 }), b: mix(body, { k: 4 }) },
    drive(p) {
      const leg = { el: 90 + 14 - 14, az: 0, rot: 0, ankle: -8 };
      leg.el = 90 - 14; // thigh horizontal although the pelvis leans back
      p.legL = { ...leg, knee: p.k }; p.legR = { ...leg, knee: single ? 96 : p.k };
      lever.set(p.k);
    },
    seq: upDown('Beine strecken', 'Langsam ablassen', { hold: 0.5, holdLabel: 'Oben kurz anspannen' }),
    gear(k) {
      k.pad(0.44, 0.09, 0.42, [0, y - 0.05, 0.12]); k.pad(0.44, 0.09, 0.62, [0, y + 0.33, -0.21], { rot: [76, 0, 0] });
      for (const s of [-1, 1]) { k.beam([s * 0.27, 0.03, -0.35], [s * 0.27, 0.03, 0.55]); k.beam([s * 0.27, 0.03, 0.4], [s * 0.27, 0.72, 0.435]); k.beam([s * 0.27, 0.03, -0.3], [s * 0.27, 0.6, -0.2]); k.beam([s * 0.27, 0.56, -0.2], [s * 0.27, 0.56, 0.42]); }
      k.stack({ at: [0, 0, -0.62], yaw: 0, h: 1.4 });
      lever = k.lever(knee);
      k.beam([0.23, 0, 0], [0.23, -0.02, 0.34], 0.035, 'frame', lever.group); // straight leg: lever points forward (+Z)
      k.roller([0, 0.085, 0.34], 0.5, 0.048, lever.group);
      k.beam([0.23, -0.02, 0.34], [0.23, 0.085, 0.34], 0.03, 'frame', lever.group);
    },
  };
}

export const MOVES = { backSquat, freeSquat, sissySquat, reverseNordic, pistolSquat, wallSit, hackSquat, pendulumSquat, beltSquat, legPress, legExtension };

/** Exercise id -> [family, options] */
export const ANIM = {
  'kniebeuge-lh': ['backSquat'],
  'kniebeuge-lowbar': ['backSquat', { bar: 'low', w: 0.21, yaw: 26, depth: 0.43, lean: 50, top: 12 }],
  'kniebeuge-pause': ['backSquat', { depth: 0.38, seq: downUp('Hüfte und Knie beugen', 'Explosiv aufstehen', { d: 1.8, hold: 2.2, u: 1.2, holdLabel: 'Unten Spannung halten' }) }],
  'frontkniebeuge': ['backSquat', { bar: 'front', w: 0.17, yaw: 24, depth: 0.37, lean: 20, top: 2 }],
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
  'beinpresse': ['legPress'],
  'beinstrecker': ['legExtension'],
};
