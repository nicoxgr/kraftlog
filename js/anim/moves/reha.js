// Rehab, mobility and stretches.

import { BufferGeometry, BufferAttribute, Vector3, Quaternion, MathUtils } from '../../../vendor/three.module.min.js';
import { Rig, DIM } from '../rig.js';
import { stand, supine, prone, onBench, mix, mirror, upDown, downUp, alternate, sin, cos } from './lib.js';

// ---------- helpers for the whole section ----------

const MAT = 0.018; // top of the floor mat
const probe = new Rig(); // scratch rig, used by drive() to find out where a pose puts a point

/** Value between lo and hi where f changes its sign. */
const root = (f, lo, hi, n = 26) => { const up = f(hi) > 0; for (let i = 0; i < n; i++) { const m = (lo + hi) / 2; if ((f(m) > 0) === up) hi = m; else lo = m; } return (lo + hi) / 2; };

const vec = (a) => (a.isVector3 ? a.clone() : new Vector3(...a)), DOWN = new Vector3(0, -1, 0);
/** Leg angles that make thigh and shin point along the given world directions. front: where the kneecap looks, needed for a straight knee. */
const legAlong = (rig, side, thigh, shin, front, foot = {}) => {
  const s = side === 'L' ? 1 : -1, inv = rig.b.pelvis.q.clone().invert(), local = (a) => vec(a).normalize().applyQuaternion(inv);
  const u = local(thigh), f = local(shin), h = new Vector3(u.x, 0, u.z).normalize(), el = DOWN.angleTo(u);
  const z = front ? local(front) : f.clone().negate(); z.addScaledVector(u, -z.dot(u));
  z.applyQuaternion(new Quaternion().setFromAxisAngle(new Vector3().crossVectors(DOWN, h).normalize(), -el));
  const deg = MathUtils.radToDeg;
  return { el: deg(el), az: deg(Math.atan2(s * u.x, u.z)), rot: deg(s * Math.atan2(z.x, z.z)), knee: deg(u.angleTo(f)), ...foot };
};

/** The same for the arm: upper arm and forearm along world directions, the thumb side of the hand as close as possible to `thumb`. Bend the elbow a little, its crease sets the rotation. */
const armAlong = (rig, side, upper, fore, thumb) => {
  const s = side === 'L' ? 1 : -1, inv = rig.b.chest.q.clone().invert(), local = (a) => vec(a).normalize().applyQuaternion(inv), deg = MathUtils.radToDeg;
  const u = local(upper), f = local(fore), h = new Vector3(u.x, 0, u.z).normalize(), el = DOWN.angleTo(u), elbow = u.angleTo(f);
  const q = new Quaternion().setFromAxisAngle(new Vector3().crossVectors(DOWN, h).normalize(), el);
  const z = f.addScaledVector(u, -f.dot(u)).normalize().applyQuaternion(q.clone().invert()), rot = Math.atan2(z.x, z.z);
  q.multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), rot)).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -elbow));
  const t = local(thumb).applyQuaternion(q.invert());
  return { el: deg(el), az: deg(Math.atan2(s * u.x, u.z)), rot: s * deg(rot), elbow: deg(elbow), pro: -s * deg(Math.atan2(t.x, t.z)) };
};
/** Neck joint and head joint bent independently (the rig shares out one value evenly). Set it in drive(), it is not plain data. */
const neckAndHead = (neck, head) => { let i = 0; return { map: (f) => [neck, head][i++ % 2].map((a) => f(2 * a)) }; };

/** Hand resting on the hip bone, elbow out to the side. */
const ON_HIP = { space: 'pelvis', palm: [0.155, 0.075, 0.03], fingers: [0, -0.55, 0.85], thumb: [0, 0.85, 0.55], pole: [1, 0.1, -0.5] };

/** Elastic loop around both thighs, `up` above the knees. Every half of it lies square on its own thigh. */
const loopBand = (k, { up = 0.095, r = 0.066, w = 0.05, thick = 0.006, n = 12 } = {}) => {
  const rings = 2 * (n + 1), pos = new BufferAttribute(new Float32Array(rings * 8 * 3), 3), index = [];
  for (let i = 0; i < rings; i++) for (let s = 0; s < 4; s++) { const a = i * 8 + s * 2, b = ((i + 1) % rings) * 8 + s * 2; index.push(a, b, b + 1, a, b + 1, a + 1); }
  const g = new BufferGeometry(); g.setAttribute('position', pos); g.setIndex(index);
  const o = k.mesh(g, 'band'); o.frustumCulled = false;
  k.onAfter((rig) => {
    const at = { L: rig.at('thighTL', [0, up - DIM.thigh, 0]), R: rig.at('thighTR', [0, up - DIM.thigh, 0]) };
    let v = 0;
    for (const [side, other] of ['LR', 'RL']) {
      const t = rig.dir('thighT' + side, [0, -1, 0]), out = at[side].clone().sub(at[other]); out.addScaledVector(t, -out.dot(t)).normalize();
      const across = new Vector3().crossVectors(t, out);
      for (let i = 0; i <= n; i++) {
        const a = -90 + 180 * i / n, m = out.clone().multiplyScalar(cos(a)).addScaledVector(across, sin(a));
        const c = (d, l) => at[side].clone().addScaledVector(m, d).addScaledVector(t, l * w / 2);
        const [om, op, im, ip] = [c(r + thick, -1), c(r + thick, 1), c(r, -1), c(r, 1)];
        for (const q of [om, op, ip, im, op, ip, im, om]) pos.setXYZ(v++, q.x, q.y, q.z); // outside, inside, both edges
      }
    }
    pos.needsUpdate = true; g.computeVertexNormals();
  });
  return o;
};

/** Flat elastic band along a moving line. line(rig, pose) returns n points as [position, direction the outside faces, width factor]. */
const ribbon = (k, line, n, { w = 0.042, thick = 0.004, m = 'band' } = {}) => {
  const pos = new BufferAttribute(new Float32Array(n * 8 * 3), 3), index = [];
  for (let i = 0; i < n - 1; i++) for (let s = 0; s < 4; s++) { const a = i * 8 + s * 2, b = a + 8; index.push(a, b, b + 1, a, b + 1, a + 1); }
  const g = new BufferGeometry(); g.setAttribute('position', pos); g.setIndex(index);
  const o = k.mesh(g, m); o.frustumCulled = false;
  k.onAfter((rig, pose) => {
    const pts = line(rig, pose); let v = 0;
    pts.forEach(([p, out, f = 1], i) => {
      const t = pts[Math.min(n - 1, i + 1)][0].clone().sub(pts[Math.max(0, i - 1)][0]).normalize(), up = new Vector3().crossVectors(out, t).normalize(), z = new Vector3().crossVectors(t, up);
      const c = (d, l) => p.clone().addScaledVector(z, d).addScaledVector(up, l * f * w / 2);
      const [om, op, im, ip] = [c(thick, 1), c(thick, -1), c(0, 1), c(0, -1)];
      for (const q of [om, op, op, ip, ip, im, im, om]) pos.setXYZ(v++, q.x, q.y, q.z);
    });
    pos.needsUpdate = true; g.computeVertexNormals();
  });
  return o;
};

/** Resistance band held in both fists. It runs straight from hand to hand and lies against the front of the chest where the trunk is in the way. */
const handBand = (k, { w = 0.042 } = {}) => {
  const n = 34, chest = []; let rest = null;
  for (let a = 180; a >= 0; a -= 7.5) chest.push([0.165 * cos(a), 0.137 * sin(a) ** 0.72]); // outline of the chest seen from above
  return ribbon(k, (rig) => {
    const inv = rig.b.chest.q.clone().invert(), local = (v) => v.sub(rig.b.chest.p).applyQuaternion(inv), end = (s, d) => local(rig.grip(s).addScaledVector(rig.thumb(s), d));
    const R = end('R', 0.05), L = end('L', 0.05), hull = []; // upper hull from the right to the left hand, x to the side, z to the front
    for (const q of [[R.x, R.z], ...chest.filter(([x]) => x > R.x && x < L.x), [L.x, L.z]]) {
      while (hull.length > 1) { const [a, b] = hull.slice(-2); if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) < 0) break; hull.pop(); }
      hull.push(q);
    }
    const len = [0]; hull.slice(1).forEach((q, i) => len.push(len[i] + Math.hypot(q[0] - hull[i][0], q[1] - hull[i][1])));
    const total = len.at(-1); rest ??= total;
    const f = Math.max(0.5, Math.min(1, Math.sqrt(rest / total))), out = [];
    const world = (x, y, z) => new Vector3(x, y, z).applyQuaternion(rig.b.chest.q).add(rig.b.chest.p), front = rig.dir('chest', [0, 0, 1]);
    for (let i = 0; i < n - 2; i++) {
      const u = i / (n - 3) * total, j = Math.max(1, len.findIndex((l) => l >= u - 1e-9)), t = (u - len[j - 1]) / (len[j] - len[j - 1] || 1), a = hull[j - 1], b = hull[j];
      const x = a[0] + (b[0] - a[0]) * t; out.push([world(x, R.y + (L.y - R.y) * u / total, a[1] + (b[1] - a[1]) * t), front, f]);
    }
    const palm = (s) => [rig.grip(s).addScaledVector(rig.thumb(s), -0.045), front, f];
    return [palm('R'), ...out, palm('L')];
  }, n, { w });
};

/** Folded towel between the upper arm and the ribs. */
const towel = (k, side = 'L') => {
  const g = k.groupAt(), s = side === 'L' ? 1 : -1;
  for (const i of [-1, 0, 1]) k.pad(0.15, 0.017, 0.12, [0, i * 0.0175, 0], { m: 'mat', parent: g, r: 0.015 });
  k.onAfter((rig) => { g.position.copy(rig.at('uarm' + side, [-s * 0.068, -0.235, 0])); g.quaternion.copy(rig.b.chest.q).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2 + s * 0.09)); });
};

// ---------- on all fours ----------

const KNEE = MAT + 0.055; // height of the knee joint when kneeling
/** Hands under the shoulders (world z = 0), the knees under the hips. */
const FOURS = { hand: [0.19, MAT, 0.075], knee: -0.474, wrist: MAT + 0.02 };
const flatHand = { palm: FOURS.hand, fingers: [0, 0, 1], thumb: [-1, 0, 0], pole: [0.35, 0, -1] };

/** Trunk of a figure on all fours with vertical arms. `spine` and `chest` give the shape of the back,
 *  the tilt of the pelvis follows from the length of the arms, hands and knees stay where they are. */
