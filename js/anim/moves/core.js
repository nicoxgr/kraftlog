// Calves and abs.

import { Vector3 } from '../../../vendor/three.module.min.js';
import { Rig, DIM } from '../rig.js';
import { stand, onBench, supine, mix, mirror, downUp, upDown, lerp, clamp, sin, cos } from './lib.js';
import { MOVES as SQUAT } from './squat.js';

// ---------- helpers for the whole section ----------

const probe = new Rig(); // scratch rig, used by drive() to find out where a pose puts a point
const atan = (y, x) => Math.atan2(y, x) * 180 / Math.PI;

/** Plates on a horn along X, from the inside out. */
const loadPlates = (k, s, x, y, z, parent, radii = [0.2, 0.2]) => {
  k.rod([s * (x - 0.05), y, z], [s * (x + radii.length * 0.046 + 0.06), y, z], 0.022, 'steel', parent);
  radii.forEach((r, i) => { const px = s * (x + 0.022 + i * 0.046); k.disc([px, y, z], r, 0.04, [1, 0, 0], 'rubber', parent); k.disc([px, y, z], r * 0.4, 0.045, [1, 0, 0], 'accent', parent); });
};
/** Smith machine at depth z with one plate per side outside the guide rods. */
function smithRack(k, z) {
  const bar = k.smith({ z, plates: [] });
  for (const s of [-1, 1]) loadPlates(k, s, 0.735, 0, 0, bar, [0.2]);
}
/** Rubber feet and cross beam of a machine frame at depth z. */
const crossFoot = (k, z, w = 0.6) => { k.box(w, 0.05, 0.07, [0, 0.026, z]); for (const s of [-1, 1]) k.box(0.05, 0.054, 0.075, [s * (w / 2 - 0.02), 0.027, z], { m: 'rubber' }); };

// ---------- calves ----------

/** Ankle joint of a leg given by its sole, as [y, z]. */
const ankleOf = ({ foot: [, y, z], pitch = 0, tip = 0 }) => {
  const a = pitch + tip;
  return [y - DIM.ball * sin(pitch) + DIM.ankle * cos(a) + DIM.ball * sin(a), z + DIM.ball * cos(pitch) + DIM.ankle * sin(a) - DIM.ball * cos(a)];
};
/** Lifts or lowers the hips so that the leg on foot `f` (x of its hip joint = hx) keeps the length `max`, however the ankle turns. */
const onAnkle = (p, f, hx = DIM.hip[0], max = 0.852) => {
  const [y, z] = ankleOf(f), dx = hx - f.foot[0], dz = p.pelvis.p[2] - z;
  p.pelvis.p[1] = y + Math.sqrt(max * max - dx * dx - dz * dz);
};
// The heel turns about the ball of the foot: `tip` in the poses, negative = heel below the edge. The step ends right behind the ball.
const STRETCH = -21, TOP = 40, EDGE = 0.028;
const calfSeq = (up = 'Auf die Ballen hochdrücken', down = 'Fersen langsam absenken') =>
  [['b', 1.1, up], ['b', 0.55, 'Oben kurz halten'], ['a', 1.9, down], ['a', 1.1, 'Dehnung halten, nicht federn']];

/** Step with a rubber edge. The rear edge is at z, the top at height h. */
function footStep(k, { h, z, w = 0.6, d = 0.3 }) {
  k.box(w, 0.05, d, [0, h - 0.025, z + d / 2], { m: 'dark' });
  k.box(w, 0.012, 0.06, [0, h - 0.004, z + 0.03], { m: 'rubber' });
  for (const s of [-1, 1]) k.box(0.05, h - 0.05, d - 0.04, [s * (w / 2 - 0.05), (h - 0.05) / 2, z + d / 2]);
}

/** Weight stack behind the axle of a lever: the pads rise, the stub on the other side of the axle sinks and pulls the cable over the top pulley. */
function stubStack(k, arm, { z, h, ratio = 4, len = 0.11 }) {
  const [, , pz] = arm.group.position.toArray(), st = k.stack({ at: [0, 0, z], yaw: 180, h, used: 6 });
  k.beam([0, 0, 0], [0, 0, len], 0.045, 'dark', arm.group);
  k.disc([0, h, pz + len], 0.05, 0.024, [1, 0, 0], 'dark'); k.beam([0, h, pz + len], [0, h, z], 0.04);
  k.cable({ point: new Vector3(0, h - 0.04, pz + len), stack: st }, () => arm.world([0, 0, len]), { ratio });
  return st;
}

/** Shoulder pads on a lever that swings about an axle on the column in front, weight stack behind it. */
function shoulderPadMachine(k, { h, y }) {
  const pivot = [0, y, 0.8], L = pivot[2], arm = k.lever(pivot);
  stubStack(k, arm, { z: 1.02, h: 1.95 });
  for (const s of [-1, 1]) {
    k.pad(0.115, 0.075, 0.25, [s * 0.155, 0.0375, -L + 0.01], { parent: arm.group });
    k.beam([s * 0.165, 0.09, -L - 0.06], [s * 0.165, 0.09, -L + 0.2], 0.04, 'dark', arm.group);
    k.beams([[s * 0.165, 0.09, -L + 0.2], [s * 0.165, 0.03, -L + 0.34], [s * 0.12, 0, 0]], 0.045, 'frame', arm.group);
    // handles below the front end of the pads
    k.tube([[s * 0.165, 0.06, -L + 0.25], [s * 0.19, 0.02, -L + 0.27], [s * 0.19, -0.18, -L + 0.27]], 0.013, 'steel', arm.group);
    k.rod([s * 0.19, -0.04, -L + 0.27], [s * 0.19, -0.18, -L + 0.27], 0.018, 'rubber', arm.group);
    k.beam([s * 0.17, 0, 0.88], [s * 0.17, y + 0.06, 0.88], 0.06); k.disc([s * 0.17, y, 0.8], 0.045, 0.07, [1, 0, 0], 'steel');
    k.beam([s * 0.17, y, 0.8], [s * 0.17, y, 0.9], 0.06);
    k.beam([s * 0.24, 0.03, -0.1], [s * 0.24, 0.03, 1.05], 0.06);
  }
  k.rod([-0.16, 0, 0], [0.16, 0, 0], 0.024, 'steel', arm.group);
  k.beam([-0.15, 0.012, -0.2], [0.15, 0.012, -0.2], 0.04, 'frame', arm.group);
  footStep(k, { h, z: -EDGE, d: 0.28, w: 0.56 });
  return { arm, L };
}

/** Post on a base plate to hold on to. */
function supportPost(k, x, z, h) {
  k.box(0.34, 0.03, 0.34, [x, 0.015, z], { m: 'dark' }); k.beam([x, 0.02, z], [x, h, z], 0.05);
  k.rod([x, h - 0.02, z], [x, h + 0.02, z], 0.03, 'rubber');
}

/** Stairs in front of the figure with a handrail on its right side. The edge of the lowest step is at z. */
function stairs(k, { h, z, rail, n = 3, d = 0.29 }) {
  for (let i = 0; i < n; i++) k.box(0.92, h, (n - i) * d, [0, h * (i + 0.5), z + d * i + (n - i) * d / 2], { m: 'wood' });
  const [x, y, at0] = rail, at = (q) => [x, y + (q - at0) * h / d, q], back = z - 0.12, front = z + n * d - 0.06;
  k.rod(at(back), at(front), 0.019, 'steel');
  for (const [q, f] of [[back + 0.03, 0], [front - 0.03, n * h]]) k.rod([x, f, q], at(q), 0.016, 'steel');
  const mid = (back + front) / 2; k.rod([x, 2 * h, mid], at(mid), 0.012, 'steel');
}

