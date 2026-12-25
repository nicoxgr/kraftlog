// Full body lifts, carries and cardio.

import * as THREE from '../../../vendor/three.module.min.js';
import { Rig, DIM } from '../rig.js';
import { lerp, clamp, sin, cos, timeline, track, tracks } from './lib.js';

// ---------- helpers for the whole section ----------

const probe = new Rig(); // scratch rig, used by drive() to find out where a pose puts a point
const DEG = 180 / Math.PI;
const V3 = (a) => new THREE.Vector3(...a);
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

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
/** Feet under hips that may be too high for a flat sole: first the heels rise, then the feet leave the floor. */
const takeOff = (p, { x, y = 0, z = 0, yaw = 14, point = 50 }) => {
  const [, hy, hz] = p.pelvis.p, over = (tip) => { const [ay, az] = ankleOf({ foot: [x, y, z], tip }); return hy - ay - Math.sqrt(0.846 ** 2 - (x - DIM.hip[0]) ** 2 - (hz - az) ** 2); };
  let tip = 0, lift = 0, pitch = 0;
  if (over(0) > 0) {
    let lo = 0, hi = point; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (over(m) > 0) lo = m; else hi = m; }
    tip = hi; lift = Math.max(0, over(point));
    pitch = point * clamp(lift / 0.09); tip -= pitch * tip / point; // in the air the toes line up with the foot
  }
  return { foot: [x, y + lift + DIM.ball * sin(pitch), z + DIM.ball * (1 - cos(pitch))], pitch, tip, yaw };
};

/** Arm in the vertical plane of its shoulder, independent of the trunk. angle: 0 hangs down, 90 points forward, 180 up.
 *  out = how far the hand is outside the shoulder joint, len = distance from the shoulder. flat = open hand instead of a grip. */
const armAt = (rig, side, angle, { out = 0.02, len = 0.625, flat = false } = {}) => {
  const o = rig.b['uarm' + side].p, S = sin(angle), C = cos(angle), at = [Math.abs(o.x) + out, o.y - len * C, o.z + len * S];
  const a = { thumb: [-0.1 * S, S, C], pole: [0.5, -S, -C] };
  return flat ? { ...a, palm: at, fingers: [0, -C, S] } : { ...a, grip: at };
};

/** Pulls a flat hand towards the shoulder until the arm can reach it, for hands on their way to the floor. */
const inReach = (a, s, max = 0.56) => {
  const f = V3(a.fingers).normalize(), side = V3(a.thumb).cross(f).normalize(); // from the palm to the wrist, in the frame of the hand
  const d = V3(a.palm).addScaledVector(f, DIM.palm[1]).addScaledVector(side, -DIM.palm[0]).sub(s), l = d.length();
  if (l > max) a.palm = a.palm.map((v, i) => v - d.getComponent(i) * (1 - max / l));
};

// ---------- walking on the spot, the floor moves ----------

/** One leg of a walk. u: 0 = the foot lands, 1 = the same foot lands again. front, back: way of the sole relative to the hips.
 *  duty = share of the time on the ground, tip = [heel height on landing, on leaving], strike = toes up on landing. */
const gait = (u, { x = 0.1, front = 0.24, back = -0.3, duty = 0.62, lift = 0.05, strike = 12, tip = [0, 36], yaw = 6 } = {}) => {
  u -= Math.floor(u);
  const s = u / duty, w = clamp((u - duty) / (1 - duty)), v = (front - back) * (1 - duty) / duty;
  if (u < duty) { // straight back with the lane
    const pitch = -strike * (1 - smooth(s / 0.16));
    return { foot: [x, -0.05 * sin(pitch), lerp(front, back, s)], pitch, tip: lerp(tip[0], tip[1], smooth((s - 0.4) / 0.6)), yaw };
  }
  // in the air: leaves and lands with the speed of the lane
  const z = lerp(back, front, w * w * (3 - 2 * w)) - v * w * (1 - w) * ((1 - w) - 0.6 * w), pitch = -strike * smooth((w - 0.5) / 0.5);
  return { foot: [x, lift * sin(180 * w) ** 1.5 - 0.05 * sin(pitch), z], pitch, tip: lerp(tip[1], tip[0], smooth(w / 0.8)), yaw };
};
/** Distance covered by one full cycle (two steps) of a gait. */
const strideOf = ({ front = 0.24, back = -0.3, duty = 0.62 } = {}) => (front - back) / duty;
/** Hips, trunk and legs of a walking figure at phase u. The left foot lands at u = 0, the right one at 0.5.
 *  slope: degrees the ground rises towards the front, base: [y, z] of the ground under the hips. */
const walk = (u, { hip = 0.903, bob = 0.012, sway = 0.018, turn = 5, lean = 3, slope = 0, base = [0, 0], ...foot } = {}) => {
  const mid = u - (foot.duty || 0.62) / 2, left = cos(360 * mid), ahead = cos(360 * u); // left: 1 = the left leg carries, ahead: 1 = left foot in front
  const p = {
    pelvis: { p: [sway * left, base[0] + hip + bob * cos(720 * mid), base[1]], r: [lean, -turn * ahead, 2 * left] },
    spine: [0, 1 * left, turn * 0.8 * ahead], chest: [-lean * 0.5, 1 * left, turn * 0.8 * ahead], neck: [-lean * 0.4, 0, -turn * 0.6 * ahead],
    legL: onSlope(gait(u, foot), slope, base), legR: onSlope(gait(u + 0.5, foot), slope, base),
  };
  reachFeet(p);
  return p;
};
/** Lane with cross lines that moves backwards. Returns set(metres). */
const lane = (k, { gap, n = 7, w = 0.95, y = 0, z = 0, m = 'mat', line = 'accent', parent }) => {
  const L = n * gap;
  k.box(w, 0.004, L, [0, y, z], { m, parent });
  const bars = Array.from({ length: n }, () => { const b = k.box(w, 0.004, 0.022, [0, y + 0.0012, 0], { m: line, parent }); b.castShadow = false; return b; });
  return (d) => bars.forEach((b, i) => { b.position.z = z + L / 2 - ((d + i * gap) % L); });
};

/** Loaded walk with heavy dumbbells. sides: 'LR' or 'L' for the one-sided carry, where the trunk has to resist the pull. */
function carry({ sides = 'LR' } = {}) {
  const both = sides === 'LR', foot = both ? { front: 0.2, back: -0.27 } : { front: 0.22, back: -0.28 }, S = strideOf(foot), T = 1.25;
  const tl = timeline(both ? [[1.4, 'Schultern tief, Brust raus'], [2.8, 'Kurze, kontrollierte Schritte'], [3 * T, 'Griff fest, Bauch angespannt']]
    : [[1.4, 'Aufrecht bleiben, nicht kippen'], [2.8, 'Ruhig und gerade gehen'], [3 * T, 'Rumpf fest, Schultern gerade']]);
  let move;
  return {
    view: both ? { yaw: 42, pitch: 9, alt: 100 } : { yaw: 28, pitch: 8, alt: 90 }, thumb: 0.02,
    poses: tl.poses, seq: tl.seq,
    drive(p) {
      const t = tl.now(p), u = t / T;
      Object.assign(p, walk(u, { ...foot, x: 0.095, hip: 0.908, sway: 0.014, turn: 4, lean: 2 }));
      const rig = probe.solve(p), sway = cos(360 * u);
      p.armL = armAt(rig, 'L', 1 - 2 * sway, { out: 0.105, len: 0.645 });
      p.armR = both ? armAt(rig, 'R', 1 + 2 * sway, { out: 0.105, len: 0.645 }) : armAt(rig, 'R', 3 + 13 * sway, { out: 0.1, len: 0.6 });
      move(S * u);
    },
    gear(k) { k.dumbbells({ sides, r: 0.088, w: 0.1, handle: 0.135 }); move = lane(k, { gap: S / 2, n: 6 }); },
  };
}

/** Pushing a loaded sled: long arms, the body one line, short powerful steps on the balls of the feet. */
function sledPush() {
  const foot = { front: -0.02, back: -0.64, duty: 0.6, lift: 0.07, strike: 0, tip: [24, 52], yaw: 5, x: 0.11 }, S = strideOf(foot), T = 1.35, hand = [0.235, 0.96, 0.965];
  const tl = timeline([[1.4, 'Körper schräg, Arme lang'], [2.8, 'Kräftig vom Vorfuß abdrücken'], [3 * T, 'Rücken gerade, Hüfte tief']]);
  let move;
  return {
    view: { yaw: 72, pitch: 9, pad: 0.12, alt: 25, include: [[0, 0.1, 2.05]] }, thumb: 0.05,
    poses: tl.poses, seq: tl.seq,
    drive(p) {
      const u = tl.now(p) / T;
      Object.assign(p, walk(u, { ...foot, hip: 0.8, bob: 0.01, sway: 0.012, turn: 4, lean: 50 }));
      p.spine[0] = 2; p.chest[0] = 0; p.neck = [-28, 0, 0];
      p.arms = { grip: hand, thumb: [0, 1, 0], pole: [0.7, -1, 0] };
      move(S * u);
    },
    gear(k) {
      const [x, , z] = hand;
      for (const s of [-1, 1]) {
        k.beams([[s * 0.32, 0.03, z - 0.12], [s * 0.32, 0.03, z + 0.9], [s * 0.32, 0.12, z + 1.04]], 0.055);
        k.beam([s * x, 0.05, z], [s * x, 0.62, z], 0.05); k.rod([s * x, 0.6, z], [s * x, 1.12, z], 0.021); k.disc([s * x, 1.12, z], 0.024, 0.012, [0, 1, 0], 'accent');
        k.beam([s * x, 0.55, z], [s * 0.05, 0.1, z + 0.5], 0.035, 'dark');
      }
      for (const d of [0, 0.5, 0.86]) k.beam([-0.32, 0.06, z + d], [0.32, 0.06, z + d], 0.055);
      k.rod([0, 0.06, z + 0.5], [0, 0.5, z + 0.5], 0.025);
      for (let i = 0; i < 4; i++) { const y = 0.115 + i * 0.05; k.disc([0, y, z + 0.5], 0.22, 0.045, [0, 1, 0], 'rubber'); k.disc([0, y, z + 0.5], 0.085, 0.051, [0, 1, 0], 'accent'); }
      move = lane(k, { gap: S / 2, n: 6, w: 1, z: 0.55 });
    },
  };
}

// ---------- ropes, ball, body weight ----------

/** Flexible rope as one mesh. set(points, ref) bends it, the number of points must stay the same. ref: a direction the rope never runs in, sideways by default. */
const rope = (k, n, r = 0.019, m = 'rubber') => {
  const R = 8, g = new THREE.BufferGeometry(), pos = new Float32Array(n * (R + 1) * 3), nor = new Float32Array(pos.length), idx = [];
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < R; j++) { const a = i * (R + 1) + j, b = a + R + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx);
  const o = k.mesh(g, m); o.frustumCulled = false;
  const t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);
  o.userData.set = (P, ref = X) => {
    P.forEach((p, i) => {
      t.subVectors(P[Math.min(i + 1, n - 1)], P[Math.max(i - 1, 0)]).normalize();
      a.copy(ref).addScaledVector(t, -t.dot(ref)).normalize(); b.crossVectors(t, a);
      for (let j = 0; j <= R; j++) {
        const c = Math.cos(j / R * 2 * Math.PI), s = Math.sin(j / R * 2 * Math.PI), q = (i * (R + 1) + j) * 3;
        const nx = a.x * c + b.x * s, ny = a.y * c + b.y * s, nz = a.z * c + b.z * s;
        nor[q] = nx; nor[q + 1] = ny; nor[q + 2] = nz; pos[q] = p.x + nx * r; pos[q + 1] = p.y + ny * r; pos[q + 2] = p.z + nz * r;
      }
    });
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  };
  return o;
};