const onAllFours = (p) => {
  p.legs = { el: 80, az: 0, rot: 0, knee: 90, ankle: 72 };
  p.arms = { ...flatHand, protract: p.protract || 0 }; p.hands = 'open';
  let z = FOURS.knee, y = KNEE + DIM.thigh;
  const at = (pitch) => { p.pelvis = { p: [0, y, z], r: [pitch, 0, 0] }; return probe.solve(p).b.uarmL.p; };
  for (let i = 0; i < 4; i++) {
    const s = at(root((q) => at(q).y - FOURS.wrist - 0.561, 20, 130));
    z = Math.min(FOURS.knee + 0.1, Math.max(FOURS.knee - 0.1, z - s.z - 0.012)); y = KNEE + Math.sqrt(DIM.thigh ** 2 - (z - FOURS.knee) ** 2);
  }
  const lean = Math.atan2(z - FOURS.knee, y - KNEE) * 180 / Math.PI; // of the thighs, hips in front of the knees = positive
  p.legs = { el: p.pelvis.r[0] - lean, az: 0, rot: 0, knee: 90 - lean, ankle: 72 };
};

/** Bird dog. arm and leg run from 0 (on the floor) to 1 (horizontal), the shin stays level all the way. */
function birdDog() {
  const pose = (l, r) => ({ spine: [0, 0, 0], chest: [0, 0, 0], neck: [-4, 0, 0], l, r });
  return {
    view: { yaw: 72, pitch: 9, pad: 0.12, alt: 20 },
    poses: { a: pose(0, 0), b: pose(1, 0), c: pose(0, 1) },
    drive(p) {
      onAllFours(p);
      const tilt = p.pelvis.r[0], base = p.legs;
      // hand on an arc about the shoulder. The shoulder blade lifts the joint on the way up, so the arm is solved again from where it ends up
      const reach = (u) => {
        const a = 90 * u, len = 0.563 * (1 - 0.1 * sin(180 * u)); let arm = p.arms;
        for (let i = 0; i < 4; i++) {
          const s = probe.solve({ ...p, armL: arm }).b.uarmL.p;
          arm = { palm: [FOURS.hand[0] - 0.02 * u, s.y - len * cos(a) - 0.02 * (1 - u), s.z + 0.012 * (1 - u) + 0.075 + len * sin(a)], fingers: [0, 0, 1], thumb: [u - 1.0001, u, 0], pole: [0.35 + 0.4 * u, -u, u - 1] };
        }
        return arm;
      };
      const leg = (u) => (u ? { el: tilt - 91 * u, az: 0, rot: 0, knee: 90 - 90 * u, ankle: 72 - 60 * u } : base);
      const armL = p.l ? reach(p.l) : p.arms, armR = p.r ? reach(p.r) : p.arms;
      Object.assign(p, { armL, armR });
      p.legL = leg(p.r); p.legR = leg(p.l);
    },
    seq: alternate('Arm und Gegenbein strecken', 'Leise wieder absetzen', { u: 1.5, d: 1.5, hold: 1, rest: 0.4 }),
    gear(k) { k.floorMat({ at: [0, 0, -0.35], d: 1.75 }); },
  };
}

/** Cat-cow: the whole spine moves, hands, knees and arms stay. */
function catCow() {
  return {
    view: { yaw: 78, pitch: 8, pad: 0.16, alt: 30 },
    poses: {
      a: { spine: [-20, 0, 0], chest: [-16, 0, 0], neck: [-30, 0, 0], protract: -12 },
      b: { spine: [30, 0, 0], chest: [26, 0, 0], neck: [38, 0, 0], protract: 14 },
    },
    drive(p) { onAllFours(p); },
    seq: [['b', 2.2, 'Rücken rund zur Decke schieben'], ['b', 0.5, 'Becken und Kinn einrollen'], ['a', 2.4, 'Bauch langsam sinken lassen'], ['a', 0.5, 'Brustbein nach vorn schieben']],
    gear(k) { k.floorMat({ at: [0, 0, -0.36], w: 0.66, d: 1.4 }); },
  };
}

/** Scapular push-up: high plank with straight arms, only the chest sinks between the shoulder blades and is pushed away again. The body turns about the ankles. */
function scapPushUp() {
  const tip = 74, sole = MAT + 0.014 /* the bent shoe is thicker at the ball */, P = [sole + 0.085 * cos(tip) + 0.125 * sin(tip), 0.085 * sin(tip) - 0.125 * cos(tip)], leg = (DIM.thigh + DIM.shin) * 0.999, wrist = MAT + 0.02;
  const body = (p, ang) => { p.pelvis = { p: [0, P[0] + leg * sin(ang), P[1] + leg * cos(ang)], r: [90 - ang, 0, 0] }; return probe.solve(p).b.uarmL.p; };
  const base = { spine: [0, 0, 0], chest: [0, 0, 0], neck: [-6, 0, 0], hands: 'open', legs: { foot: [0.085, sole, -0.125], yaw: 0, tip, pole: [0, -1, 0.1] } };
  const top = { ...base, arms: { el: 80, az: 0 } }, z = body(top, root((a) => body(top, a).y - wrist - 0.558, 5, 40)).z + 0.075;
  const pose = (protract, chest, neck) => mix(base, { arms: { palm: [0.195, MAT, z], thumb: [-1, 0, -0.1], fingers: [-0.1, 0, 1], pole: [0.7, 0, -1], protract }, chest: [chest, 0, 0], neck: [neck, 0, 0] });
  return {
    view: { yaw: 66, pitch: 9, pad: 0.09, alt: 15, include: [[0.35, 0, 1.67], [-0.35, 0, 1.67], [0.35, 0, -0.23]] },
    poses: { a: pose(20, 7, -8), b: pose(-20, -5, -3) },
    drive(p) { body(p, root((a) => body(p, a).distanceTo(probe.b.handL.p) - 0.5585, 5, 40)); },
    seq: downUp('Brustkorb zwischen die Schultern senken', 'Boden kräftig wegdrücken', { d: 1.5, u: 1.2, hold: 0.4, top: 0.9, holdLabel: 'Arme bleiben gestreckt' }).map((q, i) => (i === 3 ? [q[0], q[1], 'Schulterblätter weit auseinander'] : q)),
    gear(k) { k.floorMat({ at: [0, 0, 0.72], d: 1.9 }); },
  };
}

// ---------- on the back ----------

/** Dead bug: arm and opposite leg are lowered until just above the floor. */
function deadBug() {
  const armUp = { el: 90, az: 0, rot: 0, elbow: 4, pro: 0 }, legUp = { el: 90, az: 0, rot: 0, knee: 90, ankle: 8 };
  const base = supine(MAT, { neck: [6, 0, 0], hands: 'open', legs: null, armL: armUp, armR: armUp, legL: legUp, legR: legUp });
  const b = mix(base, { armL: { el: 176, elbow: 3 }, legR: { el: 1, knee: 3, ankle: 14 } });
  return {
    view: { yaw: 64, pitch: 13, pad: 0.1, alt: 20 },
    poses: { a: base, b, c: mirror(b) },
    seq: alternate('Arm und Gegenbein senken', 'Zurück, Rücken bleibt am Boden', { u: 2, d: 1.8, hold: 0.4, rest: 0.4 }),
    gear(k) { k.floorMat({ at: [0, 0, 0], d: 2 }); },
  };
}

/** McGill curl-up: head and shoulders rise as one piece, the lumbar spine rests on the hands. */
function curlUp() {
  const base = supine(MAT, {
    neck: [4, 0, 0], hands: 'open', legs: null,
    legL: { el: 0, az: 0, rot: 14, knee: 0, ankle: 22 }, legR: { foot: [0.13, MAT, 0.44], yaw: 4 },
    arms: { palm: [0.035, MAT + 0.004, -0.13], fingers: [-1, 0, 0.1], thumb: [0.1, 0, -1], pole: [1, 0.35, 0.1] },
  });
  const up = (o) => mix(base, { chest: [11, 0, 0], neck: [6, 0, 0], ...o });
  return {
    view: { yaw: 62, pitch: 13, pad: 0.06, alt: 25, include: [[0.35, 0, -0.95], [0.35, 0, 0.93]] },
    poses: { a: base, b: up(), c: up({ chest: [12, 0, 0] }) },
    seq: [['b', 1.1, 'Kopf und Schultern minimal anheben'], ['c', 1.4, 'Spannung halten, ruhig atmen'], ['b', 1.4, 'Spannung halten, ruhig atmen'], ['c', 1.4, 'Unterer Rücken bewegt sich nicht'], ['a', 1.2, 'Langsam ablegen'], ['a', 0.6, 'Kurz lösen, neu anspannen']],
    gear(k) { k.floorMat({ at: [0, 0, -0.01], d: 1.88 }); },
  };
}

