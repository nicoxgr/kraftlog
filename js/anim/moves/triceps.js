// Triceps: pushdowns, overhead and lying extensions, kickbacks, close presses, dips.

import * as THREE from '../../../vendor/three.module.min.js';
import { Rig } from '../rig.js';
import { stand, hinge, sit, onBench, plank, mix, downUp, upDown, sin, cos } from './lib.js';
import { MOVES as PRESS } from './press.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const probe = new Rig(); // scratch rig, finds shoulder and elbow of a pose

// ---------- the elbow hinge ----------

/** Direction of a neutral thumb while the forearm points to `fold`: forwards when it hangs, up when it is held in front, back overhead. */
const neutral = (fold) => V(0, sin(fold), cos(fold));
/** Thumb direction for a hand turned from overhand (0) over neutral (90) to underhand (180). */
const turned = (fold, turn) => neutral(fold).multiplyScalar(sin(turn)).add(V(-cos(turn), 0, 0));

/** Left shoulder and elbow of a pose whose upper arm is given by angles. */
function upperArm(p, { el, az = 0, shrug = 0, protract = 0 }) {
  const { b } = probe.solve({ pelvis: p.pelvis, spine: p.spine, chest: p.chest, arms: { el, az, shrug, protract } });
  return { S: b.uarmL.p.clone(), E: b.farmL.p.clone() };
}
/** Hand target for a forearm that starts at E and runs along f (0.265 m). t = thumb, fingers = given for a flat hand, otherwise a fist in line with the forearm. */
function handOn(E, f, t, fingers) {
  const d = fingers || f.clone().addScaledVector(t, -f.dot(t) / t.lengthSq()).normalize();
  return E.clone().add(f).addScaledVector(V(0, 0, 0).crossVectors(d, t), fingers ? 0.02 : 0.024).addScaledVector(d, fingers ? 0.075 : 0.086);
}

/** Pure elbow extension. The pose field `ext` holds the upper arm (el, az, shrug, protract), the direction of the forearm in the side
 *  view (fold: 0 down, 90 forwards, 180 up, 270 backwards), the distance x of the hand from the middle and the turn of the hand.
 *  Interpolating these angles moves the hand on an arc around a still elbow, which a straight line between two grips would not.
 *  hand(p, E) may return its own { t, fingers }. Returns the left arm as hand target. */
function forearm(p, hand) {
  const { fold, x, turn = 0, shrug = 0, protract = 0 } = p.ext, { S, E } = upperArm(p, p.ext);
  const { t, fingers } = hand ? hand(p, E) : { t: turned(fold, turn) };
  t.normalize();
  let g, dx = x - E.x;
  for (let i = 0; i < 5; i++) { // the hand is a bit off the line of the forearm, so the sideways angle is searched
    const r = Math.sqrt(Math.max(0.01, 0.265 ** 2 - dx * dx));
    g = handOn(E, V(dx, -cos(fold) * r, sin(fold) * r), t, fingers);
    dx += x - g.x;
  }
  return { [fingers ? 'palm' : 'grip']: g.toArray(), thumb: t.toArray(), ...(fingers && { fingers: fingers.toArray() }), pole: E.sub(S).toArray(), shrug, protract };
}
/** drive() for exercises where nothing but the elbow moves. */
const extend = (key = 'arms', hand) => (p) => { p[key] = forearm(p, hand); };

// ---------- helpers ----------

/** Free hand on the hip. */
const onHip = { arm: { space: 'pelvis', palm: [0.16, 0.085, -0.035], fingers: [-0.25, -0.6, 0.8], thumb: [0, 0.8, 0.6], pole: [1, 0.1, -0.7] }, hand: 'open' };
/** Hip position for a given shoulder point and trunk angle. */
const hipFor = (y, z, pitch) => [0, y - cos(pitch) * 0.483 - sin(pitch) * 0.012, z - sin(pitch) * 0.483 + cos(pitch) * 0.012];

/** Held bar that rolls with the hands. The angled part of the bar lies across the palms. */
function ezBar(k, plates = [0.13]) {
  const g = k.add(k.barMesh({ kind: 'ez', plates }));
  k.onAfter((rig) => {
    const x = rig.grip('L').sub(rig.grip('R')).normalize(), y = rig.dir('handL', [0, -1, 0]); y.addScaledVector(x, -y.dot(x)).normalize();
    const z = V(0, 0, 0).crossVectors(x, y);
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    g.position.copy(rig.gripMid()).addScaledVector(z, -0.0135);
  });
  return g;
}
const EZ = { x: 0.11, turn: 23 }; // hands on the inner angled part of the bar