/** Calf raise with straight legs on a step. gear: 'machine' (shoulder pads), 'smith' (bar on the upper back), 'db' (left leg, dumbbell, hand on a post)
 *  or 'stairs' (left leg, no weight, hand on the rail). The balls of the feet stand above z = 0. */
function standingCalf({ gear = 'machine', w = 0.1, h = 0.18, yaw = 4 } = {}) {
  const single = gear === 'db' || gear === 'stairs', smith = gear === 'smith';
  const f = { foot: [single ? 0.075 : w, h, -DIM.ball], yaw }, px = single ? 0.045 : 0;
  const hold = gear === 'db' ? [0.25, 1.22, 0.47] : [0.36, h + 1.08, 0.36]; // where the right hand holds on, x to the right
  const body = stand(w, {
    pelvis: { p: [px, 1, smith ? 0.06 : 0], r: [smith ? 5 : 1, 0, 0] }, chest: [smith ? -3 : -2, 0, 0], legs: null,
    ...(smith && { arms: { space: 'chest', grip: [0.42, 0.24, -0.125], thumb: [-1, 0, 0], pole: [0.3, -1, -0.25] } }),
  });
  const views = { machine: { at: [0, 0.98, 0.3] }, smith: { pad: 0.2, at: [0, 0.93, 0] }, db: { pad: 0.17, at: [0, 0.94, 0.08] }, stairs: { pad: 0.18, at: [0, 0.98, 0.12] } };
  let m; const y0 = h + 1.4; // height of the axle, about shoulder height
  return {
    view: { yaw: smith ? 142 : 118, pitch: 7, pad: 0.12, alt: smith ? 62 : 152, ...views[gear] },
    poses: { a: mix(body, { tip: STRETCH }), b: mix(body, { tip: TOP }) },
    seq: calfSeq(single ? 'Auf den Ballen hochdrücken' : undefined, single ? 'Ferse langsam absenken' : undefined),
    drive(p) {
      const leg = { ...f, tip: p.tip };
      if (single) p.legL = leg; else p.legs = leg;
      onAnkle(p, leg, px + DIM.hip[0]);
      if (single) { // the free foot is tucked in behind the calf of the standing leg, toes down
        const q = probe.solve(p).at('shinL', [-0.02, -0.29, -0.1]);
        p.legR = { foot: [-q.x, q.y - DIM.ankle * cos(76), q.z - DIM.ankle * sin(76)], pitch: 76, yaw: 6, pole: [0.25, 0, 1] };
      }
      if (gear === 'machine') {
        const c = probe.solve(p).at('chest', [0, 0.275, -0.01]); // underside of the pads = top of the shoulders
        m.arm.set(atan(c.y - y0, m.L)); const g = m.arm.world([0.19, -0.11, -m.L + 0.27]);
        p.arms = { grip: g.toArray(), thumb: [0, 1, 0], pole: [0.5, -1, -0.2] };
      } else if (single) {
        const s = probe.solve(p).b.uarmL.p;
        p.armL = { grip: [s.x + 0.1, s.y - 0.638, s.z + 0.02], thumb: [0, 0, 1], pole: [0.5, 0, -1] };
        p.armR = gear === 'db' ? { grip: hold, thumb: [0, 1, 0], pole: [0.6, -1, -0.2] } : { grip: hold, thumb: [0, sin(32), cos(32)], pole: [0.8, -0.6, -0.8] };
      }
    },
    gear(k) {
      if (gear === 'machine') m = shoulderPadMachine(k, { h, y: y0 });
      if (smith) { smithRack(k, 0); footStep(k, { h, z: -EDGE, w: 0.7, d: 0.24 }); }
      if (gear === 'db') { k.dumbbells({ sides: 'L', r: 0.066, w: 0.075 }); footStep(k, { h, z: -EDGE, w: 0.5, d: 0.26 }); supportPost(k, -hold[0], hold[2], 1.36); }
      if (gear === 'stairs') stairs(k, { h, z: -EDGE, rail: [-hold[0], hold[1], hold[2]] });
    },
  };
}

/** Calf raise sitting. The pad behind the knees hangs on a lever that swings about an axle in front of the feet.
 *  plates: discs on the lever and a safety catch, otherwise a weight stack in front. */
function seatedCalf({ plates = false, w = 0.11 } = {}) {
  const seat = 0.57, hz = 0, ball = 0.55, h = 0.19, d = 0.325, thick = 0.075; // seat height, hips, balls of the feet, foot bar, pad along the thigh
  const pivot = [0, 0.66, plates ? 1.08 : 0.98], legs = { foot: [w, h, ball - DIM.ball], yaw: 3 };
  const body = { pelvis: { p: [0, seat + 0.108, hz], r: [2, 0, 0] }, spine: [1, 0, 0], chest: [-1, 0, 0], neck: [2, 0, 0] };
  const P = [0.21, pivot[2] - 0.34]; // centre of the pad in the lever: height above and distance behind the axle
  let arm, pads;
  return {
    view: { yaw: 112, pitch: 9, pad: 0.12, alt: 62, at: [0, 0.68, 0.36] },
    poses: { a: mix(body, { tip: STRETCH }), b: mix(body, { tip: TOP }) },
    seq: calfSeq('Fersen hochdrücken'),
    drive(p) {
      p.legs = { ...legs, tip: p.tip };
      const rig = probe.solve(p), c = rig.at('thighL', [0, -d, 0.07 + thick / 2]);
      arm.set(atan(c.y - pivot[1], pivot[2] - c.z) - atan(P[0], P[1]));
      const u = rig.dir('thighL', [0, -1, 0]); pads.rotation.x = -(atan(u.y, u.z) + arm.angle) * Math.PI / 180; // the pad swivels, it stays flat on the thighs
      p.arms = { grip: arm.world([0.13, P[0] + 0.13, -P[1] + 0.12]).toArray(), thumb: [-0.95, 0.1, 0.3], pole: [0.6, -1, -0.2] };
    },
    gear(k) {
      arm = k.lever(pivot);
      const g = arm.group;
      pads = k.groupAt([0, P[0], -P[1]], null, g);
      for (const s of [-1, 1]) k.pad(0.17, thick, 0.13, [s * w, 0, 0], { parent: pads });
      k.box(0.36, 0.02, 0.09, [0, thick / 2 + 0.008, 0], { parent: pads, m: 'dark' });
      // arm from the pads to the axle, passes above the feet, with a grip bar on top
      k.beams([[0, P[0] + 0.05, -P[1]], [0, P[0] + 0.02, -P[1] + 0.2], [0, 0, 0]], 0.055, 'frame', g);
      k.beam([0, P[0] + 0.04, -P[1] + 0.12], [0, P[0] + 0.13, -P[1] + 0.12], 0.035, 'frame', g);
      k.rod([-0.2, P[0] + 0.13, -P[1] + 0.12], [0.2, P[0] + 0.13, -P[1] + 0.12], 0.014, 'steel', g); for (const s of [-1, 1]) k.rod([s * 0.07, P[0] + 0.13, -P[1] + 0.12], [s * 0.2, P[0] + 0.13, -P[1] + 0.12], 0.019, 'rubber', g);
      k.rod([-0.12, 0, 0], [0.12, 0, 0], 0.024, 'steel', g);
      // seat, foot bar, frame
      k.pad(0.36, 0.07, 0.32, [0, seat - 0.035, 0.0]); k.beam([0, 0.03, -0.04], [0, seat - 0.07, -0.04], 0.07);
      k.box(0.5, 0.03, 0.11, [0, h - 0.015, ball - EDGE + 0.055], { m: 'dark' }); k.box(0.5, 0.012, 0.05, [0, h - 0.004, ball - EDGE + 0.025], { m: 'rubber' });
      k.beam([0, 0.03, ball + 0.05], [0, h - 0.03, ball + 0.05], 0.06);
      crossFoot(k, -0.16, 0.5); k.beam([0, 0.03, -0.16], [0, 0.03, pivot[2] + 0.06], 0.07);
      for (const s of [-1, 1]) { k.beam([s * 0.09, 0.03, pivot[2]], [s * 0.09, pivot[1] + 0.05, pivot[2]], 0.05); k.disc([s * 0.125, pivot[1], pivot[2]], 0.04, 0.03, [1, 0, 0], 'dark'); }
      if (plates) {
        crossFoot(k, pivot[2] + 0.02, 0.56);
        const q = [P[0] * 0.75 + 0.02, -P[1] * 0.42]; k.beam([-0.2, ...q], [0.2, ...q], 0.05, 'frame', g); for (const s of [-1, 1]) loadPlates(k, s, 0.2, ...q, g, [0.17, 0.17]);
        // safety catch, folded away towards the front while training
        k.rod([0.13, 0.2, pivot[2] - 0.02], [0.19, 0.56, pivot[2] - 0.1], 0.012, 'steel'); k.disc([0.19, 0.57, pivot[2] - 0.102], 0.026, 0.05, [0, 1, -0.2], 'accent');
      } else {
        stubStack(k, arm, { z: pivot[2] + 0.2, h: 1.4, ratio: 3 });
        k.pad(0.3, 0.2, 0.06, [0, seat + 0.22, -0.155]); k.beam([0, 0.3, -0.16], [0, seat + 0.24, -0.2], 0.05); k.beam([0, 0.3, -0.16], [0, 0.3, -0.03], 0.05);
      }
    },
  };
}