/** Glute bridge from the floor. The trunk turns about the shoulders, `lift` is its angle. single: left foot only, the right knee stays at the chest. */
function bridge({ single = false } = {}) {
  const S = [MAT + 0.112, -0.46], x = single ? 0.045 : 0.13;
  const seq = single
    ? upDown('Über die Ferse hochdrücken', 'Becken langsam ablassen', { u: 1.2, hold: 1, d: 2.4, rest: 0.4, holdLabel: 'Becken gerade halten' })
    : upDown('Über die Fersen hochdrücken', 'Langsam senken, kurz antippen', { u: 1.2, hold: 2, d: 1.9, rest: 0.3, holdLabel: 'Oben Gesäß fest anspannen' });
  return {
    view: { yaw: 74, pitch: 9, pad: 0.07, alt: 25, include: [[0.35, 0, -0.91], [0.35, 0, 0.61]] },
    poses: { a: { lift: 2.5 }, b: { lift: 25 } },
    drive(p) {
      const l = p.lift;
      Object.assign(p, {
        pelvis: { p: [0, S[0] + 0.483 * sin(l), S[1] + 0.483 * cos(l)], r: [-90 - l, 0, 0] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [l * 1.2 + 4, 0, 0], hands: 'open',
        arms: { palm: [0.27, MAT, 0.14], fingers: [0.05, 0, 1], thumb: [-1, 0, 0.05], pole: [1, -0.2, 0] },
        legL: { foot: [x, MAT, S[1] + 0.83], yaw: single ? 2 : 6 },
      });
      p.legR = single ? { el: 128, az: 4, rot: 0, knee: 122, ankle: 10 } : p.legL;
    },
    seq,
    gear(k) { k.floorMat({ at: [0, 0, -0.15], d: 1.52 }); },
  };
}

// ---------- face down ----------

/** Superman: arms, chest and straight legs leave the floor together. */
function superman() {
  const pose = (s, c, n, leg, arm) => prone(MAT, { pelvis: { p: [0, MAT + (leg < 0 ? 0.106 : 0.116), 0], r: [88, 0, 0] }, spine: [s, 0, 0], chest: [c, 0, 0], neck: [n, 0, 0], hands: 'open', legs: { el: leg, az: 0, rot: 0, knee: 0, ankle: 62 }, arms: { el: arm, az: 25, rot: 0, elbow: 6, pro: 60 } });
  return {
    view: { yaw: 72, pitch: 9, pad: 0.07, alt: 25, include: [[0.35, 0, 1.31], [0.35, 0, -1.05]] },
    poses: { a: pose(0, 0, 2, 2, 171), b: pose(-5, -9, 5, -11, 173), c: pose(-5.5, -9.6, 5, -11.6, 173) },
    seq: [['b', 1.2, 'Arme, Brust und Beine anheben'], ['c', 1.2, 'Halten, Blick zum Boden'], ['b', 1.2, 'Halten, Blick zum Boden'], ['a', 1.5, 'Langsam wieder ablegen'], ['a', 0.5, 'Kurz ablegen']],
    gear(k) { k.floorMat({ at: [0, 0, 0.13], d: 2.32 }); },
  };
}

/** McKenzie press-up: only the arms work, hips and thighs stay on the floor. */
function pressUp() {
  const pose = (pitch, s, c, n) => prone(MAT, {
    pelvis: { p: [0, MAT + 0.114 - (88 - pitch) * 0.001, 0], r: [pitch, 0, 0] }, spine: [s, 0, 0], chest: [c, 0, 0], neck: [n, 0, 0], hands: 'open',
    legs: { el: pitch - 86.5 - (88 - pitch) * 0.055, az: 0, rot: 0, knee: 0, ankle: 62 },
    arms: { palm: [0.25, MAT, 0.59], fingers: [0, 0, 1], thumb: [-1, 0, 0], pole: [0.3, pitch > 80 ? 1.1 : 0.6, -1], shrug: (88 - pitch) * 0.45 },
  });
  return {
    view: { yaw: 74, pitch: 9, pad: 0.07, alt: 25, include: [[0.35, 0, 0.94], [0.35, 0, -1.04]] },
    poses: { a: pose(88, 0, 0, -4), b: pose(72, -29, -31, -8) },
    seq: upDown('Oberkörper mit den Armen hochdrücken', 'Langsam wieder ablegen', { u: 1.8, hold: 1.5, d: 1.8, rest: 0.6, holdLabel: 'Becken bleibt liegen, ausatmen' }).map((q, i) => (i === 3 ? [q[0], q[1], 'Rücken ganz locker lassen'] : q)),
    gear(k) { k.floorMat({ at: [0, 0, -0.05], d: 1.95 }); },
  };
}

/** Prone Y, T and W. phi: angle of upper arm and forearm away from "overhead", lift: their angle above the horizontal. Thumbs point to the ceiling all the time. */
function ytw() {
  const pose = (phi, lift, up) => prone(MAT, { pelvis: { p: [0, MAT + 0.114, 0], r: [89, 0, 0] }, spine: [-2, 0, 0], chest: [-5, 0, 0], neck: [6, 0, 0], hands: 'open', legs: { el: 2, az: 90, rot: 0, knee: 0, ankle: 62 }, phi, lift, up });
  const Y = [36, 30], T = [93, 87], W = [138, 24], down = { Y: [-11, -10.5], T: [-11, -10.5], W: [-14, -2] }, high = { Y: [9, 11], T: [9, 11], W: [6, 14] };
  return {
    view: { yaw: 164, pitch: 42, pad: 0.06, alt: 70, include: [[0.35, 0, -1.07], [-0.35, 0, -1.07]] },
    poses: { a: pose(Y, down.Y, 0), y: pose(Y, high.Y, 1), t0: pose(T, down.T, 0), t: pose(T, high.T, 1), w0: pose(W, down.W, 0), w: pose(W, high.W, 1) },
    drive(p) {
      const dir = (s, i) => [s * sin(p.phi[i]) * cos(p.lift[i]), sin(p.lift[i]), cos(p.phi[i]) * cos(p.lift[i])];
      probe.solve(p);
      for (const [side, s] of [['L', 1], ['R', -1]]) p['arm' + side] = { ...armAlong(probe, side, dir(s, 0), dir(s, 1), [0, 1, 0]), protract: -10 * p.up, shrug: -6 * p.up };
      delete p.arms;
    },
    seq: [['y', 1, 'Y: Arme anheben, Daumen hoch'], ['y', 0.8, 'Y: Oben kurz halten'], ['a', 0.9, 'Langsam ablegen'], ['t0', 0.8, 'Arme zur Seite führen'], ['t', 1, 'T: Arme seitlich anheben'], ['t', 0.8, 'T: Schulterblätter zusammen'], ['t0', 0.9, 'Langsam ablegen'],
      ['w0', 0.8, 'Ellbogen zur Taille beugen'], ['w', 1, 'W: Ellbogen und Hände anheben'], ['w', 0.8, 'W: Schulterblätter tief ziehen'], ['w0', 0.9, 'Langsam ablegen'], ['a', 1, 'Arme wieder zum Y strecken']],
    gear(k) { k.floorMat({ at: [0, 0, -0.1], d: 1.95 }); },
  };
}

// ---------- side lying ----------

/** Lying on the right side facing +Z, the head rests on the folded lower arm. The lower shoulder is pulled forward a little, the trunk lies almost level. */
const onSide = (o = {}) => mix({
  pelvis: { p: [0, MAT + 0.17, 0], r: [0, 0, 87] }, spine: [0, 3, 0], chest: [0, 2, 0], neck: [0, -30, 0],
  handL: 'open', handR: 'open',
  armR: { palm: [0.87, MAT, 0.35], fingers: [0.1, 0, 1], thumb: [-1, 0, 0.1], pole: [1, 0.05, -0.4], protract: 35 },
}, o);

/** Side lying legs with bent knees, one on top of the other. The upper knee can open about the line from hip to heel. */
const bentLegs = (p, open = 0) => {
  const rig = probe.solve(p), H = rig.b.thighL.p.clone(), A = new Vector3(0.6, MAT + 0.13, -0.02); // upper ankle on top of the lower one
  const ax = A.clone().sub(H), d = ax.length(); ax.normalize();
  const c = (DIM.thigh ** 2 + d * d - DIM.shin ** 2) / (2 * d), r = Math.sqrt(DIM.thigh ** 2 - c * c);
  const fwd = new Vector3(0, 0, 1).addScaledVector(ax, -ax.z).normalize(), up = new Vector3().crossVectors(fwd, ax);
  const C = H.clone().addScaledVector(ax, c), rest = Math.asin((MAT + 0.165 - C.y) / r) * 180 / Math.PI, a = rest + open;
  const K = C.addScaledVector(fwd, r * cos(a)).addScaledVector(up, r * sin(a));
  p.legL = legAlong(rig, 'L', K.clone().sub(H), A.clone().sub(K), null, { ankle: 12 });
  const h = rig.b.thighR.p.clone(), k = new Vector3(h.x + 0.305, MAT + 0.06, h.z + 0.305);
  p.legR = legAlong(rig, 'R', k.clone().sub(h), new Vector3(0.6, MAT + 0.052, -0.02).sub(k), null, { ankle: 12 });
};

/** External rotation lying on the side: the forearm opens like a door, the elbow stays on the towel. Turns back just above the horizontal. */
function sideRotation() {
  const pose = (rot) => onSide({ armL: { el: 9, az: 88, rot, elbow: 90, pro: 0, protract: -6 }, handL: 'fist' });
  return {
    view: { yaw: 16, pitch: 17, pad: 0.13, alt: 70 },
    poses: { a: pose(-53), b: pose(17) },
    drive(p) { bentLegs(p); },
    seq: upDown('Unterarm wie eine Tür öffnen', 'In drei Sekunden absenken', { u: 1.3, hold: 0.5, d: 3, rest: 0.4, holdLabel: 'Knapp über der Waagerechten stoppen' }),
    gear(k) { k.floorMat({ at: [-0.06, 0, 0.12], w: 1.77, d: 0.85 }); k.dumbbells({ sides: 'L', r: 0.045, w: 0.05, handle: 0.115 }); towel(k); },
  };
}

/** Clamshell: the upper knee turns about the line from hip to heel, so the feet stay together and the pelvis does not move. */
function clamshell() {
  return {
    view: { yaw: 14, pitch: 17, pad: 0.14, alt: 60 },
    poses: { a: onSide({ armL: ON_HIP, open: 0 }), b: onSide({ armL: ON_HIP, open: 52 }) },
    drive(p) { bentLegs(p, p.open); },
    seq: upDown('Oberes Knie nach oben öffnen', 'Knie langsam schließen', { u: 1.2, hold: 1, d: 1.8, rest: 0.4, holdLabel: 'Becken senkrecht, Füße zusammen' }),
    gear(k) { k.floorMat({ at: [-0.06, 0, 0.12], w: 1.77, d: 0.85 }); loopBand(k); },
  };
}

/** Side lying leg raise. up = angle of the upper leg above the horizontal. The leg stays slightly behind the body and is turned in a little, so the heel leads. */
function sideRaise() {
  const armL = { palm: [-0.33, MAT, 0.3], fingers: [-1, 0, 0.35], thumb: [-0.35, 0, -1], pole: [0.3, 0.5, -0.3] };
  return {
    view: { yaw: 12, pitch: 14, pad: 0.13, alt: 60 },
    poses: { a: onSide({ armL, up: -5 }), b: onSide({ armL, up: 34 }) },
    drive(p) {
      const rig = probe.solve(p), back = 9, u = [cos(p.up) * cos(back), sin(p.up), -cos(p.up) * sin(back)];
      p.legL = legAlong(rig, 'L', u, u, [0, -0.22, 1], { ankle: 4 });
      const h = rig.b.thighR.p.clone(), k = new Vector3(h.x + 0.33, MAT + 0.06, h.z + 0.28);
      p.legR = legAlong(rig, 'R', k.clone().sub(h), new Vector3(0.66, MAT + 0.052, 0).sub(k), null, { ankle: 12 });
    },
    seq: upDown('Bein mit der Ferse voran heben', 'Langsam senken, nicht ablegen', { u: 1.2, hold: 0.8, d: 2.3, rest: 0.3, holdLabel: 'Becken bleibt senkrecht' }),
    gear(k) { k.floorMat({ at: [0, 0, 0.1], w: 1.87, d: 0.85 }); },
  };
}

/** Side plank on the left elbow and the knees. Elbow and knee stay on the floor, thigh and trunk angle lift the hips.
 *  thigh, hip: angle of thigh and pelvis above the horizontal, the bend of the spine follows from the length of the upper arm. */
function kneeSidePlank() {
  const E = new Vector3(0.44, MAT + 0.036, -0.012), K = new Vector3(-0.44, MAT + 0.052, 0);
  const pose = (thigh, hip, o) => ({ thigh, hip, neck: [0, 0, 0], ...o });
  return {
    view: { yaw: -26, pitch: 11, pad: 0.09, alt: -70, include: [[0.66, 0, 0.45], [-0.58, 0, 0.45], [0.66, 0, -0.5]] },
    poses: { a: pose(2, 8, { neck: [0, 14, 0] }), b: pose(24.5, 24.5), c: pose(25.3, 25.3) },
    drive(p) {
      const t = p.thigh, P = p.hip;
      Object.assign(p, {
        pelvis: { p: [K.x + DIM.thigh * cos(t) - 0.098 * sin(P), K.y + DIM.thigh * sin(t) + 0.098 * cos(P), 0], r: [0, 0, P - 90] }, handL: 'open', handR: 'open', armR: ON_HIP,
        armL: { palm: [E.x, MAT, E.z + DIM.fore + 0.075], fingers: [0, 0, 1], thumb: [-1, 0, 0], pole: [0, -1, 0] },
      });
      const bend = (b) => { p.spine = [0, -b * 0.5, 0]; p.chest = [0, -b * 0.5, 0]; return probe.solve(p).b.uarmL.p; };
      bend(root((b) => bend(b).distanceTo(E) - DIM.upper, -15, 70));
      const S = probe.b.uarmL.p; p.armL.pole = E.clone().sub(S).toArray();
      const down = (a, y) => [-cos(a), -sin(a), y || 0];
      p.legL = legAlong(probe, 'L', down(t), [0, 0.035, -1], null, { ankle: 74 });
      p.legR = legAlong(probe, 'R', down(t + 11), [0, -0.05, -1], null, { ankle: 74 });
    },
    seq: [['b', 1.4, 'Hüfte vom Boden heben'], ['c', 1.6, 'Gerade Linie halten'], ['b', 1.6, 'Ruhig weiteratmen'], ['c', 1.6, 'Gerade Linie halten'], ['a', 1.4, 'Langsam ablegen'], ['a', 0.5, 'Ellbogen unter der Schulter']],
    gear(k) { k.floorMat({ at: [0.04, 0, -0.03], w: 1.24, d: 0.96 }); },
  };
}

// ---------- standing ----------

/** Side steps in a quarter squat with a loop band. l and r count the steps each foot has made to the left, hips and head stay level. */
function monsterWalk() {
  const step = 0.32, w = 0.14, off = -step; // two steps to the left and two back, centred on the origin
  const out = 'Kontrolliert zur Seite steigen', in_ = 'Langsam nachsetzen';
  return {
    view: { yaw: 16, pitch: 7, pad: 0.12, alt: 90 },
    poses: Object.fromEntries([[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [2, 1], [1, 1], [1, 0]].map(([l, r], i) => ['p' + i, { l, r }])),
    drive(p) {
      const air = (n) => Math.abs(sin(180 * n)), foot = (n, s) => ({ foot: [s * (off + step * n) + w, 0.05 * air(n), 0.02], yaw: 5, pole: [0.4, 0.15, 1] });
      Object.assign(p, stand(w, {
        pelvis: { p: [off + step * (p.l + p.r) / 2 + 0.035 * (air(p.r) - air(p.l)), 0.81, -0.13], r: [25, 0, 0] }, chest: [-4, 0, 0], neck: [-14, 0, 0], legs: null,
        arms: { space: 'chest', grip: [0.06, 0.1, 0.27], thumb: [-0.1, 1, 0.25], pole: [0.7, -1, -0.2] },
      }));
      p.legL = foot(p.l, 1); p.legR = foot(p.r, -1);
    },
    seq: [['p1', 0.9, out], ['p2', 1.1, in_], ['p3', 0.9, out], ['p4', 1.1, in_], ['p5', 0.9, 'Zurück, Band bleibt gespannt'], ['p6', 1.1, in_], ['p7', 0.9, 'Kopf bleibt auf einer Höhe'], ['p0', 1.1, in_]],
    gear(k) { loopBand(k); },
  };
}

/** Step-down from a low step. The left leg works, the right one hangs straight in front of the edge until its heel taps the floor. */
function stepDown({ h = 0.16 } = {}) {
  const edge = 0.165, free = 0.25;
  return {
    view: { yaw: 58, pitch: 8, pad: 0.13, alt: 5 },
    poses: { a: { low: 0 }, b: { low: 1 } },
    drive(p) {
      const u = p.low, lean = 3 + 27 * u, z = -0.01 - 0.055 * u;
      const toe = -18, dz = free - z, drop = Math.sqrt(0.848 ** 2 - dz * dz) + DIM.ankle * cos(toe), low = drop + 0.019; // hip height at which the heel touches the floor
      const y = (h + 0.93) * (1 - u) + low * u;
      Object.assign(p, {
        pelvis: { p: [0.025, y, z], r: [lean, 0, 0] }, spine: [0, 0, 0], chest: [-lean * 0.15, 0, 0], neck: [-lean * 0.45, 0, 0], hands: 'open',
        legL: { foot: [0.085, h, 0], yaw: 5 }, legR: { foot: [0.075, y - drop, free], pitch: toe, yaw: 3 },
        arms: { el: 14 + 78 * u, az: 12, rot: 0, elbow: 14, pro: 20 },
      });
    },
    seq: [['b', 3.2, 'Langsam absenken, Hüfte zurück'], ['b', 0.3, 'Ferse tippt nur an'], ['a', 1.3, 'Über den ganzen Fuß hochdrücken'], ['a', 0.4, 'Oben Becken gerade halten']],
    gear(k) { k.plyo({ w: 0.6, h, d: 0.42, at: [0, 0, edge - 0.21] }); },
  };
}

/** Single leg stance: weight over the left foot, right knee up to hip height, small corrections while holding. */
function balance() {
  const pose = (x, o) => stand(0.09, { pelvis: { p: [x, 0.93 + MAT, -0.008] }, arms: null, armL: ON_HIP, armR: ON_HIP, handL: 'open', handR: 'open', legs: null, legL: { foot: [0.09, MAT, 0], yaw: 5, roll: 0 }, legR: { foot: [0.09, MAT, 0], yaw: 5, pitch: 0, pole: [0.05, 0.2, 1] }, ...o });
  const up = { foot: [0.055, 0.42 + MAT, 0.375], yaw: 3, pitch: 14 };
  return {
    view: { yaw: 34, pitch: 7, pad: 0.12, alt: 90 },
    poses: { a: pose(0), s: pose(0.063), b: mix(pose(0.063), { legR: up }), c: mix(pose(0.071), { pelvis: { r: [2, 0, 0.8] }, legL: { roll: 1.5 }, legR: { ...up, foot: [0.05, 0.425 + MAT, 0.375] } }) },
    seq: [['s', 0.7, 'Gewicht auf das Standbein'], ['b', 1.3, 'Knie bis Hüfthöhe heben'], ['c', 1.3, 'Drei Punkte am Fuß belasten'], ['b', 1.3, 'Becken waagerecht halten'], ['c', 1.3, 'Einen festen Punkt anschauen'], ['s', 1.4, 'Fuß leise abstellen'], ['a', 0.7, 'Dann das Bein wechseln']],
    thumb: 2,
    gear(k) { k.floorMat({ at: [0, 0, 0.12], w: 0.8, d: 0.9 }); },
  };
}

/** Band pull-apart: almost straight arms in an arc to the side until the band touches the chest. */
function pullApart() {
  const pose = (az, rot, pro, protract) => stand(0.12, { chest: [-1, 0, 0], arms: { el: 83, az, rot, elbow: 9, pro, protract, shrug: -4 } });
  return {
    view: { yaw: 30, pitch: 13, pad: 0.13, alt: 150 },
    poses: { a: pose(1, -78, 12, 9), b: pose(88, -4, 0, -16) },
    seq: upDown('Band im Bogen auseinanderziehen', 'Langsam nach vorn, Spannung halten', { u: 1.3, hold: 1, d: 2, rest: 0.4, holdLabel: 'Band berührt die Brust' }),
    gear(k) { handBand(k); },
  };
}

/** Rotation of the upper arm with the elbow at the side, only the forearm turns.
 *  gear 'cable': left arm, pulley at elbow height. dir 'out' has the tower on the far side, 'in' on the side of the working arm. gear 'band': both arms outwards, palms up. */
function rotation({ dir = 'out', gear = 'cable' } = {}) {
  const band = gear === 'band', out = dir === 'out';
  const arm = (rot) => ({ el: 9, az: band ? 72 : 62, rot, elbow: 90, pro: band ? -82 : 0, protract: out ? -8 : -5 });
  const pose = (rot) => stand(0.13, band ? { arms: arm(rot) } : { arms: null, armL: arm(rot), armR: ON_HIP, handR: 'open' });
  const X = out ? -0.98 : 1.28, z = 0.24;
  return {
    view: band ? { yaw: 16, pitch: 20, pad: 0.13, alt: 90 } : { yaw: out ? 22 : -20, pitch: 19, pad: 0.1, alt: out ? 90 : 60, include: [[X, 1.2, z]] },
    poses: { a: pose(band ? -9 : out ? -47 : 47), b: pose(band ? 52 : out ? 47 : -47) },
    seq: band ? upDown('Beide Unterarme nach außen drehen', 'Langsam zurück, Spannung bleibt', { u: 1.2, hold: 1, d: 1.9, rest: 0.4, holdLabel: 'Ellbogen bleiben an den Rippen' })
      : out ? upDown('Unterarm nach außen drehen', 'Langsam vor den Bauch zurück', { u: 1.3, hold: 0.5, d: 2.5, rest: 0.5, holdLabel: 'Ellbogen hält das Handtuch' })
        : upDown('Hand zum Bauchnabel drehen', 'Außen langsam nachgeben', { u: 1.3, hold: 0.5, d: 2.3, rest: 0.6, holdLabel: 'Schulter bleibt hinten' }),
    gear(k) {
      if (band) { handBand(k); return; }
      const t = k.tower({ at: [X, 0, z], yaw: out ? 90 : -90, pulley: 1.1, h: 2.1, used: 2 });
      k.cable(t, k.handle('L', t));
      if (out) towel(k);
    },
  };
}

/** Wall slide with the back to the wall: elbows and backs of the hands keep touching it while the arms glide from a W up to a Y. */
function wallSlide() {
  const wall = -0.128, z = { E: wall + 0.047, W: wall + 0.036 }; // depth of elbow and wrist joint
  const pose = (up, fore, protract) => ({ pelvis: { p: [0, 0.915, 0], r: [-1, 0, 0] }, spine: [1, 0, 0], chest: [-1, 0, 0], neck: [0, 0, 0], legs: { foot: [0.12, 0, 0.19], yaw: 6 }, hands: 'open', up, fore, protract });
  return {
    view: { yaw: 28, pitch: 8, pad: 0.1, alt: 82, include: [[0.7, 2.05, wall], [-0.7, 2.05, wall]] },
    poses: { a: pose(58, 12, -12), b: pose(143, 14, -4) },
    drive(p) {
      let arm = { el: p.up, az: 95 };
      for (let i = 0; i < 4; i++) { // the shoulder rises with the arm, so its distance to the wall changes
        const S = probe.solve({ ...p, arms: { ...arm, protract: p.protract } }).b.uarmL.p, side = (len, dz) => Math.sqrt(1 - (dz / len) ** 2);
        const a = side(DIM.upper, z.E - S.z), b = side(DIM.fore, z.W - z.E);
        arm = armAlong(probe, 'L', [sin(p.up) * a, -cos(p.up) * a, (z.E - S.z) / DIM.upper], [sin(p.fore) * b, cos(p.fore) * b, (z.W - z.E) / DIM.fore], [-1, 0, 0]);
      }
      p.arms = { ...arm, protract: p.protract };
    },
    seq: upDown('Arme an der Wand hochschieben', 'Ellbogen langsam nach unten ziehen', { u: 2, hold: 0.6, d: 2.2, rest: 0.7, holdLabel: 'Rippen unten, unterer Rücken flach' }).map((q, i) => (i === 3 ? [q[0], q[1], 'Hände und Ellbogen an der Wand'] : q)),
    gear(k) { k.box(1.7, 2.2, 0.07, [0, 1.1, wall - 0.035], { m: 'mat' }); k.box(1.7, 0.09, 0.085, [0, 0.045, wall - 0.03], { m: 'dark' }); },
  };
}

/** Shoulder pass-through with a stick: straight arms in a wide overhand grip travel from the thighs overhead to the buttocks. turn: 0 = hanging, 180 = overhead. */
function passThrough({ grip = 0.6 } = {}) {
  const pose = (turn) => stand(0.13, { pelvis: { p: [0, 0.932, 0], r: [0, 0, 0] }, chest: [0, 0, 0], arms: null, turn });
  return {
    view: { yaw: 48, pitch: 8, pad: 0.17, alt: 100 },
    poses: { a: pose(17), b: pose(341) },
    drive(p) {
      const c = cos(p.turn), s = sin(p.turn); let S = new Vector3(0.2, 1.42, 0);
      for (let i = 0; i < 5; i++) { // the shoulder joint moves with the arm
        const r = Math.sqrt(0.638 ** 2 - (grip - S.x) ** 2);
        p.arms = { grip: [grip, S.y - r * c, S.z + r * s], thumb: [-1, -0.32 * c, 0.32 * s], pole: [1, 0, 0] }; // the stick lies slightly oblique in the fist
        S = probe.solve(p).b.uarmL.p.clone();
      }
      p.chest = [-4 * Math.max(0, -s), 0, 0];
    },
    seq: [['b', 3.4, 'Gestreckt über den Kopf nach hinten'], ['b', 0.5, 'Schultern dürfen mitgehen'], ['a', 3.4, 'Im selben Bogen nach vorn'], ['a', 0.5, 'Breit greifen, Arme gestreckt']],
    thumb: 1.75,
    gear(k) { const o = k.rod([-0.8, 1, 0], [0.8, 1, 0], 0.0145, 'wood'); k.onAfter((rig) => { const x = rig.grip('L').sub(rig.grip('R')).normalize(), m = rig.gripMid(); o.userData.setEnds(m.clone().addScaledVector(x, -0.8), m.clone().addScaledVector(x, 0.8)); }); },
  };
}

// ---------- neck ----------

/** Chin tuck: the head glides straight back. The lower neck straightens while the head nods the other way, two fingers show the direction. */
function chinTuck() {
  const pose = (n, h, c) => stand(0.12, { pelvis: { p: [0, 0.932, 0], r: [0, 0, 0] }, chest: [c, 0, 0], arms: null, armL: { el: 8, az: 80, elbow: 12, pro: 10 }, n, h });
  return {
    view: { yaw: 72, pitch: 5, at: [0, 1.5, 0.05], zoom: 0.29, alt: 25 },
    poses: { a: pose(27, -25, 2), b: pose(-14, 17, -1), c: pose(-15, 19, -1.5) },
    drive(p) {
      p.neck = neckAndHead([p.n, 0, 0], [p.h, 0, 0]); p.handR = 'open';
      // tips of index and middle finger on the chin. Written for the left side like every arm target, the rig mirrors it
      const f = new Vector3(-0.25, 0.5, -0.83).normalize(), t = new Vector3(-0.6, 0.7, 0.6); t.addScaledVector(f, -t.dot(f)).normalize();
      const back = new Vector3().crossVectors(t, f), palm = probe.solve(p).at('head', [0, 0.012, 0.094]).addScaledVector(f, -0.1).addScaledVector(t, -0.035).addScaledVector(back, -0.027);
      p.armR = { palm: palm.toArray(), fingers: f.toArray(), thumb: t.toArray(), pole: [0.8, -1, 0] };
    },
    seq: [['b', 1.3, 'Kinn gerade nach hinten schieben'], ['c', 1.6, 'Doppelkinn halten, Blick geradeaus'], ['b', 1.6, 'Nacken lang machen'], ['a', 1.3, 'Langsam wieder lösen'], ['a', 0.4, 'Kopf nicht nach unten neigen']],
  };
}

/** Neck curl on the back or neck extension face down: the head hangs over the end of a flat bench with a small plate on it, only the neck moves.
 *  dir 'flex' brings the chin to the chest, 'ext' lifts the head from hanging to just above the line of the body. */
function neckPlate({ dir = 'flex' } = {}) {
  const flex = dir === 'flex', y = 0.45;
  const face = flex ? { p: [0, 0.15, 0.1], n: [0, 0.2, 1] } : { p: [0, 0.128, -0.108], n: [0, 0.1, -1] }; // where the towel lies on the head
  const hold = flex ? { palm: [0.106, 0.145, 0.118], fingers: [0, 0.95, 0.3], thumb: [0, 0.3, -0.95], pole: [1, -0.4, 0.2] } : { palm: [0.075, 0.14, -0.153], fingers: [-0.6, 0.75, 0.11], thumb: [-0.75, -0.6, 0], pole: [1, 0, -0.35] };
  const pose = (neck) => (flex ? onBench({ y, z: 0, back: 0 }, { neck: [neck, 0, 0], legs: { foot: [0.25, 0, 0.36], yaw: 14 }, hands: 'open', arms: { space: 'head', ...hold } })
    : prone(y, { pelvis: { p: [0, y + 0.114, 0], r: [89, 0, 0] }, neck: [neck, 0, 0], legs: { el: 2, az: 90, rot: 0, knee: 0, ankle: 62 }, hands: 'open', arms: { space: 'head', ...hold } }));
  return {
    view: { yaw: flex ? 118 : 62, pitch: 12, pad: 0.12, alt: flex ? 170 : 15 },
    poses: { a: pose(flex ? -28 : 42), b: pose(flex ? 46 : -16) },
    seq: flex ? upDown('Kinn langsam zur Brust rollen', 'Kopf langsam nach hinten senken', { u: 1.8, hold: 0.7, d: 2.4, rest: 0.5, holdLabel: 'Schultern bleiben auf der Bank' })
      : upDown('Kopf langsam anheben', 'Kinn langsam zur Brust senken', { u: 1.8, hold: 0.7, d: 2.4, rest: 0.5, holdLabel: 'Nur wenig über die Rückenlinie' }),
    gear(k) {
      const b = k.bench({ y, z: flex ? 0 : -0.1, backLen: 0.56, seatLen: flex ? 0.5 : 0.6 }); if (!flex) b.rotation.y = Math.PI;
      const g = k.groupAt(); k.pad(0.15, 0.014, 0.13, [0, 0.007, 0], { m: 'mat', parent: g, r: 0.03 });
      const at = (d) => (rig) => rig.at('head', face.p).addScaledVector(rig.dir('head', face.n).normalize(), d), axis = (rig) => rig.dir('head', face.n);
      k.plate(at(0.014 + 0.014), { r: 0.11, w: 0.028, axis });
      k.onAfter((rig) => { g.position.copy(at(0)(rig)); g.quaternion.copy(rig.b.head.q).multiply(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), vec(face.n).normalize())); });
    },
  };
}

