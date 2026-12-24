// Pose solver for the mannequin. Pure math, no rendering, so the build tools can use it in Node.
// World axes: X = the figure's left, Y = up, Z = the direction it faces. Units are metres, angles degrees.
// Every bone quaternion is the rotation away from neutral standing with the arms hanging down.

import { Vector3, Quaternion, Matrix4, MathUtils } from '../../vendor/three.module.min.js';

export const DIM = {
  spineY: 0.11, chestY: 0.16, neckY: 0.265, headY: 0.084,
  clav: [0.022, 0.205, 0.02], shoulder: [0.198, 0.213, -0.012],
  upper: 0.3, fore: 0.265,
  grip: [-0.024, -0.086, 0],     // grip centre in the hand frame (left hand)
  palm: [-0.02, -0.075, 0],      // contact point of the flat hand
  hip: [0.098, 0, 0], thigh: 0.435, shin: 0.42,
  ankle: 0.085, ball: 0.125,     // ankle height above the sole, distance from ankle to the ball of the foot
};
export const HIP_HEIGHT = DIM.thigh + DIM.shin + DIM.ankle; // straight legs

export const BONES = [
  'pelvis', 'spine', 'chest', 'neck', 'head',
  ...['L', 'R'].flatMap((s) => [
    'clav', 'shoulderH', 'uarm', 'uarmM', 'uarmT', 'elbowH', 'farm', 'farmM', 'farmT', 'hand',
    'hipH', 'thigh', 'thighM', 'thighT', 'kneeH', 'shin', 'foot', 'toe',
  ].map((b) => b + s)),
];

const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
const DOWN = new Vector3(0, -1, 0);
const rad = MathUtils.degToRad, deg = MathUtils.radToDeg;
const v3 = (a) => new Vector3(a[0], a[1], a[2]);
const aa = (axis, d) => new Quaternion().setFromAxisAngle(axis, rad(d));

// pitch (forward), yaw (turn left), roll (tilt towards the figure's right)
const euler = ([x = 0, y = 0, z = 0] = []) => aa(Y, y).multiply(aa(X, x)).multiply(aa(Z, z));
// flex forward, side bend to the left, twist to the left
const spineQ = ([f = 0, s = 0, t = 0] = []) => aa(X, f).multiply(aa(Z, -s)).multiply(aa(Y, t));

/** Quaternion whose local -Y points along `dir` and whose local Z lies as close as possible to `z`. */
function frame(dir, z) {
  const y = dir.clone().negate().normalize();
  let x = new Vector3().crossVectors(y, z);
  if (x.lengthSq() < 1e-8) x = new Vector3().crossVectors(y, Math.abs(y.z) < 0.9 ? Z : X);
  x.normalize();
  const zz = new Vector3().crossVectors(x, y);
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, zz));
}

/** Swing that takes "hanging down" to `el` degrees of elevation in the vertical plane `az` (0 front, 90 side, 180 back). */
function swing(el, az, s) {
  const h = new Vector3(s * Math.sin(rad(az)), 0, Math.cos(rad(az)));
  return new Quaternion().setFromAxisAngle(new Vector3().crossVectors(DOWN, h).normalize(), rad(el));
}
function swingFromDir(d) {
  const h = new Vector3(d.x, 0, d.z);
  if (h.lengthSq() < 1e-7) return d.y > 0 ? aa(X, -180) : new Quaternion();
  return new Quaternion().setFromAxisAngle(new Vector3().crossVectors(DOWN, h.normalize()).normalize(), DOWN.angleTo(d));
}
/** Signed angle of the rotation of q around local Y. */
function twistY(q) {
  let a = 2 * Math.atan2(q.y, q.w);
  if (a > Math.PI) a -= 2 * Math.PI; else if (a < -Math.PI) a += 2 * Math.PI;
  return deg(a);
}

export class Rig {
  constructor() {
    this.b = {};
    for (const n of BONES) this.b[n] = { p: new Vector3(), q: new Quaternion() };
    this.miss = 0; // largest distance an IK target could not be reached, for the checks
  }

  set(name, p, q) { this.b[name].p.copy(p); this.b[name].q.copy(q); }

