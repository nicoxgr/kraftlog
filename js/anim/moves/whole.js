// Full body lifts, carries and cardio.

import * as THREE from '../../../vendor/three.module.min.js';
import { Rig, DIM } from '../rig.js';
import { lerp, clamp, sin, cos } from './lib.js';

// ---------- helpers for the whole section ----------

const probe = new Rig(); // scratch rig, used by drive() to find out where a pose puts a point
const DEG = 180 / Math.PI;
const V3 = (a) => new THREE.Vector3(...a);
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

/** A continuous movement as one line of time instead of separate poses. marks: [second, label of the way there].
 *  The clip eases from pose to pose. now() undoes that, so the keys of the tracks decide about the speed and nothing stops at a mark. */
const timeline = (marks) => {
  const T = [0, ...marks.map((m) => m[0])];
  return {
    poses: Object.fromEntries(T.map((t, i) => ['t' + i, { t }])),
    seq: marks.map(([t, label], i) => ['t' + (i + 1), t - T[i], label]),
    now({ t }) {
      let i = 0; while (i < T.length - 2 && t > T[i + 1]) i++;
      const d = T[i + 1] - T[i], u = clamp((t - T[i]) / d);
      return T[i] + d * (0.5 - Math.sin(Math.asin(1 - 2 * u) / 3));
    },
  };
};
/** Smooth value at time t through keys [second, value]. Stays exactly still between equal keys and never overshoots. */
const track = (t, ...keys) => {
  const n = keys.length - 1;
  if (t <= keys[0][0]) return keys[0][1];
  if (t >= keys[n][0]) return keys[n][1];
  let i = 0; while (t > keys[i + 1][0]) i++;
  const rise = (j) => (keys[j + 1][1] - keys[j][1]) / (keys[j + 1][0] - keys[j][0]);
  const slope = (j) => { if (j === 0 || j === n) return 0; const a = rise(j - 1), b = rise(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  const h = keys[i + 1][0] - keys[i][0], u = (t - keys[i][0]) / h, v = 1 - u;
  return v * v * (1 + 2 * u) * keys[i][1] + u * u * (3 - 2 * u) * keys[i + 1][1] + h * u * v * (v * slope(i) - u * slope(i + 1));
};
/** Several tracks with common times: rows of [second, value, value, ...]. */
const tracks = (t, rows) => rows[0].slice(1).map((_, i) => track(t, ...rows.map((r) => [r[0], r[i + 1]])));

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
/** Hips, trunk and legs of a walking figure at phase u. The left foot lands at u = 0, the right one at 0.5. */
const walk = (u, { hip = 0.903, bob = 0.012, sway = 0.018, turn = 5, lean = 3, ...foot } = {}) => {
  const mid = u - (foot.duty || 0.62) / 2, left = cos(360 * mid), ahead = cos(360 * u); // left: 1 = the left leg carries, ahead: 1 = left foot in front
  const p = {
    pelvis: { p: [sway * left, hip + bob * cos(720 * mid), 0], r: [lean, -turn * ahead, 2 * left] },
    spine: [0, 1 * left, turn * 0.8 * ahead], chest: [-lean * 0.5, 1 * left, turn * 0.8 * ahead], neck: [-lean * 0.4, 0, -turn * 0.6 * ahead],
    legL: gait(u, foot), legR: gait(u + 0.5, foot),
  };
  reachFeet(p);
  return p;
};
/** Lane with cross lines that moves backwards. Returns set(metres). */
const lane = (k, { gap, n = 7, w = 0.95, z = 0 }) => {
  const L = n * gap;
  k.box(w, 0.004, L, [0, 0, z], { m: 'mat' });
  const bars = Array.from({ length: n }, () => { const b = k.box(w, 0.004, 0.022, [0, 0.0012, 0], { m: 'accent' }); b.castShadow = false; return b; });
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

/** Flexible rope as one mesh. set(points) bends it, the number of points must stay the same. */
const rope = (k, n, r = 0.019, m = 'rubber') => {
  const R = 8, g = new THREE.BufferGeometry(), pos = new Float32Array(n * (R + 1) * 3), nor = new Float32Array(pos.length), idx = [];
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < R; j++) { const a = i * (R + 1) + j, b = a + R + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx);
  const o = k.mesh(g, m); o.frustumCulled = false;
  const t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  o.userData.set = (P) => {
    P.forEach((p, i) => {
      t.subVectors(P[Math.min(i + 1, n - 1)], P[Math.max(i - 1, 0)]).normalize();
      a.set(1, 0, 0).addScaledVector(t, -t.x).normalize(); b.crossVectors(t, a); // the ropes never run sideways, so X works as reference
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

export const MOVES = { turkishGetUp, powerClean, thruster, cleanPress, carry, sledPush, battleRopes, medBallSlam, burpee };

/** Exercise id -> [family, options] */
export const ANIM = {
  'power-clean': ['powerClean'],
  'thruster': ['thruster'],
  'clean-press-kh': ['cleanPress'],
  'turkish-get-up': ['turkishGetUp'],
  'farmers-walk': ['carry'],
  'suitcase-carry': ['carry', { sides: 'L' }],
  'schlitten-schieben': ['sledPush'],
  'battle-ropes': ['battleRopes'],
  'med-ball-slam': ['medBallSlam'],
  'burpee': ['burpee'],
};
