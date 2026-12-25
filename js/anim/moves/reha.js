// Rehab, mobility and stretches.

import { BufferGeometry, BufferAttribute, Vector3, Quaternion, MathUtils } from '../../../vendor/three.module.min.js';
import { Rig, DIM } from '../rig.js';
import { stand, supine, prone, mix, mirror, upDown, alternate, sin, cos } from './lib.js';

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
    poses: { a: pose(-56), b: pose(17) },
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
  const pose = (x, o) => stand(0.09, { pelvis: { p: [x, 0.93, -0.008] }, arms: null, armL: ON_HIP, armR: ON_HIP, handL: 'open', handR: 'open', legs: null, legL: { foot: [0.09, 0, 0], yaw: 5, roll: 0 }, legR: { foot: [0.09, 0, 0], yaw: 5, pitch: 0, pole: [0.05, 0.2, 1] }, ...o });
  const up = { foot: [0.055, 0.42, 0.375], yaw: 3, pitch: 14 };
  return {
    view: { yaw: 34, pitch: 7, pad: 0.12, alt: 90 },
    poses: { a: pose(0), s: pose(0.063), b: mix(pose(0.063), { legR: up }), c: mix(pose(0.071), { pelvis: { r: [2, 0, 0.8] }, legL: { roll: 1.5 }, legR: { ...up, foot: [0.05, 0.425, 0.375] } }) },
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

export const MOVES = { birdDog, catCow, deadBug, curlUp, bridge, superman, pressUp, clamshell, sideRaise, kneeSidePlank, monsterWalk, stepDown, balance, pullApart, rotation, sideRotation };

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
};