/** Alternating waves with two heavy ropes from a quarter squat. */
function battleRopes() {
  const T = 0.75, far = 2.75, speed = 1.25; // seconds per wave, anchor, speed of the wave along the rope
  const tl = timeline([[1.5, 'Knie gebeugt, Rumpf fest'], [3, 'Arme schnell im Wechsel'], [4.5, 'Wellen bis zum Anker']]);
  const wave = (t, s) => s * sin(360 * t / T); // -1 .. 1, left and right hand opposite
  return {
    view: { yaw: 52, pitch: 12, pad: 0.1, alt: 100, include: [[0.2, 0, far + 0.2], [-0.2, 0, far + 0.2]] }, thumb: T / 4,
    poses: tl.poses, seq: tl.seq,
    drive(p) {
      const t = tl.now(p), w = wave(t, 1); p.time = t;
      p.pelvis = { p: [0, 0.765 + 0.008 * cos(720 * t / T), -0.17], r: [27, 0, 0] }; p.spine = [2, 0, -2 * w]; p.chest = [-3, 0, -5 * w]; p.neck = [-14, 0, 5 * w];
      p.legs = { foot: [0.19, 0, 0], yaw: 18 };
      const arm = (h) => { const a = 48 + 14 * h; return { grip: [0.2, 0.93 + 0.2 * h, 0.42 + 0.03 * h], thumb: [-0.1, sin(a), cos(a)], fingers: [0, -cos(a), sin(a)], pole: [0.45, -1, -0.6] }; };
      p.armL = arm(w); p.armR = arm(-w);
    },
    gear(k) {
      const n = 64, pts = Array.from({ length: n }, () => new THREE.Vector3());
      for (const s of ['L', 'R']) {
        const x = s === 'L' ? 1 : -1, o = rope(k, n), end = k.rod([0, 0, 0], [0, 1, 0], 0.024, 'accent');
        k.onAfter((rig, { time = 0 }) => {
          const h = rig.grip(s), d = rig.thumb(s), L = far - h.z;
          end.userData.setEnds(h.clone().addScaledVector(d, -0.085), h.clone().addScaledVector(d, -0.055));
          pts.forEach((p, i) => {
            const q = i / (n - 1), z = q * L, sag = 0.93 * (1 - clamp(q / 0.62)) ** 1.9; // resting line of the rope, on the floor from about 60 %
            const amp = 0.2 * (1 - smooth((q - 0.35) / 0.65)) * (1 - 0.25 * smooth(q / 0.4));
            const y = sag + amp * wave(time - z / speed, x), near = Math.exp(-z / 0.09); // near: leaves the hand in the direction of the grip
            const free = 0.02 + 0.035 * Math.log(1 + Math.exp((y + 0.05 - 0.02) / 0.035));
            p.set(lerp(h.x, x * 0.07, smooth(q)) + d.x * z * near, free + (h.y - 0.93 - 0.2 * wave(time, x)) * near + d.y / d.z * z * near, h.z + z);
          });
          pts[0].copy(h).addScaledVector(d, -0.06);
          o.userData.set(pts);
        });
      }
      k.box(0.34, 0.03, 0.2, [0, 0.015, far + 0.06], { m: 'dark' }); k.tube([[-0.11, 0.02, far + 0.02], [-0.1, 0.09, far + 0.02], [0.1, 0.09, far + 0.02], [0.11, 0.02, far + 0.02]], 0.014, 'steel');
    },
  };
}

/** Overhead slam with a heavy ball that hardly bounces. */
function medBallSlam() {
  const r = 0.135, floor = [r, 0.395], out = 1.62, hit = 1.73; // ball leaves the hands, ball hits the floor
  const tl = timeline([[0.45, 'Ball vom Boden greifen'], [1.15, 'Über Kopf, ganz lang machen'], [1.75, 'Mit dem ganzen Körper schmettern'], [2.7, 'In die Hocke, Ball aufnehmen'], [3, 'Rücken gerade halten']]);
  const body = (t) => {
    const [y, z, lean, spine, chest, neck] = tracks(t, [
      [0, 0.45, -0.29, 53, 6, 4, -32], [0.12, 0.45, -0.29, 53, 6, 4, -32], [0.7, 0.86, -0.1, 22, 0, 0, -12], [1.08, 1.02, 0.045, 0, -5, -8, -6], [1.28, 1.02, 0.045, -1, -8, -10, -4],
      [1.5, 0.92, -0.05, 22, 14, 12, -6], [1.68, 0.8, -0.2, 46, 20, 14, -10], [1.95, 0.76, -0.23, 52, 14, 10, -14], [2.55, 0.45, -0.29, 53, 6, 4, -32], [3, 0.45, -0.29, 53, 6, 4, -32]]);
    const p = { pelvis: { p: [0, y, z], r: [lean, 0, 0] }, spine: [spine, 0, 0], chest: [chest, 0, 0], neck: [neck, 0, 0] };
    p.legs = takeOff(p, { x: 0.2, yaw: 20, point: 42 });
    const rig = probe.solve(p), s = rig.b.uarmL.p;
    const angle = track(t, [0.1, 26], [0.6, 40], [1.08, 176], [1.28, 184], [1.45, 140], [out, 62], [1.8, 18], [2.1, 14]), len = track(t, [0.1, 0.58], [0.55, 0.44], [0.8, 0.44], [1.08, 0.685], [1.3, 0.685], [1.45, 0.62], [out, 0.6], [2.2, 0.56]);
    const w = track(t, [0.02, 1], [0.4, 0], [2.1, 0], [2.55, 1]), x = r + track(t, [out, 0], [1.75, 0.03], [2.3, 0.07], [2.55, 0]) - 0.004;
    const S = sin(angle), C = cos(angle), at = [s.y - len * C, s.z + len * S];
    p.arms = { palm: [x, lerp(at[0], floor[0], w), lerp(at[1], floor[1], w)], fingers: [0, lerp(-C, -0.75, w), lerp(S, 0.65, w)], thumb: [0, lerp(S, 0.65, w), lerp(C, 0.75, w)], pole: [1, -0.4 * S - 0.3, -0.6 * C] };
    p.hands = 'open';
    return p;
  };
  return {
    view: { yaw: 52, pitch: 9, pad: 0.1, alt: 100 }, thumb: 1.15,
    poses: tl.poses, seq: tl.seq,
    drive(p) {
      const t = tl.now(p), held = t <= out || t >= 2.55; Object.assign(p, body(t));
      if (held) p.ball = p.arms.palm.slice(1);
      else {
        const [y, z] = body(out).arms.palm.slice(1), u = clamp((t - out) / (hit - out)), up = clamp((t - hit) / 0.24);
        p.ball = [t < hit ? lerp(y, floor[0], u * (0.8 + 0.2 * u)) : floor[0] + 0.2 * up * (1 - up), lerp(z, floor[1], u)];
      }
    },
    gear(k) {
      const g = k.groupAt(), b = k.mesh(new THREE.SphereGeometry(r, 30, 22), 'rubber', g);
      for (const q of [0, 90]) { const l = k.mesh(new THREE.TorusGeometry(r, 0.004, 8, 48), 'accent', g); l.rotation.set(0, q * Math.PI / 180, 0); }
      b.castShadow = true;
      k.onAfter((rig, { ball = floor }) => g.position.set(0, ...ball));
    },
  };
}

/** Burpee: squat, jump back into the plank, chest to the floor, up, feet forward, jump. */
function burpee() {
  const x = 0.17, hands = [0.215, 0, 0.42], back = -1.02, legs = 0.846;
  const tl = timeline([[0.75, 'Hände auf den Boden setzen'], [1.2, 'Füße nach hinten springen'], [1.85, 'Brust bis zum Boden senken'], [2.45, 'Körper gerade hochdrücken'], [2.95, 'Füße nach vorn springen'], [3.4, 'Explosiv hoch, Arme gestreckt'], [4.2, 'Weich landen, aufrichten']]);
  const [ay, az] = ankleOf({ foot: [0, 0, back], tip: 74 });
  const line = (a) => [ay + legs * sin(a), az + legs * cos(a), 90 - a]; // hips and lean of a straight body, a = angle to the floor
  return {
    view: { yaw: 66, pitch: 9, pad: 0.1, alt: 20 }, thumb: 1.25,
    poses: tl.poses, seq: tl.seq,
    drive(p) {
      const t = tl.now(p), top = 17.8, up = line(top), squat = [0.42, -0.2, 72];
      const plank = track(t, [1.2, top], [1.36, top], [1.85, 1.6], [1.95, 1.6], [2.45, top]);
      const [y, z, lean, neck, sp] = tracks(t, [
        [0, 0.932, -0.01, 2, 0, 0], [0.1, 0.932, -0.01, 2, 0, 0], [0.42, 0.68, -0.2, 40, -12, 4], [0.74, ...squat, -30, 6], [0.84, ...squat, -30, 6], [1.0, 0.485, -0.13, 82, -26, 4], [1.18, ...up, -8, 0],
        [2.5, ...up, -8, 0], [2.7, 0.49, -0.12, 82, -22, 5], [2.9, ...squat, -30, 6], [3.02, 0.6, -0.17, 42, -16, 4], [3.2, 0.95, 0.01, 6, -4, 0], [3.42, 1.17, 0.03, 0, -2, -2], [3.64, 0.95, 0.01, 4, 0, 0], [3.8, 0.8, -0.1, 20, -6, 2], [4.1, 0.932, -0.01, 2, 0, 0]]);
      const flat = t > 1.18 && t < 2.5, [ly, lz, ll] = line(plank);
      p.pelvis = { p: flat ? [0, ly, lz] : [0, y, z], r: [flat ? ll : lean, 0, 0] };
      p.spine = [sp, 0, 0]; p.chest = [sp * 0.6, 0, 0]; p.neck = [flat ? -8 - 6 * (1 - plank / top) : neck, 0, 0];
      if (t < 0.84 || t > 2.88) p.legs = takeOff(p, { x, yaw: 12, point: 46 });
      if (t > 2.88) p.legs.tip = Math.max(p.legs.tip, track(t, [2.9, 22], [3.08, 0])); // the heels come down after the jump forward
      if (t < 2.9 && t > 0.4) { // feet in the squat, on their way and in the plank
        const go = track(t, [0.84, 0], [1.16, 1], [2.5, 1], [2.86, 0]), hop = 0.07 * (sin(180 * clamp((t - 0.84) / 0.32)) + sin(180 * clamp((t - 2.5) / 0.36)));
        p.legs = { foot: [lerp(x, 0.11, go), hop, back * go], yaw: 12 - 8 * go, tip: track(t, [0.45, 0], [0.74, 22], [0.84, 22], [1.14, 74], [2.5, 74], [2.86, 22], [2.9, 22]) };
      }
      const shrug = track(t, [0.1, 0], [0.72, 6], [1.2, 8], [2.5, 8], [2.9, 6], [3.1, 10], [3.4, 24], [3.55, 24], [4.1, 0]);
      const s = probe.solve({ ...p, arms: { auto: false, shrug } }).b.uarmL.p;
      const w = track(t, [0.4, 0], [0.72, 1], [2.76, 1], [3.16, 0]), angle = track(t, [0, 4], [0.1, 4], [0.7, 55], [2.9, 40], [3.4, 172], [3.55, 172], [4.1, 4]), len = track(t, [0, 0.62], [3, 0.6], [3.35, 0.695], [3.5, 0.695], [3.9, 0.6], [4.2, 0.62]), S = sin(angle), C = cos(angle);
      const to = [s.x + 0.03, s.y - len * C, s.z + len * S], deep = 1 - (flat ? plank / top : 1), m = (a, b) => a.map((v, i) => lerp(v, b[i], w));
      p.arms = { palm: m(to, hands), fingers: m([0, -C, S], [-0.05, 0, 1]), thumb: m([0, S, C], [-1, 0, -0.05]), pole: m([0.5, -S, -C], [lerp(0.7, 0.8, deep), lerp(0, 0.7, deep), -1]),
        auto: false, shrug };
      inReach(p.arms, s);
      p.hands = 'open';
    },
  };
}

// ---------- weightlifting: from the floor to the shoulders and overhead ----------

/** Bar on the front of the shoulders, close to the neck, elbows high in front of it. */
const RACK = { grip: [0.31, 0.285, 0.07], pole: [0, -0.3, 0.95], turn: 192 };
/** Fingers of a hand around a bar. The bar is the axis: 0 = hand hangs down, 90 = points forward, 180 = up, a little more = bent back under the bar.
 *  Always given with these grips, because the hand turns by more than half a circle and the solver would take the short way. */
