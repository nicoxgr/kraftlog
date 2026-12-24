// Curls and forearms.

import { Vector3, Matrix4, Quaternion } from '../../../vendor/three.module.min.js';
import { Rig, DIM } from '../rig.js';
import { stand, sit, onBench, mix, upDown, alternate, sin, cos, lerp } from './lib.js';

const RAD = Math.PI / 180, YA = new Vector3(0, 1, 0);
const REACH = DIM.fore - DIM.grip[1]; // elbow joint to grip centre along the forearm

// ---------- the curling arm ----------

const probe = new Rig(); // scratch rig, tells drive() where the shoulders of a pose are

/** One arm as a hinge at the elbow, described in world angles instead of joint angles, so a bar stays level and on its arc.
 *  fwd / out: upper arm away from hanging down, forwards and sideways. bend: elbow flexion. x: sideways place of the grip centre (bars),
 *  otherwise tilt: forearm outwards. sup: 90 palm up, 0 neutral, -90 palm down. wrist: + = flexion.
 *  turn: turns the plane of the movement outwards about the vertical (90 = arm to the side). */
function curlArm(p, side, { fwd = 3, out = 5, bend = 8, x, tilt = 0, sup = 90, wrist = 0, turn = 0, shrug = 0, protract = 0 }) {
  const rot = (a) => new Vector3(...a).applyAxisAngle(YA, turn * RAD);
  const u = rot([sin(out), -cos(out) * cos(fwd), cos(out) * sin(fwd)]), lift = fwd + bend;
  let arm = { el: 0, shrug, protract };
  for (let i = 0; i < 3; i++) { // the shoulder girdle follows the arm, so the shoulder has to be found step by step
    const E = probe.solve({ ...p, arms: arm, armL: null, armR: null }).b['uarm' + side].p.clone();
    if (side === 'R') E.x *= -1;
    E.addScaledVector(u, DIM.upper);
    let t = tilt * RAD, thumb, fingers, grip;
    for (let n = 0; n < 5; n++) {
      const f = rot([Math.sin(t), -cos(lift) * Math.cos(t), sin(lift) * Math.cos(t)]);
      const o = rot([1, 0, 0]); o.addScaledVector(f, -o.dot(f)).normalize();
      thumb = f.clone().cross(o).multiplyScalar(cos(sup)).addScaledVector(o, sin(sup));
      const palm = f.clone().cross(thumb);
      fingers = f.clone().multiplyScalar(cos(wrist)).addScaledVector(palm, sin(wrist));
      grip = E.clone().addScaledVector(f, DIM.fore).addScaledVector(fingers, -DIM.grip[1]).addScaledVector(palm.multiplyScalar(cos(wrist)).addScaledVector(f, -sin(wrist)), -DIM.grip[0]);
      if (x === undefined) break;
      t += (x - grip.x) / REACH;
    }
    arm = { grip: grip.toArray(), thumb: thumb.toArray(), fingers: fingers.toArray(), pole: u.toArray(), shrug, protract };
  }
  return arm;
}

/** drive() of most families: `c` describes both arms, `cL` / `cR` one of them. */
function curls(p) {
  for (const s of 'LR') if (p['c' + s] || p.c) p['arm' + s] = curlArm(p, s, p['c' + s] || p.c);
}

/** Left shoulder and elbow of a pose with curl data, to build the equipment around them. */
function joints(pose) {
  const p = structuredClone(pose); curls(p); probe.solve(p);
  return { S: probe.b.uarmL.p.clone(), E: probe.at('elbowHL'), W: probe.b.handL.p.clone() };
}

// ---------- equipment ----------