// ---------- stretches and mobility ----------

/** Leg angles that bring the ankle joint to a world point. pole: direction the knee points to, foot = { ankle, toe }. */
const legTo = (rig, side, ankle, pole, foot) => {
  const H = rig.b['thigh' + side].p.clone(), A = vec(ankle), ax = A.clone().sub(H), d = Math.min(ax.length(), (DIM.thigh + DIM.shin) * 0.9995); ax.normalize();
  const c = (DIM.thigh ** 2 + d * d - DIM.shin ** 2) / (2 * d), out = vec(pole); out.addScaledVector(ax, -out.dot(ax)).normalize();
  const h = Math.sqrt(Math.max(0, DIM.thigh ** 2 - c * c)), K = H.clone().addScaledVector(ax, c).addScaledVector(out, h);
  return legAlong(rig, side, K.clone().sub(H), A.sub(K), out.multiplyScalar(c).addScaledVector(ax, -h), foot);
};
const between = (a, b, t) => vec(a).lerp(vec(b), t);
/** Arc for a hand or foot that travels from one place to the next, 0 at both ends. */
const hump = (t) => sin(180 * Math.min(1, Math.max(0, t)));

/** Half-kneeling hip flexor stretches, left knee down on a pad. fwd: how far the hip is in front of the knee (degrees of the thigh), tilt: pelvis,
 *  on: hands on the floor (0) or on the front thigh (1). wall: couch stretch, the left shin stands against a wall. */