const wrap = (a) => [0, -cos(a), sin(a)];
/** A hold written in chest space, as world coordinates of the left side. */
const inChest = (rig, { grip, pole }) => ({ grip: rig.resolve(grip, 1, 'chest').toArray(), pole: rig.resolve(pole, 1, 'chest', true).toArray() });
/** Grip straight below the shoulder on a long arm, at a given x and z. */
const below = (s, x, z, len = 0.645) => [x, s.y - Math.sqrt(len * len - (x - s.x) ** 2 - (z - s.z) ** 2), z];
/** Highest grip above the shoulders that still leaves the elbows a little soft. z relative to the shoulder. */
const above = (p, x, dz, arm) => {
  const s = probe.solve({ ...p, arms: {} }).b.uarmL.p, at = (y) => [x, s.y + y, s.z + dz]; let lo = 0.5, hi = 0.8;
  for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (probe.solve({ ...p, arms: { ...arm, grip: at(m) } }).miss > 0) hi = m; else lo = m; }
  return at(lo - 0.013);
};
/** Moves the hips forward or back until the world point `z` of the pose lies at `line`. */
const plumb = (p, line, point) => { p.pelvis.p[2] += line - point(probe.solve(p)); };
/** Body of a lift: hips, lean, extra spine flexion, shrug. Heels rise when the hips get higher than the legs are long. */
const lifter = ([y, z, lean, shrug = 0], feet) => {
  const p = { pelvis: { p: [0, y, z], r: [lean, 0, 0] }, spine: [0, 0, 0], chest: [-2, 0, 0], neck: [-lean * 0.45, 0, 0], arms: { shrug } };
  p.legs = takeOff(p, feet);
  return p;
};

/** Barbell from the floor onto the shoulders in one pull: slow to the knee, then an explosive hip extension and a shallow catch. */
function powerClean() {
  const x = 0.31;
  const tl = timeline([[0.95, 'Rücken gerade, Stange eng hoch'], [1.5, 'Hüfte explosiv strecken'], [1.95, 'Unter die Stange, Ellbogen vor'], [2.9, 'Aufstehen'], [3.65, 'Kontrolliert zur Hüfte ablassen'], [4.7, 'Hüfte zurück, sauber absetzen'], [5.1, 'Rücken fest, Arme lang']]);
  return {
    view: { yaw: 58, pitch: 9, pad: 0.1, alt: 15, include: [[0.8, 0, 0.3], [-0.8, 0, 0.3]] }, thumb: 1.95,
    poses: tl.poses, seq: tl.seq,
    drive(p) {
      const t = tl.now(p);
      const [y, z, lean, shrug, bz] = tracks(t, [
        [0, 0.582, -0.275, 57, 0, 0.102], [0.1, 0.582, -0.275, 57, 0, 0.102], [0.9, 0.775, -0.25, 51, 0, 0.085], [1.2, 0.86, -0.085, 21, 0, 0.105], [1.42, 0.99, 0.03, -5, 10, 0.136], [1.54, 0.985, 0.03, -4, 16, 0.145],
        [1.72, 0.84, -0.07, 6, 4, 0.13], [1.92, 0.765, -0.13, 13, 0, 0.13], [2.04, 0.765, -0.13, 13, 0, 0.13], [2.6, 0.93, -0.02, 0, 0, 0.13], [2.95, 0.93, -0.02, 0, 0, 0.13], [3.2, 0.9, -0.05, 4, 0, 0.13], [3.5, 0.915, -0.04, 8, 0, 0.115], [3.75, 0.9, -0.1, 22, 0, 0.108], [4.1, 0.8, -0.24, 48, 0, 0.09], [4.62, 0.582, -0.275, 57, 0, 0.102]]);
      const wide = track(t, [1.55, 0], [1.8, 1], [4.1, 1], [4.6, 0]), hop = 0.03 * sin(180 * clamp((t - 1.55) / 0.27));
      Object.assign(p, lifter([y, z, lean, shrug], { x: 0.12 + 0.045 * wide, y: hop, yaw: 10 + 10 * wide, point: 40 }));
      const rig = probe.solve(p), s = rig.b.uarmL.p, rack = inChest(rig, RACK), low = below(s, x, bz);
      const w = track(t, [1.46, 0], [1.6, 0.3], [1.93, 1], [2.98, 1], [3.36, 0.3], [3.54, 0]);
      // the elbows turn around the bar: behind it, out, beside the ribs under it and through to the front
      p.arms = {
        shrug, thumb: [-1, 0, 0], grip: [x, lerp(low[1], rack.grip[1], w), lerp(low[2], rack.grip[2], w) + track(w, [0, 0], [0.35, 0.05], [0.7, 0.14], [1, 0])],
        fingers: wrap(track(w, [0, Math.atan2(low[2] - s.z, s.y - low[1]) * DEG], [0.35, 30], [0.6, 85], [0.8, 145], [1, RACK.turn])),
        pole: tracks(w, [[0, 0.35, 0, -1], [0.35, 0.7, 0, -0.7], [0.6, 0.5, -0.5, -0.7], [0.8, 0.12, -1, -0.2], [0.92, 0.1, -0.8, 0.6], [1, ...rack.pole]]),
      };
    },
    gear(k) { k.barbell({ plates: [0.225, 0.18] }); },
  };
}

/** Grip above the shoulder on a long arm, at a given x and z. */
const over = (s, x, z, len = 0.65) => [x, s.y + Math.sqrt(len * len - (x - s.x) ** 2 - (z - s.z) ** 2), z];

/** Barbell from the floor overhead in one pull: wide grip, hip extension, then a deep catch with long arms. */
function snatch() {
  const x = 0.47, line = 0.045;
  const tl = timeline([[0.95, 'Rücken gerade, Stange eng hoch'], [1.5, 'Hüfte explosiv strecken'], [2.0, 'Unter die Stange, Arme strecken'], [3.1, 'Mit gestreckten Armen aufstehen'], [3.95, 'Kontrolliert zur Hüfte ablassen'], [5.0, 'Hüfte zurück, sauber absetzen'], [5.4, 'Rücken fest, Arme lang']]);
  return {
    view: { yaw: 58, pitch: 9, pad: 0.1, alt: 15, include: [[0.8, 0, 0.3], [-0.8, 0, 0.3], [0.8, 2.3, 0.1], [-0.8, 2.3, 0.1]] }, thumb: 2.05,
    poses: tl.poses, seq: tl.seq,
    drive(p) {
      const t = tl.now(p);
      const [y, z, lean, shrug, bz] = tracks(t, [
        [0, 0.54, -0.285, 60, 0, 0.102], [0.1, 0.54, -0.285, 60, 0, 0.102], [0.9, 0.76, -0.27, 55, 0, 0.085], [1.2, 0.86, -0.095, 23, 0, 0.105], [1.42, 0.99, 0.03, -5, 10, 0.136], [1.54, 0.985, 0.03, -4, 14, 0.15],
        [1.75, 0.66, -0.12, 18, 4, 0.12], [1.97, 0.4, -0.2, 28, 2, line], [2.12, 0.4, -0.2, 28, 2, line], [2.75, 0.932, -0.012, 2, 4, line], [3.1, 0.932, -0.012, 2, 4, line], [3.4, 0.9, -0.05, 4, 0, 0.12], [3.7, 0.915, -0.04, 8, 0, 0.12], [3.95, 0.9, -0.1, 22, 0, 0.11], [4.35, 0.79, -0.25, 50, 0, 0.09], [4.92, 0.54, -0.285, 60, 0, 0.102]]);
      const wide = track(t, [1.55, 0], [1.8, 1], [4.3, 1], [4.9, 0]), hop = 0.03 * sin(180 * clamp((t - 1.55) / 0.27));
      Object.assign(p, lifter([y, z, lean, shrug], { x: 0.12 + 0.06 * wide, y: hop, yaw: 10 + 14 * wide, point: 40 }));
      const s = probe.solve(p).b.uarmL.p, low = below(s, x, bz, 0.636), top = over(s, x, bz);
      const w = track(t, [1.44, 0], [1.62, 0.36], [1.9, 1], [3.12, 1], [3.55, 0.3], [3.75, 0]);
      p.arms = {
        shrug, thumb: [-1, 0, 0], grip: [x, lerp(low[1], top[1], w), bz + track(w, [0, 0], [0.4, 0.07], [0.75, 0.12], [1, 0])],
        fingers: wrap(track(w, [0, Math.atan2(low[2] - s.z, s.y - low[1]) * DEG], [0.35, 30], [0.6, 85], [0.8, 145], [1, 190])),
        pole: tracks(w, [[0, 0.35, 0, -1], [0.35, 1, 0.6, -0.4], [0.6, 1, 0.1, -0.5], [0.8, 1, -0.6, -0.2], [1, 1, -0.6, -0.2]]),
      };
    },
    gear(k) { k.barbell({ plates: [0.225] }); },
  };
}

/** Deep front squat that runs straight into an overhead press. */
function thruster() {
  const x = 0.31, line = 0.05, feet = { x: 0.17, yaw: 24, point: 40 }, push = { thumb: [-1, 0, 0], fingers: wrap(RACK.turn), pole: [0.7, -0.4, 0.8] };
  const tl = timeline([[1.3, 'Tief beugen, Ellbogen hoch'], [2.1, 'Explosiv aufstehen'], [2.6, 'Schwung direkt über Kopf nutzen'], [3.5, 'Stange zu den Schultern senken'], [3.8, 'Bauch fest, Ellbogen vor']]);
  const body = (t) => {
    const [y, lean] = tracks(t, [[0, 0.93, 1], [0.1, 0.93, 1], [1.25, 0.37, 20], [1.38, 0.37, 20], [1.75, 0.68, 17], [2.12, 0.945, 0], [2.3, 0.94, -1], [2.7, 0.935, 0], [3.3, 0.9, 3], [3.7, 0.93, 1]]);
    const p = lifter([y, 0, lean], feet); p.legs = { foot: [feet.x, 0, 0], yaw: feet.yaw };
    plumb(p, line, (r) => r.resolve(RACK.grip, 1, 'chest').z);
    p.legs = takeOff(p, feet); return p;
  };
  const top = above(body(2.7), x, 0.035, push);
  return {
    view: { yaw: 52, pitch: 9, pad: 0.1, alt: 15, include: [[0.8, 2.3, 0.1], [-0.8, 2.3, 0.1]] }, thumb: 1.3,
    poses: tl.poses, seq: tl.seq,
    drive(p) {
      const t = tl.now(p), w = track(t, [1.92, 0], [2.55, 1], [2.8, 1], [3.45, 0]); Object.assign(p, body(t));
      const rack = inChest(probe.solve(p), RACK);
      p.neck[0] += track(w, [0, 0], [0.35, -16], [0.7, -4], [1, 4]);
      p.arms = { thumb: [-1, 0, 0], grip: [x, lerp(rack.grip[1], top[1], w), lerp(rack.grip[2], top[2], w) + 0.05 * track(w, [0, 0], [0.3, 1], [0.75, 0.3], [1, 0])], fingers: push.fingers, pole: tracks(w, [[0, ...rack.pole], [0.3, 0.2, -0.6, 0.8], [1, ...push.pole]]) };
    },
    gear(k) { k.barbell({ plates: [0.19, 0.15] }); },
  };
}