/** EZ bar that turns with the hands. The hands lie on the outer slopes, 0.2 m from the middle. over: overhand grip. */
function ezBar(k, { over = false, plates = [0.125, 0.1] } = {}) {
  const g = k.add(k.barMesh({ kind: 'ez', plates })), m = new Matrix4(), f = over ? 1 : -1;
  k.onAfter((rig) => {
    const x = rig.grip('L').sub(rig.grip('R')).normalize();
    const y = rig.dir('handL', [0, 1, 0]).add(rig.dir('handR', [0, 1, 0])); y.addScaledVector(x, -y.dot(x)).normalize();
    const z = x.clone().cross(y);
    g.position.copy(rig.gripMid()).addScaledVector(z, -0.0175 * f);
    g.quaternion.setFromRotationMatrix(m.makeBasis(x, y.multiplyScalar(f), z.multiplyScalar(f)));
  });
  return g;
}
const EZ = { x: 0.2, sup: 66 }; // hands on the slopes of the EZ bar

const smallBar = (k, plates = [0.15, 0.12]) => k.barbell({ plates, len: 1.6, inner: 1.06 });

// ---------- standing curls with free weights ----------

/** Two-handed standing curl. gear: 'bar' | 'ez', over: overhand grip (reverse curl). */
function barCurl({ gear = 'bar', over = false } = {}) {
  const body = stand(0.13, { pelvis: { r: [1, 0, 0] }, chest: [-3, 0, 0] });
  const c = gear === 'ez' ? { ...EZ } : { x: 0.225, sup: 88 };
  if (over) c.sup *= -1;
  return {
    view: { yaw: 42, pad: 0.17 },
    poses: {
      a: mix(body, { c: { ...c, fwd: 4, out: 5, bend: 10, wrist: 0 } }),
      b: mix(body, { chest: [-5, 0, 0], c: { ...c, fwd: over ? 12 : 15, out: 6, bend: over ? 118 : 126, wrist: over ? -4 : 8 } }),
    },
    drive: curls,
    seq: over ? upDown('Handrücken nach oben führen', 'Langsam ablassen', { holdLabel: 'Handgelenke gerade halten' })
      : upDown('Nur die Ellbogen beugen', 'Langsam ganz ablassen', { hold: 0.45, holdLabel: 'Bizeps kurz anspannen' }),
    gear(k) { if (gear === 'ez') ezBar(k, { over }); else smallBar(k); },
  };
}

/** Dumbbell curl. grip: 'turn' (palms turn up on the way), 'hammer' (neutral), 'zottman' (up supinated, down pronated).
 *  alternating: one arm after the other, cross: left arm in front of the body to the opposite shoulder. */
function dumbbellCurl({ grip = 'turn', alternating = false, cross = false } = {}) {
  const body = stand(0.12, { chest: [-4, 0, 0] });
  const hammer = grip === 'hammer', zottman = grip === 'zottman';
  const down = { fwd: 1, out: 9, tilt: 4, bend: 9, sup: hammer ? 0 : zottman ? 78 : 14, wrist: 0, turn: 0 };
  const up = { fwd: 13, out: 7, tilt: hammer ? 2 : 6, bend: hammer ? 122 : 128, sup: hammer ? 0 : 92, wrist: hammer ? 0 : 6, turn: 0 };
  if (cross) Object.assign(up, { fwd: 10, out: 8, tilt: 0, bend: 116, turn: -52 });
  const poses = { a: mix(body, { cL: down, cR: down }), b: mix(body, { cL: up, cR: alternating || cross ? down : up }) };
  let seq = upDown(hammer ? 'Daumen zeigen nach oben' : 'Beim Heben nach außen drehen', 'Langsam ablassen', { hold: 0.4, holdLabel: hammer ? 'Ellbogen bleibt am Körper' : 'Bizeps kurz anspannen' });
  if (cross) seq = upDown('Zur anderen Schulter curlen', 'Auf gleichem Weg ablassen', { hold: 0.4, holdLabel: 'Kurz anspannen' });
  if (alternating) { poses.c = mix(body, { cL: down, cR: up }); seq = alternate('Curlen und eindrehen', 'Langsam ablassen'); }
  if (zottman) {
    poses.c = mix(poses.b, { cL: { sup: -80, wrist: -6 }, cR: { sup: -80, wrist: -6 } });
    poses.d = mix(poses.a, { cL: { sup: -80 }, cR: { sup: -80 } });
    seq = [['b', 1.1, 'Handflächen oben, hochcurlen'], ['b', 0.2, 'Oben kurz halten'], ['c', 0.7, 'Oben Handflächen nach unten drehen'], ['d', 2.2, 'Im Obergriff langsam ablassen'], ['a', 0.6, 'Unten wieder zurückdrehen']];
  }
  return {
    view: { yaw: cross ? 24 : zottman ? 34 : 38, pad: 0.17, alt: 90 },
    poses, seq, drive: curls,
    gear(k) { k.dumbbells(); },
  };
}