/** Angled pushdown bar: two short handles that fall off to the outside. up() = direction of its tip. Returns the hook for the cable. */
function angledBar(k, up) {
  const g = k.groupAt();
  for (const s of [-1, 1]) { k.rod([s * 0.014, 0.068, 0], [s * 0.165, -0.059, 0], 0.0145, 'steel', g); k.disc([s * 0.168, -0.0615, 0], 0.021, 0.014, [s * 0.77, -0.64, 0], 'dark', g); }
  k.rod([0, 0.06, 0], [0, 0.13, 0], 0.009, 'steel', g); k.disc([0, 0.07, 0], 0.022, 0.03, [0, 0, 1], 'dark', g);
  k.onAfter((rig) => { const y = up(), x = V(1, 0, 0); g.position.copy(rig.gripMid()); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, V(0, 0, 0).crossVectors(x, y))); });
  return (rig) => rig.gripMid().addScaledVector(up(), 0.13);
}

// ---------- cable ----------

/** Rope: thumbs point along the rope to its hook, eased towards a neutral wrist. pulley: where the cable comes from. dir receives the direction of the cable. */
const alongRope = (pulley, dir) => (p, E) => {
  const { fold, x } = p.ext, m = V(0, E.y - cos(fold) * 0.35, E.z + sin(fold) * 0.35);
  dir.copy(pulley).sub(m).normalize();
  return { t: dir.clone().multiplyScalar(Math.max(0.05, Math.sqrt(Math.max(0.0025, 0.04 - x * x)))).add(V(-x, 0, 0)).normalize().addScaledVector(neutral(fold), 0.7) };
};

/** Pushdown at a high pulley. kind: 'bar' | 'rope' | 'v', under: supinated, single: left arm with a D-handle. */
function pushdown({ kind = 'bar', under = false, single = false } = {}) {
  const px = single ? 0.215 : 0, pulley = V(px, 2.06, 0.4), dir = V(0, 1, 0.1).normalize();
  const body = hinge(13, { y: 0.915, back: 0.08, w: 0.13 }, { spine: [2, 0, 0], ...(single && { armR: onHip.arm, handR: onHip.hand, legL: { foot: [0.13, 0, -0.1], yaw: 8 }, legR: { foot: [0.13, 0, 0.12], yaw: 10 } }) });
  delete body.arms;
  const x = kind === 'v' ? 0.09 : kind === 'rope' ? 0.045 : single ? 0.215 : under ? 0.17 : 0.2, turn = under ? 180 : 0;
  const rope = kind === 'rope', grip = rope ? alongRope(pulley, dir)
    : kind === 'v' ? (p) => { dir.copy(neutral(p.ext.fold)).addScaledVector(V(0, 1, 0.15), 0.8).normalize(); return { t: dir.clone().multiplyScalar(0.64).add(V(-0.77, 0, 0)) }; } : undefined;
  return {
    view: { yaw: kind === 'bar' && !under ? 104 : 72, pitch: 7, pad: 0.1, alt: single ? 150 : 20, at: [0, 1.02, 0.17] },
    poses: {
      a: mix(body, { ext: { el: 21, az: 12, fold: under ? 122 : 130, x, turn, shrug: 2 } }),
      b: mix(body, { ext: { el: 16, az: rope ? 25 : 12, fold: kind === 'v' ? 11 : 8, x: rope ? 0.18 : x, turn, shrug: -4 } }),
    },
    drive: extend(single ? 'armL' : 'arms', grip),
    seq: upDown(rope ? 'Strecken und Seil auseinanderziehen' : 'Arme nach unten strecken', 'Langsam zurückführen', { hold: 0.45, holdLabel: 'Durchstrecken, Oberarme bleiben ruhig' }),
    gear(k) {
      const t = k.tower({ at: [px, 0, pulley.z + 0.22], yaw: 180, pulley: pulley.y, reach: 0.22 });
      k.cable(t, single ? k.handle('L', t) : kind === 'v' ? angledBar(k, () => dir) : k.attachment(kind, { towards: rope ? () => dir.clone() : [0, 1, 0.15], w: 0.52 }));
    },
  };
}