/** Two dumbbells from the shins to the shoulders and overhead, palms facing each other all the way. */
function cleanPress() {
  const feet = { x: 0.15, yaw: 14, point: 34 }, rackAt = { grip: [0.235, 0.31, 0.13], pole: [0.35, -1, 0.35] }, push = { thumb: [0, 0, -1], pole: [0.8, -0.3, 0.7] };
  const tl = timeline([[0.95, 'Kraftvoll aus der Hüfte ziehen'], [1.6, 'Hanteln zu den Schultern führen'], [2.5, 'Über Kopf drücken'], [3.4, 'Zurück auf die Schultern'], [4.0, 'Hanteln nah am Körper senken'], [4.9, 'Hüfte zurück, Rücken gerade']]);
  const body = (t) => lifter(tracks(t, [
    [0, 0.64, -0.26, 50, 0], [0.12, 0.64, -0.26, 50, 0], [0.62, 0.83, -0.13, 28, 0], [0.92, 0.975, 0.015, -3, 10], [1.04, 0.97, 0.015, -3, 12], [1.32, 0.84, -0.07, 6, 0], [1.42, 0.84, -0.07, 6, 0], [1.8, 0.932, -0.01, 0, 0],
    [3.4, 0.932, -0.01, 0, 0], [3.65, 0.9, -0.03, 4, 0], [4.0, 0.92, -0.04, 8, 0], [4.7, 0.64, -0.26, 50, 0]]), feet);
  const top = above(body(2.5), 0.185, 0.02, push);
  return {
    view: { yaw: 42, pitch: 9, pad: 0.11, alt: 90 }, thumb: 2.55,
    poses: tl.poses, seq: tl.seq,
    drive(p) {
      const t = tl.now(p), w = track(t, [0.98, 0], [1.4, 1], [3.42, 1], [3.95, 0]), o = track(t, [1.75, 0], [2.42, 1], [2.72, 1], [3.35, 0]); Object.assign(p, body(t));
      const { shrug } = p.arms, rig = probe.solve(p), s = rig.b.uarmL.p, rack = inChest(rig, rackAt), low = below(s, 0.285, s.z + track(p.pelvis.r[0], [0, 0.015], [50, 0.02]));
      const turn = 180 * track(w, [0, 0], [0.35, 0.22], [1, 1]), at = low.map((v, i) => lerp(v, rack.grip[i], w)); at[2] += 0.14 * sin(180 * w); at[0] += 0.02 * sin(180 * w);
      p.arms = { shrug, grip: at.map((v, i) => lerp(v, top[i], o)), thumb: [0, sin(turn), cos(turn)], pole: o ? tracks(o, [[0, ...rack.pole], [1, ...push.pole]]) : tracks(w, [[0, 0.5, 0, -1], [0.4, 0.8, 0.1, -0.7], [0.75, 0.9, -0.8, -0.1], [1, ...rack.pole]]) };
      p.neck[0] -= 6 * o * (1 - o) * 4;
    },
    gear(k) { k.dumbbells({ r: 0.068, w: 0.075 }); },
  };
}

// ---------- turkish get-up ----------

/** Orientation of a body part as quaternion numbers: `up` points to the head, `left` to the left side of the figure. */
const facing = (up, left) => {
  const y = V3(up).normalize(), x = V3(left).addScaledVector(y, -y.dot(V3(left))).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y))).toArray();
};
/** Trunk from hip position and the orientations of pelvis and chest; the spine bends evenly in between. */
const trunk = (p, at, pel, chest) => {
  const a = new THREE.Quaternion(...pel).normalize(), d = a.clone().invert().multiply(new THREE.Quaternion(...chest).normalize()), e = new THREE.Euler().setFromQuaternion(a, 'YXZ');
  const h = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().slerp(d, 0.5), 'XZY');
  p.pelvis = { p: at, r: [e.x * DEG, e.y * DEG, e.z * DEG] }; p.spine = [h.x * DEG, -h.z * DEG, h.y * DEG]; p.chest = [...p.spine];
};

/** From lying to standing and back with a kettlebell held straight up by the left arm. One number u runs through the positions:
 *  0 lying, 1 on the elbow, 2 on the hand, 3 hips up, 4 on the knee, 5 half kneeling, 6 standing. */
function turkishGetUp() {
  const m = 0.018, hand = [0.5, m, -0.06], footL = [0.17, m, 0.42];
  const tl = timeline([[1.4, 'Auf den Ellbogen aufrollen'], [2.5, 'Auf die Hand hochdrücken'], [3.6, 'Hüfte anheben'], [4.85, 'Bein nach hinten durchziehen'], [6.1, 'Oberkörper aufrichten'], [7.7, 'Aufstehen, Arm bleibt senkrecht'],
    [8.9, 'Rückwärts ins Knie absenken'], [9.9, 'Hand wieder aufsetzen'], [10.85, 'Bein nach vorn durchziehen'], [11.65, 'Gesäß absetzen'], [12.9, 'Langsam auf den Rücken rollen']]);
  // position of the hips, orientation of pelvis and chest
  const X = [1, 0, 0], KEYS = [
    [0, [0, m + 0.112, 0], facing([0, 0, -1], X), facing([0, 0, -1], X)],
    [1, [0, m + 0.112, 0], facing([-0.05, 0.42, -0.9], [0.95, 0.25, 0]), facing([-0.3, 0.75, -0.6], [0.75, 0.6, 0.2])],
    [2, [0, m + 0.112, 0], facing([-0.1, 0.85, -0.5], [0.97, 0.2, 0]), facing([-0.3, 0.9, -0.33], [0.85, 0.42, 0.1])],
    [3, [-0.03, 0.38, 0.02], facing([-0.6, 0.8, -0.7], [0.8, 0.6, 0]), facing([-0.68, 0.73, -0.45], [0.73, 0.68, 0.05])],
    [4, [0, 0.572, -0.06], facing([-0.7, 0.7, -0.1], [0.7, 0.7, 0]), facing([-0.97, 0.24, -0.05], [0.24, 0.97, 0.05])],
    [5, [0, 0.505, -0.05], facing([0, 1, 0], X), facing([0, 1, 0.02], X)],
    [6, [0, 0.935, 0.41], facing([0, 1, 0], X), facing([0, 1, 0], X)],
  ].map(([u, ...a]) => [u, ...a.flat()]);
  for (const o of [4, 8]) for (let i = 1; i < KEYS.length; i++) { // quaternions of neighbours on the same side
    let d = 0; for (let j = 0; j < 4; j++) d += KEYS[i][o + j] * KEYS[i - 1][o + j]; if (d < 0) for (let j = 0; j < 4; j++) KEYS[i][o + j] *= -1;
  }
  const body = (p, u) => {
    const k = tracks(u, KEYS); trunk(p, k.slice(0, 3), k.slice(3, 7), k.slice(7, 11));
    p.legL = { foot: footL, yaw: 6 };
    const [x, y, z, pitch, tip, yaw, px, py, pz] = tracks(u, [
      [0, 0.48, m + 0.05, 0.8, -80, 0, 25, 0.1, 1, 0.1], [2, 0.48, m + 0.05, 0.8, -80, 0, 25, 0.1, 1, 0.1], [3, 0.42, m + 0.05, 0.755, -80, 0, 22, 0.1, 1, 0.1], [3.3, 0.24, 0.07, 0.36, -30, 10, 10, 0.7, 0.8, 0.6], [3.6, 0.1, 0.08, -0.08, 0, 40, 0, 1, 0, 0.7], [3.85, 0.08, 0.05, -0.5, 0, 66, 0, 0.4, -0.4, 1],
      [4, 0.1, m, -0.7, 0, 78, 0, 0, -0.5, 1], [5.12, 0.1, m, -0.7, 0, 78, 0, 0, -0.5, 1], [5.55, 0.12, 0.1, -0.35, 20, 50, 4, 0, 0, 1], [6, 0.17, m, 0.42, 0, 0, 6, 0, 0.15, 1]]);
    p.legR = { foot: [x, y, z], pitch, tip, yaw, pole: [px, py, pz] };
  };
  const tuneFree = [[0, 1], [4.05, 1], [4.6, 0], [6, 0]];
  return {
    view: { yaw: -42, pitch: 12, pad: 0.1, alt: 20 }, thumb: 4.85,
    poses: tl.poses, seq: tl.seq,
    drive(p) {
      const t = tl.now(p), u = track(t, [0.15, 0], [1.35, 1], [1.5, 1], [2.4, 2], [2.6, 2], [3.5, 3], [3.65, 3], [4.75, 4], [5, 4], [6, 5], [6.2, 5], [7.35, 6], [7.8, 6], [8.85, 5], [9, 5], [9.8, 4], [9.95, 4], [10.8, 3], [10.9, 3], [11.6, 2], [11.7, 2], [12.25, 1], [12.3, 1], [12.85, 0]);
      body(p, u); p.u = u;
      // loaded arm: always vertical above its shoulder, wherever the body is
      p.armL = { thumb: [-0.2, 0, -1], pole: [1, 0, 0.2] };
      let s = probe.solve({ ...p, armL: {} }).b.uarmL.p.clone();
      for (let i = 0; i < 4; i++) { p.armL.grip = [s.x, s.y + 0.643, s.z]; s = probe.solve(p).b.uarmL.p.clone(); }
      // free arm: planted on the floor, then loose at the side
      const r = probe.b.uarmR.p, w = track(u, ...tuneFree), mixed = (a, b) => a.map((v, i) => lerp(v, b[i], w));
      p.armR = { auto: false, palm: mixed([-r.x + 0.13, r.y - 0.6, r.z + 0.06], hand), fingers: mixed([0.1, -1, 0.15], [0.55, 0, 0.83]), thumb: mixed([0, 0.15, 1], [-0.83, 0, 0.55]), pole: tracks(u, [[0, 0.6, -0.6, -1], [1, 0.1, -1, -0.5], [2, 0.3, -0.2, -1], [4, 0.2, 0, -1], [5, 0.5, 0, -1]]) };
      if (w < 1) inReach(p.armR, new THREE.Vector3(-r.x, r.y, r.z));
      if (u < 2) { // while the arm lies on the mat the elbow rests on it and does not sink in
        const y = p.armR.pole[1], low = (q) => { p.armR.pole[1] = y + q; return probe.solve(p).b.farmR.p.y < m + 0.037; };
        if (low(0)) { let lo = 0, hi = 3; for (let i = 0; i < 12; i++) { const q = (lo + hi) / 2; if (low(q)) lo = q; else hi = q; } low(hi); }
      }
      p.handR = 'open';
      // eyes on the bell, forward again when standing
      const h = probe.b.head.p, g = V3(p.armL.grip).sub(h).normalize().applyQuaternion(probe.b.chest.q.clone().invert()), look = track(u, [0, 0.9], [5, 0.9], [6, 0.1]);
      p.neck = [-clamp(Math.atan2(g.y, g.z) * DEG, -30, 48) * look, 0, clamp(Math.asin(g.x) * DEG, -65, 65) * look];
    },
    gear(k) { k.floorMat({ w: 1.4, d: 2.1, at: [-0.1, 0, 0] }); k.kettlebell({ hands: 'L', r: 0.085, hang: (rig) => rig.dir('handL', [0.88, 0.47, 0]) }); },
  };
}

// ---------- cardio: shared parts ----------

/** Timeline of a steady rhythm: n rounds of T seconds, the labels share the time. */
const rounds = (T, n, ...labels) => timeline(labels.map((l, i) => [T * n * (i + 1) / labels.length, l]));
/** Free arm given by the direction of the upper arm. flex: forward, negative = behind the body, out: away from the ribs. */
const swingArm = (flex, out, o = {}) => {
  const x = Math.tan(out / DEG), z = Math.tan(flex / DEG);
  return { el: Math.atan(Math.hypot(x, z)) * DEG, az: Math.atan2(x, z) * DEG, ...o };
};
/** Inverse of ankleOf: the sole [y, z] that belongs to an ankle joint. */
const soleOf = ([y, z], pitch, tip = 0) => {
  const a = pitch + tip;
  return [y - DIM.ankle * cos(a) - DIM.ball * sin(a) + DIM.ball * sin(pitch), z - DIM.ankle * sin(a) + DIM.ball * cos(a) - DIM.ball * cos(pitch)];
};
/** Leg whose ball of the foot stands on the point [x, y, z], e.g. on a pedal. pitch = toes down. */
const onBall = ([x, y, z], pitch, yaw = 4) => ({ foot: [x - DIM.ball * cos(pitch) * sin(yaw), y + DIM.ball * sin(pitch), z - DIM.ball * cos(pitch) * cos(yaw)], pitch, yaw });
/** Leg on a slope that rises towards the front, written as if the ground was level. at = [y, z] of the origin. */
const onSlope = (leg, a, [y0, z0]) => {
  const [x, y, z] = leg.foot;
  return { ...leg, foot: [x, y0 + y * cos(a) + z * sin(a), z0 + z * cos(a) - y * sin(a)], pitch: (leg.pitch || 0) - a };
};