/** Calf raise in the 45° leg press: the balls of the feet on the lower edge of the plate, the heels hang free and the knees stay almost straight. */
function legPressCalf({ w = 0.1, high = 0.06, pitch = -125, rail = 45 } = {}) {
  const base = SQUAT.legPress({ w, high }), hip = base.poses.a.pelvis.p, n = 0.12 + high;
  // [y, z] vectors: along the rails, across them, out of the plate and up the plate, as in the leg press
  const D = [sin(rail), cos(rail)], U = [cos(rail), -sin(rail)], N = [cos(pitch), sin(pitch)], Z = [-sin(pitch), cos(pitch)];
  const ball = -0.26 + EDGE;
  return {
    ...base,
    view: { yaw: 112, pitch: 8, pad: 0.15, alt: 62, at: [0, 0.76, 0.35] },
    poses: { a: mix(base.poses.a, { tip: STRETCH }), b: mix(base.poses.a, { tip: TOP }) },
    seq: calfSeq('Über die Ballen wegdrücken', 'Zehen langsam zurückkommen lassen'),
    drive(p, kit) {
      const foot = [0, 1].map((i) => U[i] * n - DIM.ankle * N[i] + Z[i] * (ball - DIM.ball)); // sole below the ankle, from the hips with the sled at 0
      const a = ankleOf({ foot: [w, ...foot], pitch, tip: p.tip }), c = a[0] * D[0] + a[1] * D[1];
      p.sled = -c + Math.sqrt(c * c - a[0] ** 2 - a[1] ** 2 + 0.845 ** 2); // hip to ankle keeps its length, so only the ankle moves the sled
      base.drive(p, kit);
      p.legL = { foot: [w, hip[1] + foot[0] + p.sled * D[0], hip[2] + foot[1] + p.sled * D[1]], pitch, tip: p.tip, yaw: 3, pole: [0.1, 1, -0.6] }; p.legR = { ...p.legL };
    },
  };
}

/** Donkey calf raise: bent over with the forearms on a rest, the pad on the sacrum hangs on a lever that swings about an axle in front. */
function donkeyCalf({ w = 0.1, h = 0.2, shoulder = 1.13 } = {}) {
  const legs = { foot: [w, h, -DIM.ball], yaw: 3 }, pivot = [0, 1.5, 1.0], P = [-0.17, pivot[2] + 0.03], thick = 0.08;
  const body = { pelvis: { p: [0, 1.1, 0], r: [80, 0, 0] }, spine: [7, 0, 0], chest: [4, 0, 0], neck: [-32, 0, 0], arms: { grip: [0.16, shoulder - 0.29, 0.81], thumb: [0, 1, 0], pole: [0.15, -1, -0.3] } };
  let arm;
  return {
    view: { yaw: 108, pitch: 8, pad: 0.3, alt: 142, at: [0, 0.9, 0.5] },
    poses: { a: mix(body, { tip: STRETCH }), b: mix(body, { tip: TOP }) },
    seq: calfSeq(),
    drive(p) {
      p.legs = { ...legs, tip: p.tip }; onAnkle(p, p.legs);
      for (let i = 0; i < 4; i++) p.pelvis.r[0] += (probe.solve(p).b.uarmL.p.y - shoulder) / 0.483 * 57; // hips rise, shoulders stay where they are
      const c = probe.solve(p).at('pelvis', [0, 0.05, -0.115 - thick / 2]);
      arm.set(atan(c.y - pivot[1], pivot[2] - c.z) - atan(P[0], P[1]));
    },
    gear(k) {
      arm = k.lever(pivot); const g = arm.group;
      k.pad(0.36, thick, 0.2, [0, P[0], -P[1]], { parent: g });
      k.beams([[0, P[0] + 0.06, -P[1] - 0.04], [0, P[0] + 0.08, -P[1] + 0.12], [0, 0.03, -P[1] + 0.42], [0, 0, 0]], 0.06, 'frame', g);
      k.rod([-0.16, 0, 0], [0.16, 0, 0], 0.024, 'steel', g);
      stubStack(k, arm, { z: 1.24, h: 1.85 });
      for (const s of [-1, 1]) {
        k.beam([s * 0.17, 0, 1.06], [s * 0.17, pivot[1] + 0.05, 1.06], 0.06); k.beam([s * 0.17, pivot[1], 1.0], [s * 0.17, pivot[1], 1.08], 0.06); k.disc([s * 0.2, pivot[1], 1.0], 0.045, 0.03, [1, 0, 0], 'dark');
        // forearm rest with upright handles
        k.rod([s * 0.16, shoulder - 0.36, 0.81], [s * 0.16, shoulder - 0.21, 0.81], 0.018, 'rubber');
        k.beam([s * 0.17, shoulder - 0.4, 0.5], [s * 0.17, shoulder - 0.4, 1.06], 0.05); k.beam([s * 0.17, shoulder - 0.4, 0.56], [s * 0.17, shoulder - 0.62, 1.06], 0.04, 'dark');
        k.beam([s * 0.24, 0.03, -0.16], [s * 0.24, 0.03, 1.3], 0.06);
      }
      k.pad(0.52, 0.06, 0.28, [0, shoulder - 0.37, 0.57]);
      footStep(k, { h, z: -EDGE, d: 0.26, w: 0.56 });
    },
  };
}