/** Overhead extension with the back to the tower. Rope: pulley behind the head, trunk leaning forward. single: left arm, low pulley, upright. */
function overheadCable({ single = false } = {}) {
  const pulley = single ? V(0.12, 0.34, -0.8) : V(0, 1.42, -0.85), dir = V(0, 0, -1), lean = single ? 5 : 24;
  const body = {
    pelvis: { p: [0, single ? 0.9 : 0.87, single ? 0 : -0.04], r: [lean, 0, 0] }, spine: [0, 0, 0], chest: [-2, 0, 0], neck: [-lean * 0.4, 0, 0],
    legL: { foot: [0.11, 0, single ? 0.2 : 0.3], yaw: 6 }, legR: { foot: [0.12, 0, single ? -0.2 : -0.3], yaw: 12, tip: single ? 14 : 28 },
    ...(single && { armR: onHip.arm, handR: onHip.hand }),
  };
  const az = single ? 25 : 12;
  return {
    view: { yaw: single ? 112 : 78, pitch: 7, pad: 0.14, alt: single ? 60 : 130, at: [0, 1.04, -0.22] },
    poses: {
      a: mix(body, { ext: { el: single ? 160 : 167, az, fold: single ? 298 : 285, x: single ? 0.17 : 0.045, turn: 25 } }),
      b: mix(body, { ext: { el: single ? 166 : 171, az, fold: single ? 170 : 152, x: single ? 0.24 : 0.1, turn: 10 } }),
    },
    drive: extend(single ? 'armL' : 'arms', single ? undefined : alongRope(pulley, dir)),
    seq: upDown(single ? 'Arm nach oben strecken' : 'Arme nach vorn oben strecken', 'Langsam in die Dehnung', { rest: 0.5, holdLabel: 'Ellbogen bleiben ruhig' }),
    gear(k) {
      const t = k.tower({ at: [pulley.x, 0, pulley.z - 0.2], pulley: pulley.y });
      k.cable(t, single ? k.handle('L', t) : k.attachment('rope', { towards: () => dir.clone() }));
    },
  };
}

/** Cable crossover: each hand holds the cable of the other side and pulls it down and out. */
function crossCable() {
  const P = V(0.86, 1.86, 0.22), body = stand(0.15, { pelvis: { p: [0, 0.925, -0.05], r: [6, 0, 0] }, spine: [2, 0, 0], neck: [-4, 0, 0] });
  delete body.arms;
  const from = V(-0.8, 0.42, 0.52).normalize(); // forearm at the start, in front of the chest towards the other side
  return {
    view: { yaw: 22, pitch: 7, pad: 0.42, alt: 155, at: [0, 1.0, 0.05] },
    poses: { a: mix(body, { el: 28, az: 58, k: 0, thumb: [0.35, 0.9, 0.2] }), b: mix(body, { el: 27, az: 82, k: 1, thumb: [0.1, 0.15, 1] }) },
    drive(p) {
      const { S, E } = upperArm(p, p), u = E.clone().sub(S).normalize(), axis = V(0, 0, 0).crossVectors(from, u).normalize();
      const f = from.clone().applyAxisAngle(axis, from.angleTo(u) * 0.95 * p.k).multiplyScalar(0.265), t = V(...p.thumb);
      t.addScaledVector(f, -t.dot(f) / f.lengthSq()).normalize();
      p.arms = { grip: handOn(E, f, t).toArray(), thumb: t.toArray(), pole: u.toArray() };
    },
    seq: upDown('Arme nach unten außen strecken', 'Langsam vor der Brust kreuzen', { hold: 0.45, holdLabel: 'Durchstrecken, Oberarme bleiben ruhig' }),
    gear(k) {
      for (const [s, side] of [[1, 'R'], [-1, 'L']]) {
        const t = k.tower({ at: [s * (P.x + 0.2), 0, P.z], yaw: -90 * s, pulley: P.y });
        k.cable(t, k.handle(side, t));
      }
    },
  };
}

// ---------- overhead and lying with free weights ----------

/** Flat hands under the upper head of a dumbbell, thumbs and index fingers around the handle. */
const cupped = () => ({ t: V(-0.8, 0, 0.6), fingers: V(-0.6, 0, -0.8) });

