// Rows: bent over with a bar, dumbbells or a landmine, supported by a bench or a chest pad, seated at the cable.

import { Vector3 } from '../../../vendor/three.module.min.js';
import { Rig, DIM } from '../rig.js';
import { prone, mix, upDown, sin, cos } from './lib.js';

// ---------- helpers for the whole section ----------

const probe = new Rig(); // scratch rig, used to find out where a pose puts a joint

/** Finds the value between lo and hi where f crosses zero, f grows with v. */
const root = (f, lo, hi) => { for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; } return (lo + hi) / 2; };

/** Trunk coordinates of a body pose: x to the left, u along the spine from the hips (shoulders 0.48), n from the spine towards the chest.
 *  The skin is at about n = 0.115 at the navel (u 0.1) and 0.13 at the chest. Returns a function to world coordinates. */
const trunk = ({ pelvis: { p: [, y, z], r: [l] } }) => (x, u, n) => [x, y + u * cos(l) - n * sin(l), z + u * sin(l) + n * cos(l)];

/** Standing bent over with a flat back. lean: trunk angle (90 = horizontal), over: z of the shoulders (0.05 = middle of the foot),
 *  leg: distance from hip to ankle, i.e. how far the knees are straightened (0.855 = locked), hip: fixed hip height instead. */
const bent = (lean, { over = 0.07, leg = 0.822, w = 0.12, yaw = 10, hip } = {}, o = {}) => {
  const z = over - 0.483 * sin(lean) + 0.012 * cos(lean), dx = w - DIM.hip[0];
  return mix({
    pelvis: { p: [0, hip ?? DIM.ankle + Math.sqrt(leg * leg - z * z - dx * dx), z], r: [lean, 0, 0] },
    spine: [0, 0, 0], chest: [0, 0, 0], neck: [-lean * 0.3, 0, 0], legs: { foot: [w, 0, 0], yaw },
  }, o);
};

/** Long arms that hang down to a grip at [x, ?, z]. r: shoulder to grip, i.e. how far the elbows are bent. key: 'arms' | 'armL'. */
const hangTo = (body, { x, z, r = 0.638, key = 'arms', ...arm }) => {
  const p = mix(body, { [key]: { ...arm, grip: [x, probe.solve(body).b.uarmL.p.y - r, z] } });
  for (let i = 0; i < 5; i++) {
    const S = probe.solve(p).b.uarmL.p;
    p[key].grip = [x, S.y - Math.sqrt(r * r - (x - S.x) ** 2 - (z - S.z) ** 2), z];
  }
  return p;
};

/** Barbell with one end in a floor joint. foot: [x, z] of the joint, d: horizontal direction [x, z] of the bar, plates: radii from the inside out.
 *  at(angle, r, h, side) gives points on the bar, r along it, h above and side beside it, dir(angle) its direction. build(k) creates the meshes and set(angle) raises the free end. */
function landmine({ foot: [fx, fz], d: [dx, dz], len = 2.15, sleeve = 1.72, plates = [0.16, 0.16, 0.16] }) {
  const P = [fx, 0.07, fz], along = (a, r, h) => r * cos(a) - h * sin(a);
  const l = {
    at: (a, r, h = 0, side = 0) => [P[0] + dx * along(a, r, h) + dz * side, P[1] + r * sin(a) + h * cos(a), P[2] + dz * along(a, r, h) - dx * side],
    dir: (a) => [dx * cos(a), sin(a), dz * cos(a)],
    build(k) {
      const g = k.lever(P, [-dz, 0, dx]), at = (r) => [dx * r, 0, dz * r];
      k.rod(at(0.02), at(sleeve), 0.0142, 'steel', g.group); k.rod(at(sleeve), at(len), 0.0245, 'steel', g.group);
      k.rod(at(sleeve - 0.012), at(sleeve + 0.012), 0.036, 'steel', g.group);
      let r = sleeve + 0.018;
      for (const q of plates) {
        k.disc(at(r + 0.017), q, 0.034, [dx, 0, dz], 'rubber', g.group); k.disc(at(r + 0.017), q * 0.45, 0.037, [dx, 0, dz], 'dark', g.group);
        k.disc(at(r + 0.017), q * 0.32, 0.039, [dx, 0, dz], 'accent', g.group); r += 0.037;
      }
      // floor plate with a swivel post and the tube that holds the bar
      k.rod(at(-0.03), at(0.3), 0.032, 'frame', g.group); k.box(0.36, 0.02, 0.36, [P[0], 0.01, P[2]], { m: 'dark' });
      k.rod([P[0], 0.02, P[2]], [P[0], P[1], P[2]], 0.036, 'frame'); k.disc(P, 0.04, 0.09, [-dz, 0, dx], 'accent');
      l.set = (a) => g.set(a); l.group = g.group;
      return l;
    },
  };
  return l;
}