/** Drag curl: the bar slides up the body, the elbows move back. */
function dragCurl() {
  const body = stand(0.13, { pelvis: { r: [1, 0, 0] }, chest: [-4, 0, 0] });
  const out = 5;
  return {
    view: { yaw: 72, pad: 0.17, alt: 20 },
    poses: { a: mix(body, { lift: 14, z: 0.13 }), b: mix(body, { lift: 104, z: 0.165 }) },
    drive(p) {
      // forearm angle and distance of the bar from the body are given, the upper arm follows
      const S = probe.solve(p).b.uarmL.p, ez = p.z - S.z - REACH * sin(p.lift) + DIM.grip[0] * cos(p.lift);
      const fwd = Math.asin(ez / (DIM.upper * cos(out))) / RAD;
      p.arms = curlArm(p, 'L', { fwd, out, bend: p.lift - fwd, x: 0.235, sup: 88, protract: p.lift * -0.06 });
    },
    seq: upDown('Stange am Körper hochziehen', 'Eng am Körper ablassen', { u: 1.3, hold: 0.45, holdLabel: 'Ellbogen weit hinten' }),
    gear(k) { smallBar(k, [0.1, 0.1]); }, // small plates keep the elbows in sight
  };
}

/** Curl with a resistance band under both feet. */
function bandCurl() {
  const body = stand(0.13, { chest: [-3, 0, 0] }), c = { x: 0.24, out: 6 };
  return {
    view: { yaw: 36, pad: 0.15 },
    poses: { a: mix(body, { c: { ...c, fwd: 3, bend: 12, sup: 70, wrist: 0 } }), b: mix(body, { c: { ...c, fwd: 14, bend: 122, sup: 90, wrist: 6 } }) },
    drive: curls,
    seq: upDown('Gegen das Band curlen', 'Zug langsam nachlassen', { hold: 0.45, holdLabel: 'Oben kurz halten' }),
    gear(k) {
      for (const [n, s] of [['L', 1], ['R', -1]]) {
        const foot = [s * 0.19, 0.012, 0.05];
        k.band(foot, k.handle(n, foot), { r: 0.008 });
        k.rod(foot, [s * 0.07, 0.012, 0.05], 0.008, 'band');
      }
      k.tube([[0.08, 0.012, 0.05], [0.04, 0.014, 0.075], [-0.04, 0.014, 0.075], [-0.08, 0.012, 0.05]], 0.008, 'band');
    },
  };
}

// ---------- cable curls ----------