function halfKneel({ wall = false } = {}) {
  const top = 0.045, K = [top + 0.055, 0], lean = 9 /* shin away from the wall at the knee */, W = -0.135, front = wall ? 0.64 : 0.47;
  const pose = (fwd, tilt, spine, chest, neck, on = 1) => ({ spine: [spine, 0, 0], chest: [chest, 0, 0], neck: [neck, 0, 0], hands: 'open', fwd, tilt, on });
  const poses = wall
    ? { a: pose(41, 62, 16, 12, -34, 0), m: pose(34, 30, 8, 6, -16), b: pose(28, -2, 1, 1, 0), c: pose(28.6, -3, 1.5, 0, 0) }
    : { a: pose(0, 7, -6, -1, 0), m: pose(2, -9, 8, 1, 0), b: pose(18, -9, 9, 0, 0), c: pose(18.8, -10, 10, -0.5, 0) };
  return {
    view: { yaw: 68, pitch: 8, pad: 0.12, alt: 20 },
    poses,
    drive(p) {
      const f = p.fwd;
      p.pelvis = { p: [0, K[0] + DIM.thigh * cos(f), K[1] + DIM.thigh * sin(f)], r: [p.tilt, 0, 0] };
      p.legR = { foot: [wall ? 0.16 : 0.13, 0, front], yaw: 4 };
      probe.solve(p);
      p.legL = legAlong(probe, 'L', [0, -cos(f), -sin(f)], wall ? [0, cos(lean), -sin(lean)] : [0, -0.055, -0.42], null, { ankle: wall ? 74 : 76 });
      if (!wall) { p.arms = ON_HIP; return; }
      // hands walk from the floor beside the front foot up to the front thigh
      const h = hump(p.on), thigh = (x, y) => { const v = probe.solve(p).at('thighTR', [0, -y, 0]); return [v.x + x, v.y + 0.072, v.z]; };
      const put = (floor, t, out) => between(floor, t, p.on).add(new Vector3(out * h, 0, 0)).toArray(), l = put([0.15, 0, 0.66], thigh(0.045, 0.33), 0.1), r = put([-0.3, 0, 0.66], thigh(-0.015, 0.24), -0.07);
      const flat = { thumb: [-1, 0, 0], pole: [1, 0.1, -0.6] };
      p.armL = { palm: l, fingers: [-0.35 * p.on, 0, 1], ...flat }; p.armR = { palm: [-r[0], r[1], r[2]], fingers: [-0.1 * p.on, 0, 1], ...flat };
    },
    seq: wall
      ? [['m', 1.6, 'Hände auf den vorderen Oberschenkel'], ['b', 1.8, 'Gesäß anspannen, langsam aufrichten'], ['c', 1.6, 'Halten, Rippen Richtung Becken'], ['b', 1.6, 'Ruhig weiteratmen'], ['m', 1.4, 'Zum Lösen wieder vorbeugen'], ['a', 1.5, 'Hände am Boden abstützen'], ['a', 0.5, 'Knie nah an die Wand']]
      : [['m', 1.2, 'Gesäß anspannen, Becken nach hinten kippen'], ['b', 1.5, 'Ganze Hüfte nach vorn schieben'], ['c', 1.6, 'Halten, Oberkörper bleibt aufrecht'], ['b', 1.6, 'Ruhig weiteratmen'], ['a', 1.6, 'Langsam wieder zurück'], ['a', 0.5, 'Kurz lösen']],
    thumb: wall ? 4.2 : 3.4,
    gear(k) {
      if (!wall) { k.pad(0.34, top, 0.34, [0.1, top / 2, 0], { m: 'mat', r: 0.02 }); return; }
      k.pad(0.36, top, 0.27, [0.1, top / 2, W + 0.02 + 0.135], { m: 'mat', r: 0.02 });
      k.box(1.3, 1.5, 0.07, [0, 0.75, W - 0.035], { m: 'mat' }); k.box(1.3, 0.09, 0.02, [0, 0.045, W + 0.01], { m: 'dark' });
    },
  };
}