/** Toe raise with the back against a wall: the heels stay on the floor in front, the feet turn about them. */
function tibialisRaise({ ahead = 0.31, w = 0.1, up = 34 } = {}) {
  const body = stand(w, { pelvis: { p: [0, 0.9, 0], r: [0, 0, 0] }, chest: [0, 0, 0], legs: null, arms: { el: 9, az: 75, elbow: 14, pro: 20 } }), heel = 0.055;
  return {
    view: { yaw: 72, pitch: 7, pad: 0.1, alt: 40 },
    poses: { a: mix(body, { lift: 0 }), b: mix(body, { lift: up }) },
    seq: upDown('Zehen Richtung Schienbein ziehen', 'Füße langsam absenken', { u: 0.9, d: 1.5, hold: 0.9, rest: 0.35, holdLabel: 'Oben kurz halten' }),
    drive(p) {
      const f = p.legs = { foot: [w, heel * sin(p.lift), ahead - heel + heel * cos(p.lift)], pitch: -p.lift, yaw: 4 };
      onAnkle(p, f);
    },
    gear(k) { k.box(1.15, 2.05, 0.07, [0, 1.025, -0.165], { m: 'mat' }); },
  };
}

// ---------- crunches ----------

/** Fingertips at the temples, elbows out to the sides. Follows the head, however far the trunk is curled. */
const temples = (p, { out = 0.175, pole = [1, -0.05, 0.4] } = {}) => {
  const rig = probe.solve(p), d = (v) => rig.dir('head', v).toArray();
  p.arms = { palm: rig.at('head', [out, 0.045, 0.02]).toArray(), fingers: d([-0.8, 0.55, 0.05]), thumb: d([0, 0.05, -1]), pole: d(pole) }; p.hands = 'open';
};
/** Arms crossed on the chest, the right one on top. */
const CROSSED = (() => {
  const c = { space: 'chest', thumb: [0.6, 0.75, 0.1] };
  return { armL: { ...c, palm: [-0.125, 0.15, 0.117], fingers: [-0.8, 0.6, -0.16], pole: [0.7, -1, 0.35] }, armR: { ...c, palm: [-0.13, 0.13, 0.132], fingers: [-0.85, 0.5, -0.3], pole: [0.7, -1, 0.95] }, hands: 'open' };
})();
const crunchSeq = (up, down, o) => upDown(up, down, { u: 1.2, d: 1.8, hold: 0.5, rest: 0.35, holdLabel: 'Bauch fest anspannen', ...o });

/** Crunch on the floor, only the shoulder blades leave the mat. */
function crunch({ feet = 0.47 } = {}) {
  const y = 0.018, body = supine(y, { legs: { foot: [0.11, y, feet], yaw: 5, pole: [0.1, 1, 0.2] }, arms: null });
  return {
    view: { yaw: 64, pitch: 13, pad: 0.09, alt: 95, at: [0, 0.27, -0.1] },
    poses: { a: mix(body, { neck: [3, 0, 0] }), b: mix(body, { pelvis: { r: [-92, 0, 0] }, spine: [11, 0, 0], chest: [22, 0, 0], neck: [10, 0, 0] }) },
    seq: crunchSeq('Schulterblätter vom Boden lösen', 'Langsam Wirbel für Wirbel ablegen'),
    drive(p) { temples(p); },
    gear: (k) => { k.floorMat({ at: [0, 0, -0.08], d: 1.5, w: 0.7 }); },
  };
}

/** Rope from the cable to both hands, long enough to pass beside the head. Returns the hook point for the cable. */
function longRope(k, point, len = 0.3) {
  const hook = (rig) => { const m = rig.gripMid(), half = rig.grip('L').distanceTo(rig.grip('R')) / 2; return m.addScaledVector(point.clone().sub(m).normalize(), Math.sqrt(len * len - half * half)); };
  const ends = ['L', 'R'].map((s) => [s, k.rod([0, 0, 0], [0, 1, 0], 0.013, 'rubber'), k.disc([0, 0, 0], 0.026, 0.035, [0, 1, 0], 'dark')]), ring = k.disc([0, 0, 0], 0.022, 0.03, [1, 0, 0], 'steel');
  k.onAfter((rig) => {
    const h = hook(rig); ring.position.copy(h);
    for (const [s, rope, knob] of ends) { // the knobs sit below the little fingers
      const g = rig.grip(s), t = rig.thumb(s); rope.userData.setEnds(h, g); knob.position.copy(g).addScaledVector(t, -0.065); knob.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), t);
    }
  });
  return hook;
}

/** Kneeling crunch at a high pulley. The rope ends stay beside the head and the hips do not move. */
function cableCrunch({ sit: back = 13, z = 0.12 } = {}) {
  const hip = [0, 0.075 + DIM.thigh * cos(back), z - DIM.thigh * sin(back)]; // the hips stay a little behind the knees
  const pose = (tilt, spine, chest, neck, front) => ({ pelvis: { p: hip, r: [tilt, 0, 0] }, spine: [spine, 0, 0], chest: [chest, 0, 0], neck: [neck, 0, 0],
    arms: { space: 'chest', grip: [0.125, 0.41, front], thumb: [-0.15, 1, 0.25], pole: [0.35, -1, 0.35] } }); // front: hands before or beside the face
  return {
    view: { yaw: 70, pitch: 6, pad: 0.1, alt: 40, at: [0, 1.02, 0.36], include: [[0, 0, 1.2], [0, 2.1, 0.7]] },
    poses: { a: pose(12, -5, -8, 8, 0.12), b: pose(20, 32, 38, 16, 0.06) },
    seq: crunchSeq('Ellbogen Richtung Oberschenkel', 'Aufrollen, oben den Bauch dehnen'),
    drive(p) { const t = p.pelvis.r[0]; p.legs = { el: t + back, az: 0, rot: 0, knee: 90 + back, ankle: 70 }; },
    gear(k) {
      const tower = k.tower({ at: [0, 0, 1.12], yaw: 180, pulley: 2.05, h: 2.15, reach: 0.5, used: 6 }); // pulley almost above the head, so the cable only gets longer on the way down
      k.cable(tower, longRope(k, tower.point));
      k.floorMat({ at: [0, 0, -0.05], d: 0.95, w: 0.62 });
    },
  };
}