/** Extension over the head. gear: 'one' (one dumbbell in both hands, seated) | 'ez' (standing) | 'single' (left arm, standing). */
function overheadFree({ gear = 'one' } = {}) {
  const one = gear === 'one', ez = gear === 'ez', single = gear === 'single', back = 82, y = 0.45;
  const body = one ? onBench({ y, back, u: 0.12, n: 0.122 }, { neck: [4, 0, 0], legs: { foot: [0.2, 0, 0.42], yaw: 14 } })
    : stand(0.13, { pelvis: { r: [0, 0, 0] }, ...(ez && { legs: null, legL: { foot: [0.12, 0, 0.13], yaw: 8 }, legR: { foot: [0.13, 0, -0.15], yaw: 14 }, pelvis: { p: [0, 0.92, 0] } }), ...(single && { armR: onHip.arm, handR: onHip.hand }) });
  delete body.arms;
  if (one) body.hands = 'open';
  const lean = body.pelvis.r[0], x = one ? 0.05 : ez ? EZ.x : 0.2, turn = ez ? EZ.turn : 0;
  return {
    view: { yaw: ez ? 62 : 72, pitch: 7, pad: 0.17, alt: single ? 160 : 140 },
    poses: {
      a: mix(body, { ext: { el: 171, az: 10, fold: 176, x, turn } }),
      b: mix(body, { ext: { el: single ? 168 : 164, az: single ? 20 : 12, fold: single ? 304 : 294, x: single ? 0.1 : x, turn: single ? 40 : turn } }),
    },
    drive: extend(single ? 'armL' : 'arms', one ? cupped : undefined),
    seq: downUp('Hinter den Kopf absenken', single ? 'Arm nach oben strecken' : 'Arme nach oben strecken', { d: 1.9, hold: 0.5, holdLabel: 'Dehnung, Ellbogen zeigen nach vorn' }),
    gear(k) {
      if (one) { k.bench({ y, back, backLen: 0.5, w: 0.32 }); k.sharedDumbbell({ axis: [0, 1, 0], offset: [0, -0.068, 0] }); }
      else if (ez) ezBar(k); else k.dumbbells({ sides: 'L' });
    },
  };
}

/** Lying on a flat bench, upper arms tilted slightly towards the head, weight goes down behind the forehead. gear: 'ez' | 'db' */
function skullcrusher({ gear = 'ez' } = {}) {
  const db = gear === 'db', y = 0.45, body = onBench({ y, arch: 5 }, { legs: { foot: [0.25, 0, 0.42], yaw: 12 } });
  const x = db ? 0.19 : EZ.x, turn = db ? 90 : EZ.turn;
  return {
    view: { yaw: 66, pitch: 12, pad: 0.17, alt: 130 },
    poses: {
      a: mix(body, { ext: { el: 102, az: 4, fold: 196, x, turn } }),
      b: mix(body, { ext: { el: 114, az: 6, fold: db ? 312 : 300, x: db ? 0.205 : x, turn } }),
    },
    drive: extend('arms'),
    seq: downUp(db ? 'Neben den Kopf absenken' : 'Hinter die Stirn absenken', 'Nur die Ellbogen strecken', { d: 1.8, hold: 0.35, holdLabel: 'Oberarme bleiben ruhig' }),
    gear(k) { k.bench({ y }); if (db) k.dumbbells(); else ezBar(k, [0.13, 0.11]); },
  };
}

/** Lying, elbows point outwards. The forearms fold inwards until the inner heads of the dumbbells stand on the chest.
 *  In the poses `tate` holds the upper arm (el, az) and the angle of the forearm: 0 = straight up, 90 = towards the middle. */
function tatePress() {
  const y = 0.45, body = onBench({ y, arch: 5 }, { legs: { foot: [0.25, 0, 0.42], yaw: 12 } });
  return {
    view: { yaw: 40, pitch: 16, pad: 0.17, alt: 130 },
    poses: { a: mix(body, { tate: { el: 82, az: 6, fold: 3 } }), b: mix(body, { tate: { el: 72, az: 58, fold: 68 } }) },
    drive(p) {
      const { el, az, fold } = p.tate, { S, E } = upperArm(p, { el, az }), t = V(-cos(fold), -sin(fold), 0);
      p.arms = { grip: handOn(E, V(-sin(fold) * 0.265, cos(fold) * 0.265, 0), t).toArray(), thumb: t.toArray(), pole: E.sub(S).toArray() };
    },
    seq: downUp('Hanteln innen zur Brust senken', 'Nur die Ellbogen strecken', { d: 1.8, hold: 0.35, holdLabel: 'Ellbogen zeigen nach außen' }),
    gear(k) { k.bench({ y }); k.dumbbells(); },
  };
}