/** Housing: outline in the side view as [z, y] points, extruded to the width w around x. */
const panel = (k, pts, w, { x = 0, m = 'frame', parent, bevel = 0.012 } = {}) => {
  const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(-z, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: w - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2 });
  g.translate(0, 0, -(w - 2 * bevel) / 2); g.rotateY(Math.PI / 2);
  const o = k.mesh(g, m, parent); o.position.x = x; return o;
};
/** Bent handle: tube with rounded ends. */
const handleBar = (k, pts, r = 0.0175, m = 'rubber', parent) => {
  k.tube(pts, r, m, parent);
  for (const q of [pts[0], pts.at(-1)]) k.mesh(new THREE.SphereGeometry(r, 12, 8), m, parent).position.set(...q);
};
/** Display on a machine that looks at the user. tilt: leaned back. */
const display = (k, at, { w = 0.3, h = 0.2, tilt = 25, parent } = {}) => {
  const g = k.groupAt(at, [-tilt, 180, 0], parent);
  k.pad(w, 0.045, h, [0, 0, 0], { rot: [90, 0, 0], m: 'dark', parent: g, r: 0.02 }); k.box(w * 0.78, h * 0.6, 0.004, [0, h * 0.08, 0.024], { m: 'mat', parent: g });
  for (const [x, l] of [[-0.2, 0.3], [0.12, 0.16]]) k.box(w * l, 0.008, 0.004, [w * x, h * 0.2, 0.027], { m: 'accent', parent: g });
  return g;
};
/** Wheel with air blades in a wire cage, axis along X. Returns set(degrees). */
const fan = (k, [x, y, z], { r = 0.3, w = 0.1, blades = 9, rings = [1, 0.66, 0.33] } = {}) => {
  const l = k.lever([x, y, z]);
  for (let i = 0; i < blades; i++) { const a = 360 * i / blades, q = r * 0.56; k.box(w * 0.72, r * 0.62, 0.012, [0, q * cos(a), q * sin(a)], { rot: [a, 0, 0], m: i % 3 ? 'steel' : 'accent', parent: l.group }).castShadow = false; }
  k.disc([0, 0, 0], r * 0.24, w * 0.8, [1, 0, 0], 'dark', l.group);
  for (const s of [-1, 1]) {
    for (const q of rings) { const t = k.mesh(new THREE.TorusGeometry(r * q, q === 1 ? 0.011 : 0.004, 8, 44), 'dark'); t.rotation.y = Math.PI / 2; t.position.set(x + s * w / 2, y, z); }
    for (let i = 0; i < 4; i++) k.rod([x + s * w / 2, y + r * cos(45 * i), z + r * sin(45 * i)], [x + s * w / 2, y - r * cos(45 * i), z - r * sin(45 * i)], 0.004, 'dark').castShadow = false;
    k.disc([x + s * w / 2, y, z], r * 0.17, 0.02, [1, 0, 0], 'dark');
  }
  const hoop = k.mesh(new THREE.CylinderGeometry(r, r, w, 44, 1, true), 'dark'); hoop.rotation.z = Math.PI / 2; hoop.position.set(x, y, z);
  return (d) => l.set(d);
};

/** Cranks with level pedals. set(phase): 0 = left pedal on top, growing = pedalling forwards. at(side) = top of the pedal under the ball of the foot. */
const cranks = (k, { y, z, r = 0.17, x = 0.115, half = 0.06 }) => {
  const l = k.lever([0, y, z]), pedals = {};
  k.rod([-half - 0.02, 0, 0], [half + 0.02, 0, 0], 0.022, 'steel', l.group);
  for (const s of [1, -1]) {
    k.beam([s * half, 0, 0], [s * half, s * r, 0], 0.026, 'steel', l.group); k.rod([s * half, s * r, 0], [s * (x + 0.05), s * r, 0], 0.008, 'steel', l.group);
    pedals[s] = k.groupAt(); k.box(0.095, 0.024, 0.085, [0, 0, 0], { m: 'rubber', parent: pedals[s] }); k.box(0.1, 0.01, 0.03, [0, 0, 0], { m: 'accent', parent: pedals[s] });
  }
  const at = (s) => { const q = l.world([s * x, s * r, 0]); return [s * q.x, q.y + 0.013, q.z]; };
  return { at, lever: l, set(d, pitch) { l.set(d); for (const s of [1, -1]) { pedals[s].position.copy(l.world([s * x, s * r, 0])); pedals[s].rotation.x = pitch(s) / DEG; } } };
};
/** Toes of a pedalling foot: almost level on the way down, pointing down when the foot is pulled up behind. d: 0 = pedal on top. */
const pedalPitch = (d) => 13 - 9 * sin(d - 25);

/** Angle of a lever that hangs from its pivot and is pushed by a rod: lower end at the distance l below the pivot, rod of the given length to `pin`. All points [y, z]. */
const linked = ([py, pz], l, [y, z], rod) => {
  const d = Math.hypot(y - py, z - pz), a = Math.acos(clamp((l * l + d * d - rod * rod) / (2 * l * d), -1, 1)) * DEG;
  return Math.atan2(z - pz, py - y) * DEG + a; // from the vertical, positive = lower end in front
};

// ---------- treadmill ----------

const L1 = DIM.thigh, L2 = DIM.shin;
/** Thigh and knee angle that bring the ankle to a point in the side view. */
const legAngles = ([hy, hz], [y, z]) => {
  const d = Math.min(Math.hypot(hy - y, z - hz), (L1 + L2) * 0.999), acos = (c) => Math.acos(clamp(c, -1, 1)) * DEG;
  return [Math.atan2(z - hz, hy - y) * DEG + acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)), 180 - acos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2))];
};
/** Hips, trunk and legs of a jogging figure at phase u, the left foot lands at 0. The foot on the ground moves with the lane,
 *  the free leg follows the angles of thigh, knee and foot, so the heel comes up behind the body. */
const jog = (u, { x = 0.07, front = 0.17, back = -0.41, duty = 0.36, hip = 0.885, bob = 0.026, lean = 6, turn = 7 } = {}) => {
  const hipAt = (q) => [hip - bob * cos(720 * (q - duty / 2)), 0];
  const ground = (s) => ({ foot: [x, 0, lerp(front, back, s)], pitch: -5 * (1 - smooth(s / 0.2)), tip: 50 * smooth((s - 0.4) / 0.75) });
  const key = (q, s) => { const g = ground(s); return [...legAngles(hipAt(q), ankleOf(g)), g.pitch + g.tip]; };
  const leg = (q) => {
    q -= Math.floor(q); if (q < duty) return { ...ground(q / duty), yaw: 5 };
    const w = (q - duty) / (1 - duty), e = 0.12, ds = e * (1 - duty) / duty;
    const [th, kn, foot] = tracks(w, [[-e, ...key(duty - e * (1 - duty), 1 - ds)], [0, ...key(duty, 1)], [0.27, 4, 74, 84], [0.5, 27, 92, 72], [0.74, 41, 66, 24], [0.9, 35, 27, -6], [1, ...key(1, 0)], [1 + e, ...key(1 + e * (1 - duty), ds)]]);
    const [hy, hz] = hipAt(q), tip = ground(1).tip * (1 - smooth(w / 0.3)), pitch = foot - tip;
    return { foot: [x, ...soleOf([hy - L1 * cos(th) - L2 * cos(th - kn), hz + L1 * sin(th) + L2 * sin(th - kn)], pitch, tip)], pitch, tip, yaw: 5 };
  };
  const left = cos(360 * (u - duty / 2)), ahead = cos(360 * (u - 0.92)); // left: 1 = the left leg carries, ahead: 1 = left thigh in front
  const p = {
    pelvis: { p: [0.012 * left, ...hipAt(u)], r: [lean, -turn * ahead, 1.5 * left] }, spine: [1, 1 * left, turn * 0.9 * ahead], chest: [-2, 0.5 * left, turn * 0.9 * ahead], neck: [-3, 0, -turn * 0.8 * ahead],
    legL: leg(u), legR: leg(u + 0.5),
  };
  reachFeet(p, 0.85);
  return p;
};

/** Treadmill. run: jogging on a flat lane, otherwise brisk walking. incline: slope of the lane in percent. */
function treadmill({ run = false, incline = 0 } = {}) {
  const slope = Math.atan(incline / 100) * DEG, rear = [0.1, -0.92], top = 0.075; // the lane tilts around its rear end
  const base = [rear[0] + top * cos(slope) - rear[1] * sin(slope), rear[1] - rear[1] * cos(slope) - top * sin(slope)]; // origin of the figure on the lane
  const T = run ? 0.76 : 1.12, n = run ? 6 : 4, foot = run ? { front: 0.17, back: -0.41, duty: 0.36 } : { front: 0.3, back: -0.39, duty: 0.62, lift: 0.055, strike: 8, tip: [0, 42], x: 0.085 }, S = strideOf(foot);
  const tl = run ? rounds(T, n, 'Aufrecht laufen, Blick nach vorn', 'Kurze, leise Schritte', 'Arme locker mitschwingen') : rounds(T, n, 'Aus den Knöcheln nach vorn lehnen', 'Ganzen Fuß aufsetzen', 'Mit Po und Wade abdrücken');
  let move;
  return {
    view: { yaw: 62, pitch: 9, pad: 0.12, alt: 20, include: [[0.4, 0, -1], [0.43, 0, 1.13], [-0.43, 0, 1.13], [0, 1.45, 0.95]] }, thumb: run ? T * 0.93 : T * 1.02,
    poses: tl.poses, seq: tl.seq,
    drive(p) {
      const u = tl.now(p) / T;
      if (run) {
        Object.assign(p, jog(u, foot)); p.pelvis.p[1] += base[0]; for (const l of [p.legL, p.legR]) l.foot[1] += base[0];
        const arm = (q) => { const c = cos(360 * (q - 0.9)); return swingArm(-13 - 32 * c, 9, { rot: -22, elbow: 98 - 6 * c, pro: 8 }); };
        p.armL = arm(u); p.armR = arm(u + 0.5);
      } else {
        Object.assign(p, walk(u, { ...foot, hip: 0.915, bob: 0.014, turn: 6, lean: 8, slope, base }));
        const arm = (q) => { const c = cos(360 * q); return swingArm(-6 - 25 * c, 9, { rot: -18, elbow: 62 - 14 * c, pro: 8 }); };
        p.armL = arm(u); p.armR = arm(u + 0.5);
      }
      move(S * u);
    },
    gear(k) {
      // lane with side rails and motor hood, tilted as one part
      const g = k.groupAt([0, ...rear], [-slope, 0, 0]), gap = S / 6;
      move = lane(k, { gap, n: Math.round(1.62 / gap), w: 0.5, y: top - 0.002, z: 0.86, parent: g, m: 'rubber', line: 'frame' });
      k.box(0.52, 0.09, 1.7, [0, top - 0.055, 0.88], { m: 'dark', parent: g });
      for (const s of [-1, 1]) { k.box(0.085, 0.1, 1.86, [s * 0.305, top - 0.035, 0.9], { parent: g }); k.box(0.05, 0.004, 1.5, [s * 0.305, top + 0.017, 0.82], { m: 'rubber', parent: g }); }
      k.roller([0, top - 0.04, 0.02], 0.5, 0.036, g, 'steel');
      panel(k, [[1.6, -0.02], [1.6, 0.11], [1.68, 0.17], [1.9, 0.17], [2, 0.08], [2, -0.02]], 0.7, { parent: g });
      k.box(0.7, 0.012, 0.03, [0, 0.165, 1.71], { m: 'accent', parent: g });
      // frame on the floor, lifting arms, uprights with display and short handles
      const zf = 0.72, hood = V3([0, 0, 1.8]).applyAxisAngle(new THREE.Vector3(1, 0, 0), -slope / DEG).add(V3([0, ...rear]));
      for (const s of [-1, 1]) {
        k.beam([s * 0.4, 0.03, rear[1] + 0.05], [s * 0.4, 0.03, 1.08], 0.06); k.beam([s * 0.4, 0.05, rear[1] + 0.08], [s * 0.35, rear[0], rear[1] + 0.02], 0.04, 'dark');
        k.beams([[s * 0.4, 0.03, zf + 0.22], [s * 0.4, 1.18, zf + 0.08], [s * 0.36, 1.32, zf + 0.08]], 0.06);
        handleBar(k, [[s * 0.4, 1.12, zf + 0.08], [s * 0.4, 1.14, zf - 0.08], [s * 0.4, 1.12, zf - 0.32], [s * 0.4, 0.98, zf - 0.36]], 0.018);
        if (slope) k.beam([s * 0.3, 0.04, 0.98], [s * 0.3, hood.y, hood.z], 0.045, 'steel');
      }
      k.beam([-0.4, 0.03, 1.08], [0.4, 0.03, 1.08], 0.06); k.rod([-0.38, 1.12, zf + 0.03], [0.38, 1.12, zf + 0.03], 0.018, 'rubber');
      k.box(0.76, 0.06, 0.12, [0, 1.3, zf + 0.09], { m: 'dark' }); display(k, [0, 1.42, zf + 0.09], { w: 0.5, h: 0.26 });
    },
  };
}

