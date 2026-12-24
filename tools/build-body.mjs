// Builds the anatomical mannequin (img/body.bin) from signed distance primitives.
// One mesh for the body, plus rigid hands (fist and open). Run: node tools/build-body.mjs
import { writeFileSync } from 'node:fs';
import { Vector3, Quaternion, Matrix4, Euler } from '../vendor/three.module.min.js';
import { Rig, REST, BONES, DIM } from '../js/anim/rig.js';

export const MUSCLES = ['none', 'chest', 'chestU', 'deltF', 'deltS', 'deltR', 'biceps', 'triceps', 'forearms', 'traps',
  'midback', 'rotator', 'lats', 'lowerback', 'abs', 'obliques', 'serratus', 'glutes', 'abductors', 'adductors', 'quads',
  'hamstrings', 'calves', 'tibialis', 'neck', 'head', 'shoe', 'hipflexors'];
const M = Object.fromEntries(MUSCLES.map((m, i) => [m, i]));

const STEP = Number(process.env.STEP || 0.0095);
const rig = new Rig().solve(REST);

const prims = [];
const rq = (r = [0, 0, 0]) => new Quaternion().setFromEuler(new Euler(...r.map((d) => d * Math.PI / 180), 'YXZ'));
// side: 0 centre, 1 left. Only x >= 0 gets evaluated, but left-side primitives also act across the centre line via mirroring.
function ell(bone, m, c, r, rot, k = 0.012, part) {
  const b = rig.b[bone];
  const q = b.q.clone().multiply(rq(rot));
  const p = new Vector3(...c).applyQuaternion(b.q).add(b.p);
  prims.push({ t: 'e', bone, m: M[m], p, qi: q.clone().invert(), r, k, part: part || bone });
}
function cone(bone, m, a, b2, ra, rb, k = 0.015, part) {
  const b = rig.b[bone];
  const A = new Vector3(...a).applyQuaternion(b.q).add(b.p), B = new Vector3(...b2).applyQuaternion(b.q).add(b.p);
  prims.push({ t: 'c', bone, m: M[m], a: A, ba: B.clone().sub(A), len2: A.distanceToSquared(B), ra, rb, k, part: part || bone });
}

// ---------- torso ----------
ell('chest', 'none', [0, 0.09, 0.0], [0.142, 0.19, 0.098], [0, 0, 0], 0.03);
ell('chest', 'none', [0, 0.2, -0.018], [0.165, 0.065, 0.07], [0, 0, 0], 0.03);
ell('chest', 'chest', [0.086, 0.12, 0.077], [0.096, 0.07, 0.047], [0, 24, 14], 0.01);
ell('chest', 'chest', [0.052, 0.135, 0.083], [0.056, 0.066, 0.034], [0, 8, 0], 0.012);
ell('chest', 'chestU', [0.088, 0.186, 0.058], [0.096, 0.036, 0.04], [-20, 24, 16], 0.012);
cone('chest', 'traps', [0.03, 0.29, -0.03], [0.142, 0.238, -0.03], 0.034, 0.022, 0.018);
ell('chest', 'traps', [0.042, 0.225, -0.072], [0.052, 0.07, 0.032], [10, -10, 20], 0.012);
ell('chest', 'midback', [0.044, 0.125, -0.092], [0.044, 0.1, 0.026], [0, -10, 6], 0.01);
ell('chest', 'rotator', [0.112, 0.156, -0.082], [0.062, 0.058, 0.027], [0, -24, -28], 0.009);
ell('chest', 'lats', [0.125, 0.045, -0.058], [0.058, 0.16, 0.056], [0, 0, -13], 0.012);
ell('chest', 'lats', [0.075, 0.0, -0.075], [0.055, 0.11, 0.032], [0, -18, -16], 0.012);
ell('chest', 'serratus', [0.132, 0.052, 0.03], [0.022, 0.075, 0.045], [0, 0, -8], 0.01);
ell('spine', 'none', [0, 0.05, 0], [0.122, 0.15, 0.08], [0, 0, 0], 0.03);
for (const [y, h, z, w] of [[0.172, 0.03, 0.08, 0.034], [0.112, 0.032, 0.084, 0.035], [0.048, 0.034, 0.083, 0.035]]) {
  ell('spine', 'abs', [0.034, y, z - 0.012], [w, h, 0.03], [0, 6, 0], 0.007);
}
ell('pelvis', 'abs', [0.028, 0.085, 0.062], [0.036, 0.07, 0.03], [8, 6, -8], 0.009);
ell('spine', 'obliques', [0.1, 0.055, 0.024], [0.034, 0.1, 0.058], [0, 0, -4], 0.012);
cone('spine', 'lowerback', [0.034, -0.08, -0.062], [0.032, 0.2, -0.072], 0.034, 0.026, 0.012);
ell('pelvis', 'none', [0, 0.035, 0], [0.135, 0.1, 0.088], [0, 0, 0], 0.03);
ell('pelvis', 'none', [0, -0.045, 0.012], [0.055, 0.05, 0.06], [0, 0, 0], 0.025);
ell('pelvis', 'glutes', [0.074, -0.012, -0.066], [0.074, 0.09, 0.068], [0, 0, 14], 0.012);
ell('pelvis', 'abductors', [0.122, 0.05, -0.018], [0.038, 0.066, 0.058], [0, 0, 8], 0.014);
ell('pelvis', 'hipflexors', [0.092, 0.02, 0.056], [0.036, 0.06, 0.03], [0, 20, -20], 0.014);