// ---------- kickbacks ----------

/** Kickback with the left arm. Dumbbell: right hand and knee on a bench. cable: standing bent over in front of a low pulley. */
function kickback({ cable = false } = {}) {
  const lean = cable ? 62 : 80, body = cable
    ? { pelvis: { p: [0, 0.866, -0.2], r: [lean, 0, 0] }, neck: [-24, 0, 0], legL: { foot: [0.12, 0, -0.14], yaw: 8 }, legR: { foot: [0.13, 0, 0.14], yaw: 10 },
      armR: { palm: [0.135, 0.575, 0.23], fingers: [-0.1, -0.75, 0.6], thumb: [-1, 0, 0.1], pole: [1, 0.2, -0.4] }, handR: 'open' }
    : { pelvis: { p: [0, 0.92, -0.1], r: [lean, 0, 0] }, neck: [-22, 0, 0], legL: { foot: [0.19, 0, -0.16], yaw: 10 }, legR: { el: lean, az: 0, rot: 0, knee: 90, ankle: 62 },
      armR: { palm: [0.15, 0.455, 0.4], fingers: [0.1, 0, 1], thumb: [-1, 0, 0.1], pole: [0.8, 0, -0.6] }, handR: 'open' };
  const up = 90 - lean + 2, pulley = V(0.26, 0.6, 0.8);
  return {
    view: { yaw: 72, pitch: 10, pad: 0.16, alt: 130, ...(cable && { at: [0, 0.8, 0.22] }) },
    poses: {
      a: mix(body, { ext: { el: up, az: 172, fold: cable ? 14 : 12, x: 0.25, turn: 90 } }),
      b: mix(body, { ext: { el: up + 3, az: 170, fold: -88, x: 0.25, turn: 90 } }),
    },
    drive: extend('armL'),
    seq: upDown('Unterarm nach hinten strecken', 'Langsam beugen', { hold: 0.5, holdLabel: 'Durchstrecken, Oberarm bleibt oben' }),
    gear(k) {
      if (!cable) { k.bench({ y: 0.45, x: -0.1, z: 0.22 }); k.dumbbells({ sides: 'L' }); return; }
      const t = k.tower({ at: [pulley.x, 0, pulley.z + 0.2], yaw: 180, pulley: pulley.y });
      k.cable(t, k.handle('L', t));
    },
  };
}

// ---------- presses ----------

/** JM press: close grip bench press whose elbows travel towards the feet, so the forearms fold back over the throat. */
function jmPress() {
  const d = PRESS.benchPress({ grip: 0.2 }), { a, b } = d.poses;
  const [, , z] = a.arms.grip, pole = [0.35, 0.15, 1];
  return {
    ...d, view: { ...d.view, yaw: 66 },
    poses: { a: mix(a, { arms: { pole } }), b: mix(b, { arms: { grip: [0.2, 0.845, z - 0.05], pole, protract: 0 } }) },
    seq: downUp('Zum Hals absenken, Ellbogen nach vorn', 'Aus den Ellbogen hochdrücken', { d: 1.9, hold: 0.35, holdLabel: 'Kurz über dem Hals halten' }),
  };
}

// ---------- machines ----------