// ---------- bent over ----------

/** Bent over row with both arms. gear: 'bar' | 'db', lean: trunk angle, grip: half grip width, under: supinated,
 *  touch: where the bar meets the trunk, measured from the hips, floor: every repetition starts from the floor. */
function bentRow({ gear = 'bar', lean = 52, grip = 0.33, under = false, touch = 0.24, floor = false, yaw = 122, alt = 55 } = {}) {
  const db = gear === 'db', over = floor ? 0.09 : 0.08;
  let body = bent(lean, { over, leg: under ? 0.835 : 0.822, w: floor ? 0.13 : 0.12 });
  const arm = { thumb: under ? [1, 0, 0] : db ? [-0.45, 0, 1] : [-1, 0, 0], poleSpace: 'chest', pole: under ? [0.35, -0.4, -1] : [1, 0, -0.8], protract: 12 };
  const start = (b) => hangTo(mix(b, { spine: [2, 0, 0], chest: [2, 0, 0] }), { x: db ? 0.235 : grip, z: floor ? 0.06 : over + 0.01, r: floor ? 0.644 : 0.64, ...arm });
  // from the floor: the hips are as high as straight arms on a bar with big plates allow
  if (floor) body = bent(lean, { over, hip: root((h) => start(bent(lean, { over, hip: h, w: 0.13 })).arms.grip[1] - 0.225, 0.6, 0.95), w: 0.13 });
  const a = start(body), at = trunk(body);
  const b = mix(body, { chest: [-5, 0, 0], neck: [-lean * 0.3 + 5, 0, 0], arms: { ...arm, protract: -15, ...(db
    ? { grip: at(0.29, touch, 0.12), thumb: [-0.12, 0, 1], pole: [0.75, -0.25, -1] }
    : { grip: at(grip, touch, 0.15), pole: under ? [0.3, -0.45, -1] : [0.9, -0.25, -1] }) } });
  const up = db ? 'Hanteln neben die Rippen ziehen' : under ? 'Zum Bauchnabel ziehen' : floor ? 'Explosiv zur Brust ziehen' : 'Zum oberen Bauch ziehen';
  return {
    view: { yaw, pitch: 14, pad: db ? 0.17 : floor ? 0.36 : 0.26, alt },
    poses: { a, b },
    seq: floor
      ? [['b', 0.8, up], ['b', 0.25, 'Rücken bleibt waagerecht'], ['a', 1.0, 'Zügig zum Boden führen'], ['a', 0.9, 'Ablegen und neu anspannen']]
      : upDown(up, 'Langsam ablassen, Arme lang', { u: 1.1, d: 1.9, hold: 0.4, holdLabel: under ? 'Ellbogen eng nach hinten' : 'Schulterblätter zusammenziehen' }),
    gear(k) { if (db) k.dumbbells({ r: 0.07, w: 0.08 }); else k.barbell(); },
  };
}