/** Crunch machine. The lever stands on the far side of the seat, its axle is level with the waist, the padded cross bar lies on the upper chest. */
function crunchMachine() {
  const X = 0.37, seat = 0.5, hip = seat + 0.108, pivot = [-X, hip + 0.162, -0.02], P = [0.26, 0.208]; // axle: the point the upper chest turns about. Bar in the lever: above and in front of the axle
  const legs = { foot: [0.12, 0.09, 0.45], yaw: 6, pitch: -12 };
  const pose = (tilt, spine, chest, neck) => ({ pelvis: { p: [0, hip, 0], r: [tilt, 0, 0] }, spine: [spine, 0, 0], chest: [chest, 0, 0], neck: [neck, 0, 0], legs });
  let arm;
  return {
    view: { yaw: 64, pitch: 8, pad: 0.17, alt: 100, at: [0, 0.72, 0.02] },
    poses: { a: pose(-6, -4, -6, 4), b: pose(-1, 25, 28, 10) },
    seq: crunchSeq('Brustbein Richtung Becken ziehen', 'Langsam aufrichten'),
    drive(p) {
      const rig = probe.solve(p), c = rig.at('chest', [0, 0.17, 0.178]);
      arm.set(atan(c.z - pivot[2], c.y - pivot[1]) - atan(P[1], P[0]));
      p.arms = { grip: arm.world([X + 0.2, P[0] + 0.02, P[1] + 0.07]).toArray(), thumb: arm.dir([0, 1, -0.1]).toArray(), pole: rig.dir('chest', [0.25, -1, 0]).toArray() }; // elbows down along the trunk, inside the lever
    },
    gear(k) {
      arm = k.lever(pivot); const g = arm.group;
      k.beams([[0, 0, 0], [0, P[0] - 0.08, P[1] + 0.03], [0, P[0], P[1] + 0.05]], 0.05, 'frame', g); k.beam([0, P[0], P[1] + 0.05], [X + 0.15, P[0], P[1] + 0.05], 0.045, 'frame', g);
      for (const s of [-1, 1]) {
        k.roller([X + s * 0.09, P[0], P[1]], 0.14, 0.055, g);
        k.beam([X + s * 0.15, P[0], P[1] + 0.05], [X + s * 0.2, P[0] - 0.05, P[1] + 0.07], 0.03, 'dark', g); k.rod([X + s * 0.2, P[0] - 0.06, P[1] + 0.07], [X + s * 0.2, P[0] + 0.09, P[1] + 0.07], 0.018, 'rubber', g);
      }
      // the stub behind the seat pulls the cable up from the pulley on the floor
      k.beams([[0, 0, 0], [0, -0.03, -0.3], [X, -0.03, -0.3]], 0.045, 'dark', g); k.disc([0, 0, 0], 0.07, 0.05, [1, 0, 0], 'accent', g);
      const st = k.stack({ at: [0, 0, -0.62], h: 1.5, used: 6 }), floor = [0, 0.1, -0.33];
      k.disc(floor, 0.045, 0.024, [1, 0, 0], 'dark'); k.cable({ point: new Vector3(...floor), stack: st }, () => arm.world([X, -0.03, -0.3]), { ratio: 1.6 });
      // seat, low back pad, foot rest with roller over the insteps, frame
      k.pad(0.4, 0.07, 0.38, [0, seat - 0.035, 0.03]); k.beam([0, 0.03, 0.02], [0, seat - 0.07, 0.02], 0.08);
      k.pad(0.32, 0.26, 0.06, [0, hip + 0.06, -0.165], { rot: [-6, 0, 0] }); k.beams([[0, seat - 0.1, 0.0], [0, seat - 0.1, -0.2], [0, hip + 0.1, -0.205]], 0.045);
      k.beam([0, 0.03, -0.62], [0, 0.03, 0.62], 0.07); crossFoot(k, 0.6, 0.5);
      k.box(0.42, 0.02, 0.3, [0, 0.085, 0.52], { rot: [-12, 0, 0], m: 'dark' }); k.beam([0, 0.03, 0.55], [0, 0.08, 0.55], 0.06);
      k.roller([0, 0.235, 0.535], 0.42, 0.045); k.beam([0, 0.1, 0.6], [0, 0.235, 0.535], 0.035);
      k.beams([[0, 0.03, 0.0], [pivot[0] - 0.05, 0.03, 0.0], [pivot[0] - 0.05, pivot[1] + 0.03, 0.0]], 0.06); k.rod([pivot[0] - 0.05, pivot[1], 0], [pivot[0] + 0.03, pivot[1], 0], 0.024);
    },
  };
}

/** Pads at the raised end of a decline bench: the knees hang over the upper roller, the lower one holds the ankles. */
function legHold(k, knee, ankle) {
  const up = [0, knee.y - 0.115, knee.z - 0.005], low = [0, ankle.y + 0.07, ankle.z + 0.1], foot = [0, 0.03, up[2] - 0.06];
  k.roller(up, 0.44, 0.052); k.roller(low, 0.44, 0.05);
  k.beam(foot, up, 0.05); k.beam([0, 0.3, foot[2]], low, 0.045); k.box(0.44, 0.05, 0.07, [0, 0.026, foot[2]]);
}

/** Crunch on a decline bench, the legs hang over rollers. Starts curled up, rolls down until the shoulder blades are just above the pad. */
function declineCrunch({ back = -18, y = 0.54 } = {}) {
  const body = onBench({ y, back }, { ...CROSSED, legs: null }), THIGH = 113, KNEE = 84; // direction of the thighs in the room, bend of the knees
  const legsAt = (pitch) => ({ el: THIGH + pitch, az: 0, rot: 4, knee: KNEE, ankle: 8 });
  const pose = (pitch, spine, chest, neck) => mix(body, { pelvis: { r: [pitch, 0, 0] }, spine: [spine, 0, 0], chest: [chest, 0, 0], neck: [neck, 0, 0] });
  return {
    view: { yaw: 66, pitch: 9, pad: 0.12, alt: 95, at: [0, 0.68, -0.1] },
    poses: { a: pose(-62, 18, 20, 8), b: pose(back - 89, 7, 12, 10) },
    seq: downUp('Wirbel für Wirbel abrollen', 'Brustbein Richtung Becken einrollen', { d: 2, u: 1.4, hold: 0.35, top: 0.5, holdLabel: 'Schulterblätter bleiben in der Luft' }),
    drive(p) { p.legs = legsAt(p.pelvis.r[0]); },
    gear(k) {
      k.bench({ y, back, seat: -back, seatLen: 0.32 });
      const { shinL, footL } = new Rig().solve(mix(body, { legs: legsAt(back - 90) })).b; legHold(k, shinL.p, footL.p);
    },
    thumb: 3.7,
  };
}

/** Crunch on a gym ball. The lower back lies on the top of the ball, the chest starts below the horizontal and the hips do not move. */
function ballCrunch({ r = 0.29, tilt = -66, foot = 0.64 } = {}) {
  const body = { pelvis: { p: [0, 0.7, 0.1], r: [tilt, 0, 0] }, legs: { foot: [0.17, 0, foot], yaw: 10, pole: [0.15, 1, 0.3] } };
  return {
    view: { yaw: 70, pitch: 9, pad: 0.12, alt: 100, at: [0, 0.52, -0.02] },
    poses: { a: mix(body, { spine: [-22, 0, 0], chest: [-26, 0, 0], neck: [-2, 0, 0] }), b: mix(body, { spine: [2, 0, 0], chest: [18, 0, 0], neck: [12, 0, 0] }) },
    seq: crunchSeq('Rippen zum Becken einrollen', 'Weit über den Ball zurücklegen', { d: 2, rest: 0.8 }),
    drive(p) {
      const a = 90 + tilt, d = r - 0.02; // the pad of the pelvis touches the ball `a` degrees in front of its top, the ball gives way by 2 cm
      pin(p, (rig) => rig.at('pelvis', [0, 0.05, -0.117]), [null, r + d * cos(a), d * sin(a)]);
      temples(p);
    },
    gear(k) { k.ball({ r, at: [0, r, 0] }); },
  };
}

// ---------- curling the hips towards the ribs ----------

/** 0 before a, 1 after b, smooth in between: lets parts of a movement start late or end early. */
const ramp = (x, a = 0, b = 1) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Moves the whole figure so that a point of it ends up at `to`, null keeps a coordinate. */
const pin = (p, point, to) => { const q = point(probe.solve(p)); to.forEach((v, i) => { if (v !== null) p.pelvis.p[i] += v - q.getComponent(i); }); };
/** Trunk with the chest at `chest` degrees and the pelvis rolled in towards the ribs by `roll`. */
const curl = (p, chest, roll) => { p.pelvis = { p: [0, 1, 0], ...p.pelvis, r: [chest - roll, 0, 0] }; p.spine = [roll * 0.55, 0, 0]; p.chest = [roll * 0.45, 0, 0]; };