/** Lying hamstring stretch, a strap around the left foot. lift: angle of the leg above the floor. The strap keeps its length, so the hands follow the foot. */
function strapStretch() {
  const S = 0.77, pose = (lift, knee, y, z) => supine(MAT, { neck: [4, 0, 0], legs: null, hands: 'fist', legR: { el: 0, az: 0, rot: 12, knee: 0, ankle: 24 }, lift, knee, aim: [y, z] });
  return {
    view: { yaw: 66, pitch: 11, pad: 0.09, alt: 25 },
    poses: { a: pose(40, 9, 0.4, -0.38), b: pose(73, 6, 0.3, -0.4), c: pose(80, 5, 0.27, -0.4) },
    drive(p) {
      p.legL = { el: p.lift, az: 0, rot: 0, knee: p.knee, ankle: 8 };
      const rig = probe.solve(p), foot = rig.at('footL', [0, -0.06, 0.012]), dir = new Vector3(0, ...p.aim).sub(foot); dir.x = 0; dir.normalize();
      const h = foot.clone().addScaledVector(dir, S);
      const arm = (x) => ({ grip: [x, h.y, h.z], thumb: [-1, 0.12, 0], pole: [0.8, -1, 0] }); // the thumb ends of the fists face each other
      p.armL = arm(0.098 + 0.03 + 0.045); p.armR = arm(-0.098 + 0.03 + 0.045);
    },
    seq: [['b', 1.9, 'Bein fast gestreckt anheben'], ['b', 1.2, 'Halten, Gesäß bleibt am Boden'], ['c', 1.8, 'Beim Ausatmen näher heranziehen'], ['c', 1.4, 'Ruhig weiteratmen, Fuß locker'], ['a', 2, 'Bein langsam ablassen'], ['a', 0.4, 'Schultern bleiben locker']],
    thumb: 4.6,
    gear(k) {
      k.floorMat({ at: [0, 0, 0.02], d: 1.95 });
      ribbon(k, (rig) => {
        const X = rig.dir('footL', [1, 0, 0]), at = (x, y) => rig.at('footL', [x, y, 0.012]), fist = (s, d) => rig.grip(s).addScaledVector(rig.thumb(s), d);
        const side = (s) => { // from the loose end through the fist to the edge of the sole
          const x = s === 'L' ? 1 : -1, foot = at(x * 0.046, -0.055), inner = fist(s, 0.047), out = X.clone().multiplyScalar(x), down = inner.clone().sub(foot).normalize().negate();
          const end = fist(s, -0.05), tail = (d) => end.clone().add(new Vector3(x * 0.008, -d, 0));
          return [[tail(0.13), out], [tail(0.02), out], [end, down], [fist(s, 0.03), down], [inner, out.clone().add(down)], [inner.clone().lerp(foot, 0.04), out], [inner.clone().lerp(foot, 0.5), out], [foot, out], [at(x * 0.044, -0.078), out.clone().addScaledVector(down, 0.5)]];
        };
        const L = side('L').reverse(), R = side('R'), sole = rig.dir('footL', [0, -1, 0]);
        return [...R, [at(-0.032, -0.089), sole], [at(0, -0.09), sole], [at(0.032, -0.089), sole], ...L];
      }, 21, { w: 0.036, thick: 0.003, m: 'accent' });
    },
  };
}

/** Lying figure four: left ankle across the right thigh, both hands pull the right thigh to the chest.
 *  up and shin: angles of right thigh and shin above the floor, cross: 0 = left foot on the floor, 1 = ankle on the thigh, hold: hands on the belly (0) or behind the thigh (1). */
function figureFour() {
  const pose = (up, shin, ankle, cross, hold, neck = 3) => supine(MAT, { neck: [neck, 0, 0], legs: null, hands: 'open', up, shin, ankle, cross, hold });
  return {
    view: { yaw: 42, pitch: 14, pad: 0.1, alt: 85 },
    poses: { a: pose(62, -64, 26, 0, 0), m: pose(62, -64, 26, 1, 0), g: pose(113, 6, 10, 1, 1), b: pose(120, 14, 8, 1, 1), c: pose(122.5, 16, 8, 1, 1) },
    drive(p) {
      const u = p.up, d = new Vector3(0, sin(u), cos(u)), n = new Vector3(0, cos(u), -sin(u)); // along the right thigh and out of its front
      const rig = probe.solve(p), H = rig.b.thighR.p.clone(), on = (a, f) => H.clone().addScaledVector(d, a).addScaledVector(n, f), c = p.cross;
      p.legR = legAlong(rig, 'R', d, [0, sin(p.shin), cos(p.shin)], n, { ankle: p.ankle });
      const A = between([0.12, MAT + 0.085, 0.4], on(0.35, 0.108).setX(-0.135), c).add(new Vector3(0, 0.22 * hump(c), 0));
      p.legL = legTo(rig, 'L', A, between([0.1, 1, 0.5], [1, -0.1, 0.25], c), { ankle: 26 - 34 * c });
      // both hands reach around the thigh, the left one through the gap between the legs
      const h = p.hold, w = hump(h), hand = (x, a, out) => between([0.05, 0.24, -0.15 - 1.7 * a], on(0.182 + a, -0.088 - a * 0.35).setX(x), h).add(new Vector3(out * w, 0, 0)).toArray();
      const thumb = between([0, 0, -1], d, h).add(new Vector3(0, 0.3 * w, 0)).toArray(), arm = (x, a, out) => ({ palm: hand(x, a, out), fingers: [0.92 * w - 1, 0.05, 0.05 + 0.9 * w], thumb, pole: [1, 0.1, 0.2], protract: 18 * h });
      p.armL = arm(-0.075, 0, 0.1); p.armR = arm(0.125, 0.05, 0.14);
    },
    seq: [['m', 1.5, 'Knöchel übers andere Knie legen'], ['g', 1.6, 'Hinter den unteren Oberschenkel greifen'], ['b', 1.6, 'Oberschenkel zur Brust ziehen'], ['c', 1.6, 'Halten, Schultern bleiben liegen'], ['b', 1.4, 'Fuß angezogen, ruhig atmen'], ['m', 1.6, 'Fuß langsam wieder abstellen'], ['a', 1.4, 'Beine lösen'], ['a', 0.4, 'Beide Füße aufgestellt']],
    thumb: 5.6,
    gear(k) { k.floorMat({ at: [0, 0, -0.18], d: 1.55 }); },
  };
}