// ---------- neck and head ----------
cone('neck', 'neck', [0, -0.02, -0.002], [0, 0.085, 0.008], 0.056, 0.052, 0.02);
cone('neck', 'neck', [0.02, -0.02, 0.03], [0.048, 0.085, 0.004], 0.018, 0.018, 0.012);
ell('head', 'head', [0, 0.13, -0.004], [0.073, 0.096, 0.093], [0, 0, 0], 0.02);
ell('head', 'head', [0, 0.05, 0.032], [0.05, 0.05, 0.052], [-8, 0, 0], 0.03);
ell('head', 'head', [0, 0.088, 0.088], [0.012, 0.024, 0.02], [-16, 0, 0], 0.014);
ell('head', 'head', [0.073, 0.092, -0.004], [0.01, 0.028, 0.018], [0, 12, 0], 0.006);
ell('head', 'head', [0.028, 0.118, 0.078], [0.026, 0.01, 0.012], [0, 16, 0], 0.012);

// ---------- arm (left) ----------
const A = 'arm', G = 'leg';
cone('uarmL', 'none', [0, 0, 0], [0, -0.3, 0], 0.044, 0.034, 0.015, A);
ell('uarmL', 'deltF', [0.006, -0.05, 0.036], [0.044, 0.09, 0.041], [6, 0, 0], 0.009, A);
ell('uarmL', 'deltS', [0.034, -0.042, 0.0], [0.042, 0.098, 0.042], [0, 0, -4], 0.009, A);
ell('uarmL', 'deltR', [0.004, -0.048, -0.038], [0.044, 0.088, 0.039], [-6, 0, 0], 0.009, A);
ell('uarmL', 'biceps', [-0.004, -0.18, 0.032], [0.038, 0.1, 0.038], [0, 0, 0], 0.009, A);
ell('uarmL', 'biceps', [0.023, -0.225, 0.008], [0.017, 0.058, 0.025], [0, 0, 0], 0.009, A);
ell('uarmL', 'triceps', [-0.013, -0.15, -0.034], [0.035, 0.115, 0.04], [0, 0, 0], 0.009, A);
ell('uarmL', 'triceps', [0.026, -0.152, -0.026], [0.03, 0.095, 0.036], [0, 0, 0], 0.009, A);
cone('uarmL', 'triceps', [0, -0.21, -0.022], [0, -0.285, -0.016], 0.024, 0.019, 0.012, A);
cone('farmL', 'none', [0, 0, 0], [0, -0.262, 0], 0.033, 0.0215, 0.015, A);
ell('farmL', 'forearms', [-0.016, -0.08, -0.004], [0.032, 0.1, 0.037], [0, 0, 0], 0.01, A);
ell('farmL', 'forearms', [0.016, -0.066, 0.013], [0.031, 0.104, 0.035], [0, 0, 0], 0.01, A);
cone('farmL', 'none', [0, -0.262, 0], [0, -0.285, 0], 0.0215, 0.02, 0.01, A);