  /** World point of a bone-local offset. */
  at(name, off = [0, 0, 0]) { const b = this.b[name]; return v3(off).applyQuaternion(b.q).add(b.p); }
  /** World direction of a bone-local direction. */
  dir(name, d) { return v3(d).applyQuaternion(this.b[name].q); }

  solve(pose) {
    this.miss = 0;
    const pel = pose.pelvis || {};
    const pq = euler(pel.r);
    const pp = v3(pel.p || [0, HIP_HEIGHT, 0]);
    this.set('pelvis', pp, pq);
    const sq = pq.clone().multiply(spineQ(pose.spine));
    const sp = new Vector3(0, DIM.spineY, 0).applyQuaternion(pq).add(pp);
    this.set('spine', sp, sq);
    const cq = sq.clone().multiply(spineQ(pose.chest));
    const cp = new Vector3(0, DIM.chestY, 0).applyQuaternion(sq).add(sp);
    this.set('chest', cp, cq);
    const nq = cq.clone().multiply(spineQ((pose.neck || [0, 0, 0]).map((a) => a * 0.5)));
    const np = new Vector3(0, DIM.neckY, -0.015).applyQuaternion(cq).add(cp);
    this.set('neck', np, nq);
    const hq = nq.clone().multiply(spineQ((pose.neck || [0, 0, 0]).map((a) => a * 0.5)));
    this.set('head', new Vector3(0, DIM.headY, 0.012).applyQuaternion(nq).add(np), hq);

    this.arm('L', pose.armL || pose.arms || {});
    this.arm('R', pose.armR || pose.arms || {});
    this.leg('L', pose.legL || pose.legs || {});
    this.leg('R', pose.legR || pose.legs || {});
    return this;
  }

  /** Resolves a mirrored point or direction in the requested space to world coordinates. */
  resolve(a, s, space, isDir) {
    const v = new Vector3(a[0] * s, a[1], a[2]);
    if (!space || space === 'world') return v;
    const b = this.b[space];
    v.applyQuaternion(b.q);
    return isDir ? v : v.add(b.p);
  }

  girdle(side, s, a, el) {
    const chest = this.b.chest;
    const auto = a.auto === false ? 0 : Math.max(0, el - 50) * 0.2;
    const elev = (a.shrug || 0) + auto, pro = a.protract || 0;
    const q = chest.q.clone().multiply(aa(Y, -s * pro)).multiply(aa(Z, s * elev));
    const p = new Vector3(s * DIM.clav[0], DIM.clav[1], DIM.clav[2]).applyQuaternion(chest.q).add(chest.p);
    this.set('clav' + side, p, q);
    return new Vector3(s * (DIM.shoulder[0] - DIM.clav[0]), DIM.shoulder[1] - DIM.clav[1], DIM.shoulder[2] - DIM.clav[2]).applyQuaternion(q).add(p);
  }