// ---------- stairs ----------

/** Stair climber: the steps come down, the figure stays where it is. */
function stairs() {
  const T = 1.5, rise = 0.185, run = 0.265, duty = 0.63, top = [0.66, 0.15], x = 0.105, tl = rounds(T, 4, 'Ganzen Fuß aufsetzen', 'Oberkörper lang, leicht vorgeneigt', 'Bein oben strecken');
  const on = (s) => [top[0] - 2 * duty * rise * s, top[1] - 2 * duty * run * s]; // sole on its step, s: 0 = lands, 1 = leaves
  const foot = (u) => {
    u -= Math.floor(u);
    if (u < duty) { const s = u / duty; return { foot: [x, ...on(s)], tip: 24 * smooth((s - 0.72) / 0.32), yaw: 6 }; }
    const w = (u - duty) / (1 - duty), [y0, z0] = on(1), [y1, z1] = on(0), d = 0.1 * (1 - duty) / duty;
    const [y, z, pitch] = tracks(w, [[-0.1, ...on(1 - d), 0], [0, y0, z0, 0], [0.3, y0 + 0.17, z0 - 0.045, 30], [0.62, y1 + 0.085, z0 + 0.13, 16], [0.86, y1 + 0.05, z1 - 0.01, -3], [1, y1, z1, 0], [1.1, ...on(d), 0]]);
    return { foot: [x, y, z], pitch, tip: 24 * smooth(1 / 0.32 * 0.28) * (1 - smooth(w / 0.35)), yaw: 6 };
  };
  let move;
  return {
    view: { yaw: 66, pitch: 8, pad: 0.1, alt: 150, include: [[0.4, 0, -0.95], [0.4, 0, 0.95], [0, 1.95, 0.75]] }, thumb: T * 2.02,
    poses: tl.poses, seq: tl.seq,
    drive(p) {
      const u = tl.now(p) / T, left = cos(360 * (u - 0.33)), up = cos(720 * (u - 0.47)), ahead = cos(360 * (u - 0.02));
      Object.assign(p, {
        pelvis: { p: [0.02 * left, 1.315 + 0.02 * up, -0.02], r: [11, -4 * ahead, 2.5 * left] }, spine: [0, 1.5 * left, 3 * ahead], chest: [-2, 1 * left, 3 * ahead], neck: [-6, 0, -2 * ahead],
        legL: foot(u), legR: foot(u + 0.5),
      });
      reachFeet(p, 0.846);
      const arm = (q) => { const c = cos(360 * (q - 0.02)); return swingArm(-2 - 22 * c, 10, { rot: -20, elbow: 78 - 10 * c, pro: 8 }); };
      p.armL = arm(u); p.armR = arm(u + 0.5);
      move(2 * u);
    },
    gear(k) {
      const n = 7, first = -3, edge = top[1] - 0.075; // front edge of the step the foot lands on
      const steps = Array.from({ length: n }, () => {
        const g = k.groupAt(); k.box(0.56, 0.03, run + 0.02, [0, -0.015, run / 2], { m: 'rubber', parent: g }); k.box(0.56, rise, 0.02, [0, -rise / 2 - 0.01, 0.014], { m: 'dark', parent: g });
        k.box(0.56, 0.032, 0.022, [0, -0.0145, 0.006], { m: 'accent', parent: g }); return g;
      });
      move = (d) => steps.forEach((g, i) => { const q = (((i - d) % n) + n) % n + first; g.position.set(0, top[0] + q * rise, edge + q * run); g.visible = g.position.y > 0.075 && q < 2.2; });
      // side walls follow the inner corners of the stairs, so the feet stay visible
      const at = (z) => top[0] + (z - edge) / run * rise - rise * 0.95;
      for (const s of [-1, 1]) {
        panel(k, [[-0.95, 0], [-0.95, 0.12], [-0.62, 0.12], [0.62, at(0.62)], [0.95, at(0.62)], [0.95, 0]], 0.05, { x: s * 0.31 });
        k.beam([s * 0.342, 0.115, -0.6], [s * 0.342, at(0.6) - 0.03, 0.6], 0.018, 'accent');
        k.tube([[s * 0.33, 0.1, -0.72], [s * 0.4, 0.75, -0.6], [s * 0.42, 1.28, -0.34], [s * 0.42, 1.42, -0.05], [s * 0.42, 1.56, 0.45], [s * 0.36, 1.56, 0.68]], 0.019, 'steel');
        k.beam([s * 0.31, 0.8, 0.8], [s * 0.31, 1.62, 0.72], 0.06);
      }
      k.box(0.58, 0.115, 0.32, [0, 0.0575, -0.78], { m: 'dark' }); // entry step, the stairs vanish behind it
      panel(k, [[0.62, 0.3], [0.62, 1.2], [0.7, 1.28], [0.9, 1.28], [0.95, 1.2], [0.95, 0.3]], 0.57, { m: 'dark' });
      k.box(0.68, 0.07, 0.12, [0, 1.62, 0.72], { m: 'dark' }); display(k, [0, 1.76, 0.72], { w: 0.44, h: 0.26 });
    },
  };
}

// ---------- bikes and cross trainer ----------

/** Bicycle ergometer or, with air: true, a fan bike with handles that move with the pedals. */
function bike({ air = false } = {}) {
  const T = air ? 0.95 : 0.9, axle = air ? [0.36, 0.25] : [0.31, 0.27], r = 0.17, hip = [air ? 1.105 : 1.062, 0], x = 0.115;
  const pivot = [0.68, 0.47], low = 0.3, pin = 0.085, rod = pivot[1] - axle[1], arm = { x: 0.285, y: 0.56, z: -0.03 }; // moving handles: pushed by a rod from the crank
  const tl = air ? rounds(T, 6, 'Rumpf fest, aufrecht sitzen', 'Drücken und ziehen', 'Beine und Arme zusammen') : rounds(T, 6, 'Becken bleibt ruhig', 'Rund und gleichmäßig treten', 'Knie unten leicht gebeugt');
  let crank, wheel, L, R, rods;
  const swing = (l, s, d) => { // lever, side (1 left), crank phase of this side
    const at = [axle[0] + pin * cos(d), axle[1] + pin * sin(d)], a = linked(pivot, low, at, rod);
    l.set(-a); // the lower end goes forward, the grip comes back
    rods[s].userData.setEnds([s * 0.2, ...at], [s * 0.2, pivot[0] - low * cos(a), pivot[1] + low * sin(a)]);
  };
  return {
    view: air ? { yaw: 62, pitch: 9, pad: 0.12, alt: 20, include: [[0.2, 0, 1.12], [0, 0, -0.35]] } : { yaw: 66, pitch: 9, pad: 0.12, alt: 20, include: [[0.2, 0, 0.95], [0, 0, -0.35]] }, thumb: T * (air ? 0.12 : 0.1),
    poses: tl.poses, seq: tl.seq,
    drive(p) {
      const u = tl.now(p) / T, d = 360 * u, c = cos(d); // d: 0 = left pedal on top
      crank.set(d, (s) => pedalPitch(s > 0 ? d : d + 180)); wheel(d * (air ? 2 : 3));
      p.pelvis = { p: [-0.004 * c, ...hip], r: [air ? 13 : 20, 0, 1.2 * c] }; p.spine = [air ? 3 : 5, 0, air ? 3 * sin(d) : 0]; p.chest = [air ? 0 : 3, 0, air ? 5 * sin(d) : 0]; p.neck = [air ? -8 : -16, 0, air ? -6 * sin(d) : 0];
      p.legL = onBall(crank.at(1), pedalPitch(d)); p.legR = onBall(crank.at(-1), pedalPitch(d + 180));
      if (air) {
        swing(L, 1, d); swing(R, -1, d + 180);
        const hold = (l) => { const g = l.world([0, arm.y, arm.z]); return { grip: [Math.abs(g.x), g.y, g.z], thumb: l.dir([0, 1, -0.12]).toArray(), pole: [0.75, -1, -0.5] }; };
        p.armL = hold(L); p.armR = hold(R);
      } else p.arms = { grip: [0.205, 1.16, 0.685], thumb: [-0.42, 0.74, 0.54], pole: [0.6, -1, -0.3] };
    },
    gear(k) {
      const [hy] = hip, [ay, az] = axle, seat = hy - 0.098;
      // saddle with a narrow nose on its post
      k.pad(0.23, 0.055, 0.2, [0, seat - 0.028, -0.055], { r: 0.07 }); k.pad(0.085, 0.045, 0.2, [0, seat - 0.026, 0.09], { r: 0.035 });
      k.rod([0, seat - 0.05, -0.03], [0, 0.42, 0.075], 0.022); k.beam([0, 0.6, 0.02], [0, ay, az - 0.08], 0.075);
      crank = cranks(k, { y: ay, z: az, r, x });
      if (air) {
        const fw = [0, 0.43, 0.8], R0 = 0.34; wheel = fan(k, fw, { r: R0, w: 0.13 });
        k.beam([0, 0.05, -0.25], [0, 0.05, 1.05], 0.07); k.beams([[0, 0.05, -0.02], [0, ay, az]], 0.07); k.beams([[0, ay, az], [0, pivot[0], pivot[1] - 0.02], [0, 1.12, 0.52]], 0.065);
        for (const z of [-0.25, 1.05]) { k.box(0.56, 0.05, 0.07, [0, 0.027, z]); for (const s of [-1, 1]) k.box(0.03, 0.054, 0.074, [s * 0.265, 0.027, z], { m: 'rubber' }); }
        for (const s of [-1, 1]) k.beam([s * 0.085, 0.05, fw[2] + 0.02], [s * 0.085, fw[1], fw[2]], 0.035);
        k.disc([0, ay, az], 0.1, 0.05, [1, 0, 0], 'dark'); k.rod([-0.3, ...pivot], [0.3, ...pivot], 0.02);
        display(k, [0, 1.2, 0.52], { w: 0.2, h: 0.16 });
        rods = {}; const lever = (s) => {
          const l = k.lever([s * arm.x, ...pivot]);
          k.beams([[0, -low, 0], [0, 0, 0], [0, arm.y - 0.12, -0.016]], 0.036, 'frame', l.group); k.rod([0, -low, 0], [-s * 0.095, -low, 0], 0.012, 'steel', l.group); k.disc([0, 0, 0], 0.036, 0.05, [1, 0, 0], 'accent', l.group);
          k.rod([0, arm.y - 0.14, -0.013], [0, arm.y + 0.09, arm.z - 0.011], 0.018, 'rubber', l.group);
          for (const y of [-0.1, 0.1]) k.disc([0, arm.y + y, arm.z - y * 0.12], 0.025, 0.012, [0, 1, -0.12], 'accent', l.group);
          rods[s] = k.rod([0, 0, 0], [0, 1, 0], 0.011, 'steel'); k.rod([s * 0.07, pin, 0].map((v, i) => (i === 1 ? s * v : v)), [s * 0.205, s * pin, 0], 0.01, 'steel', crank.lever.group);
          return l;
        };
        L = lever(1); R = lever(-1);
      } else {
        // closed housing with the flywheel, column with display and curved handlebar
        panel(k, [[0.02, 0.14], [0.08, 0.4], [0.24, 0.5], [0.44, 0.5], [0.66, 0.62], [0.78, 0.56], [0.86, 0.36], [0.8, 0.16], [0.7, 0.1], [0.1, 0.1]], 0.085, { bevel: 0.02 });
        const l = k.lever([0, 0.34, 0.66]); for (const s of [-1, 1]) { k.disc([s * 0.045, 0, 0], 0.17, 0.012, [1, 0, 0], 'dark', l.group); k.disc([s * 0.047, 0, 0], 0.045, 0.014, [1, 0, 0], 'steel', l.group); for (let i = 0; i < 3; i++) k.box(0.014, 0.07, 0.02, [s * 0.046, 0.115 * cos(120 * i), 0.115 * sin(120 * i)], { rot: [120 * i, 0, 0], m: 'accent', parent: l.group }).castShadow = false; }
        wheel = (d) => l.set(d); for (const s of [-1, 1]) k.disc([s * 0.045, ay, az], 0.095, 0.012, [1, 0, 0], 'dark');
        k.beam([0, 0.05, -0.28], [0, 0.05, 0.92], 0.07); for (const z of [-0.28, 0.92]) k.box(0.52, 0.05, 0.075, [0, 0.026, z]);
        k.beams([[0, 0.55, 0.66], [0, 1.16, 0.56]], 0.06); display(k, [0, 1.3, 0.6], { w: 0.26, h: 0.2, tilt: 30 }); k.beam([0, 1.1, 0.57], [0, 1.26, 0.6], 0.05, 'dark');
        for (const s of [-1, 1]) handleBar(k, [[0, 1.1, 0.57], [s * 0.14, 1.085, 0.585], [s * 0.225, 1.1, 0.625], [s * 0.205, 1.16, 0.685], [s * 0.165, 1.225, 0.735]], 0.0155);
      }
    },
  };
}