/** Standing curl at the low pulley, facing the tower. kind: 'bar' | 'rope'. */
function cableCurl({ kind = 'bar' } = {}) {
  const rope = kind === 'rope', body = stand(0.13, { pelvis: { r: [-1, 0, 0] }, chest: [-3, 0, 0] });
  const c = rope ? { sup: 0, out: 6 } : { x: 0.2, sup: 88, out: 5 };
  return {
    view: { yaw: 62, pad: 0.22, at: [0, 0.94, 0.4], alt: 118 },
    poses: {
      a: mix(body, { c: { ...c, ...(rope ? { x: 0.085 } : {}), fwd: 7, bend: 10, wrist: 0 } }),
      b: mix(body, { c: { ...c, ...(rope ? { x: 0.12 } : {}), fwd: 14, bend: rope ? 116 : 122, wrist: rope ? 0 : 6 } }),
    },
    drive: curls,
    seq: upDown(rope ? 'Daumen oben, hochziehen' : 'Nur die Ellbogen beugen', 'Langsam gegen den Zug strecken', { hold: 0.45, holdLabel: rope ? 'Seilenden leicht auseinander' : 'Oben kurz anspannen' }),
    gear(k) {
      const t = k.tower({ at: [0, 0, 1.12], yaw: 180, pulley: 0.12, h: 2.05, reach: 0.22 });
      const to = new Vector3(); // the attachment points at the pulley
      k.onAfter((rig) => to.copy(t.point).sub(rig.gripMid()));
      k.cable(t, k.attachment(kind, { towards: () => to.clone(), w: 0.52 }));
    },
  };
}

/** Bayesian curl: back to the low pulley, the left arm starts behind the body. */
function bayesianCurl() {
  const body = mix(stand(), {
    pelvis: { p: [0, 0.912, 0.02], r: [7, 0, 0] }, spine: [1, 0, 0], chest: [-3, 0, 0], neck: [-3, 0, 0],
    legs: null, legL: { foot: [0.12, 0, -0.18], yaw: 12, tip: 8 }, legR: { foot: [0.12, 0, 0.24], yaw: 8 },
    armR: { el: 8, az: 60, elbow: 14, pro: 10 }, handR: 'open',
  });
  return {
    view: { yaw: 58, pad: 0.16, at: [0.1, 0.94, -0.3], alt: 100 },
    poses: {
      a: mix(body, { cL: { fwd: -34, out: 6, tilt: 2, bend: 9, sup: 84, wrist: -6 } }),
      b: mix(body, { cL: { fwd: 6, out: 6, tilt: 0, bend: 110, sup: 90, wrist: 8 } }),
    },
    drive: curls,
    seq: upDown('Aus der Dehnung curlen', 'Arm hinter den Körper strecken', { u: 1.2, d: 2, hold: 0.45, holdLabel: 'Ellbogen bleibt hinten' }),
    gear(k) {
      const t = k.tower({ at: [0.34, 0, -1.25], yaw: 0, pulley: 0.14, h: 2.05, reach: 0.22 });
      k.cable(t, k.handle('L', t));
    },
  };
}

/** Double biceps curl between two high pulleys, upper arms level. */
function highCableCurl() {
  const body = stand(0.15, { pelvis: { r: [1, 0, 0] }, chest: [-3, 0, 0] });
  const c = { fwd: 91, out: -8, turn: 90, shrug: -4 };
  return {
    view: { yaw: 10, pitch: 7, pad: 0.46, alt: 60 },
    poses: { a: mix(body, { c: { ...c, bend: 9, sup: 84, wrist: 0 } }), b: mix(body, { c: { ...c, bend: 128, sup: 90, wrist: 10 } }) },
    drive: curls,
    seq: upDown('Hände zu den Ohren ziehen', 'Arme langsam strecken', { u: 1.2, d: 1.9, hold: 0.5, holdLabel: 'Oberarme bleiben waagerecht' }),
    gear(k) {
      for (const [n, s] of [['L', 1], ['R', -1]]) {
        const t = k.tower({ at: [s * 1.38, 0, 0], yaw: -90 * s, pulley: 1.72, h: 2.15, reach: 0.2 });
        k.cable(t, k.handle(n, t));
      }
      k.beam([-1.38, 2.15, 0], [1.38, 2.15, 0], 0.06);
    },
  };
}

// ---------- supported curls ----------