  arm(side, a) {
    const s = side === 'L' ? 1 : -1;
    const chest = this.b.chest;
    const inv = chest.q.clone().invert();
    let S, sw, full, fq, hand, elbowAng;

    if (a.grip || a.palm) {
      // inverse kinematics: put the grip centre (or the flat palm) on a target
      const target = this.resolve(a.grip || a.palm, s, a.space);
      const off = v3(a.palm ? DIM.palm : DIM.grip); off.x *= s;
      const pole = this.resolve(a.pole || [0.5, -1, -0.4], s, a.poleSpace || a.space, true).normalize();
      const thumb = this.resolve(a.thumb || [-1, 0, 0], s, a.space, true).normalize();
      const fingers = a.fingers ? this.resolve(a.fingers, s, a.space, true).normalize() : null;
      let el = 60;
      let W = target.clone(), E = null;
      for (let i = 0; i < 6; i++) {
        S = this.girdle(side, s, a, el);
        const dir = new Vector3().subVectors(W, S);
        const L1 = DIM.upper, L2 = DIM.fore;
        let d = dir.length();
        const over = d - (L1 + L2) * 0.999;
        if (i === 5 && over > 0) this.miss = Math.max(this.miss, over);
        d = MathUtils.clamp(d, 0.08, (L1 + L2) * 0.999);
        dir.normalize();
        const c = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d);
        const pp = pole.clone().addScaledVector(dir, -pole.dot(dir));
        if (pp.lengthSq() < 1e-6) pp.set(0, -1, 0).addScaledVector(dir, dir.y);
        pp.normalize();
        E = S.clone().addScaledVector(dir, L1 * c).addScaledVector(pp, L1 * Math.sqrt(Math.max(0, 1 - c * c)));
        const fdir = new Vector3().subVectors(W, E).normalize();
        // hand frame: local Z = thumb side of the grip, local -Y = fingers
        let f = fingers ? fingers.clone() : fdir.clone().addScaledVector(thumb, -fdir.dot(thumb));
        if (!fingers && a.wrist) f.applyQuaternion(new Quaternion().setFromAxisAngle(thumb, rad(s * a.wrist)));
        if (f.lengthSq() < 1e-4) f = pole.clone().negate();
        hand = frame(f, fingers ? thumb : thumb);
        W = target.clone().sub(off.clone().applyQuaternion(hand));
        el = deg(DOWN.angleTo(new Vector3().subVectors(E, S).applyQuaternion(inv)));
      }
      const u = new Vector3().subVectors(E, S).normalize();
      const f = new Vector3().subVectors(W, E).normalize();
      const flexDir = f.clone().addScaledVector(u, -f.dot(u));
      const pperp = pole.clone().addScaledVector(u, -pole.dot(u)).negate();
      full = frame(u, flexDir.lengthSq() > 4e-4 ? flexDir : pperp);
      sw = chest.q.clone().multiply(swingFromDir(u.clone().applyQuaternion(inv)));
      elbowAng = deg(u.angleTo(f));
      fq = full.clone().multiply(aa(X, -elbowAng));
    } else {
      // forward kinematics: elevation, plane, humeral rotation, elbow, forearm rotation
      const el = a.el ?? 6, az = a.az ?? 70;
      S = this.girdle(side, s, a, el);
      sw = chest.q.clone().multiply(swing(el, az, s));
      full = sw.clone().multiply(aa(Y, s * (a.rot || 0)));
      elbowAng = a.elbow ?? 8;
      fq = full.clone().multiply(aa(X, -elbowAng));
      hand = fq.clone().multiply(aa(Y, -s * (a.pro || 0))).multiply(aa(Z, -s * (a.wrist || 0)));
    }