/** Cross trainer: cranks at the back, foot plates on long bars, moving handles that hang on the same bars. */
function crossTrainer() {
  const T = 1.35, axle = [0.36, -0.78], r = 0.2, pivot = [0.98, 0.55], low = 0.62, bar = pivot[1] - axle[1], f = 0.585, x = 0.12, plate = 0.045, top = [0.52, -0.13], tl = rounds(T, 4, 'Aufrecht bleiben', 'Arme schieben und ziehen', 'Fersen unten lassen');
  let crank, L, R, bars;
  const side = (l, s, d, p) => { // one side of the machine at crank phase d, writes arm and leg
    const pin = [axle[0] + r * cos(d), axle[1] + r * sin(d)], a = linked(pivot, low, pin, bar), end = [pivot[0] - low * cos(a), pivot[1] + low * sin(a)];
    l.set(-a);
    const g = bars[s], pitch = -Math.atan2(end[0] - pin[0], end[1] - pin[1]) * DEG; g.position.set(s * 0.17, ...pin); g.rotation.x = pitch / DEG;
    const n = [cos(pitch), sin(pitch)], at = [pin[0] - sin(pitch) * bar * f + n[0] * plate, pin[1] + cos(pitch) * bar * f + n[1] * plate]; // top of the foot plate
    const h = l.world([0, ...top]), tip = 13 * smooth((-sin(d) - 0.2) / 0.8);
    p['leg' + (s > 0 ? 'L' : 'R')] = { foot: [x, at[0], at[1]], pitch, tip, yaw: 4 };
    p['arm' + (s > 0 ? 'L' : 'R')] = { grip: [Math.abs(h.x), h.y, h.z], thumb: l.dir([-0.1 * s, 1, -0.12]).toArray().map((v, i) => (i ? v : s * v)), pole: [0.7, -1, -0.5] };
  };
  return {
    view: { yaw: 62, pitch: 9, pad: 0.1, alt: 20, include: [[0.2, 0, 0.98], [0.2, 0, -1.08], [0, 1.72, 0.7]] }, thumb: T * 0.27,
    poses: tl.poses, seq: tl.seq,
    drive(p) {
      const u = tl.now(p) / T, d = 360 * u, s = sin(d), c = cos(d);
      crank.set(d); p.arms = p.legs = null;
      p.pelvis = { p: [-0.012 * c, 1.255 + 0.008 * cos(2 * d), -0.03], r: [4, -5 * s, -1.5 * c] }; p.spine = [0, -1 * c, 4.5 * s]; p.chest = [-1, -0.5 * c, 5 * s]; p.neck = [-2, 0, -4 * s];
      side(L, 1, d, p); side(R, -1, d + 180, p);
      reachFeet(p, 0.843);
    },
    gear(k) {
      const [ay, az] = axle, [py, pz] = pivot;
      crank = k.lever([0, ay, az]); bars = {};
      k.rod([-0.12, 0, 0], [0.12, 0, 0], 0.025, 'steel', crank.group);
      for (const s of [1, -1]) {
        k.beam([s * 0.115, 0, 0], [s * 0.115, s * r, 0], 0.035, 'steel', crank.group); k.rod([s * 0.115, s * r, 0], [s * 0.19, s * r, 0], 0.014, 'steel', crank.group);
        k.disc([s * 0.07, 0, 0], 0.24, 0.02, [1, 0, 0], 'dark', crank.group); k.box(0.024, 0.36, 0.03, [s * 0.07, 0, 0], { m: 'accent', parent: crank.group });
        // bar from the crank to the lower end of the handle, with the foot plate
        const g = bars[s] = k.groupAt(); k.beam([0, 0, 0], [0, 0, bar], 0.042, 'frame', g); k.disc([0, 0, 0], 0.036, 0.05, [1, 0, 0], 'dark', g);
        k.box(0.15, 0.022, 0.36, [-s * 0.045, plate - 0.011, bar * f + 0.055], { m: 'rubber', parent: g }); k.box(0.15, 0.045, 0.014, [-s * 0.045, plate + 0.01, bar * f + 0.235], { m: 'dark', parent: g });
        k.box(0.012, 0.045, 0.3, [s * 0.034, plate + 0.01, bar * f + 0.08], { m: 'dark', parent: g }); k.box(0.12, 0.004, 0.02, [-s * 0.045, plate, bar * f - 0.09], { m: 'accent', parent: g });
        k.box(0.1, 0.03, 0.12, [-s * 0.02, plate - 0.032, bar * f + 0.05], { m: 'dark', parent: g });
      }
      const lever = (s) => {
        const l = k.lever([s * 0.275, py, pz]);
        k.beams([[-s * 0.06, -low, 0], [-s * 0.03, -low * 0.5, 0], [0, 0, 0], [0, 0.22, 0]], 0.04, 'frame', l.group); k.rod([-s * 0.11, -low, 0], [-s * 0.03, -low, 0], 0.014, 'steel', l.group);
        handleBar(k, [[0, 0.2, 0], [0, 0.32, -0.02], [0, top[0] - 0.09, top[1] + 0.022], [0, ...top], [-s * 0.012, top[0] + 0.1, top[1] - 0.014], [-s * 0.05, top[0] + 0.16, top[1] + 0.02]], 0.0175, 'rubber', l.group); k.disc([0, 0, 0], 0.042, 0.06, [1, 0, 0], 'accent', l.group);
        return l;
      };
      L = lever(1); R = lever(-1);
      panel(k, [[az - 0.3, 0.06], [az - 0.3, 0.34], [az - 0.16, 0.62], [az + 0.08, 0.64], [az + 0.3, 0.4], [az + 0.38, 0.06]], 0.105, { bevel: 0.02 });
      k.beam([0, 0.05, az - 0.28], [0, 0.05, 0.9], 0.075); for (const z of [az - 0.28, 0.9]) k.box(0.58, 0.05, 0.075, [0, 0.026, z]);
      k.beams([[0, 0.05, 0.84], [0, py, pz], [0, 1.44, 0.6]], 0.075); k.rod([-0.27, py, pz], [0.27, py, pz], 0.022);
      k.beam([0, 1.4, 0.61], [0, 1.52, 0.62], 0.05, 'dark'); display(k, [0, 1.6, 0.62], { w: 0.34, h: 0.24 });
      for (const s of [-1, 1]) handleBar(k, [[0, 1.32, 0.62], [s * 0.09, 1.32, 0.6], [s * 0.14, 1.34, 0.5], [s * 0.12, 1.36, 0.42]], 0.014);
    },
  };
}

// ---------- rowing and skiing ----------

/** Rowing machine: legs, then trunk, then arms, and back in the opposite order. */
function rower() {
  const T = 3, seat = 0.37, hipY = seat + 0.103, plate = { y: 0.235, z: 0.565, a: -44 }, chain = [0, 0.7, 1.13];
  const tl = timeline([[0.55, 'Zuerst die Beine wegdrücken'], [0.85, 'Oberkörper leicht zurück'], [1.2, 'Griff zum Rippenbogen ziehen'], [1.85, 'Arme lang, Oberkörper vor'], [T, 'Langsam nach vorn rollen']]);
  const leg = (tip) => ({ foot: [0.1, plate.y, plate.z], pitch: plate.a, tip, yaw: 5, pole: [0.1, 1, 0.4] });
  const reach = (z, tip) => { const [y, az] = ankleOf(leg(tip)); return Math.hypot(hipY - y, az - z); }; // hip to ankle
  let far = 0; { let lo = -0.8, hi = 0.2; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (reach(m, 0) > 0.836) lo = m; else hi = m; } far = hi; }
  let near = 0; { let lo = far, hi = 0.45; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (reach(m, 22) > 0.45) lo = m; else hi = m; } near = hi; } // shins about upright
  let cart, wheel;
  return {
    view: { yaw: 66, pitch: 11, pad: 0.1, alt: 30, include: [[0.2, 0, 1.62], [0.2, 0, far - 0.3]] }, thumb: 1.12,
    poses: tl.poses, seq: tl.seq,
    drive(p) {
      const t = tl.now(p), [legs, lean, arms] = tracks(t, [[0, 0, 27, 0], [0.08, 0, 27, 0], [0.3, 0.42, 24, 0], [0.62, 0.93, 2, 0.08], [0.82, 1, -15, 0.45], [1.05, 1, -21, 1], [1.2, 1, -21, 1], [1.5, 1, -14, 0.25], [1.7, 1, 6, 0.03], [1.92, 0.9, 23, 0], [2.4, 0.42, 27, 0], [2.92, 0, 27, 0], [T, 0, 27, 0]]);
      const z = lerp(near, far, legs);
      p.pelvis = { p: [0, hipY - 0.03 * smooth(1 - legs), z], r: [lean, 0, 0] }; p.spine = [lerp(7, 4, legs), 0, 0]; // deep hip flexion flattens the buttocks p.chest = [lerp(5, -3, arms), 0, 0]; p.neck = [-lean * 0.45 - 4, 0, 0];
      p.legs = leg(22 * (1 - smooth(legs / 0.4)));
      const protract = lerp(7, -10, arms), shrug = -3 * arms, s = probe.solve({ ...p, arms: { protract, shrug } }).b.uarmL.p, x = 0.185;
      const y = lerp(0.715, 0.765, arms), long = s.z + Math.sqrt(0.636 ** 2 - (s.x - x) ** 2 - (s.y - y) ** 2), ribs = probe.at('chest', [0, 0, 0.155]).z;
      p.arms = { grip: [x, y, lerp(long, ribs, arms)], thumb: [-1, 0, 0], pole: [lerp(0.6, 0.75, arms), -0.8, -1], protract, shrug };
      cart.set(z); wheel(360 * t / T * 2 + 60 * sin(180 * clamp(t / 1.1)) ** 2);
    },
    gear(k) {
      const zr = far - 0.24, [, cy, cz] = chain, fw = [0, 0.37, 1.32];
      // rail, seat on rollers
      k.beam([0, seat - 0.115, zr], [0, seat - 0.115, 0.66], 0.05, 'steel'); k.beam([0, seat - 0.145, zr], [0, seat - 0.145, 0.66], 0.036, 'dark');
      k.beam([0, seat - 0.14, zr + 0.05], [0, 0.03, zr - 0.02], 0.05); k.box(0.42, 0.045, 0.06, [0, 0.023, zr - 0.02]);
      cart = k.slide([0, 0, 0], [0, 0, 1]);
      k.pad(0.3, 0.05, 0.24, [0, seat - 0.025, 0.0], { parent: cart.group, r: 0.07 }); k.box(0.11, 0.05, 0.17, [0, seat - 0.075, 0], { m: 'dark', parent: cart.group });
      for (const z of [-0.06, 0.06]) k.disc([0, seat - 0.115, z], 0.021, 0.085, [1, 0, 0], 'rubber', cart.group);
      // foot plates with straps
      for (const s of [-1, 1]) {
        const g = k.groupAt([s * 0.1, plate.y, plate.z], [plate.a, s * 5, 0]);
        k.box(0.115, 0.018, 0.32, [0, -0.009, 0.065], { m: 'dark', parent: g }); k.box(0.115, 0.05, 0.02, [0, 0.016, -0.085], { m: 'dark', parent: g });
        k.tube([[-0.056, 0, 0.125], [-0.05, 0.05, 0.12], [0, 0.074, 0.115], [0.05, 0.05, 0.12], [0.056, 0, 0.125]], 0.009, 'accent', g);
      }
      k.beam([-0.15, plate.y - 0.03, plate.z + 0.05], [0.15, plate.y - 0.03, plate.z + 0.05], 0.035);
      // fan wheel, chain guide and display
      wheel = fan(k, fw, { r: 0.27, w: 0.12, blades: 9 });
      k.beams([[0, seat - 0.13, 0.62], [0, 0.16, 0.92], [0, 0.05, 1.12], [0, 0.05, 1.56]], 0.06); k.box(0.5, 0.045, 0.06, [0, 0.023, 1.56]); k.box(0.5, 0.045, 0.06, [0, 0.023, 1.06]);
      for (const s of [-1, 1]) k.beam([s * 0.08, 0.05, 1.42], [s * 0.08, fw[1], fw[2]], 0.035);
      panel(k, [[1.06, 0.6], [1.03, 0.68], [1.06, 0.75], [1.34, 0.72], [1.36, 0.64], [1.2, 0.58]], 0.09, { m: 'dark' }); k.beam([0, 0.6, 1.2], [0, 0.1, 1.08], 0.05);
      k.beams([[0, 0.72, 1.24], [0, 1.02, 1.12]], 0.035, 'dark'); display(k, [0, 1.09, 1.08], { w: 0.19, h: 0.16, tilt: 15 });
      // handle on the chain
      k.cable(chain, (rig) => rig.gripMid(), { r: 0.006, m: 'steel' });
      const h = k.groupAt(); k.rod([-0.25, 0, 0], [0.25, 0, 0], 0.016, 'rubber', h); k.box(0.07, 0.035, 0.03, [0, 0, 0.012], { m: 'accent', parent: h }); k.onAfter((rig) => h.position.copy(rig.gripMid()));
    },
  };
}