// skin points along the back and the seat: whichever is lowest rests on the floor
const BACK = [...[[-0.095, -0.062], [-0.06, -0.112], [0, -0.13], [0.05, -0.119], [0.1, -0.104]].map(([y, z]) => ['pelvis', [0, y, z]]), ...[0, 0.05, 0.1, 0.15, 0.2].map((y) => ['chest', [0, y, -0.113]])];
/** Lets the trunk rest on a surface at height y, with the skin pressed flat by a centimetre. z: where the middle of the chest stays. */
const lieOn = (p, y, z) => {
  const rig = probe.solve(p); p.pelvis.p[1] += y - 0.012 - Math.min(...BACK.map(([b, o]) => rig.at(b, o).y));
  if (z !== undefined) pin(p, (q) => q.at('chest', [0, 0.1, 0]), [null, null, z]);
};
const MAT = 0.018, CHEST = -0.37; // top of the mat, depth of the chest with the hips at z = 0
const longMat = (k, z = 0.08, d = 1.95) => k.floorMat({ at: [0, 0, z], d, w: 0.7 });
/** Arms on the floor beside the body, palms up: the hands cannot push. */
const besideBody = { palm: [0.29, MAT + 0.036, 0.1], thumb: [1, -0.1, -0.1], fingers: [0.08, 0, 1], pole: [1, 0.25, 0] };

/** Reverse crunch: hips and knees stay bent, only the pelvis rolls off the floor. */
function reverseCrunch({ roll = 46 } = {}) {
  return {
    view: { yaw: 68, pitch: 11, pad: 0.1, alt: 100, at: [0, 0.32, -0.12] },
    poses: { a: { k: 0 }, b: { k: 1 } },
    seq: upDown('Becken einrollen, Po abheben', 'Rücken langsam ablegen', { u: 1.2, d: 1.9, hold: 0.5, rest: 0.35, holdLabel: 'Oben kurz halten' }),
    drive(p) {
      curl(p, -90, lerp(2, roll, p.k)); p.neck = [4, 0, 0]; lieOn(p, MAT, CHEST);
      p.legs = { el: lerp(88, 100, p.k), az: 0, rot: 2, knee: 92, ankle: 22 };
      p.arms = besideBody; p.hands = 'open';
    },
    gear: (k) => longMat(k, -0.17, 1.4),
  };
}

/** Bicycle crunch: the ribs turn towards the bent knee while the other leg stretches out. Goes from side to side without a stop in the middle. */
function bicycleCrunch() {
  const left = {
    pelvis: { p: [0, 0.13, 0], r: [-93, 0, 0] }, spine: [16, 0, 13], chest: [27, 4, 27], neck: [8, 0, 4],
    legL: { el: 108, az: 0, rot: 2, knee: 112, ankle: 20 }, legR: { el: 12, az: 0, rot: 4, knee: 5, ankle: 34 },
  };
  return {
    view: { yaw: 62, pitch: 14, pad: 0.1, alt: 100, at: [0, 0.27, 0.1] },
    poses: { a: left, b: mirror(left) },
    seq: [['b', 1.05, 'Schulter zum rechten Knie drehen'], ['b', 0.3, 'Anderes Bein lang strecken'], ['a', 1.05, 'Schulter zum linken Knie drehen'], ['a', 0.3, 'Anderes Bein lang strecken']],
    drive(p) { lieOn(p, MAT); temples(p); },
    gear: (k) => longMat(k, 0.08, 1.75),
  };
}

/** Sit-up: the shoulders curl up first, then the hips bring the trunk upright. The feet stay on the floor. */
function sitUp({ feet = 0.5 } = {}) {
  return {
    view: { yaw: 66, pitch: 10, pad: 0.12, alt: 100, at: [0, 0.4, -0.06] },
    poses: { a: { k: 0 }, b: { k: 1 } },
    seq: upDown('Erst einrollen, dann aufrichten', 'Wirbel für Wirbel zurückrollen', { u: 1.6, d: 2.4, hold: 0.4, rest: 0.4, holdLabel: 'Fast senkrecht, Füße am Boden' }),
    drive(p) {
      const c = ramp(p.k, 0, 0.45), up = ramp(p.k, 0.2, 1); // curling leads, the hips follow
      p.pelvis = { p: [0, 0.13, 0], r: [lerp(-91, -26, up), 0, 0] }; p.spine = [22 * c - 8 * up, 0, 0]; p.chest = [26 * c - 10 * up, 0, 0]; p.neck = [3 + 14 * c - 12 * up, 0, 0];
      p.legs = { foot: [0.12, MAT, feet], yaw: 5, pole: [0.1, 1, 0.2] }; Object.assign(p, structuredClone(CROSSED)); lieOn(p, MAT);
    },
    gear: (k) => longMat(k, -0.05, 1.55),
  };
}

/** V-up: straight arms and legs meet above the hips, the figure balances on its seat for a moment. */
function vUp() {
  return {
    view: { yaw: 70, pitch: 9, pad: 0.08, alt: 105, at: [0, 0.46, -0.06] },
    poses: { a: { k: 0 }, b: { k: 1 } },
    seq: upDown('Hände und Füße zusammenführen', 'Gemeinsam absenken, nicht ablegen', { u: 1.15, d: 1.9, hold: 0.4, rest: 0.35, holdLabel: 'Kurz auf dem Po balancieren' }),
    drive(p) {
      const { k } = p, c = ramp(k, 0, 0.6);
      p.pelvis = { p: [0, 0.13, 0], r: [lerp(-92, -52, k), 0, 0] }; p.spine = [lerp(4, 18, c), 0, 0]; p.chest = [lerp(6, 22, c), 0, 0]; p.neck = [lerp(6, 2, k), 0, 0];
      p.legs = { el: lerp(7, 100, k), az: 0, rot: 3, knee: lerp(3, 5, k), ankle: 38 }; lieOn(p, MAT);
      p.arms = { el: lerp(176, 92, k), az: 4, rot: 0, elbow: 6, pro: 40 }; p.hands = 'open';
    },
    gear: (k) => longMat(k, 0, 1.8),
  };
}

/** Flutter kicks: small quick scissors just above the floor, hands under the seat. */
function flutterKicks({ low = 7, high = 20 } = {}) {
  const leg = (el) => ({ el, az: 0, rot: 3, knee: 4, ankle: 46 }), say = ['Kleine, schnelle Schläge', 'Kleine, schnelle Schläge', 'Unteren Rücken in den Boden drücken', 'Ruhig weiteratmen'];
  return {
    view: { yaw: 64, pitch: 13, pad: 0.1, alt: 100, at: [0, 0.2, 0.1] },
    poses: { a: { legL: leg(low), legR: leg(high) }, b: { legL: leg(high), legR: leg(low) } },
    seq: say.flatMap((l) => [['b', 0.42, l], ['a', 0.42, l]]),
    drive(p) {
      p.pelvis = { p: [0, 0.13, 0], r: [-93, 0, 0] }; p.spine = [4, 0, 0]; p.chest = [10, 0, 0]; p.neck = [16, 0, 0]; lieOn(p, MAT + 0.012);
      p.arms = { palm: [0.1, MAT + 0.004, 0.03], thumb: [-1, 0, -0.35], fingers: [-0.35, 0, 1], pole: [1, 0.15, 0] }; p.hands = 'open';
    },
    gear: (k) => longMat(k, 0.08, 1.75),
  };
}