/** Dumbbell curl on an incline bench, the arms hang behind the body. */
function inclineCurl({ back = 55 } = {}) {
  const body = onBench({ y: 0.45, back, arch: 4 }, { neck: [6, 0, 0], legs: { foot: [0.2, 0, 0.42], yaw: 12 } });
  return {
    view: { yaw: 62, pitch: 10, pad: 0.15, alt: 20 },
    poses: {
      a: mix(body, { c: { fwd: -4, out: 8, tilt: 5, bend: 8, sup: 70, wrist: 0, protract: -6 } }),
      b: mix(body, { c: { fwd: 6, out: 8, tilt: 6, bend: 126, sup: 92, wrist: 6, protract: -6 } }),
    },
    drive: curls,
    seq: upDown('Curlen, Oberarme bleiben hängen', 'Langsam in die Dehnung', { d: 2, hold: 0.4, holdLabel: 'Bizeps kurz anspannen' }),
    gear(k) { k.bench({ y: 0.45, back, seat: 8 }); k.dumbbells(); },
  };
}

const SLOPE = 47; // upper arm on the preacher pad, measured from vertical

/** Seated body behind a preacher pad, armpits at its upper edge. */
const preacherBody = () => sit({ y: 0.47, z: 0, foot: [0.24, 0, 0.3], yaw: 16, lean: 13 }, { spine: [5, 0, 0], chest: [2, 0, 0], neck: [-6, 0, 0] });

const PAD = -0.054; // surface of the pad below the axis of the upper arm

/** Points on the preacher pad: u = from the shoulder joint S down the slope, n = away from the surface, 0 = axis of the upper arm. */
const onPad = (S) => (x, u, n) => [x, S.y - cos(SLOPE) * u + sin(SLOPE) * n, S.z + sin(SLOPE) * u + cos(SLOPE) * n];

/** Preacher pad, seat and frame. S = shoulder joint, from there everything runs along the upper arm. */
function preacherStation(k, S, { w = 0.58 } = {}) {
  const at = onPad(S);
  k.pad(w, 0.075, 0.36, at(0, 0.255, PAD - 0.038), { rot: [90 - SLOPE, 0, 0], r: 0.04 });
  const m = at(0, 0.27, -0.13);
  k.beam([0, 0.05, m[2] + 0.02], m, 0.07); k.beam([0, 0.03, -0.32], [0, 0.03, m[2] + 0.3], 0.06);
  k.box(0.5, 0.05, 0.06, [0, 0.026, m[2] + 0.3]); k.box(0.42, 0.05, 0.06, [0, 0.026, -0.32]);
  k.pad(0.34, 0.07, 0.3, [0, 0.435, -0.02]); k.beam([0, 0.03, -0.02], [0, 0.4, -0.02], 0.06);
  return at;
}

/** Preacher curl on the pad. gear: 'ez' (both arms) | 'db' (left arm), hammer: neutral grip. */
function preacherCurl({ gear = 'ez', hammer = false } = {}) {
  const body = preacherBody(), one = gear === 'db';
  const c = { fwd: SLOPE, out: one ? 0 : 2, protract: 14, ...(one ? { tilt: 0 } : EZ) };
  const lo = { ...c, bend: 10, wrist: 0, ...(one ? { sup: hammer ? 0 : 84 } : {}) }, hi = { ...c, bend: one ? 104 : 112, wrist: hammer ? 0 : 8, ...(one ? { sup: hammer ? 0 : 90 } : {}) };
  const S = joints(mix(body, { cL: lo, cR: lo })).S;
  const rest = { palm: onPad(S)(0.17, 0.19, PAD), thumb: [-0.8, 0.41, -0.44], fingers: [-0.6, -0.54, 0.58], pole: [1, -0.7, -0.3] }; // the free hand lies on the pad
  const pose = (x) => mix(body, one ? { cL: x, armR: rest, handR: 'open' } : { c: x });
  return {
    view: { yaw: 58, pitch: 12, pad: 0.17, alt: 100 },
    poses: { a: pose(lo), b: pose(hi) },
    drive: curls,
    seq: upDown(hammer ? 'Daumen oben, hochcurlen' : 'Hochcurlen, Oberarm bleibt liegen', 'Langsam fast ganz strecken', { d: 2, hold: 0.4, holdLabel: 'Oben Spannung halten' }),
    gear(k) { preacherStation(k, S); if (one) k.dumbbells({ sides: 'L' }); else ezBar(k); },
  };
}