/** T-bar row standing over a landmine bar, with a V-handle hooked under the bar behind the plates. */
function tBarRow({ lean = 50 } = {}) {
  const body = bent(lean, { over: 0.09, leg: 0.8, w: 0.2, yaw: 14 }), at = trunk(body), R = 1.6, up = 0.045, half = 0.075;
  const bar = landmine({ foot: [0, 0.11 - 1.56], d: [0, 1], plates: [0.16, 0.16, 0.16, 0.16] });
  const arm = { poleSpace: 'chest', pole: [0.35, -0.3, -1] };
  const a = mix(body, { spine: [2, 0, 0], chest: [2, 0, 0], arms: { ...arm, protract: 12 } }), b = mix(body, { chest: [-5, 0, 0], neck: [-10, 0, 0], arms: { ...arm, protract: -15 } });
  const hands = (p, k) => { p.arms = { ...p.arms, grip: bar.at(k, R, up, half), thumb: bar.dir(k) }; return p; };
  // lowest point: arms long, highest point: the fists touch the belly
  a.k = root((k) => { const { uarmL: { p: S } } = probe.solve(hands(mix(a), k)).b, g = new Vector3(...bar.at(k, R, up, half)); return 0.64 - S.distanceTo(g); }, 5, 30);
  b.k = root((k) => { const [, y, z] = bar.at(k, R, up), [, hy, hz] = at(0, 0, 0); return 0.165 - (-(y - hy) * sin(lean) + (z - hz) * cos(lean)); }, 15, 45);
  return {
    view: { yaw: 54, pitch: 12, pad: 0.2, alt: 125, at: [0, 0.78, -0.18] },
    poses: { a, b },
    drive(p) { hands(p, p.k); bar.set(p.k); },
    seq: upDown('Griff zum oberen Bauch ziehen', 'Langsam ablassen, Arme strecken', { u: 1.1, d: 1.9, hold: 0.4, holdLabel: 'Schulterblätter zusammenziehen' }),
    gear(k) {
      bar.build(k);
      const g = bar.group;
      for (const s of [-1, 1]) {
        k.rod([s * half, up, R - 0.075], [s * half, up, R + 0.075], 0.0155, 'rubber', g);
        k.tube([[s * half, up, R + 0.07], [s * half * 0.8, -0.01, R + 0.07], [0, -0.03, R + 0.07]], 0.009, 'steel', g);
        k.tube([[s * half, up, R - 0.07], [s * half * 0.8, -0.01, R - 0.07], [0, -0.03, R - 0.07]], 0.009, 'steel', g);
      }
      k.rod([0, -0.03, R - 0.075], [0, -0.03, R + 0.075], 0.012, 'steel', g);
    },
  };
}