// ---------- leg (left) ----------
cone('thighL', 'none', [0, 0, 0], [0, -0.43, 0], 0.07, 0.044, 0.02, G);
ell('thighL', 'quads', [0.006, -0.19, 0.047], [0.036, 0.175, 0.036], [2, 0, 0], 0.009, G);
ell('thighL', 'quads', [0.046, -0.215, 0.02], [0.034, 0.175, 0.05], [0, 0, 3], 0.009, G);
ell('thighL', 'quads', [-0.034, -0.33, 0.026], [0.03, 0.08, 0.036], [0, 0, -4], 0.009, G);
ell('thighL', 'adductors', [-0.04, -0.125, 0.0], [0.042, 0.15, 0.056], [0, 0, 6], 0.012, G);
ell('thighL', 'hamstrings', [0.027, -0.235, -0.044], [0.033, 0.17, 0.037], [0, 0, 0], 0.008, G);
ell('thighL', 'hamstrings', [-0.023, -0.235, -0.046], [0.032, 0.17, 0.036], [0, 0, 0], 0.008, G);
ell('kneeHL', 'none', [0, 0.002, 0.034], [0.027, 0.036, 0.022], [0, 0, 0], 0.014, G);
cone('shinL', 'none', [0, 0, 0], [0, -0.41, 0], 0.044, 0.029, 0.018, G);
ell('shinL', 'calves', [-0.021, -0.115, -0.031], [0.032, 0.1, 0.037], [0, 0, 0], 0.008, G);
ell('shinL', 'calves', [0.024, -0.105, -0.029], [0.029, 0.09, 0.035], [0, 0, 0], 0.008, G);
ell('shinL', 'calves', [0, -0.215, -0.02], [0.035, 0.11, 0.028], [0, 0, 0], 0.012, G);
ell('shinL', 'tibialis', [0.013, -0.135, 0.02], [0.024, 0.13, 0.024], [0, 0, 0], 0.012, G);
ell('footL', 'shoe', [0, -0.05, -0.03], [0.036, 0.05, 0.045], [0, 0, 0], 0.02, 'foot');
ell('footL', 'shoe', [0.002, -0.052, 0.045], [0.041, 0.045, 0.095], [14, 0, 0], 0.02, 'foot');
ell('footL', 'shoe', [0.003, -0.064, 0.13], [0.046, 0.034, 0.066], [0, 0, 0], 0.02, 'foot');
cone('footL', 'shoe', [0, 0.02, -0.004], [0, -0.04, -0.004], 0.04, 0.042, 0.012, 'foot');