/** Child's pose from all fours. back: 0 = hips above the knees, 1 = thighs folded down onto the calves, sh: height of the shoulders. The hands stay where they are. */
function childPose() {
  const knee = 0.19, toe = 0.045, hand = 0.8, pose = (back, sh, spine, chest, neck) => ({ spine: [spine, 0, 0], chest: [chest, 0, 0], neck: [neck, 0, 0], hands: 'open', back, sh });
  return {
    view: { yaw: 70, pitch: 10, pad: 0.1, alt: 150 },
    poses: { a: pose(0, 0.55, 2, 0, -10), b: pose(1, 0.166, 9, 5, 7), c: pose(1.02, 0.166, 13, 8, 5) },
    drive(p) {
      const K = new Vector3(knee, KNEE, 0), hip = between([0, KNEE + 0.425, 0.0], [0, 0.215, -0.36], p.back); // straight line, then stretched to the length of the thigh
      const t = hip.clone().add(new Vector3(DIM.hip[0], 0, 0)).sub(K).setLength(DIM.thigh); hip.copy(K).add(t).setX(0);
      const at = (pitch) => { p.pelvis = { p: hip.toArray(), r: [pitch, 0, 0] }; return probe.solve(p).b.uarmL.p; };
      p.arms = { palm: [0.2, MAT, hand], fingers: [0, 0, 1], thumb: [-1, 0, 0], pole: [0.6, 0.35, -1], shrug: 14 * p.back, protract: 6 };
      at(root((q) => at(q).y - p.sh - 0.055 * hump(p.back), 40, 130)); // the arms stay long on the way
      p.legs = legTo(probe, 'L', [toe + 0.03, MAT + 0.045, -0.4], [0.25, 0, 1], { ankle: 74 });
    },
    seq: [['b', 2.4, 'Gesäß zurück zu den Fersen schieben'], ['c', 1.8, 'In den Rücken einatmen'], ['b', 1.8, 'Ausatmen, Gesäß schwer werden lassen'], ['c', 1.8, 'In den Rücken einatmen'], ['b', 1.8, 'Finger lang nach vorn'], ['a', 2, 'Langsam wieder hochkommen'], ['a', 0.4, 'Knie etwas weiter als hüftbreit']],
    thumb: 3.6,
    gear(k) { k.floorMat({ at: [0, 0, 0.14], d: 1.8, w: 0.72 }); },
  };
}


/** Seated 90/90 switch. sway: 0 = both knees up, 1 = both knees down on the left, -1 = on the right. The heels stay where they are, every knee turns about the line from hip to heel. */
function hipSwitch() {
  const pose = (sway, tall) => ({ hands: 'open', sway, tall });
  return {
    view: { yaw: 24, pitch: 20, pad: 0.1, alt: 75 },
    poses: { a: pose(0, 0), l: pose(1, 0), lt: pose(1, 1), r: pose(-1, 0), rt: pose(-1, 1) },
    drive(p) {
      const w = p.sway, u = Math.abs(w), t = p.tall;
      Object.assign(p, {
        pelvis: { p: [0.02 * w, MAT + 0.104, 0], r: [-24 + 4 * u + 6 * t, 28 * w, 0] }, spine: [14 - 4 * u - 8 * t, 0, -10 * w], chest: [10 - 2 * u - 12 * t, 0, -10 * w], neck: [-2 + 2 * t, 0, 20 * w],
        arms: { palm: [0.25, MAT, -0.19], fingers: [0.75, 0, -0.65], thumb: [0.65, 0, 0.75], pole: [0.4, 0, -1] },
      });
      const rig = probe.solve(p);
      for (const [side, s] of [['L', 1], ['R', -1]]) {
        const H = rig.b['thigh' + side].p.clone(), A = new Vector3(s * 0.36, MAT + 0.085 - 0.03 * u, 0.5), ax = A.clone().sub(H).normalize();
        const flat = new Vector3(0, 1, 0).cross(ax).normalize(), up = new Vector3().crossVectors(ax, flat); // flat points to the left
        p['leg' + side] = legTo(rig, side, A, flat.multiplyScalar(sin(88 * w)).addScaledVector(up, cos(88 * w)), { ankle: 36 - 26 * u });
      }
    },
    seq: [['l', 2, 'Beide Knie langsam nach links senken'], ['lt', 0.8, 'Kurz aufrichten, Brust hoch'], ['l', 0.5, 'Fersen bleiben am Platz'], ['a', 1.5, 'Knie wieder anheben'], ['r', 2, 'Beide Knie langsam nach rechts senken'], ['rt', 0.8, 'Kurz aufrichten, Brust hoch'], ['r', 0.5, 'Fersen bleiben am Platz'], ['a', 1.5, 'Knie wieder anheben']],
    gear(k) { k.floorMat({ at: [0, 0, 0.1], w: 1.25, d: 1.3 }); },
  };
}

/** Left arm on a long arc about its shoulder in the y-z plane, from the point `hand` (o = 0) to the angle `end` (o = 1): 90 = forwards, 180 = up, 270 = back.
 *  palm(angle) = direction the palm faces. Call it in drive() after the trunk is set and before p.armL is. */
const armArc = (p, hand, end, o, palm, reach = 0.655) => {
  const S = probe.solve(p).at('chest', [0.198, 0.213, -0.012]), d = vec(hand).sub(S), from = Math.atan2(d.z, -d.y) * 180 / Math.PI, r = Math.hypot(d.y, d.z);
  const f = from + (end - from) * o, len = r + (reach - r) * o - 0.03 * hump(o), fingers = new Vector3(0, -cos(Math.max(90, f)), sin(f));
  return { palm: [hand[0] + (S.x - hand[0]) * o + 0.1 * hump(o), S.y - cos(f) * len, S.z + sin(f) * len], fingers: fingers.toArray(), thumb: vec(palm(f)).cross(fingers).toArray(), pole: [0.5, -0.6 * hump(o), o - 1] };
};

/** World's greatest stretch, left foot in front. step: 0 = push-up position, 1 = long lunge, low: left elbow towards the floor, open: left arm and chest turned to the ceiling. */
function greatestStretch() {
  const Z = 0.62 /* hands and front foot */, toes = -0.875, tip = 70, pose = (step, low, open) => ({ hands: 'open', step, low, open });
  return {
    view: { yaw: 58, pitch: 12, pad: 0.1, alt: 130 },
    poses: { a: pose(0, 0, 0), l: pose(1, 0, 0), e: pose(1, 1, 0), o: pose(1, 0, 1) },
    drive(p) {
      const { step: s, low: e, open: o } = p, lift = hump(s);
      Object.assign(p, {
        pelvis: { p: [0.02 * s, 0.47 - 0.07 * s - 0.04 * e, 0.09 - 0.01 * s], r: [76 - 7 * s + 16 * e - 19 * o, 0, -14 * o] },
        spine: [8 * e, 0, 28 * o], chest: [8 * e, 0, 40 * o], neck: [-12 + 6 * e + 4 * o, 0, 76 * o],
        legR: { foot: [0.1, MAT, toes], yaw: 0, tip, pole: [0, -1, 0.1] },
        // the foot swings past the outside of the arm
        legL: { foot: [0.1 + 0.17 * s + 0.05 * lift, MAT + 0.12 * lift, toes + (Z - 0.03 - toes) * s], yaw: 8 * s, tip: tip * (1 - s) ** 1.5, pole: [0.25 * s + 0.6 * lift, 1.6 * Math.min(1, 2.5 * s) - 1, 0.1 + 0.9 * s] },
      });
      const floor = { fingers: [0, 0, 1], thumb: [-1, 0, 0], pole: [0.5, 0, -1] }, hand = [0.19 - 0.07 * s, MAT, Z + 0.05];
      p.armR = { palm: [0.19 - 0.05 * s - 0.05 * o, MAT, Z + 0.05], ...floor };
      if (!o) { p.armL = { palm: hand, ...floor }; return; }
      p.armL = armArc(p, hand, 182, o, () => [sin(90 * o), -cos(90 * o), 0]); // in front of the knee up to the ceiling, the palm turns to the left
    },
    seq: [['l', 1.5, 'Großer Schritt neben die Hand'], ['e', 1.3, 'Ellbogen Richtung Boden senken'], ['e', 0.7, 'Ausatmen, hinteres Bein lang'], ['o', 1.8, 'Aufdrehen, Arm zur Decke strecken'], ['o', 1, 'Blick folgt der Hand'], ['l', 1.5, 'Hand wieder neben den Fuß'], ['a', 1.4, 'Zurück in den Liegestütz'], ['a', 0.4, 'Bauch und Gesäß anspannen']],
    thumb: 5.8,
    gear(k) { k.floorMat({ at: [0, 0, -0.1], d: 2.1, w: 0.8 }); },
  };
}

/** Deep squat hold. The elbows sit inside the knees and push them gently outwards, the weight wanders from foot to foot. */
function deepSquat() {
  const pose = (y, z, lean, spine, chest, neck, side = 0) => ({ pelvis: { p: [0.035 * side, y, z], r: [lean, 0, -3 * side] }, spine: [spine, 0, 0], chest: [chest, 0, 0], neck: [neck, 0, 0], hands: 'open', legs: { foot: [0.21, 0, 0], yaw: 30 }, down: 1 });
  const b = pose(0.235, -0.2, 28, 10, 2, -26);
  return {
    view: { yaw: 38, pitch: 8, pad: 0.12, alt: 90 },
    poses: { a: { ...stand(0.21, { legs: { yaw: 30 }, arms: null }), hands: 'open', down: 0 }, b, l: pose(0.24, -0.2, 28, 9, 1, -25, 1), r: pose(0.24, -0.2, 28, 9, 1, -25, -1) },
    drive(p) {
      const d = p.down, S = probe.solve(p).at('chest', [0, 0.213, 0]);
      p.arms = { palm: [0.012, S.y - 0.14 + 0.09 * d, S.z + 0.27 - 0.03 * d], fingers: [0, 0.85, 0.5], thumb: [0, 0.5, -0.85], pole: [1 - 0.65 * d, -0.8, 0] };
    },
    seq: [['b', 2.6, 'Langsam tief in die Hocke sinken'], ['l', 1.6, 'Knie mit den Ellbogen nach außen'], ['r', 2, 'Gewicht sanft hin und her verlagern'], ['b', 1.4, 'Fersen am Boden, ruhig atmen'], ['a', 1.8, 'Langsam wieder aufstehen'], ['a', 0.5, 'Füße schulterbreit, Zehen leicht außen']],
    gear() {},
  };
}