/** Biceps curl machine: preacher pad with a lever that turns about the elbows. */
function preacherMachine() {
  const body = preacherBody(), c = { fwd: SLOPE, out: 2, protract: 14, x: 0.2, sup: 88, wrist: 0 };
  const { S, E } = joints(mix(body, { c: { ...c, bend: 10 } }));
  let lever, st;
  return {
    view: { yaw: 58, pitch: 12, pad: 0.2, alt: 110 },
    poses: { a: mix(body, { c: { ...c, bend: 10 } }), b: mix(body, { c: { ...c, bend: 112 } }) },
    drive(p) { curls(p); lever.set(-(SLOPE + p.c.bend)); st.lift(0.3 * (p.c.bend - 10) / 102); },
    seq: upDown('Griffe zu den Schultern ziehen', 'Langsam fast ganz strecken', { d: 2, hold: 0.45, holdLabel: 'Bizeps kurz anspannen' }),
    gear(k) {
      const at = preacherStation(k, S, { w: 0.56 });
      st = k.stack({ at: [0, 0, 1.12], yaw: 180, h: 1.42 });
      k.beam([0, 0.03, 0.6], [0, 0.03, 1.1], 0.06);
      lever = k.lever([0, E.y, E.z]);
      for (const s of [-1, 1]) {
        k.beam(at(s * 0.33, 0.3, -0.13), [s * 0.35, E.y, E.z], 0.045); k.beam(at(s * 0.33, 0.3, -0.13), at(0, 0.3, -0.15), 0.045);
        k.disc([s * 0.355, E.y, E.z], 0.05, 0.05, [1, 0, 0], 'dark');
        k.beam([s * 0.355, 0, 0], [s * 0.355, -REACH, -DIM.grip[0]], 0.036, 'dark', lever.group); // hanging arm = lever down
      }
      k.rod([-0.36, -REACH, -DIM.grip[0]], [0.36, -REACH, -DIM.grip[0]], 0.0135, 'steel', lever.group);
      for (const s of [-1, 1]) k.rod([s * 0.13, -REACH, -DIM.grip[0]], [s * 0.27, -REACH, -DIM.grip[0]], 0.017, 'rubber', lever.group);
    },
  };
}

/** Concentration curl: sitting, the left elbow rests against the inside of the thigh. */
function concentrationCurl() {
  const body = sit({ y: 0.45, foot: [0.33, 0, 0.36], yaw: 32, lean: 34 }, {
    spine: [12, 6, 0], chest: [10, 4, 6], neck: [-6, 0, 0],
    armR: { palm: [0.25, 0.6, 0.3], thumb: [-1, 0, 0.3], fingers: [0.2, -0.3, 1], pole: [1, 0.2, -0.3] }, handR: 'open',
  });
  return {
    view: { yaw: 18, pitch: 10, pad: 0.17, alt: 60 },
    poses: {
      a: mix(body, { cL: { fwd: 6, out: 0, tilt: 0, bend: 10, sup: 80, wrist: 0, turn: -20 } }),
      b: mix(body, { cL: { fwd: 6, out: 0, tilt: 0, bend: 132, sup: 92, wrist: 8, turn: -20 } }),
    },
    drive: curls,
    seq: upDown('Zur Schulter hochcurlen', 'Langsam ganz strecken', { d: 2, hold: 0.5, holdLabel: 'Bizeps kurz anspannen' }),
    gear(k) { k.bench({ y: 0.45, z: 0.02, back: 0, seatLen: 0.12, backLen: 0.62 }); k.dumbbells({ sides: 'L' }); },
  };
}