/** Ski ergometer: long arms overhead, the trunk drops into the pull, the hands finish beside the thighs. */
function skiErg() {
  const T = 2.7, feet = { x: 0.12, yaw: 6, point: 20 }, pulley = [0.17, 2.14, 0.68];
  const tl = timeline([[0.5, 'Mit dem Oberkörper nach unten ziehen'], [0.95, 'Arme bis zu den Schenkeln durchdrücken'], [1.2, 'Rumpf bleibt fest'], [2.1, 'Aufrichten, Arme schwingen hoch'], [T, 'Oben ganz lang werden']]);
  let wheel;
  return {
    view: { yaw: 66, pitch: 7, pad: 0.1, alt: 145, include: [[0.3, 0, 1.08], [0, 2.3, 0.8]] }, thumb: 0.62,
    poses: tl.poses, seq: tl.seq,
    drive(p) {
      const t = tl.now(p);
      const [y, z, lean, spine, neck, angle, len, out] = tracks(t, [
        [0, 0.955, 0.015, 3, -2, 8, 165, 0.66, 0], [0.12, 0.955, 0.015, 3, -2, 8, 165, 0.66, 0], [0.42, 0.915, -0.07, 17, 7, 0, 112, 0.45, 0.05], [0.68, 0.88, -0.13, 28, 8, -8, 40, 0.43, 0.06], [0.95, 0.865, -0.15, 33, 7, -10, -12, 0.62, 0.045], [1.12, 0.865, -0.15, 33, 7, -10, -14, 0.625, 0.045],
        [1.5, 0.905, -0.09, 20, 4, -7, 45, 0.56, 0.05], [2, 0.945, -0.005, 7, 0, 2, 128, 0.55, 0.04], [2.45, 0.955, 0.015, 3, -2, 8, 165, 0.66, 0], [T, 0.955, 0.015, 3, -2, 8, 165, 0.66, 0]]);
      p.pelvis = { p: [0, y, z], r: [lean, 0, 0] }; p.spine = [spine, 0, 0]; p.chest = [spine * 0.8, 0, 0]; p.neck = [neck, 0, 0];
      p.legs = takeOff(p, feet);
      const s = probe.solve(p).b.uarmL.p, S = sin(angle), C = cos(angle), d = angle + lean; // hands around the shoulders
      p.arms = { grip: [s.x + out - 0.015, s.y - len * C, s.z + len * S], thumb: [-1, 0.15 * C, -0.45 * S - 0.1], pole: tracks(d, [[30, 0.7, 0.3, -1], [90, 0.8, -0.5, -0.8], [166, 0.8, -0.6, 0.5]]), shrug: track(d, [60, 0], [166, 6]) };
      wheel(360 * t / T * 2 + 70 * sin(180 * clamp(t / 1.2)) ** 2);
    },
    gear(k) {
      const z = 0.9;
      k.box(0.6, 0.03, 1.07, [0, 0.015, 0.56], { m: 'dark' }); k.beam([0, 0.03, z], [0, 2.1, z], 0.085); for (const s of [-1, 1]) k.beam([s * 0.24, 0.03, z + 0.12], [0, 0.55, z], 0.045);
      wheel = fan(k, [0, 1.84, z + 0.02], { r: 0.25, w: 0.13 });
      k.box(0.44, 0.09, 0.13, [0, 2.14, z - 0.02], { m: 'dark' }); display(k, [0, 1.42, z - 0.09], { w: 0.2, h: 0.17, tilt: 10 }); k.box(0.05, 0.05, 0.07, [0, 1.42, z - 0.05], { m: 'dark' });
      for (const [i, s] of ['L', 'R'].entries()) {
        const x = pulley[0] * (i ? -1 : 1), at = [x, pulley[1], pulley[2]];
        k.beam([x, pulley[1], z - 0.05], [x, pulley[1], pulley[2] + 0.03], 0.045, 'dark'); k.disc([x, pulley[1], pulley[2]], 0.036, 0.03, [1, 0, 0], 'accent');
        k.cable(at, k.handle(s, at), { r: 0.005 });
      }
    },
  };
}

// ---------- jumping ----------

/** Skipping with both feet: small jumps, the rope turns from the wrists. */
function ropeSkipping() {
  const T = 0.62, n = 6, hand = [0.335, 0.985, 0.13], R = 0.985, tl = rounds(T, n, 'Handgelenke drehen das Seil', 'Flach springen', 'Leise auf dem Vorfuß landen');
  return {
    view: { yaw: 38, pitch: 8, pad: 0.16, alt: 90, include: [[0, 1.98, 0.1], [0, 0.9, 1.1], [0, 0.9, -0.85]] }, thumb: T * 0.98,
    poses: tl.poses, seq: tl.seq,
    drive(p) {
      const u = tl.now(p) / T, q = u - Math.floor(u); // 0 = the rope passes under the feet, highest point of the jump
      const air = clamp(1 - (Math.min(q, 1 - q) / 0.27) ** 2), dip = smooth((Math.min(q, 1 - q) - 0.24) / 0.26); // flight from -0.27 to 0.27, then the legs give way
      p.pelvis = { p: [0, 0.957 + 0.055 * air - 0.045 * dip, -0.015 - 0.012 * dip], r: [3 + 2 * dip, 0, 0] }; p.spine = [0, 0, 0]; p.chest = [-1, 0, 0]; p.neck = [0, 0, 0];
      const pitch = 26 * air, tip = 16 - 6 * dip - 16 * air + 0;
      p.legs = { foot: [0.075, 0.05 * air + DIM.ball * sin(pitch), DIM.ball * (1 - cos(pitch))], pitch, tip: Math.max(0, tip), yaw: 7 };
      reachFeet(p, 0.847);
      const a = 360 * u, dy = p.pelvis.p[1] - 0.957, c = 0.022; // the hands make small circles
      p.rope = a;
      p.arms = { grip: [hand[0], hand[1] + dy * 0.6 - c * cos(a), hand[2] - c * sin(a)], thumb: [1, -0.12, 0.35], pole: [0.3, -0.5, -1] };
    },
    gear(k) {
      const m = 49, pts = Array.from({ length: m }, () => new THREE.Vector3()), line = rope(k, m, 0.0065, 'accent'), ends = ['L', 'R'].map(() => k.rod([0, 0, 0], [0, 1, 0], 0.0145, 'rubber'));
      const e = new THREE.Vector3(), f = new THREE.Vector3();
      k.onAfter((rig, { rope: a = 0 }) => {
        const g = ['L', 'R'].map((s, i) => { const h = rig.grip(s), d = rig.thumb(s); ends[i].userData.setEnds(h.clone().addScaledVector(d, -0.07), h.clone().addScaledVector(d, 0.085)); return h.addScaledVector(d, 0.085); });
        const lag = 14; // the middle of the rope trails behind the hands
        pts.forEach((p, i) => {
          const q = i / (m - 1), s = sin(180 * q), rr = R * s ** 0.62, w = a - lag * s;
          const x = Math.sign(0.5 - q) * (Math.abs(cos(180 * q)) ** 0.62) * (g[0].x + 0.045 * sin(360 * Math.min(q, 1 - q)));
          e.lerpVectors(g[0], g[1], q); p.set(x, e.y - rr * cos(w), e.z - rr * sin(w));
        });
        f.set(0, sin(a), -cos(a)); // normal of the plane in which the rope turns
        line.userData.set(pts, f);
      });
    },
  };
}

/** Jumping jack: feet apart and arms overhead in one jump. */
function jumpingJack() {
  const T = 1.3, tl = timeline([[0.55, 'Beine auseinander, Arme hoch'], [0.68, 'Weich mit gebeugten Knien landen'], [1.17, 'Zurückspringen, Arme senken'], [T, 'Aufrecht stehen, Bauch fest']]);
  return {
    view: { yaw: 14, pitch: 7, pad: 0.12, alt: 75 }, thumb: 0.56,
    poses: tl.poses, seq: tl.seq,
    drive(p) {
      const t = tl.now(p), [open, arm] = tracks(t, [[0, 0, 0], [0.08, 0, 0.02], [0.5, 1, 0.93], [0.6, 1, 1], [0.72, 1, 1], [1.14, 0, 0.06], [1.24, 0, 0], [T, 0, 0]]);
      const air = (a, b) => sin(180 * clamp((t - a) / (b - a))), fly = Math.max(air(0.12, 0.5), air(0.74, 1.12)), soft = Math.max(sin(180 * clamp((t - 0.44) / 0.36)), air(1.06, 1.3), 0.7 * air(-0.12, 0.16));
      const x = lerp(0.075, 0.36, open);
      p.pelvis = { p: [0, lerp(0.936, 0.893, open) + 0.05 * fly - 0.035 * soft, -0.012 - 0.03 * soft], r: [2 + 6 * soft, 0, 0] }; p.spine = [0, 0, 0]; p.chest = [-2, 0, 0]; p.neck = [-2 * soft, 0, 0];
      p.legs = { foot: [x, 0.055 * fly + DIM.ball * sin(24 * fly), DIM.ball * (1 - cos(24 * fly))], pitch: 24 * fly, tip: 9 * (1 - fly) * smooth(soft * 1.2), yaw: lerp(8, 20, open) };
      reachFeet(p, 0.847);
      p.arms = { el: lerp(7, 166, arm), az: lerp(84, 88, arm), rot: lerp(0, 62, arm), elbow: lerp(12, 40, smooth((arm - 0.5) * 2)), pro: lerp(10, 0, arm) }; p.hands = 'open';
    },
    gear() {},
  };
}

export const MOVES = { turkishGetUp, powerClean, snatch, thruster, cleanPress, carry, sledPush, battleRopes, medBallSlam, burpee, treadmill, stairs, bike, crossTrainer, rower, skiErg, ropeSkipping, jumpingJack };

/** Exercise id -> [family, options] */
export const ANIM = {
  'power-clean': ['powerClean'],
  'reissen-lh': ['snatch'],
  'thruster': ['thruster'],
  'clean-press-kh': ['cleanPress'],
  'turkish-get-up': ['turkishGetUp'],
  'farmers-walk': ['carry'],
  'suitcase-carry': ['carry', { sides: 'L' }],
  'schlitten-schieben': ['sledPush'],
  'battle-ropes': ['battleRopes'],
  'med-ball-slam': ['medBallSlam'],
  'burpee': ['burpee'],
  'laufband': ['treadmill', { run: true }],
  'gehen-steigung': ['treadmill', { incline: 12 }],
  'radergometer': ['bike'],
  'crosstrainer': ['crossTrainer'],
  'ruderergometer': ['rower'],
  'treppensteiger': ['stairs'],
  'air-bike': ['bike', { air: true }],
  'ski-ergometer': ['skiErg'],
  'seilspringen': ['ropeSkipping'],
  'jumping-jack': ['jumpingJack'],
};