/** Open book lying on the right side: the upper arm opens like a book cover, breastbone and head turn with it, the stacked knees stay down. */
function openBook() {
  const pose = (open) => ({ open });
  return {
    view: { yaw: 22, pitch: 24, pad: 0.1, alt: -60 },
    poses: { a: pose(0), b: pose(1), c: pose(1.05) },
    drive(p) {
      const o = p.open;
      Object.assign(p, onSide({ pelvis: { r: [0, 5 * o, 87] }, spine: [-9 * o, 3 - 4 * o, 30 * o - 2], chest: [-7 * o, 4 - 8 * o, 44 * o - 4], neck: [30 * o, -26 + 22 * o, 56 * o + 4], armR: null }));
      const rig = probe.solve(p), y = MAT + 0.028, z = 0.57 + 0.12 * o, x = -0.47;
      for (const [side, knee, ankle] of [['R', 0.06, 0.052], ['L', 0.165, 0.13]]) {
        const H = rig.b['thigh' + side].p, dy = MAT + knee - H.y, fwd = Math.sqrt(DIM.thigh ** 2 - dy * dy - 0.0004);
        p['leg' + side] = legAlong(rig, side, [0.02, dy, fwd], [Math.sqrt(DIM.shin ** 2 - (ankle - knee) ** 2), ankle - knee, 0], null, { ankle: 12 });
      }
      p.armL = { ...armArc(p, [x, y + 0.035, 0.57], 256, o, (f) => [0, -sin(f), -cos(f)], 0.615), protract: 30 * (1 - o) };
      p.armR = { palm: [-x, y, z], fingers: [0, 0, 1], thumb: [1, 0, 0], pole: [1, 0.12, 0], protract: 26 + 9 * o };
    },
    seq: [['b', 2.6, 'Ausatmen, Arm im Bogen öffnen'], ['c', 1.4, 'Blick folgt der Hand'], ['a', 2.4, 'Arm langsam zurückklappen'], ['a', 0.6, 'Knie bleiben zusammen am Boden']],
    gear(k) { k.floorMat({ at: [-0.15, 0, 0.15], w: 1.75, d: 1.2 }); k.pad(0.28, 0.115, 0.36, [-0.755, MAT + 0.0575, 0], { m: 'pad', r: 0.035 }); },
  };
}

/** Thoracic extension over a foam roller. The buttocks stay down, the tilt of the pelvis follows from the shoulder blades resting on the roller. */
function rollerExtension() {
  const at = [0, MAT + 0.07, -0.42], pose = (spine, chest, neck) => ({ spine: [spine, 0, 0], chest: [chest, 0, 0], neck: [neck, 0, 0], hands: 'open' });
  const palm = { space: 'head', fingers: [-1, 0.15, 0], thumb: [-0.15, -1, 0], pole: [0.55, 0.15, 1] };
  return {
    view: { yaw: 72, pitch: 10, pad: 0.1, alt: 25 },
    poses: { a: pose(6, 9, 8), b: pose(-2, -24, 2), c: pose(-3, -27, 1) },
    drive(p) {
      const lie = (pitch) => { p.pelvis = { p: [0, MAT + 0.12, 0], r: [pitch, 0, 0] }; const rig = probe.solve(p), n = rig.at('chest', [0, 0, 1]).sub(rig.at('chest', [0, 0, 0])); return vec(at).sub(rig.at('chest', [0, 0, 0])).dot(n) + 0.18; };
      p.legs = { foot: [0.13, MAT, 0.46], yaw: 6 }; lie(root(lie, -100, -30));
      p.armL = { ...palm, palm: [0.035, 0.085, -0.1] }; p.armR = { ...palm, palm: [0.035, 0.06, -0.106] };
    },
    seq: [['b', 2.2, 'Ausatmen, über die Rolle strecken'], ['c', 1.2, 'Kopf liegt schwer in den Händen'], ['a', 1.8, 'Mit dem Bauch wieder hochkommen'], ['a', 0.5, 'Gesäß bleibt am Boden']],
    gear(k) { k.floorMat({ at: [0, 0, -0.15], d: 1.7 }); k.roller(at, 0.45, 0.07, null, 'accent'); },
  };
}

/** Chest stretch in a door frame: forearms on the frame, one step forwards, then the straight body moves through the door. */
function doorStretch() {
  const X = 0.462 /* arms */, D = 0.44 /* door posts */, pose = (z, y, lean, step, o = {}) => ({ pelvis: { p: [0, y, z], r: [lean, 0, 0] }, spine: [0, 0, 0], chest: [-3, 0, 0], neck: [-lean * 0.5, 0, 0], hands: 'open', step, ...o });
  return {
    view: { yaw: 42, pitch: 8, pad: 0.08, alt: 140, include: [[0, 2.06, 0]] },
    poses: { a: pose(-0.12, 0.934, 1, 0), s: pose(-0.03, 0.892, 1, 1), b: pose(0.05, 0.89, 5, 1), c: pose(0.065, 0.887, 5.5, 1) },
    drive(p) {
      const s = p.step, up = hump(s);
      p.legR = { foot: [0.11, 0, -0.12], yaw: 8 };
      p.legL = { foot: [0.11, 0.05 * up, -0.12 + 0.37 * s], yaw: 6, pitch: -8 * up };
      // the forearm lies upright on the back of the post
      const S = probe.solve(p).b.uarmL.p;
      p.arms = { palm: [X, 1.65, 0], fingers: [0, 1, 0], thumb: [-1, 0, 0], pole: [X - S.x, 1.31 - S.y, -0.045 - S.z] };
    },
    seq: [['s', 1.2, 'Ein Fuß nach vorn durch die Tür'], ['b', 1.8, 'Körper als Ganzes nach vorn'], ['c', 1.6, 'Halten und ruhig atmen'], ['b', 1.4, 'Brust öffnen, Bauch fest'], ['a', 1.8, 'Zurücktreten und lösen'], ['a', 0.4, 'Unterarme liegen am Rahmen']],
    thumb: 4.4,
    gear(k) {
      for (const x of [-D, D]) k.box(0.085, 2, 0.13, [x, 1.0, 0.065], { m: 'wood' });
      k.box(2 * D + 0.085, 0.085, 0.13, [0, 2.0425, 0.065], { m: 'wood' });
    },
  };
}

/** Calf stretch at the wall, left leg behind with a straight knee and the heel down. */
function calfStretch() {
  const front = 0.45, wall = 1.09, pose = (z, y, lean, step) => ({ pelvis: { p: [0, y, z], r: [lean, 0, 0] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [-lean * 0.4, 0, 0], hands: 'open', step });
  return {
    view: { yaw: 78, pitch: 6, pad: 0.1, alt: 140 },
    poses: { a: pose(0.47, 0.93, 12, 0), s: pose(0.34, 0.862, 24, 1), b: pose(0.4, 0.836, 22, 1), c: pose(0.408, 0.832, 22.5, 1) },
    drive(p) {
      const s = p.step, up = hump(s);
      p.legR = { foot: [0.1, 0, front], yaw: 4 };
      p.legL = { foot: [0.1, 0.05 * up, front * (1 - s)], yaw: 0, pitch: 12 * up };
      p.arms = { palm: [0.2, 1.32, wall], fingers: [0, 1, 0], thumb: [-1, 0, 0], pole: [0.6, -1, 0] };
    },
    seq: [['s', 1.4, 'Einen großen Schritt zurück'], ['b', 1.8, 'Hüfte nach vorn, Ferse am Boden'], ['c', 1.6, 'Hinteres Knie bleibt gestreckt'], ['b', 1.4, 'Halten und ruhig atmen'], ['s', 1.2, 'Hüfte zurück, Dehnung lösen'], ['a', 1.3, 'Fuß wieder nach vorn'], ['a', 0.4, 'Hände auf Schulterhöhe an die Wand']],
    thumb: 4.6,
    gear(k) { k.box(1.5, 2.1, 0.07, [0, 1.05, wall + 0.035], { m: 'mat' }); k.box(1.52, 0.08, 0.014, [0, 0.04, wall - 0.007], { m: 'dark' }); },
  };
}

export const MOVES = { birdDog, catCow, deadBug, curlUp, bridge, superman, pressUp, clamshell, sideRaise, kneeSidePlank, monsterWalk, stepDown, balance, pullApart, rotation, sideRotation, scapPushUp, ytw, wallSlide, passThrough, chinTuck, neckPlate, halfKneel, strapStretch, figureFour, childPose, hipSwitch, greatestStretch, deepSquat, openBook, rollerExtension, doorStretch, calfStretch };

/** Exercise id -> [family, options] */
export const ANIM = {
  'bird-dog': ['birdDog'],
  'dead-bug': ['deadBug'],
  'glute-bridge': ['bridge'],
  'glute-bridge-einbeinig': ['bridge', { single: true }],
  'mcgill-curl-up': ['curlUp'],
  'superman': ['superman'],
  'side-plank-knie': ['kneeSidePlank'],
  'cat-cow': ['catCow'],
  'mckenzie-press-up': ['pressUp'],
  'clamshell': ['clamshell'],
  'abduktion-seitlage': ['sideRaise'],
  'monster-walk': ['monsterWalk'],
  'step-down': ['stepDown'],
  'einbeinstand': ['balance'],
  'band-pull-apart': ['pullApart'],
  'aussenrotation-kabel': ['rotation'],
  'aussenrotation-band': ['rotation', { gear: 'band' }],
  'aussenrotation-seitlage': ['sideRotation'],
  'innenrotation-kabel': ['rotation', { dir: 'in' }],
  'scapula-liegestuetz': ['scapPushUp'],
  'wall-slide': ['wallSlide'],
  'ytw-raise': ['ytw'],
  'schulterkreisen-stab': ['passThrough'],
  'chin-tuck': ['chinTuck'],
  'nacken-flexion': ['neckPlate'],
  'nacken-extension': ['neckPlate', { dir: 'ext' }],
  'hueftbeuger-dehnung': ['halfKneel'],
  'couch-stretch': ['halfKneel', { wall: true }],
  'beinbeuger-dehnung': ['strapStretch'],
  'piriformis-dehnung': ['figureFour'],
  'kindhaltung': ['childPose'],
  'hip-switch': ['hipSwitch'],
  'worlds-greatest-stretch': ['greatestStretch'],
  'tiefe-hocke': ['deepSquat'],
  'open-book': ['openBook'],
  'bws-streckung-rolle': ['rollerExtension'],
  'brustdehnung': ['doorStretch'],
  'wadendehnung': ['calfStretch'],
};