/** Hands holding the edges of a bench beside or behind the head, elbows towards the ceiling. y: top of the bench, z: along the bench. */
const benchEdge = (y, z, x = 0.152) => ({ grip: [x, y - 0.03, z], thumb: [0, 0, 1], pole: [0.35, 1, -0.25] });

/** Leg raise on a flat bench. The legs come up first, at the end the seat leaves the pad. */
function lyingLegRaise({ y = 0.45, roll = 20 } = {}) {
  return {
    view: { yaw: 72, pitch: 9, pad: 0.1, alt: 112, at: [0, 0.72, 0.06] },
    poses: { a: { k: 0 }, b: { k: 1 } },
    seq: upDown('Beine lang nach oben führen', 'Langsam senken, Rücken bleibt unten', { u: 1.5, d: 2.6, hold: 0.45, rest: 0.3, holdLabel: 'Po ein Stück abheben' }),
    drive(p) {
      curl(p, -90, 2 + roll * ramp(p.k, 0.6, 1)); p.neck = [4, 0, 0]; lieOn(p, y, CHEST);
      p.legs = { el: lerp(1, 74, p.k), az: 0, rot: 3, knee: 6, ankle: 34 }; p.arms = benchEdge(y, -0.72);
    },
    gear: (k) => k.bench({ y }),
  };
}

/** Dragon flag: the upper back carries the weight, everything from the shoulders to the feet moves as one board. high, low: angle of the body above the bench. */
function dragonFlag({ y = 0.45, high = 58, low = 7 } = {}) {
  return {
    view: { yaw: 76, pitch: 8, pad: 0.1, alt: 112, at: [0, 0.84, 0.05] },
    poses: { a: { k: 0 }, b: { k: 1 } },
    seq: downUp('Wie ein Brett langsam absenken', 'In einem Stück wieder anheben', { d: 3.4, u: 1.7, hold: 0.4, top: 0.5, holdLabel: 'Knapp über der Bank halten' }),
    drive(p) {
      const a = lerp(high, low, p.k);
      p.pelvis = { p: [0, 1, 0], r: [-90 - a, 0, 0] }; p.spine = [2, 0, 0]; p.chest = [6, 0, 0]; p.neck = [a * 0.95 + 2, 0, 0];
      pin(p, (rig) => rig.at('chest', [0, 0.2, 0]), [null, y + 0.108, -0.47]); // rolls over the shoulder blades
      p.legs = { el: 2, az: 0, rot: 3, knee: 0, ankle: 48 }; p.arms = benchEdge(y, -0.8);
    },
    gear: (k) => k.bench({ y }),
    thumb: 1.75,
  };
}

// ---------- hanging and supported leg raises ----------

// share of the body weight and centre of mass per bone
const MASS = [['head', 0.08, [0, 0.08, 0.02]], ['chest', 0.27, [0, 0.08, 0]], ['pelvis', 0.21, [0, 0.05, 0]],
  ...['L', 'R'].flatMap((s) => [['uarm' + s, 0.03, [0, -0.15, 0]], ['farm' + s, 0.02, [0, -0.15, 0]], ['thigh' + s, 0.1, [0, -0.19, 0]], ['shin' + s, 0.045, [0, -0.18, 0]], ['foot' + s, 0.015, [0, -0.04, 0.05]]])];
/** Hangs the figure on straight arms from a bar at height h: the centre of mass stays below the bar, so the trunk gives way backwards while the legs rise. */
const hangFrom = (p, h, reach = 0.632) => {
  for (let i = 0; i < 7; i++) {
    const rig = probe.solve(p), S = rig.b.uarmL.p; let c = 0, m = 0;
    for (const [n, w, o] of MASS) { c += rig.at(n, o).z * w; m += w; }
    const dz = -c / m, dx = S.x - p.arms.grip[0]; p.pelvis.p[2] += dz;
    p.pelvis.p[1] += h - Math.sqrt(reach * reach - dx * dx - (S.z + dz) ** 2) - S.y;
  }
};

// top of the movement: angle of the chest, roll of the pelvis, hips, knees, ankles
const RAISE = {
  legs: { chest: -9, roll: 34, hip: 72, knee: 7, ankle: 30, say: ['Gestreckte Beine anheben', 'Becken nach oben rollen', 'Langsam senken, ohne Schwung'] },
  knees: { chest: -7, roll: 42, hip: 104, knee: 132, ankle: 26, say: ['Knie zur Brust ziehen', 'Becken weit einrollen', 'Langsam sinken lassen'] },
  toes: { chest: -28, roll: 40, hip: 122.8, knee: 14, ankle: 45, say: ['Stange drücken, Beine heben', 'Zehen berühren die Stange', 'Kontrolliert zurück ins Hängen'] },
};

/** Raises from the hang. to: 'legs' (just above the horizontal), 'knees' (to the chest) or 'toes' (up to the bar between the hands). change: other values than in RAISE. */
function hangingRaise({ to = 'legs', half = 0.25, h = 2.34, yaw = 66, ...change } = {}) {
  const t = { ...RAISE[to], ...change };
  return {
    view: { yaw, pitch: 5, pad: 0.08, alt: 32, include: [[0.6, 0, 0.1], [0.6, 0, -0.75], [-0.6, 0, 0.1]] },
    poses: { a: { k: 0 }, b: { k: 1 } },
    seq: upDown(t.say[0], t.say[2], { u: to === 'toes' ? 1.6 : 1.3, d: 2.4, hold: 0.45, rest: 0.6, holdLabel: t.say[1] }),
    drive(p) {
      const { k } = p, r = ramp(k, 0.3, 1); // the pelvis joins in when the legs are on their way
      curl(p, lerp(-1, t.chest, k), lerp(2, t.roll, r)); p.neck = [lerp(-2, 4, k), 0, 0];
      p.legs = { el: lerp(6, t.hip, k), az: 0, rot: 3, knee: lerp(4, t.knee, Math.min(1, k * 1.15)), ankle: lerp(40, t.ankle, k) };
      p.arms = { grip: [half, h, 0], thumb: [-1, 0, 0], pole: [0.8, -1, -0.15], shrug: lerp(10, 2, ramp(k, 0, 0.4)) };
      p.pelvis.p = [0, h - 1.12, 0]; hangFrom(p, h);
    },
    gear: (k) => k.pullupBar({ h, w: 1.2 }),
  };
}