/** Seated extension machine: upper arms rest on a pad, the handles turn about the elbow joint. */
function machineExtension() {
  const y = 0.5, body = sit({ y, lean: 0, foot: [0.17, 0, 0.42] }, { neck: [4, 0, 0] }); delete body.arms;
  const ext = { el: 72, az: 4, x: 0.2, turn: 90 }, { E } = upperArm(body, ext);
  let lever, stack;
  return {
    view: { yaw: 62, pitch: 9, pad: 0.17, alt: 118 },
    poses: { a: mix(body, { ext: { ...ext, fold: 192 } }), b: mix(body, { ext: { ...ext, fold: 78 } }) },
    drive(p) { p.arms = forearm(p); lever.set(-p.ext.fold); stack.lift((192 - p.ext.fold) / 114 * 0.42); },
    seq: upDown('Griffe nach unten strecken', 'Langsam beugen', { hold: 0.45, holdLabel: 'Oberarme bleiben auf dem Polster' }),
    gear(k) {
      // seat, backrest, stack behind it
      k.pad(0.42, 0.08, 0.42, [0, y - 0.04, 0.1]); k.pad(0.4, 0.08, 0.62, [0, y + 0.36, -0.17], { rot: [90, 0, 0] });
      k.beam([0, 0.03, 0.12], [0, y - 0.08, 0.12], 0.07); k.beam([0, 0.03, -0.6], [0, 0.03, 0.42], 0.06);
      k.beam([0, 0.03, -0.24], [0, y + 0.56, -0.24], 0.055);
      stack = k.stack({ at: [0, 0, -0.62], h: 1.5 });
      // pad under the upper arms, parallel to them
      const c = V(0, E.y, E.z).addScaledVector(V(0, cos(72), -sin(72)), 0.035).addScaledVector(V(0, -sin(72), -cos(72)), 0.092);
      k.pad(0.6, 0.07, 0.2, c.toArray(), { rot: [18, 0, 0] });
      k.beam([0, 0.03, 0.42], [0, c.y - 0.04, c.z + 0.02], 0.055); k.beam([-0.17, 0.03, 0.42], [0.17, 0.03, 0.42], 0.055);
      // yoke: two arms from the elbow axis, joined in front of the hands
      lever = k.lever([0, E.y, E.z]);
      const g = lever.group, h = forearm({ ...body, ext: { ...ext, fold: 0 } }).grip, r = E.y - h[1], n = h[2] - E.z;
      for (const s of [-1, 1]) {
        k.beam([s * 0.32, 0.05, 0], [s * 0.32, -r - 0.07, 0], 0.036, 'dark', g); k.disc([s * 0.32, 0, 0], 0.055, 0.05, [1, 0, 0], 'accent', g);
        k.rod([s * 0.2, -r, n - 0.065], [s * 0.2, -r, n + 0.065], 0.017, 'rubber', g);
        k.rod([s * 0.2, -r, n - 0.065], [s * 0.2, -r - 0.07, 0], 0.012, 'steel', g);
        k.beam([s * 0.38, 0.03, 0.05], [s * 0.38, E.y, E.z], 0.05); k.rod([s * 0.3, E.y, E.z], [s * 0.4, E.y, E.z], 0.02); k.beam([0, 0.03, 0.05], [s * 0.38, 0.03, 0.05], 0.05);
      }
      k.beam([-0.32, -r - 0.07, 0], [0.32, -r - 0.07, 0], 0.036, 'dark', g);
    },
  };
}

/** Seated dip machine: two arms with a pivot behind the backrest are pushed down beside the hips. */
function machineDip() {
  const y = 0.48, P = [0.66, -0.52], r = 0.6; // pivot height and depth, length of the arm
  const body = sit({ y, z: 0, lean: 3, foot: [0.17, 0, 0.44] }, { neck: [0, 0, 0] }); delete body.arms;
  let L, stack; const deg = (h) => -Math.asin((h - P[0]) / r) * 180 / Math.PI;
  const top = deg(0.82), low = deg(0.42);
  return {
    view: { yaw: 66, pitch: 9, pad: 0.17, alt: 120 },
    poses: {
      a: mix(body, { k: top, arms: { shrug: 5, pole: [0.25, 0.1, -1] } }),
      b: mix(body, { k: low, arms: { shrug: -8, pole: [0.25, 0, -1] } }),
    },
    drive(p) { L.set(p.k); p.arms = { ...p.arms, grip: [0.27, ...L.world([0, 0, r]).toArray().slice(1)], thumb: [0, 0.05, 1] }; stack.lift((p.k - top) / (low - top) * 0.36); },
    seq: upDown('Griffe nach unten drücken', 'Langsam nach oben führen', { hold: 0.45, holdLabel: 'Arme strecken, Schultern tief' }),
    gear(k) {
      k.pad(0.42, 0.08, 0.42, [0, y - 0.04, 0.1]); k.pad(0.38, 0.08, 0.66, [0, y + 0.4, -0.155], { rot: [87, 0, 0] });
      k.beam([0, 0.03, 0.12], [0, y - 0.08, 0.12], 0.07); k.beam([0, 0.03, -0.75], [0, 0.03, 0.42], 0.06); k.beam([0, 0.03, -0.24], [0, y + 0.6, -0.225], 0.055);
      k.beam([-0.2, 0.03, 0.42], [0.2, 0.03, 0.42], 0.055);
      // roller that keeps the thighs down
      k.roller([0, y + 0.215, 0.3], 0.44, 0.05); k.beam([0, 0.03, 0.4], [0, y + 0.215, 0.3], 0.045);
      stack = k.stack({ at: [0, 0, -0.8], h: 1.5 });
      L = k.lever([0, P[0], P[1]]);
      for (const s of [-1, 1]) {
        k.beam([s * 0.27, 0, -0.03], [s * 0.27, 0, r - 0.09], 0.045, 'dark', L.group); k.rod([s * 0.27, 0, r - 0.09], [s * 0.27, 0, r + 0.075], 0.017, 'rubber', L.group);
        k.beam([s * 0.33, 0.03, P[1]], [s * 0.33, P[0] + 0.06, P[1]], 0.05); k.beam([0, 0.03, P[1]], [s * 0.33, 0.03, P[1]], 0.05);
      }
      k.rod([-0.36, P[0], P[1]], [0.36, P[0], P[1]], 0.022);
    },
  };
}