/** Spider curl: chest on an incline bench, arms hang vertically in front of it. */
function spiderCurl({ back = 48 } = {}) {
  const y = 0.45, len = 0.68, u = len - 0.47, n = 0.128; // hips along and above the backrest, which rises towards +Z here
  const body = {
    pelvis: { p: [0, y + sin(back) * u + cos(back) * n, cos(back) * u - sin(back) * n], r: [90 - back, 0, 0] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [-12, 0, 0],
    legs: { foot: [0.27, 0, -0.62], yaw: 8, tip: 42 },
  };
  const c = { ...EZ, out: 0 };
  return {
    view: { yaw: 66, pitch: 9, pad: 0.24, alt: 30 },
    poses: { a: mix(body, { c: { ...c, fwd: 0, bend: 9, wrist: 0 } }), b: mix(body, { c: { ...c, fwd: 6, bend: 124, wrist: 8 } }) },
    drive: curls,
    seq: upDown('Curlen, Oberarme bleiben senkrecht', 'Langsam ganz strecken', { d: 2, hold: 0.5, holdLabel: 'Bizeps kurz anspannen' }),
    gear(k) { k.bench({ y, back, backLen: len, seatLen: 0.3 }).rotation.y = Math.PI; ezBar(k); },
  };
}

// ---------- forearms ----------

/** Seated wrist curl, forearms on the thighs. over: palms down (wrist extension). */
function wristCurl({ over = false } = {}) {
  const body = sit({ y: 0.45, foot: [0.17, 0, 0.4], yaw: 8, lean: 28 }, { spine: [8, 0, 0], chest: [4, 0, 0], neck: [-8, 0, 0] });
  const W = [0.165, 0.625, 0.47], t = over ? [-1, 0, 0] : [1, 0, 0]; // the wrists lie just in front of the knees and never move
  return {
    view: { yaw: 34, pitch: 13, pad: 0.15, alt: 90 },
    poses: { a: mix(body, { k: over ? -62 : -52 }), b: mix(body, { k: over ? 48 : 58 }) },
    drive(p) {
      // k = angle of the hand above the horizontal
      const f = [0, sin(p.k), cos(p.k)], palm = over ? -1 : 1, g = DIM.grip;
      const n = [0, cos(p.k) * palm, -sin(p.k) * palm]; // side of the palm
      p.arms = { grip: W.map((w, i) => w - f[i] * g[1] - n[i] * g[0]), thumb: t, fingers: f, pole: [0.15, -0.4, -1] };
    },
    seq: over ? upDown('Handrücken nach oben ziehen', 'Langsam absenken', { hold: 0.45, holdLabel: 'Unterarme bleiben liegen' })
      : upDown('Handgelenke einrollen', 'Stange tief absenken', { hold: 0.45, holdLabel: 'Unterarme bleiben liegen' }),
    gear(k) { k.bench({ y: 0.45, z: 0.02, back: 0, seatLen: 0.12, backLen: 0.62 }); k.barbell({ plates: [0.09], len: 1.3, inner: 0.86 }); },
  };
}

/** Wrist roller: the hands wind up a rope with a plate in turn. */
function wristRoller() {
  const body = stand(0.15, { pelvis: { r: [-2, 0, 0] }, chest: [-2, 0, 0] });
  const turns = 5, swing = 34; // wrist strokes per direction and how far they go
  let roll = 0, len = 1;
  return {
    view: { yaw: 40, pitch: 9, pad: 0.17 },
    poses: { a: mix(body, { k: 0 }), b: mix(body, { k: 1 }) },
    drive(p) {
      const w = Math.sin(p.k * turns * Math.PI * 2) * swing;
      const arm = (a) => ({ grip: [0.16, 1.36, 0.57], thumb: [-1, 0, 0], fingers: [0, sin(a), cos(a)], pole: [0.5, -1, -0.1] });
      p.armL = arm(6 + w); p.armR = arm(6 - w);
      roll = p.k * turns; len = lerp(1.08, 0.42, p.k);
    },
    seq: [['b', 5, 'Abwechselnd aufrollen'], ['b', 0.4, 'Arme bleiben gestreckt'], ['a', 5, 'Kontrolliert abrollen'], ['a', 0.3, 'Arme bleiben gestreckt']],
    thumb: 3.1,
    gear(k) {
      const g = k.groupAt(), x = new Vector3(1, 0, 0), q = new Quaternion();
      k.rod([-0.3, 0, 0], [0.3, 0, 0], 0.0155, 'wood', g);
      for (const s of [-1, 1]) { k.rod([s * 0.3, 0, 0], [s * 0.31, 0, 0], 0.021, 'dark', g); k.box(0.012, 0.03, 0.01, [s * 0.315, 0, 0], { m: 'accent', parent: g }); }
      const coil = k.rod([-0.03, 0, 0], [0.03, 0, 0], 0.02, 'cable', g), rope = k.rod([0, 0, 0], [0, 1, 0], 0.005, 'cable');
      const mid = new Vector3(), low = new Vector3();
      k.onAfter((rig) => {
        g.position.copy(rig.gripMid()); g.quaternion.copy(q.setFromAxisAngle(x, -roll * Math.PI * 2));
        coil.scale.x = coil.scale.z = 0.85 + roll * 0.12;
        mid.copy(g.position); mid.z += 0.02; low.copy(mid); low.y -= len;
        rope.userData.setEnds(mid, low);
      });
      k.plate(() => low.clone().setY(low.y - 0.02), { r: 0.125, w: 0.035, axis: [0.35, 0, 1] });
    },
  };
}

export const MOVES = { barCurl, dumbbellCurl, dragCurl, bandCurl, cableCurl, bayesianCurl, highCableCurl, inclineCurl, preacherCurl, preacherMachine, concentrationCurl, spiderCurl, wristCurl, wristRoller };

/** Exercise id -> [family, options] */
export const ANIM = {
  'curl-lh': ['barCurl'],
  'curl-sz': ['barCurl', { gear: 'ez' }],
  'curl-kh': ['dumbbellCurl'],
  'curl-kh-alternierend': ['dumbbellCurl', { alternating: true }],
  'curl-kabel': ['cableCurl'],
  'bayesian-curl': ['bayesianCurl'],
  'curl-kabel-hoch': ['highCableCurl'],
  'hammercurl-kh': ['dumbbellCurl', { grip: 'hammer' }],
  'hammercurl-seil': ['cableCurl', { kind: 'rope' }],
  'hammercurl-ueberkreuz': ['dumbbellCurl', { grip: 'hammer', cross: true }],
  'schraegbank-curl': ['inclineCurl'],
  'preacher-curl-sz': ['preacherCurl'],
  'preacher-curl-kh': ['preacherCurl', { gear: 'db' }],
  'preacher-curl-maschine': ['preacherMachine'],
  'preacher-hammercurl': ['preacherCurl', { gear: 'db', hammer: true }],
  'konzentrationscurl': ['concentrationCurl'],
  'spider-curl': ['spiderCurl'],
  'drag-curl': ['dragCurl'],
  'reverse-curl-sz': ['barCurl', { gear: 'ez', over: true }],
  'zottman-curl': ['dumbbellCurl', { grip: 'zottman' }],
  'curl-band': ['bandCurl'],
  'handgelenkcurl': ['wristCurl'],
  'handgelenkcurl-reverse': ['wristCurl', { over: true }],
  'wrist-roller': ['wristRoller'],
};