    const E = new Vector3(0, -DIM.upper, 0).applyQuaternion(full).add(S);
    const W = new Vector3(0, -DIM.fore, 0).applyQuaternion(fq).add(E);
    const tw = twistY(sw.clone().invert().multiply(full));
    this.set('shoulderH' + side, S, this.b['clav' + side].q.clone().slerp(sw, 0.5));
    this.set('uarm' + side, S, sw);
    this.set('uarmM' + side, S, sw.clone().multiply(aa(Y, tw * 0.5)));
    this.set('uarmT' + side, S, full);
    this.set('elbowH' + side, E, full.clone().slerp(fq, 0.5));
    this.set('farm' + side, E, fq);
    const ft = twistY(fq.clone().invert().multiply(hand));
    this.set('farmM' + side, E, fq.clone().multiply(aa(Y, ft * 0.5)));
    this.set('farmT' + side, E, fq.clone().multiply(aa(Y, ft * 0.92)));
    this.set('hand' + side, W, hand);
  }

  leg(side, a) {
    const s = side === 'L' ? 1 : -1;
    const pel = this.b.pelvis;
    const H = new Vector3(s * DIM.hip[0], 0, 0).applyQuaternion(pel.q).add(pel.p);
    const inv = pel.q.clone().invert();
    let sw, full, sq, foot, knee, toe = a.toe || 0;

    if (a.foot) {
      // sole point under the ankle; yaw = toes out, pitch = toes down, tip = heel raised around the ball
      const sole = this.resolve(a.foot, s, a.space);
      const base = a.space && a.space !== 'world' ? this.b[a.space].q.clone() : new Quaternion();
      const flat = base.multiply(aa(Y, s * (a.yaw ?? 8))).multiply(aa(X, a.pitch || 0)).multiply(aa(Z, s * (a.roll || 0)));
      foot = flat.clone().multiply(aa(X, a.tip || 0));
      const ball = new Vector3(0, 0, DIM.ball).applyQuaternion(flat).add(sole);
      const A = new Vector3(0, DIM.ankle, -DIM.ball).applyQuaternion(foot).add(ball);
      toe = -(a.tip || 0);
      const dir = new Vector3().subVectors(A, H);
      const L1 = DIM.thigh, L2 = DIM.shin;
      let d = dir.length();
      const over = d - (L1 + L2) * 0.9995;
      if (over > 0) this.miss = Math.max(this.miss, over);
      d = MathUtils.clamp(d, 0.1, (L1 + L2) * 0.9995);
      dir.normalize();
      const c = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d);
      const pole = a.pole ? this.resolve(a.pole, s, a.poleSpace, true) : Z.clone().applyQuaternion(flat).add(new Vector3(0, 0.15, 0));
      const pp = pole.addScaledVector(dir, -pole.dot(dir));
      if (pp.lengthSq() < 1e-6) pp.copy(Z).addScaledVector(dir, -dir.z);
      pp.normalize();
      const K = H.clone().addScaledVector(dir, L1 * c).addScaledVector(pp, L1 * Math.sqrt(Math.max(0, 1 - c * c)));
      const u = new Vector3().subVectors(K, H).normalize();
      const f = H.clone().addScaledVector(dir, d).sub(K).normalize();
      const back = f.clone().addScaledVector(u, -f.dot(u)).negate();
      full = frame(u, back.lengthSq() > 4e-4 ? back : pp);
      sw = pel.q.clone().multiply(swingFromDir(u.clone().applyQuaternion(inv)));
      knee = deg(u.angleTo(f));
      sq = full.clone().multiply(aa(X, knee));
    } else {
      const el = a.el ?? 0, az = a.az ?? 0;
      sw = pel.q.clone().multiply(swing(el, az, s));
      full = sw.clone().multiply(aa(Y, s * (a.rot ?? 6)));
      knee = a.knee || 0;
      sq = full.clone().multiply(aa(X, knee));
      foot = sq.clone().multiply(aa(X, a.ankle || 0));
    }

    const K = new Vector3(0, -DIM.thigh, 0).applyQuaternion(full).add(H);
    const A = new Vector3(0, -DIM.shin, 0).applyQuaternion(sq).add(K);
    const tw = twistY(sw.clone().invert().multiply(full));
    this.set('hipH' + side, H, pel.q.clone().slerp(sw, 0.5));
    this.set('thigh' + side, H, sw);
    this.set('thighM' + side, H, sw.clone().multiply(aa(Y, tw * 0.5)));
    this.set('thighT' + side, H, full);
    this.set('kneeH' + side, K, full.clone().slerp(sq, 0.5));
    this.set('shin' + side, K, sq);
    this.set('foot' + side, A, foot);
    this.set('toe' + side, new Vector3(0, -DIM.ankle * 0.7, DIM.ball).applyQuaternion(foot).add(A), foot.clone().multiply(aa(X, toe)));
  }

  /** Grip centre of a hand in world space. */
  grip(side) { const g = DIM.grip; return this.at('hand' + side, [side === 'L' ? g[0] : -g[0], g[1], g[2]]); }
  /** Direction from the little finger to the thumb, along a held bar. */
  thumb(side) { return this.dir('hand' + side, [0, 0, 1]); }
  gripMid() { return this.grip('L').add(this.grip('R')).multiplyScalar(0.5); }
  /** Centre of the sole in world space (below the middle of the foot). */
  sole(side, z = 0.05) { return this.at('foot' + side, [0, -DIM.ankle, z]); }
}

export const REST = {
  arms: { el: 45, az: 90, rot: 0, elbow: 0, pro: 0, auto: false },
  legs: { el: 9, az: 90, rot: 0, knee: 0, ankle: 0 },
};

/** Numeric deep interpolation between two poses. Keys missing on one side keep the other side's value. */
export function lerpPose(a, b, t) {
  if (a === undefined) return b;
  if (b === undefined) return a;
  if (typeof a === 'number') return a + (b - a) * t;
  if (Array.isArray(a)) return a.map((x, i) => lerpPose(x, b[i], t));
  if (a && typeof a === 'object') {
    const o = {};
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = lerpPose(a[k], b[k], t);
    return o;
  }
  return t < 0.5 ? a : b;
}