const _v = new Vector3();
function primD(o, p, mirror) {
  const x = mirror ? -p.x : p.x;
  if (o.t === 'e') {
    _v.set(x - o.p.x, p.y - o.p.y, p.z - o.p.z).applyQuaternion(o.qi);
    const [a, b, c] = o.r;
    const k0 = Math.hypot(_v.x / a, _v.y / b, _v.z / c);
    const k1 = Math.hypot(_v.x / (a * a), _v.y / (b * b), _v.z / (c * c));
    return k1 < 1e-9 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1;
  }
  const px = x - o.a.x, py = p.y - o.a.y, pz = p.z - o.a.z;
  const h = Math.min(1, Math.max(0, (px * o.ba.x + py * o.ba.y + pz * o.ba.z) / o.len2));
  return Math.hypot(px - o.ba.x * h, py - o.ba.y * h, pz - o.ba.z * h) - (o.ra + (o.rb - o.ra) * h);
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

const footB = rig.b.footL, footQi = footB.q.clone().invert();
function groups(list, p) { // smooth union of a list, both sides near the centre line
  let d = 1e3;
  for (const o of list) {
    d = smin(d, primD(o, p, false), o.k * 1.6);
    if (p.x < 0.12) d = smin(d, primD(o, p, true), o.k * 1.6);
  }
  return d;
}
const isTorso = (o) => o.part !== 'arm' && o.part !== 'leg' && o.part !== 'foot';
const P = { torso: prims.filter(isTorso), arm: prims.filter((o) => o.part === 'arm'), leg: prims.filter((o) => o.part === 'leg'), foot: prims.filter((o) => o.part === 'foot') };
function sdf(p) {
  let d = groups(P.torso, p);
  d = smin(d, groups(P.arm, p), 0.05);
  d = smin(d, groups(P.leg, p), 0.05);
  // shoe: flat sole
  let f = groups(P.foot, p);
  const ly = _v.copy(p).sub(footB.p).applyQuaternion(footQi).y;
  f = Math.max(f, -(ly + DIM.ankle - 0.002));
  return Math.min(d, f);
}

// ---------- surface nets ----------
function surfaceNets(f, min, max, step) {
  const n = max.map((m, i) => Math.ceil((m - min[i]) / step) + 1);
  const val = new Float32Array(n[0] * n[1] * n[2]);
  const idx = (x, y, z) => x + n[0] * (y + n[1] * z);
  const p = new Vector3();
  for (let z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++) {
    p.set(min[0] + x * step, min[1] + y * step, min[2] + z * step);
    val[idx(x, y, z)] = f(p);
  }
  const vid = new Int32Array(val.length).fill(-1);
  const verts = [], tris = [];
  for (let z = 0; z < n[2] - 1; z++) for (let y = 0; y < n[1] - 1; y++) for (let x = 0; x < n[0] - 1; x++) {
    const c = [];
    let mask = 0;
    for (let i = 0; i < 8; i++) { const v = val[idx(x + (i & 1), y + ((i >> 1) & 1), z + (i >> 2))]; c.push(v); if (v < 0) mask |= 1 << i; }
    if (mask === 0 || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, cnt = 0;
    for (const [a, b] of EDGES) {
      if ((c[a] < 0) === (c[b] < 0)) continue;
      const t = c[a] / (c[a] - c[b]);
      sx += (a & 1) + ((b & 1) - (a & 1)) * t;
      sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
      sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t;
      cnt++;
    }
    vid[idx(x, y, z)] = verts.length;
    verts.push(new Vector3(min[0] + (x + sx / cnt) * step, min[1] + (y + sy / cnt) * step, min[2] + (z + sz / cnt) * step));
  }
  const quad = (a, b, c, d, flip) => { if (flip) tris.push(a, c, b, a, d, c); else tris.push(a, b, c, a, c, d); };
  for (let z = 1; z < n[2] - 1; z++) for (let y = 1; y < n[1] - 1; y++) for (let x = 1; x < n[0] - 1; x++) {
    const v0 = val[idx(x, y, z)] < 0;
    if (v0 !== val[idx(x + 1, y, z)] < 0) quad(vid[idx(x, y - 1, z - 1)], vid[idx(x, y, z - 1)], vid[idx(x, y, z)], vid[idx(x, y - 1, z)], !v0);
    if (v0 !== val[idx(x, y + 1, z)] < 0) quad(vid[idx(x - 1, y, z - 1)], vid[idx(x - 1, y, z)], vid[idx(x, y, z)], vid[idx(x, y, z - 1)], !v0);
    if (v0 !== val[idx(x, y, z + 1)] < 0) quad(vid[idx(x - 1, y - 1, z)], vid[idx(x, y - 1, z)], vid[idx(x, y, z)], vid[idx(x - 1, y, z)], !v0);
  }
  return { verts, tris };
}
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

const grad = (f, p, e = 0.0015) => {
  const q = p.clone(); const g = new Vector3();
  for (const k of ['x', 'y', 'z']) { q[k] = p[k] + e; const a = f(q); q[k] = p[k] - e; const b = f(q); q[k] = p[k]; g[k] = a - b; }
  return g.normalize();
};
function finish(f, verts) { // project onto the surface, normals and ambient occlusion
  const normals = [], ao = [];
  for (const p of verts) {
    let g = grad(f, p);
    p.addScaledVector(g, -Math.max(-0.002, Math.min(0.002, f(p))));
    g = grad(f, p, 0.005);
    normals.push(g);
    let occ = 0, w = 1;
    const q = new Vector3();
    for (const h of [0.008, 0.018, 0.034, 0.06]) { q.copy(p).addScaledVector(g, h); occ += w * Math.max(0, h - f(q)) / h; w *= 0.72; }
    ao.push(Math.max(0, Math.min(1, 1 - occ * 0.42)));
  }
  return { normals, ao };
}

// ---------- skinning ----------
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const BI = Object.fromEntries(BONES.map((b, i) => [b, i]));
function chain(w, share, t, a, h, b) { // split a joint transition into parent, half bone and child
  if (t < 0.5) { add(w, a, share * (1 - 2 * t)); add(w, h, share * 2 * t); } else { add(w, h, share * 2 * (1 - t)); add(w, b, share * (2 * t - 1)); }
}
const add = (w, b, v) => { if (v > 0) w.set(b, (w.get(b) || 0) + v); };
function twist(w, share, t, a, m, b) { if (t < 0.5) { add(w, a, share * (1 - 2 * t)); add(w, m, share * 2 * t); } else { add(w, m, share * 2 * (1 - t)); add(w, b, share * (2 * t - 1)); } }
const local = (bone, p) => p.clone().sub(rig.b[bone].p).applyQuaternion(rig.b[bone].q.clone().invert());

function weights(p) { // p on the left half
  const w = new Map();
  const dT = groups(P.torso, p), dA = groups(P.arm, p), dL = Math.min(groups(P.leg, p), groups(P.foot, p));
  let arm = ss(-0.045, 0.045, dT - dA);
  let leg = ss(-0.05, 0.055, dT - dL);
  const la = local('uarmL', p), ll = local('thighL', p);
  if (la.y > 0.05) arm *= 1 - ss(0.05, 0.09, la.y);
  if (p.y > 1.1 || (arm > 0.5 && la.y < -0.08)) leg = 0;
  if (leg > 0.5 && p.y < 0.85) arm = 0;
  if (p.y < 1.0) arm = la.y < -0.2 ? arm : 0;
  if (leg > 0 && ll.y > 0.05) leg *= 1 - ss(0.05, 0.12, ll.y);
  const torso = Math.max(0, 1 - arm - leg);
  if (torso > 0) {
    const ys = rig.b.spine.p.y, yc = rig.b.chest.p.y, yn = rig.b.neck.p.y, yh = rig.b.head.p.y;
    const a = ss(ys - 0.06, ys + 0.07, p.y), b = ss(yc - 0.07, yc + 0.07, p.y), c = ss(yn - 0.03, yn + 0.045, p.y), d = ss(yh - 0.03, yh + 0.035, p.y);
    add(w, 'pelvis', torso * (1 - a)); add(w, 'spine', torso * a * (1 - b)); add(w, 'neck', torso * c * (1 - d)); add(w, 'head', torso * d);
    const ch = torso * b * (1 - c);
    const cl = ss(0.05, 0.15, p.x) * ss(yc + 0.05, yc + 0.17, p.y); // shoulder girdle carries the outer upper torso
    add(w, 'clavL', ch * cl); add(w, 'chest', ch * (1 - cl));
  }
  if (arm > 0) {
    const e = ss(-0.045, 0.045, -la.y - DIM.upper);
    const up = arm * (1 - e);
    // the shoulder half bone fades out down the upper arm
    const h = 1 - ss(0.0, 0.085, -la.y);
    add(w, 'shoulderHL', up * h * 0.75);
    twist(w, up * (1 - h * 0.75), ss(0.06, 0.24, -la.y), 'uarmL', 'uarmML', 'uarmTL');
    const f = local('farmL', p);
    const half = e * (1 - e) * 4 * 0.5;
    // move part of the elbow blend to the half bone to keep volume
    if (half > 0) { for (const k of ['uarmTL', 'uarmML']) if (w.has(k)) w.set(k, w.get(k) * (1 - half)); add(w, 'elbowHL', up * half); }
    add(w, 'elbowHL', arm * e * half);
    twist(w, arm * e * (1 - half), ss(0.05, 0.235, -f.y), 'farmL', 'farmML', 'farmTL');
  }
  if (leg > 0) {
    const ls = local('shinL', p), lf = local('footL', p);
    const e = ss(-0.05, 0.05, -ll.y - DIM.thigh);
    const up = leg * (1 - e), half = e * (1 - e) * 4 * 0.55;
    const h = 1 - ss(0.0, 0.14, -ll.y);
    add(w, 'hipHL', up * h * 0.8);
    twist(w, up * (1 - h * 0.8) * (1 - half), ss(0.08, 0.34, -ll.y), 'thighL', 'thighML', 'thighTL');
    add(w, 'kneeHL', leg * half);
    const ft = ss(-0.03, 0.02, -ls.y - DIM.shin + 0.02);
    add(w, 'shinL', leg * e * (1 - half) * (1 - ft));
    const toe = ss(DIM.ball - 0.03, DIM.ball + 0.03, lf.z);
    add(w, 'footL', leg * e * (1 - half) * ft * (1 - toe));
    add(w, 'toeL', leg * e * (1 - half) * ft * toe);
  }
  return [...w];
}

/** Laplacian smoothing of the skin weights over the mesh, then the four strongest bones per vertex. */
function smoothWeights(V, T, rounds) {
  const nb = V.map(() => new Set());
  for (let i = 0; i < T.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { nb[T[i + a]].add(T[i + b]); nb[T[i + b]].add(T[i + a]); }
  const K = BONES.length;
  let cur = new Float32Array(V.length * K);
  V.forEach((v, i) => { for (const [b, x] of v.w) cur[i * K + BI[b]] += x; });
  for (let r = 0; r < rounds; r++) {
    const next = new Float32Array(cur.length);
    for (let i = 0; i < V.length; i++) {
      const n = nb[i].size || 1;
      for (const j of nb[i]) for (let k = 0; k < K; k++) next[i * K + k] += cur[j * K + k] / n * 0.6;
      for (let k = 0; k < K; k++) next[i * K + k] += cur[i * K + k] * 0.4;
    }
    cur = next;
  }
  V.forEach((v, i) => {
    const l = [];
    for (let k = 0; k < K; k++) if (cur[i * K + k] > 0.004) l.push([BONES[k], cur[i * K + k]]);
    l.sort((a, b) => b[1] - a[1]); l.length = Math.min(4, l.length);
    const s = l.reduce((q, x) => q + x[1], 0);
    v.w = l.map(([b, x]) => [b, x / s]);
  });
}

function muscleAt(p) {
  let a = [1e3, 0], b = [1e3, 0];
  for (const o of prims) {
    const d = Math.min(primD(o, p, false), p.x < 0.1 ? primD(o, p, true) : 1e3) + (o.m === 0 ? 0.0035 : 0);
    if (d < a[0]) { if (a[1] !== o.m) b = a; a = [d, o.m]; } else if (d < b[0] && o.m !== a[1]) b = [d, o.m];
  }
  return [a[1], b[1], 0.5 * (1 - ss(0, 0.007, b[0] - a[0]))];
}

// ---------- assemble ----------
console.time('body');
const half = surfaceNets((p) => sdf(p), [-STEP * 1.5, 0, -0.2], [0.68, 1.82, 0.24], STEP);
// weld the half at x = 0 and mirror
const remap = new Int32Array(half.verts.length).fill(-1);
let keep = [];
half.verts.forEach((v, i) => { if (v.x > -STEP * 0.6) { remap[i] = keep.length; keep.push(v); } });
const seam = keep.map((v) => v.x < STEP * 0.6);
const fin = finish(sdf, keep);
keep.forEach((v, i) => { if (seam[i]) { v.x = 0; fin.normals[i].x = 0; fin.normals[i].normalize(); } });
const tl = [];
for (let i = 0; i < half.tris.length; i += 3) {
  const t = [half.tris[i], half.tris[i + 1], half.tris[i + 2]].map((j) => (j < 0 ? -1 : remap[j]));
  if (t.some((j) => j < 0) || t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue;
  if (seam[t[0]] && seam[t[1]] && seam[t[2]]) continue;
  tl.push(t);
}
const N = keep.length;
const mir = new Int32Array(N); let total = N;
for (let i = 0; i < N; i++) mir[i] = seam[i] ? i : total++;
const swapSide = (b) => (/L$/.test(b) ? b.slice(0, -1) + 'R' : b);
const V = new Array(total);
for (let i = 0; i < N; i++) {
  let w = weights(keep[i]);
  const mus = muscleAt(keep[i]);
  if (seam[i]) { // centre vertices must not follow one side only
    const m = new Map();
    for (const [b, x] of w) { add(m, b, x / 2); add(m, swapSide(b), x / 2); }
    w = [...m];
  }
  V[i] = { p: keep[i], n: fin.normals[i], ao: fin.ao[i], w, mus };
  if (!seam[i]) {
    V[mir[i]] = { p: new Vector3(-keep[i].x, keep[i].y, keep[i].z), n: new Vector3(-fin.normals[i].x, fin.normals[i].y, fin.normals[i].z), ao: fin.ao[i], w: w.map(([b, x]) => [swapSide(b), x]), mus };
  }
}
const T = [];
for (const t of tl) { T.push(...t); T.push(mir[t[0]], mir[t[2]], mir[t[1]]); }
smoothWeights(V, T, 14);
console.timeEnd('body');
console.log('body', total, 'verts', T.length / 3, 'tris');

// ---------- hands (left, hand frame: -Y fingers, +Z thumb, -X palm) ----------
function handMesh(kind) {
  const L = [];
  const e = (c, r, rot, k) => L.push({ t: 'e', p: new Vector3(...c), qi: rq(rot).invert(), r, k });
  const c = (a, b, ra, rb, k) => { const A = new Vector3(...a), B = new Vector3(...b); L.push({ t: 'c', a: A, ba: B.clone().sub(A), len2: A.distanceToSquared(B), ra, rb, k }); };
  c([0, 0.03, 0], [0, -0.02, 0], 0.0225, 0.024, 0.012);
  if (kind === 'fist') {
    e([0.004, -0.058, 0.0], [0.019, 0.044, 0.042], [0, 0, 0], 0.012);
    for (let i = 0; i < 4; i++) {
      const z = 0.031 - i * 0.0205, l = [0, 0.003, 0.001, -0.006][i];
      const pts = [[0.004, -0.088, z], [-0.012, -0.112 - l, z], [-0.036, -0.114 - l, z], [-0.05, -0.096, z], [-0.044, -0.078, z], [-0.028, -0.066, z]];
      for (let j = 0; j < 5; j++) c(pts[j], pts[j + 1], 0.0112 - j * 0.0004, 0.0108 - j * 0.0004, 0.005);
    }
    c([-0.002, -0.035, 0.032], [-0.022, -0.055, 0.047], 0.014, 0.0125, 0.01);
    c([-0.022, -0.055, 0.047], [-0.05, -0.078, 0.04], 0.0125, 0.0105, 0.006);
    c([-0.05, -0.078, 0.04], [-0.058, -0.1, 0.028], 0.0105, 0.0095, 0.006);
  } else {
    e([0.0, -0.06, 0.0], [0.0165, 0.052, 0.043], [0, 0, 0], 0.012);
    const len = [0.07, 0.08, 0.074, 0.056];
    for (let i = 0; i < 4; i++) {
      const z = 0.031 - i * 0.0205, sp = (1.5 - i) * 0.006;
      c([0.001, -0.095, z], [-0.002, -0.095 - len[i] * 0.55, z + sp], 0.0102, 0.0095, 0.006);
      c([-0.002, -0.095 - len[i] * 0.55, z + sp], [-0.006, -0.095 - len[i], z + sp * 1.7], 0.0095, 0.008, 0.005);
    }
    c([0, -0.032, 0.03], [-0.004, -0.062, 0.058], 0.014, 0.0115, 0.01);
    c([-0.004, -0.062, 0.058], [-0.007, -0.094, 0.07], 0.0112, 0.009, 0.006);
  }
  const f = (p) => { let d = 1e3; for (const o of L) d = smin(d, primD(o, p, false), (o.k || 0.008) * 1.4); return d; };
  const m = surfaceNets(f, [-0.09, -0.21, -0.08], [0.05, 0.06, 0.1], 0.0052);
  const fi = finish(f, m.verts);
  console.log(kind, m.verts.length, 'verts');
  return { V: m.verts.map((p, i) => ({ p, n: fi.normals[i], ao: Math.max(0.35, fi.ao[i]) })), T: m.tris };
}
const fist = handMesh('fist'), open = handMesh('open');

// ---------- binary: JSON header + tightly packed attributes ----------
const chunks = []; let off = 0;
const push = (arr) => { const pad = (4 - (off % 4)) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); off += pad; } const at = off; const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength); chunks.push(b); off += b.length; return at; };
function pack(mesh, skin, scale) {
  const n = mesh.V.length;
  const pos = new Int16Array(n * 3), nor = new Int8Array(n * 4), si = skin && new Uint8Array(n * 4), sw = skin && new Uint8Array(n * 4), mu = skin && new Uint8Array(n * 4);
  mesh.V.forEach((v, i) => {
    pos.set([v.p.x, v.p.y - scale.oy, v.p.z].map((x) => Math.round(x / scale.s * 32767)), i * 3);
    nor.set([Math.round(v.n.x * 127), Math.round(v.n.y * 127), Math.round(v.n.z * 127), Math.round(v.ao * 127)], i * 4);
    if (skin) {
      let rest = 255;
      v.w.forEach(([b, x], j) => { si[i * 4 + j] = BI[b]; const q = j === v.w.length - 1 ? rest : Math.min(rest, Math.round(x * 255)); sw[i * 4 + j] = q; rest -= q; });
      mu.set([v.mus[0], v.mus[1], Math.round(v.mus[2] * 255), 0], i * 4);
    }
  });
  const idx = new Uint16Array(mesh.T);
  return { n, tris: mesh.T.length, scale, pos: push(pos), nor: push(nor), ...(skin && { si: push(si), sw: push(sw), mu: push(mu) }), idx: push(idx) };
}
if (total > 65535) throw new Error('too many vertices for 16 bit indices');
const head = {
  muscles: MUSCLES,
  body: pack({ V, T }, true, { s: 1, oy: 0.9 }),
  fist: pack(fist, false, { s: 0.25, oy: 0 }),
  open: pack(open, false, { s: 0.25, oy: 0 }),
};
const json = Buffer.from(JSON.stringify(head)); const jl = Buffer.alloc(4); jl.writeUInt32LE(json.length);
const jpad = Buffer.alloc((4 - (json.length % 4)) % 4, 32);
jl.writeUInt32LE(json.length + jpad.length);
const out = Buffer.concat([jl, json, jpad, ...chunks]);
writeFileSync(new URL('../img/body.bin', import.meta.url), out);
console.log('img/body.bin', (out.length / 1024).toFixed(0), 'KB');