// ---------- dips and push-ups ----------

/** Dips on narrow bars, trunk upright, elbows back. assisted: kneeling on a platform that pushes upwards. */
function dips({ assisted = false } = {}) {
  const h = assisted ? 1.22 : 1.2, w = 0.5, top = h + 0.672, low = h + 0.3;
  const legs = assisted ? { el: 8, az: 0, rot: 0, knee: 92, ankle: 55 } : { el: 4, az: 0, rot: 4, knee: 16, ankle: 28 };
  const pose = (y, z, lean, arms) => ({ pelvis: { p: hipFor(y, z, lean), r: [lean, 0, 0] }, neck: [-lean * 0.4, 0, 0], legs: { ...legs, el: legs.el + lean }, arms: { grip: [w / 2, h, 0], thumb: [0, 0, 1], ...arms } });
  let pad, stack;
  const knee = (p) => probe.solve(p).b.shinL.p;
  const poses = { a: pose(top, 0.01, 4, { pole: [0.3, 0, -1], shrug: -8 }), b: pose(low, 0.06, 12, { pole: [0.22, 0, -1], shrug: 2 }) };
  return {
    view: { yaw: 62, pitch: assisted ? 8 : 6, pad: 0.17, alt: 120 }, poses,
    drive: assisted ? (p) => { const y = knee(p).y; pad.set(y - 0.058); stack.lift(Math.max(0, knee(poses.a).y - y)); } : undefined,
    seq: downUp('Absenken, Ellbogen nach hinten', 'Hochdrücken, Oberkörper bleibt aufrecht', { d: 1.8, hold: 0.25 }),
    gear(k) {
      if (!assisted) { k.dipBars({ h, w }); return; }
      const z = 0.72;
      stack = k.stack({ at: [0, 0, z + 0.12], yaw: 180, h: 1.9 });
      for (const s of [-1, 1]) {
        k.beam([s * 0.32, 0, z - 0.1], [s * 0.32, 1.9, z - 0.1], 0.06); k.beam([s * 0.32, 0.03, z + 0.1], [s * 0.32, 0.03, -0.45], 0.06);
        k.beams([[s * 0.32, h, z - 0.1], [s * w / 2, h, 0.2]], 0.045); k.rod([s * w / 2, h, 0.2], [s * w / 2, h, -0.14], 0.018, 'rubber');
        k.rod([s * 0.13, 0.06, z - 0.1], [s * 0.13, 1.3, z - 0.1], 0.014);
        k.box(0.12, 0.03, 0.2, [s * 0.37, 0.28, -0.2], { m: 'dark' }); k.beam([s * 0.32, 0.03, -0.2], [s * 0.32, 0.27, -0.2], 0.045);
      }
      k.beam([-0.32, 1.9, z - 0.1], [0.32, 1.9, z - 0.1], 0.06); k.beam([-0.32, 0.03, z - 0.1], [0.32, 0.03, z - 0.1], 0.06);
      pad = k.slide([0, 0, 0], [0, 1, 0]);
      k.pad(0.4, 0.07, 0.42, [0, -0.035, -0.08], { parent: pad.group }); k.beam([0, -0.09, -0.2], [0, -0.09, z - 0.1], 0.05, 'dark', pad.group); k.box(0.34, 0.09, 0.05, [0, -0.09, z - 0.1], { m: 'dark', parent: pad.group });
    },
  };
}