/** Meadows row: beside the free end of a landmine bar in a split stance, the right forearm rests on the front thigh. */
function meadowsRow() {
  const R = 2.09, z = 0.29, bar = landmine({ foot: [0.24 + R * 0.993, z], d: [-1, 0], plates: [0.15, 0.15, 0.15] });
  const body = {
    pelvis: { p: [0, 0.735, -0.12], r: [68, 0, 2] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [-18, 0, 0],
    legL: { foot: [0.15, 0, -0.52], yaw: 14, tip: 16 }, legR: { foot: [0.12, 0, 0.2], yaw: 4 },
    armR: { grip: [0.02, 0.585, 0.35], thumb: [0.2, 1, 0.3], pole: [1, -0.4, -0.7], protract: 6 },
  };
  const hand = (p, k) => { p.armL = { ...p.armL, grip: bar.at(k, R), thumb: bar.dir(k) }; return p; };
  const a = mix(body, { chest: [2, 0, -5], armL: { poleSpace: 'chest', pole: [1, 0, -0.8], protract: 14 } });
  const b = mix(body, { chest: [-4, 0, 5], armL: { poleSpace: 'chest', pole: [1, -0.1, -0.9], protract: -14 } });
  a.k = root((k) => 0.638 - probe.solve(hand(mix(a), k)).b.uarmL.p.distanceTo(new Vector3(...bar.at(k, R))), 2, 20); b.k = a.k + 12.5;
  return {
    view: { yaw: 112, pitch: 16, pad: 0.24, alt: 135, at: [1.0, 0.36, 0.06] },
    poses: { a, b },
    drive(p) { hand(p, p.k); bar.set(p.k); },
    seq: upDown('Ellbogen nach außen hochziehen', 'Tief in die Dehnung ablassen', { u: 1.1, d: 1.9, hold: 0.4, rest: 0.5, holdLabel: 'Schultern bleiben waagerecht' }),
    gear(k) { bar.build(k); },
  };
}

// ---------- supported by a bench ----------

/** One-arm dumbbell row, right hand and right knee on a flat bench. */
function benchRow() {
  const y = 0.42, lean = 80, hip = 0.87, x = -0.12;
  const flex = Math.acos((hip - y - 0.055) / DIM.thigh) * 180 / Math.PI; // thigh tilted forward so that the knee meets the pad
  const body = {
    pelvis: { p: [0, hip, 0], r: [lean, 0, 0] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [-20, 0, 0],
    legL: { foot: [0.24, 0, -0.2], yaw: 12 }, legR: { el: lean + flex, az: 0, rot: 0, knee: 90 + flex, ankle: 78 },
    armR: { palm: [0.17, y, 0.55], thumb: [-1, 0, 0.1], fingers: [0, 0, 1], pole: [0.6, 0, -1] }, handR: 'open',
  };
  const arm = { poleSpace: 'chest', pole: [0.25, -0.3, -1] };
  return {
    view: { yaw: 62, pitch: 12, pad: 0.17, alt: 130 },
    poses: {
      a: hangTo(mix(body, { spine: [1, 0, -2], chest: [2, 0, -6] }), { key: 'armL', x: 0.225, z: 0.54, r: 0.64, thumb: [-0.3, 0, 1], shrug: 6, protract: 14, ...arm }),
      b: mix(body, { spine: [0, 0, 1], chest: [-3, 0, 4], neck: [-17, 0, 0], armL: { grip: trunk(body)(0.255, 0.18, 0.19), thumb: [0, 0.1, 1], shrug: -6, protract: -12, ...arm } }),
    },
    seq: upDown('Ellbogen zur Hüfte ziehen', 'Langsam in die Dehnung ablassen', { u: 1.1, d: 1.9, hold: 0.4, rest: 0.45, holdLabel: 'Schultern bleiben waagerecht' }),
    gear(k) { k.bench({ y, x, z: 0.44 }); k.dumbbells({ sides: 'L', r: 0.075, w: 0.085 }); },
  };
}

/** Row lying on the chest. back 0: seal row with a bar under a high flat bench, otherwise dumbbells on an incline bench of that angle. */
function chestRow({ back = 38, y = 0.45 } = {}) {
  const flat = back === 0, lean = 90 - back;
  const u0 = 0.28, n0 = 0.12; // hips on the backrest
  const body = flat ? prone(y, { arms: null, neck: [-4, 0, 0] }) : {
    pelvis: { p: [0, y + sin(back) * u0 + cos(back) * n0, cos(back) * u0 - sin(back) * n0], r: [lean, 0, 0] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [-12, 0, 0],
    legs: { foot: [0.2, 0, -0.53], yaw: 5, tip: 40 },
  };
  const at = trunk(body), arm = { thumb: flat ? [-1, 0, 0] : [-1, 0, 0.6], poleSpace: 'chest', pole: [1, -0.2, -0.8] };
  const S = at(0, 0.483, 0);
  return {
    view: flat ? { yaw: 125, pitch: 13, pad: 0.24, alt: 52, at: [0.1, 0.63, -0.05] } : { yaw: 60, pitch: 12, pad: 0.17, alt: 130 },
    poses: {
      a: hangTo(body, { x: flat ? 0.38 : 0.23, z: flat ? S[2] - 0.05 : S[2] + 0.01, r: 0.638, ...arm, protract: 12 }),
      b: mix(body, { arms: { ...arm, thumb: flat ? [-1, 0, 0] : [-0.8, 0, 0.8], grip: flat ? [0.38, y - 0.085, 0.3] : at(0.38, 0.22, 0.17), pole: [1, -0.4, -1], protract: -15 } }),
    },
    seq: flat ? upDown('Bis unter das Polster ziehen', 'Langsam ablassen, Arme lang', { u: 1.1, d: 1.9, hold: 0.45, holdLabel: 'Beine und Brust bleiben liegen' })
      : upDown('Ellbogen schräg nach hinten ziehen', 'Tief ablassen, Schultern öffnen', { u: 1.1, d: 2, hold: 0.5, holdLabel: 'Brust bleibt am Polster' }),
    gear(k) {
      if (!flat) { k.bench({ y, back, seat: -35, seatLen: 0.2 }).rotation.y = Math.PI; k.dumbbells({ r: 0.07, w: 0.08 }); return; }
      k.barbell({ plates: [0.225] });
      // tall narrow bench: the bar travels between the front and the rear upright
      const t = 0.06, z0 = -0.92, z1 = 0.47;
      k.pad(0.29, t, z1 - z0, [0, y - t / 2, (z0 + z1) / 2]);
      k.box(0.05, 0.05, 0.75, [0, y - t - 0.025, -0.5]);
      k.beams([[0, y - t - 0.01, 0.42], [0, y - t - 0.05, 0.47], [0, 0.03, 0.66]], 0.06); k.beam([0, y - t - 0.02, -0.72], [0, 0.03, -0.82], 0.06);
      k.beam([0, 0.03, -0.86], [0, 0.03, 0.7], 0.06); k.box(0.62, 0.05, 0.07, [0, 0.026, 0.68]); k.box(0.62, 0.05, 0.07, [0, 0.026, -0.84]);
      k.beam([0, 0.05, -0.25], [0, y - t - 0.04, -0.6], 0.045);
    },
  };
}

/** T-bar machine with a chest pad: the lever turns about an axle behind the feet, runs under the pad and carries the plates in front. */
function padTBar({ grip = 0.36, lean = 48 } = {}) {
  const step = 0.1, body = {
    pelvis: { p: [0, 0.95, -0.3], r: [lean, 0, 0] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [-12, 0, 0],
    legs: { foot: [0.21, step, -0.63], yaw: 8 },
  };
  const at = trunk(body), P = [0, 0.35, -1.1], h = [grip, 0.31, 1.2]; // handle relative to the axle, arms long
  const arm = { poleSpace: 'chest' };
  let L;
  return {
    view: { yaw: 60, pitch: 11, pad: 0.27, alt: 130, at: [0, 0.78, -0.2] },
    poses: {
      a: mix(body, { k: 0, arms: { ...arm, pole: [1, 0, -0.8], protract: 12 } }),
      b: mix(body, { k: 20, neck: [-9, 0, 0], arms: { ...arm, pole: [0.9, -0.3, -1], protract: -15 } }),
    },
    drive(p) { L.set(-p.k); p.arms = { ...p.arms, grip: L.world(h).toArray(), thumb: L.dir([-1, 0, 0.12]).toArray() }; },
    seq: upDown('Griffe neben die Rippen ziehen', 'Langsam in die Dehnung ablassen', { u: 1.1, d: 1.9, hold: 0.45, holdLabel: 'Brust bleibt am Polster' }),
    gear(k) {
      L = k.lever(P);
      const g = L.group, [, hy, hz] = h, W = grip + 0.115;
      k.beam([0, 0, 0], [0, 0, 1.6], 0.055, 'dark', g); k.beam([-W, 0, hz], [W, 0, hz], 0.045, 'dark', g);
      for (const s of [-1, 1]) {
        k.beam([s * W, 0, hz], [s * W, hy, hz], 0.04, 'dark', g);
        k.rod([s * W, hy, hz], [s * (grip - 0.085), hy, hz], 0.0165, 'rubber', g);
      }
      k.rod([0, 0, 1.58], [0, 0, 1.86], 0.024, 'steel', g);
      for (const z of [1.65, 1.69, 1.73]) { k.disc([0, 0, z], 0.2, 0.036, [0, 0, 1], 'rubber', g); k.disc([0, 0, z], 0.075, 0.04, [0, 0, 1], 'accent', g); }
      // chest pad on two slanted posts, so that the lever passes between them
      k.pad(0.28, 0.08, 0.5, at(0, 0.27, 0.17), { rot: [lean - 90, 0, 0] });
      const c = at(0, 0.36, 0.23); k.beam(at(0, 0.12, 0.225), at(0, 0.46, 0.225), 0.05);
      k.beam([-0.27, c[1], c[2]], [0.27, c[1], c[2]], 0.05);
      for (const s of [-1, 1]) { k.beam([s * 0.27, c[1], c[2]], [s * 0.27, 0.03, 0.42], 0.055); k.beam([s * 0.27, 0.03, -1.25], [s * 0.27, 0.03, 0.6], 0.06); k.beam([s * 0.27, 0.03, -1.1], [s * 0.1, P[1], P[2]], 0.055); }
      k.beam([-0.27, 0.03, 0.57], [0.27, 0.03, 0.57], 0.06); k.beam([-0.27, 0.03, -1.22], [0.27, 0.03, -1.22], 0.06);
      k.rod([-0.13, P[1], P[2]], [0.13, P[1], P[2]], 0.026);
      for (const s of [-1, 1]) k.box(0.24, 0.03, 0.36, [s * 0.23, step - 0.016, -0.57], { m: 'dark' });
      k.beam([-0.27, step - 0.05, -0.57], [0.27, step - 0.05, -0.57], 0.04);
    },
  };
}

// ---------- seated at the cable ----------

/** Direction from the hands to a pulley, for attachments that swing along. */
function towardsPulley(k, point) {
  const d = new Vector3(0, 0, 1);
  k.onAfter((rig) => { d.copy(point).sub(rig.gripMid()).normalize(); });
  return () => d.clone();
}

/** Low row station: long seat, two foot plates and a tower with a low pulley. Returns the tower for the cable. */
function rowStation(k, { y, foot, pitch, pulley }) {
  k.pad(0.34, 0.08, 0.66, [0, y - 0.04, -0.02]); k.beam([0, y - 0.1, -0.3], [0, y - 0.1, 0.3], 0.06);
  k.beam([0, 0.03, -0.26], [0, y - 0.09, -0.26], 0.06); k.box(0.5, 0.05, 0.07, [0, 0.026, -0.26]);
  k.beam([0, 0.03, -0.26], [0, 0.03, 1.5], 0.07); k.beam([0, y - 0.1, 0.24], [0, 0.04, 0.5], 0.05);
  for (const s of [-1, 1]) {
    const g = k.groupAt([s * foot[0], foot[1], foot[2]], [pitch, 0, 0]);
    k.box(0.15, 0.022, 0.32, [0, -0.012, 0.05], { m: 'dark', parent: g });
    k.beam([s * foot[0], foot[1] - 0.02, foot[2] + 0.045], [s * 0.03, 0.05, foot[2] + 0.12], 0.045);
  }
  return k.tower({ at: [0, 0, 1.62], yaw: 180, pulley, h: 1.95 });
}

/** Seated cable row. kind: attachment, grip: half grip width. */
function cableRow({ kind = 'v', grip = 0.07, yaw = 112, alt = 40 } = {}) {
  const y = 0.42, neutral = kind === 'v' || kind === 'row', foot = [0.13, 0.24, 0.79], pitch = -68, pulley = 0.52;
  const body = { pelvis: { p: [0, y + 0.108, 0], r: [0, 0, 0] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], legs: { foot, yaw: 4, pitch, pole: [0.1, 1, 0.3] } };
  const arm = { thumb: neutral ? [0, 1, 0.25] : [-1, 0, 0], pole: [neutral ? 0.3 : 1, neutral ? -0.7 : -0.2, -1] };
  const a = mix(body, { pelvis: { r: [13, 0, 0] }, spine: [3, 0, 0], chest: [3, 0, 0], neck: [-8, 0, 0], arms: { ...arm, protract: 14, shrug: 2 } });
  // long arms point to the pulley
  for (let i = 0; i < 5; i++) {
    const S = probe.solve(mix(a, { arms: a.arms.grip ? {} : { el: 60 } })).b.uarmL.p, d = Math.hypot(pulley - S.y, 1.42 - S.z), l = Math.sqrt(0.638 ** 2 - (grip - S.x) ** 2);
    a.arms.grip = [grip, S.y + (pulley - S.y) / d * l, S.z + (1.42 - S.z) / d * l];
  }
  const b = mix(body, { pelvis: { r: [-5, 0, 0] }, spine: [-2, 0, 0], chest: [-5, 0, 0], neck: [6, 0, 0], arms: { ...arm, protract: -15, shrug: -4 } });
  b.arms.grip = trunk(b)(grip, 0.15, 0.175);
  return {
    view: { yaw, pitch: 9, pad: 0.2, alt, at: [0, 0.74, 0.6] },
    poses: { a, b },
    seq: upDown('Griff zum Bauchnabel ziehen', 'Langsam nach vorn strecken', { u: 1.2, d: 2, hold: 0.45, rest: 0.4, holdLabel: 'Brust raus, Ellbogen eng' }),
    gear(k) {
      const t = rowStation(k, { y, foot, pitch, pulley });
      k.cable(t, k.attachment(kind, { w: grip, towards: towardsPulley(k, t.point) }));
    },
  };
}

export const MOVES = { bentRow, tBarRow, meadowsRow, benchRow, chestRow, padTBar, cableRow };

/** Exercise id -> [family, options] */
export const ANIM = {
  'rudern-lh': ['bentRow'],
  'rudern-untergriff-lh': ['bentRow', { under: true, lean: 40, grip: 0.215, touch: 0.12 }],
  'pendlay-row': ['bentRow', { floor: true, lean: 82, grip: 0.36, touch: 0.31 }],
  'rudern-kh': ['bentRow', { gear: 'db', lean: 60, touch: 0.19 }],
  'rudern-kh-einarmig': ['benchRow'],
  'rudern-brustgestuetzt-kh': ['chestRow'],
  'seal-row': ['chestRow', { back: 0, y: 0.9 }],
  't-bar-rudern': ['tBarRow'],
  't-bar-rudern-brustgestuetzt': ['padTBar'],
  'meadows-row': ['meadowsRow'],
  'kabelrudern-eng': ['cableRow'],
};