/** Station with forearm pads, upright handles and a back pad. top: upper side of the forearm pads, x: distance of the pads from the middle, back: front of the back pad. */
function kneeRaiseStation(k, { top, x, back }) {
  const zb = back - 0.14;
  k.pad(0.3, 0.07, 0.62, [0, top + 0.02, back - 0.035], { rot: [90, 0, 0] }); k.beam([0, top - 0.2, back - 0.08], [0, top - 0.2, zb], 0.05); k.beam([0, top + 0.16, back - 0.08], [0, top + 0.16, zb], 0.05);
  k.beam([-0.33, top + 0.16, zb], [0.33, top + 0.16, zb], 0.05); k.beam([-0.33, top - 0.2, zb], [0.33, top - 0.2, zb], 0.05);
  for (const s of [-1, 1]) {
    k.beam([s * 0.33, 0.03, zb], [s * 0.33, top + 0.2, zb], 0.06); k.beam([s * 0.33, 0.03, zb - 0.32], [s * 0.33, 0.03, zb + 0.78], 0.06);
    k.beam([s * 0.33, 0.55, zb], [s * 0.33, 0.06, zb + 0.42], 0.045); k.beam([s * 0.33, 0.62, zb], [s * 0.33, 0.06, zb - 0.28], 0.045);
    // arm rest on a bracket, handle at its front end
    k.pad(0.12, 0.06, 0.34, [s * x, top - 0.03, 0.1]); k.beam([s * 0.33, top - 0.085, zb], [s * x, top - 0.085, 0.3], 0.045, 'dark');
    k.tube([[s * x, top - 0.085, 0.28], [s * x, top - 0.075, 0.35], [s * x, top + 0.13, 0.35]], 0.013, 'steel'); k.rod([s * x, top - 0.02, 0.35], [s * x, top + 0.13, 0.35], 0.018, 'rubber');
    k.box(0.16, 0.03, 0.2, [s * 0.27, 0.24, zb + 0.18], { m: 'dark' }); k.beam([s * 0.33, 0.21, zb], [s * 0.33, 0.21, zb + 0.27], 0.04);
  }
  k.beam([-0.33, 0.03, zb - 0.28], [0.33, 0.03, zb - 0.28], 0.06);
}

/** Knee raise on the forearms. The upper back stays on the pad, at the top the pelvis comes away from it. */
function supportedRaise({ top = 1.29 } = {}) {
  const x = 0.215, t = RAISE.knees;
  return {
    view: { yaw: 58, pitch: 7, pad: 0.1, alt: 88, include: [[0.36, 0, -0.55], [0.36, 0, 0.53], [-0.36, 0, 0.53]] },
    poses: { a: { k: 0 }, b: { k: 1 } },
    seq: upDown('Knie Richtung Brust ziehen', 'Beine kontrolliert absenken', { u: 1.2, d: 2, hold: 0.45, rest: 0.4, holdLabel: 'Becken löst sich vom Polster' }),
    drive(p) {
      curl(p, lerp(0, 3, p.k), lerp(2, 32, ramp(p.k, 0.35, 1))); p.neck = [lerp(-2, 4, p.k), 0, 0];
      p.legs = { el: lerp(4, t.hip, p.k), az: 0, rot: 3, knee: lerp(6, t.knee, p.k), ankle: lerp(36, t.ankle, p.k) };
      p.arms = { grip: [x, top + 0.047, 0.35], thumb: [0, 1, 0], pole: [0.1, -1, -0.6], shrug: -4, auto: false };
      pin(p, (rig) => rig.at('chest', DIM.shoulder), [null, top + 0.047 + 0.3, 0]);
    },
    gear: (k) => kneeRaiseStation(k, { top, x, back: -0.105 }),
  };
}

// ---------- ab wheel ----------

/** Rollout on the knees. Hips and shoulders sink together, the arms stay straight and decide where the wheel is. */
function abWheel({ r = 0.095, half = 0.105, reach = 0.635 } = {}) {
  const knee = [MAT + 0.055, -0.42];
  let wheel;
  return {
    view: { yaw: 66, pitch: 9, pad: 0.08, alt: 38, include: [[0.3, 0, -1.15]] },
    poses: { a: { thigh: 4, pelvis: { r: [50, 0, 0] }, spine: [15, 0, 0], chest: [10, 0, 0], neck: [-8, 0, 0] }, b: { thigh: 66, pelvis: { r: [79, 0, 0] }, spine: [6, 0, 0], chest: [6, 0, 0], neck: [-12, 0, 0] } },
    seq: downUp('Langsam nach vorn rollen', 'Rad zu den Knien ziehen', { d: 2.4, u: 1.6, hold: 0.4, top: 0.4, holdLabel: 'Po fest, kein Hohlkreuz' }),
    drive(p) {
      p.pelvis.p = [0, knee[0] + DIM.thigh * cos(p.thigh), knee[1] + DIM.thigh * sin(p.thigh)];
      const t = p.pelvis.r[0]; p.legs = { el: t - p.thigh, az: 0, rot: 0, knee: 90 - p.thigh, ankle: 62 };
      for (let i = 0, z = 0.6; i < 5; i++) { // the shoulders give way a little when the arms go overhead
        p.arms = { grip: [half, r, z], thumb: [-1, 0, 0], pole: [1, -0.1, -0.5] };
        const S = probe.solve(p).b.uarmL.p; z = S.z + Math.sqrt(reach * reach - (S.y - r) ** 2 - (S.x - half) ** 2); p.arms.grip[2] = z;
      }
      wheel.position.z = p.arms.grip[2]; wheel.rotation.x = p.arms.grip[2] / r;
    },
    gear(k) {
      k.floorMat({ at: [0, 0, -0.66], d: 0.98, w: 0.6 });
      wheel = k.groupAt([0, r, 0]);
      k.rod([-0.19, 0, 0], [0.19, 0, 0], 0.011, 'steel', wheel); for (const s of [-1, 1]) k.rod([s * 0.045, 0, 0], [s * 0.185, 0, 0], 0.0165, 'rubber', wheel);
      for (const s of [-1, 1]) { k.disc([s * 0.017, 0, 0], r, 0.022, [1, 0, 0], 'rubber', wheel); k.disc([s * 0.024, 0, 0], r * 0.72, 0.014, [1, 0, 0], 'accent', wheel); for (const a of [0, 60, 120]) k.box(0.012, r * 1.4, 0.014, [s * 0.028, 0, 0], { rot: [a, 0, 0], m: 'dark', parent: wheel }); }
    },
  };
}

export const MOVES = { standingCalf, seatedCalf, legPressCalf, donkeyCalf, tibialisRaise, crunch, cableCrunch, crunchMachine, declineCrunch, ballCrunch, reverseCrunch, bicycleCrunch, sitUp, vUp, flutterKicks, lyingLegRaise, dragonFlag, hangingRaise, supportedRaise, abWheel };

/** Exercise id -> [family, options] */
export const ANIM = {
  'wadenheben-stehend-maschine': ['standingCalf'],
  'wadenheben-smith': ['standingCalf', { gear: 'smith', w: 0.11, h: 0.14 }],
  'wadenheben-kh': ['standingCalf', { gear: 'db', h: 0.14 }],
  'wadenheben-kg': ['standingCalf', { gear: 'stairs' }],
  'wadenheben-sitzend-maschine': ['seatedCalf'],
  'wadenheben-sitzend-scheiben': ['seatedCalf', { plates: true }],
  'wadenheben-beinpresse': ['legPressCalf'],
  'wadenheben-esel': ['donkeyCalf'],
  'tibialis-raise': ['tibialisRaise'],
  'crunch': ['crunch'],
  'crunch-kabel': ['cableCrunch'],
  'crunch-maschine': ['crunchMachine'],
  'crunch-negativbank': ['declineCrunch'],
  'crunch-ball': ['ballCrunch'],
  'reverse-crunch': ['reverseCrunch'],
  'bicycle-crunch': ['bicycleCrunch'],
  'sit-up': ['sitUp'],
  'v-up': ['vUp'],
  'beinheben-haengend': ['hangingRaise'],
  'knieheben-haengend': ['hangingRaise', { to: 'knees' }],
  'knieheben-stuetz': ['supportedRaise'],
  'beinheben-liegend': ['lyingLegRaise'],
  'toes-to-bar': ['hangingRaise', { to: 'toes', yaw: 50 }],
  'flutter-kicks': ['flutterKicks'],
  'ab-wheel': ['abWheel'],
  'dragon-flag': ['dragonFlag'],
};