/** Dips with the hands on a bench behind the hips, heels on the floor. */
function benchDips() {
  const y = 0.45, hand = { palm: [0.22, y + 0.004, -0.02], fingers: [0, -0.3, 1], thumb: [-1, 0, 0] };
  const pose = (S, z, lean, arms) => ({ pelvis: { p: hipFor(S, z, lean), r: [lean, 0, 0] }, neck: [-lean * 0.5, 0, 0], legs: { foot: [0.11, 0.035, 0.838], yaw: 8, pitch: -32, pole: [0.1, 1, 0.2] }, arms: { ...hand, ...arms }, hands: 'open' });
  return {
    view: { yaw: 58, pitch: 10, pad: 0.17, alt: 105 },
    poses: { a: pose(y + 0.575, 0.03, -2, { pole: [0.3, 0, -1], shrug: -4 }), b: pose(y + 0.31, 0.09, 2, { pole: [0.2, 0, -1], shrug: 6 }) },
    seq: downUp('Dicht an der Bank absenken', 'Hochdrücken und Arme strecken', { d: 1.7, hold: 0.25 }),
    gear(k) { const g = k.bench({ y, w: 0.3 }); g.rotation.y = Math.PI / 2; g.position.set(0.24, 0, -0.14); },
  };
}

/** Push-up with the hands close together under the breastbone, thumbs and index fingers form a diamond. */
function diamondPushup() {
  const at = (h) => { const p = plank(h), k = 1.338; p.pelvis.p[1] += 0.01; p.pelvis.p[2] += Math.sqrt(k * k - (h - 0.125) ** 2) - Math.sqrt(k * k - 0.5 ** 2); return p; }; // toes stay in place
  const hand = { palm: [0.075, 0.012, -0.07], fingers: [-0.45, 0, 1], thumb: [-1, 0, -0.45] };
  return {
    view: { yaw: 52, pitch: 13, pad: 0.15, alt: 100 },
    poses: { a: mix(at(0.54), { arms: { ...hand, pole: [0.8, 0, -1] }, hands: 'open' }), b: mix(at(0.215), { arms: { ...hand, pole: [0.75, 0.1, -1] }, hands: 'open' }) },
    seq: downUp('Brust zu den Händen senken', 'Hochdrücken, Körper bleibt gerade', { d: 1.6, hold: 0.25 }),
    gear(k) { k.floorMat({ at: [0, 0, -0.55], d: 1.9 }); },
  };
}

export const MOVES = { pushdown, overheadCable, crossCable, overheadFree, skullcrusher, tatePress, kickback, jmPress, benchPress: PRESS.benchPress, machineExtension, machineDip, dips, benchDips, diamondPushup };

/** Exercise id -> [family, options] */
export const ANIM = {
  'trizepsdruecken-stange': ['pushdown'],
  'trizepsdruecken-seil': ['pushdown', { kind: 'rope' }],
  'trizepsdruecken-v': ['pushdown', { kind: 'v' }],
  'trizepsdruecken-untergriff': ['pushdown', { under: true }],
  'trizepsdruecken-einarmig': ['pushdown', { single: true }],
  'trizeps-ueberkopf-seil': ['overheadCable'],
  'trizeps-ueberkopf-kabel-einarmig': ['overheadCable', { single: true }],
  'trizeps-kabel-ueberkreuz': ['crossCable'],
  'trizeps-ueberkopf-kh': ['overheadFree'],
  'trizeps-ueberkopf-kh-einarmig': ['overheadFree', { gear: 'single' }],
  'trizeps-ueberkopf-sz': ['overheadFree', { gear: 'ez' }],
  'french-press-sz': ['skullcrusher'],
  'french-press-kh': ['skullcrusher', { gear: 'db' }],
  'tate-press': ['tatePress'],
  'jm-press': ['jmPress'],
  'bankdruecken-eng-lh': ['benchPress', { grip: 0.2 }],
  'bankdruecken-eng-smith': ['benchPress', { gear: 'smith', grip: 0.2 }],
  'kickback-kh': ['kickback'],
  'kickback-kabel': ['kickback', { cable: true }],
  'trizeps-maschine': ['machineExtension'],
  'dip-maschine': ['machineDip'],
  'dips-trizeps': ['dips'],
  'dips-trizeps-unterstuetzt': ['dips', { assisted: true }],
  'bank-dips': ['benchDips'],
  'liegestuetz-eng': ['diamondPushup'],
};
