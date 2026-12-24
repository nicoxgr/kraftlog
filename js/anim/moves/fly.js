// Chest flies and overhead presses.

import { Vector3 } from '../../../vendor/three.module.min.js';
import { Rig, DIM } from '../rig.js';
import { stand, onBench, mix, downUp, upDown, lerp, clamp, sin, cos } from './lib.js';

const vec = (a) => new Vector3(...a), RAD = Math.PI / 180;
const probe = new Rig(); // scratch rig to measure poses

/** Left shoulder joint of a body pose with the arms hanging. */
const shoulderOf = (body) => probe.solve(mix(body, { armL: null, armR: null, arms: { el: 0 } })).b.uarmL.p.toArray();
/** 0 below lo, 1 above hi, smooth in between. */
const ramp = (t, lo, hi) => { const x = clamp((t - lo) / (hi - lo)); return x * x * (3 - 2 * x); };

// ---------- flies ----------

/** Arm on a fly arc in chest space: the upper arm swings from direction `s` to `e` (t = 0..1), the elbow stays almost
 *  fixed (bend = [open, closed]) and the palm faces the direction of travel. turn: thumb direction at the end of the arc. */
function flyArm({ s, e, bend = [32, 20], turn }, t, o = {}) {
  const from = vec(s).normalize(), axis = from.clone().cross(vec(e)).normalize();
  const total = from.angleTo(vec(e)), b = lerp(bend[0], bend[1], t) * RAD;
  const u = from.clone().applyAxisAngle(axis, total * t), f = from.clone().applyAxisAngle(axis, total * t + b);
  const pole = axis.clone().cross(u.clone().add(f)).negate();
  const thumb = axis.clone().negate(); if (turn) thumb.lerp(vec(turn).normalize(), t).normalize();
  const fingers = f.clone().addScaledVector(thumb, -f.dot(thumb)).normalize(), palm = fingers.clone().cross(thumb);
  const g = vec(DIM.shoulder).addScaledVector(u, DIM.upper).addScaledVector(f, DIM.fore).addScaledVector(fingers, -DIM.grip[1]).addScaledVector(palm, -DIM.grip[0]);
  return { space: 'chest', grip: g.toArray(), thumb: thumb.toArray(), pole: pole.toArray(), protract: lerp(-10, 6, t), ...o };
}

/** Two cable columns facing each other. Returns { L, R } with the pulleys at the given height. sides: 'L' builds only the left column. */
function crossover(k, { x = 1.24, z = 0, pulley = 1.4, h = 2.2, reach = 0.2, sides = 'LR' } = {}) {
  const t = {};
  for (const n of sides) { const s = n === 'L' ? 1 : -1; t[n] = k.tower({ at: [s * x, 0, z], yaw: -90 * s, pulley, h, reach }); }
  if (sides === 'LR') k.beam([-x, h, z], [x, h, z], 0.06);
  return t;
}

/** Aim for the bow of a D-handle: at the pulley, but tilted to the back of the hand where the cable would run through the wrist. */
const bow = (side, tower) => (rig) => {
  const g = rig.grip(side), d = tower.point.clone().sub(g).normalize(), wrist = vec([0, 1, 0]).applyQuaternion(rig.b['hand' + side].q);
  return g.add(d.addScaledVector(wrist, Math.min(0, 0.12 - d.dot(wrist))));
};

/** Arc of the upper arm per variant, in chest space. */
const ARCS = {
  bench: { s: [1, -0.2, -0.22], e: [0.07, -0.1, 1] },
  mid: { s: [1, -0.16, -0.24], e: [0.04, -0.2, 1] },
  high: { s: [1, 0.2, -0.24], e: [0.03, -0.85, 0.62] },
  low: { s: [0.62, -0.8, -0.2], e: [-0.08, 0.05, 1] },
};

/** Lying fly on a flat or inclined bench. gear: 'db' | 'cable'. */
function benchFly({ gear = 'db', back = 0 } = {}) {
  const y = 0.45, body = onBench({ y, back, arch: 7 }), cable = gear === 'cable';
  const arcs = { ...ARCS.bench, bend: [36, 22], turn: [0, 1, 0] };
  return {
    view: cable ? { yaw: 24, pitch: 13, pad: 0.42, alt: 60 } : { yaw: 40, pitch: 16, pad: 0.16, alt: back ? 90 : 0 },
    poses: { a: mix(body, { t: 1 }), b: mix(body, { t: 0 }) },
    drive(p) { p.arms = flyArm(arcs, p.t); },
    seq: downUp('Im weiten Bogen öffnen', 'Im Bogen zusammenführen', { d: 1.9, u: 1.4, hold: 0.35, holdLabel: 'Dehnung in der Brust spüren' }),
    gear(k) {
      k.bench({ y, back });
      if (!cable) return k.dumbbells();
      const t = crossover(k, { z: back ? -0.34 : -0.5, pulley: 0.32 });
      for (const s of 'LR') k.cable(t[s], k.handle(s, bow(s, t[s])));
    },
  };
}

/** Cable fly standing or sitting between two columns. from: height of the pulleys, 'mid' | 'high' | 'low'.
 *  cross: the hands pass each other at the end, left above right. single: left arm only, one column. */
function cableFly({ from = 'mid', single = false, seated = false, cross = false } = {}) {
  const arcs = { ...ARCS[from], bend: from === 'low' ? [20, 24] : [30, 20] }, low = { ...arcs };
  if (single) arcs.e = [-0.32, -0.2, 1];
  if (cross) { arcs.e = [-0.2, -0.1, 1]; low.e = [-0.2, -0.3, 1]; }
  const lean = { mid: 6, high: 14, low: 2 }[from], y = 0.47, back = 82;
  const body = seated ? onBench({ y, back, arch: 4 }, { legs: { foot: [0.2, 0, 0.42], yaw: 12 } }) : stand(0.12, {
    pelvis: { p: [0, 0.905, 0], r: [lean, 0, 0] }, spine: [2, 0, 0], neck: [-lean * 0.5, 0, 0],
    legs: null, legL: { foot: [0.11, 0, 0.24], yaw: 8 }, legR: { foot: [0.12, 0, -0.22], yaw: 14, tip: 14 },
  });
  if (single) Object.assign(body, { arms: null, armR: { palm: [0.155, 0.99, 0.03], fingers: [-0.5, -0.5, 0.8], thumb: [-0.2, 0.2, -1], pole: [1, 0, -0.7] }, handR: 'open' });
  const pulley = seated ? 1.05 : { mid: 1.38, high: 2.08, low: 0.22 }[from], z = seated ? -0.12 : -0.18;
  return {
    view: { yaw: 22, pitch: 9, pad: 0.42, alt: 80 },
    poses: { a: mix(body, { t: 0 }), b: mix(body, { t: 1 }) },
    drive(p) { p.armL = flyArm(arcs, p.t); if (!single) p.armR = flyArm(low, p.t); },
    seq: upDown({ mid: 'Im Bogen zusammenführen', high: 'Im Bogen nach unten führen', low: 'Im Bogen nach oben führen' }[from], 'Langsam öffnen', { u: 1.4, d: 1.9, hold: 0.45, holdLabel: cross ? 'Hände kurz überkreuzen' : 'Brust kurz anspannen' }),
    gear(k) {
      if (seated) k.bench({ y, back, backLen: 0.62 });
      const sides = single ? 'L' : 'LR', t = crossover(k, { z, pulley, sides });
      for (const s of sides) k.cable(t[s], k.handle(s, bow(s, t[s])));
    },
  };
}

/** Pec fly machine: two arms hang from pivots above the shoulders and swing around a vertical axis, the hands hold upright handles. */
function flyMachine() {
  const y = 0.5, back = 84, r = 0.6, drop = 0.7, top = 1.7, open = 98, closed = -11;
  const body = onBench({ y, back, u: 0.11, n: 0.108 }, { neck: [3, 0, 0], legs: { foot: [0.2, 0, 0.47], yaw: 12 } });
  const S = shoulderOf(body), at = (x, u, n) => [x, y + sin(back) * u + cos(back) * n, -cos(back) * u + sin(back) * n];
  let L, R, stack;
  return {
    view: { yaw: 34, pitch: 9, pad: 0.24, alt: 80 },
    poses: { a: mix(body, { t: 0 }), b: mix(body, { t: 1 }) },
    drive(p) {
      const a = lerp(open, closed, p.t); L.set(a); R.set(a); stack.lift(0.34 * p.t);
      p.arms = { grip: L.world([0, -drop, r]).toArray(), thumb: [0, 1, 0], pole: L.dir([1, -0.35, 0]).toArray(), protract: lerp(-10, 6, p.t) };
    },
    seq: upDown('Griffe im Bogen schließen', 'Langsam öffnen', { u: 1.4, d: 1.9, hold: 0.5, holdLabel: 'Brust kurz anspannen' }),
    gear(k) {
      k.pad(0.38, 0.08, 0.4, [0, y - 0.04, 0.2]); k.pad(0.32, 0.08, 0.74, at(0, 0.44, -0.04), { rot: [back, 0, 0] });
      k.beam([0, 0.03, 0.2], [0, y - 0.08, 0.2], 0.08); k.beam([0, 0.03, -0.62], [0, 0.03, 0.34], 0.07); k.box(0.5, 0.05, 0.07, [0, 0.026, 0.34]);
      // column behind the backrest, boom with the two pivots
      k.beam([0, 0, -0.27], [0, top + 0.05, -0.27], 0.08); k.beam([0, top + 0.05, -0.62], [0, top + 0.05, S[2]], 0.08);
      k.beam([-S[0] - 0.05, top + 0.05, S[2]], [S[0] + 0.05, top + 0.05, S[2]], 0.08);
      stack = k.stack({ at: [0, 0, -0.62], h: top + 0.02 });
      const arm = (s) => {
        const l = k.lever([s * S[0], top, S[2]], [0, s, 0]), o = r + 0.085;
        k.disc([0, 0, 0], 0.075, 0.03, [0, 1, 0], 'dark', l.group);
        k.tube([[0, -0.02, 0], [0, -0.02, o - 0.13], [0, -0.05, o - 0.03], [0, -0.15, o], [0, -drop - 0.1, o]], 0.024, 'frame', l.group);
        k.rod([0, -drop - 0.085, r], [0, -drop + 0.085, r], 0.017, 'rubber', l.group);
        for (const d of [-0.085, 0.085]) k.beam([0, -drop + d, r - 0.01], [0, -drop + d, o], 0.026, 'dark', l.group);
        k.box(0.05, 0.03, 0.05, [0, -drop - 0.115, o], { m: 'accent', parent: l.group });
        return l;
      };
      L = arm(1); R = arm(-1);
    },
  };
}

// ---------- overhead presses ----------

/** Largest v between lo and hi that leaves `flex` degrees in the left elbow. pose(v) returns the full pose, a growing v must stretch the arm. */
function stretch(pose, lo, hi, flex = 7) {
  for (let i = 0; i < 16; i++) {
    const m = (lo + hi) / 2;
    probe.solve(pose(m));
    if (probe.dir('uarmTL', [0, 1, 0]).angleTo(probe.dir('farmL', [0, 1, 0])) > flex * RAD) lo = m; else hi = m;
  }
  return lo;
}
/** The same for a fixed body, arm(v) returns only the arm. */
const extend = (body, arm, lo, hi, flex) => stretch((v) => mix(body, { armL: null, armR: null, arms: null }, { arms: arm(v) }), lo, hi, flex);
/** Highest grip with `flex` degrees left in the elbow. */
const lockout = (body, arm, flex) => extend(body, (y) => ({ ...arm, grip: [arm.grip[0], y, arm.grip[2]] }), 0.7, 2.4, flex);
/** Point on the parabola that runs from a through m (t = 0.5) to b. */
const via = (a, m, b, t) => a.map((v, i) => { const c = 2 * m[i] - (v + b[i]) / 2; return (1 - t) ** 2 * v + 2 * t * (1 - t) * c + t * t * b[i]; });
const blend = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

/** Upright sitting position against a steep backrest. */
const seat = (y, back, o) => onBench({ y, back, arch: 5 }, { legs: { foot: [0.25, 0, 0.38], yaw: 16 }, ...o });
/** Free right hand on the hip of a standing figure whose hips are at height y. */
const onHip = (y = 0.93) => ({ armR: { palm: [0.155, y + 0.085, 0.03], fingers: [-0.5, -0.5, 0.8], thumb: [-0.2, 0.2, -1], pole: [1, 0, -0.7] }, handR: 'open' });

/** Two uprights with cups behind a seated lifter. h = height of the cups, front = length of the feet towards the lifter. */
function pressStation(k, { z = -0.42, w = 1.06, h = 1.4, top = h + 0.3, front = 0.35 } = {}) {
  for (const s of [-1, 1]) {
    k.beam([s * w / 2, 0.03, z - 0.3], [s * w / 2, 0.03, z + front], 0.055); k.beam([s * w / 2, 0.03, z], [s * w / 2, top, z], 0.055);
    k.box(0.05, 0.022, 0.1, [s * w / 2, h, z + 0.07], { m: 'accent' }); k.box(0.05, 0.06, 0.016, [s * w / 2, h + 0.03, z + 0.112], { m: 'accent' });
  }
  k.beam([-w / 2, 0.3, z], [w / 2, 0.3, z], 0.05); k.beam([-w / 2, top, z], [w / 2, top, z], 0.05);
}

/** Bar path of a strict press for a body: from the front delts past the face to above the shoulders.
 *  Returns (t) => { arms, neck, over }, t = 0 bar on the shoulders, 1 = locked out, over = how far the head is through. */
function barPath(base, grip) {
  const S = shoulderOf(base), flex = base.neck[0], thumb = [-1, 0, 0], poles = [[0.25, -1, 0.3], [0.8, -0.3, 0.7]];
  const a = [grip, S[1] + 0.035, S[2] + 0.122], b = [grip, 0, S[2] + 0.03];
  b[1] = lockout(base, { grip: b, thumb, pole: poles[1] });
  return (t) => {
    const over = ramp(t, 0.42, 1); // the bar passes the face first, then moves back over the shoulders
    return { over, neck: [flex + lerp(-14, 4, over), 0, 0], arms: { grip: [grip, lerp(a[1], b[1], t), lerp(a[2] + 0.03 * ramp(t, 0, 0.25), b[2], over)], thumb, pole: blend(poles[0], poles[1], t) } };
  };
}

/** Overhead press. gear: 'bar' | 'db', seated: upright bench instead of standing, grip: half grip width at the start, single: left arm only. */
function overheadPress({ gear = 'bar', seated = false, grip = gear === 'bar' ? 0.285 : 0.4, single = false } = {}) {
  const bar = gear === 'bar', y = 0.47, back = 82;
  const base = seated ? seat(y, back) : stand(0.15, { pelvis: { p: [0, 0.93, 0], r: [0, 0, 0] } });
  if (single) Object.assign(base, { arms: null }, onHip());
  // dumbbells start beside the chin with the forearms upright and end above the shoulders
  const S = shoulderOf(base), path = bar && barPath(base, grip), poles = [[0.6, -1, 0.2], [1, -0.3, 0.25]], thumb = [-1, 0, -0.25];
  const a = [grip, S[1] + 0.12, S[2] + 0.075], b = [single ? 0.21 : 0.165, 0, S[2] + (single ? 0.01 : 0.03)];
  if (!bar) b[1] = lockout(base, { grip: b, thumb, pole: poles[1] });
  return {
    view: { yaw: 38, pitch: 7, pad: bar ? 0.3 : 0.18 },
    poses: { a: mix(base, { t: 0 }), b: mix(base, { t: 1 }) },
    drive(p) {
      const t = p.t, m = bar ? path(t) : { over: ramp(t, 0.42, 1), arms: { grip: [lerp(a[0], b[0], t ** 2.2), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], thumb, pole: blend(poles[0], poles[1], t) } };
      if (bar) p.neck = m.neck;
      p[single ? 'armL' : 'arms'] = m.arms;
      if (!seated) p.pelvis.r = [lerp(bar ? -4 : -2, 1, m.over), 0, 0];
    },
    seq: upDown(bar ? 'Nah am Gesicht hochdrücken' : single ? 'Senkrecht nach oben drücken' : 'Über dem Kopf zusammenführen', bar ? 'Kontrolliert zum Schlüsselbein senken' : single ? 'Langsam zur Schulter senken' : 'Bis auf Ohrhöhe senken', { u: 1.2, d: 1.7, hold: 0.4, holdLabel: single ? 'Rumpf bleibt gerade' : seated ? 'Rücken bleibt am Polster' : 'Bauch und Gesäß fest' }),
    gear(k) {
      if (seated) { k.bench({ y, back, backLen: 0.74 }); if (bar) pressStation(k); }
      if (bar) k.barbell(); else k.dumbbells({ sides: single ? 'L' : 'LR' });
    },
  };
}

/** Arnold press: the palms face the lifter at the start, the elbows open to the side and the hands turn while pressing. */
function arnoldPress() {
  const y = 0.47, back = 82, base = seat(y, back), S = shoulderOf(base);
  const a = [0.148, S[1] + 0.15, S[2] + 0.255], m = [0.37, S[1] + 0.28, S[2] + 0.1], b = [0.17, 0, S[2] + 0.03];
  const turn = (d) => [cos(d), 0, -sin(d)]; // thumbs point outwards at 0, inwards at 180
  b[1] = lockout(base, { grip: b, thumb: turn(168), pole: [1, -0.3, 0.25] });
  return {
    view: { yaw: 36, pitch: 7, pad: 0.18, alt: 90 },
    poses: { a: mix(base, { t: 0 }), b: mix(base, { t: 1 }) },
    drive(p) {
      const t = p.t, open = ramp(t, 0, 0.55); // the turn is done at forehead height
      p.arms = { grip: via(a, m, b, t), thumb: turn(lerp(4, 168, open)), pole: blend(blend([0.05, -1, 0.45], [1, -0.8, 0.1], open), [1, -0.3, 0.25], ramp(t, 0.5, 1)), protract: lerp(8, -2, open) };
    },
    seq: upDown('Öffnen, drehen, drücken', 'Handflächen zu dir zurückdrehen', { u: 1.6, d: 2, hold: 0.35, rest: 0.5, holdLabel: 'Arme fast strecken' }),
    thumb: 0.62,
    gear(k) { k.bench({ y, back, backLen: 0.74 }); k.dumbbells(); },
  };
}

/** One-armed kettlebell press from the rack position, the bell lies on the back of the forearm. */
function kettlebellPress() {
  const base = stand(0.15, { pelvis: { p: [0, 0.93, 0], r: [-1, 0, 0] }, arms: null, armR: { el: 16, az: 78, rot: 0, elbow: 16, pro: 10 } }), S = shoulderOf(base);
  const a = [0.125, S[1] + 0.045, S[2] + 0.165], m = [0.3, S[1] + 0.33, S[2] + 0.12], b = [0.205, 0, S[2]];
  b[1] = lockout(base, { grip: b, thumb: [-1, 0, -0.2], pole: [1, -0.3, 0.1] });
  return {
    view: { yaw: 26, pitch: 7, pad: 0.2, alt: 100 },
    poses: { a: mix(base, { t: 0 }), b: mix(base, { t: 1 }) },
    drive(p) {
      const t = p.t, d = lerp(98, 168, ramp(t, 0.1, 0.8)); // palm turns from the chin to the front
      p.armL = { grip: via(a, m, b, t), thumb: [cos(d), 0, -sin(d)], pole: blend([0.35, -1, 0.05], [0.8, -0.9, 0.3], Math.min(1, t * 1.5)) };
    },
    seq: upDown('Im leichten Bogen hochdrücken', 'Eng zur Schulter zurückführen', { u: 1.3, d: 1.8, hold: 0.4, holdLabel: 'Arm neben dem Ohr strecken' }),
    gear(k) { k.kettlebell({ hands: 'L', r: 0.085, hang: (rig) => rig.dir('handL', [0.88, 0.47, 0]) }); },
  };
}

/** Seated presses that start with the bar locked out. behind: behind the neck in a rack, otherwise in front of the face in a smith machine. */
function seatedBarPress({ behind = false } = {}) {
  const y = 0.47, back = behind ? 85 : 80, grip = behind ? 0.46 : 0.37;
  const base = seat(y, back, { neck: [behind ? 9 : -2, 0, 0] }), S = shoulderOf(base);
  const front = S[2] + (behind ? -0.135 : 0.155); // the bar stays on this line while it passes the head
  const pole = behind ? [0.5, -1, -0.15] : [0.75, -1, 0.1], thumb = [-1, 0, 0];
  const low = [grip, S[1] + (behind ? 0.165 : 0.06), front], top = [grip, 0, behind ? S[2] - 0.03 : front];
  top[1] = lockout(base, { grip: top, thumb, pole }, 9);
  return {
    view: behind ? { yaw: 40, pitch: 9, pad: 0.3, alt: 110 } : { yaw: 40, pitch: 8, pad: 0.3, alt: 90, at: [0, 0.98, 0.05] },
    poses: { a: mix(base, { t: 1 }), b: mix(base, { t: 0 }) },
    drive(p) { p.arms = { grip: [grip, lerp(low[1], top[1], p.t), lerp(front, top[2], ramp(p.t, 0.5, 1))], thumb, pole }; },
    seq: behind ? downUp('Hinter dem Kopf absenken', 'Senkrecht nach oben drücken', { d: 2.1, u: 1.2 }) : downUp('Dicht am Gesicht absenken', 'Auf der Schiene hochdrücken', { d: 1.8, u: 1.2 }),
    gear(k) {
      k.bench({ y, back, backLen: behind ? 0.54 : 0.74 });
      if (behind) { pressStation(k, { z: -0.44, h: 1.44 }); k.barbell(); return; }
      const g = k.smith({ z: front, plates: [], h: 2.05 }); // own plates on the outside of the uprights
      for (const s of [-1, 1]) { k.disc([s * 0.755, 0, 0], 0.2, 0.04, [1, 0, 0], 'rubber', g); k.disc([s * 0.755, 0, 0], 0.08, 0.046, [1, 0, 0], 'accent', g); }
    },
  };
}

/** Push press: a short dip and the drive of the legs throw the bar off the shoulders, the arms finish. */
function pushPress() {
  const base = stand(0.14, { pelvis: { p: [0, 0.93, 0], r: [0, 0, 0] }, legs: { yaw: 14 } }), path = barPath(base, 0.3);
  return {
    view: { yaw: 48, pitch: 7, pad: 0.31, alt: 90 },
    poses: { a: mix(base, { t: 0, dip: 0 }), d: mix(base, { t: 0, dip: 1 }), b: mix(base, { t: 1, dip: 0 }), c: mix(base, { t: 0, dip: 0.4 }) },
    drive(p) {
      // dip and t change together on the way up: the legs are straight before the bar leaves the shoulders
      const low = -0.12 * p.dip * (1 - ramp(p.t, 0, 0.45)), m = path(Math.max(0, p.t * (1 - 1.35 * p.dip)));
      p.pelvis = { p: [0, 0.93 + low, low * 0.12], r: [lerp(-3, 1, m.over), 0, 0] };
      p.neck = m.neck; m.arms.grip[1] += low; m.arms.grip[2] += low * 0.12; p.arms = m.arms;
    },
    seq: [['d', 0.5, 'Kurz senkrecht in die Knie'], ['b', 0.8, 'Explosiv strecken und drücken'], ['b', 0.45, 'Kopf unter die Stange'], ['c', 1.6, 'Kontrolliert zur Schulter senken'], ['a', 0.4, 'Mit weichen Knien abfangen'], ['a', 0.4, 'Stand neu ausrichten']],
    thumb: 0.95,
    gear(k) { k.barbell(); },
  };
}

/** Z press: sitting on the floor with straight legs, no backrest. */
function zPress() {
  const base = { pelvis: { p: [0, 0.122, 0], r: [1, 0, 0] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], legs: { el: 87, az: 24, rot: 0, knee: 3, ankle: 6 } };
  const path = barPath(base, 0.3), S = shoulderOf(base);
  return {
    view: { yaw: 42, pitch: 11, pad: 0.32, alt: 90 },
    poses: { a: mix(base, { t: 0 }), b: mix(base, { t: 1 }) },
    drive(p) { const m = path(p.t); p.neck = m.neck; p.arms = m.arms; p.pelvis.r = [lerp(-3, 2, m.over), 0, 0]; },
    seq: upDown('Dicht am Gesicht hochdrücken', 'Ruhig zur oberen Brust senken', { u: 1.3, d: 1.8, hold: 0.45, holdLabel: 'Groß sitzen, Kopf durchschieben' }),
    gear(k) {
      k.floorMat({ w: 1.25, d: 1.3, at: [0, 0, 0.44] });
      pressStation(k, { z: -0.42, h: S[1] + 0.02, top: 1.3, front: 0.18 });
      k.barbell();
    },
  };
}

/** Landmine press: one end of the bar turns in a floor joint in front of the lifter, the left hand presses the other end up and forward. */
function landminePress() {
  const len = 2.02, base = stand(0.12, {
    pelvis: { p: [0, 0.885, 0.03], r: [9, 0, 0] }, spine: [2, 0, 0], neck: [-9, 0, 0], arms: null, ...onHip(0.89),
    legs: null, legR: { foot: [0.12, 0, 0.29], yaw: 6 }, legL: { foot: [0.12, 0, -0.24], yaw: 12, tip: 16 },
  }), S = shoulderOf(base);
  const start = [0.185, S[1] - 0.05, S[2] + 0.2], P = [0.13, 0.07, 0];
  P[2] = start[2] + Math.sqrt(len ** 2 - (start[1] - P[1]) ** 2 - (start[0] - P[0]) ** 2);
  const flat = vec([start[0] - P[0], 0, start[2] - P[2]]).normalize(), up = vec([0, 1, 0]);
  const dir = (a) => flat.clone().multiplyScalar(cos(a)).addScaledVector(up, sin(a)), hand = (a) => dir(a).multiplyScalar(len).add(vec(P));
  const reach = 7, lift = { chest: [3, 0, -2], neck: [-11, 0, 0] }, arm = (a, protract) => ({ grip: hand(a).toArray(), thumb: dir(a).toArray(), pole: [lerp(0.45, 0.1, protract / reach), -1, -0.1], protract });
  const low = Math.asin((start[1] - P[1]) / len) / RAD, high = extend(mix(base, lift), (a) => arm(a, reach), low + 3, low + 40, 8);
  return {
    view: { yaw: 58, pitch: 9, pad: 0.12, alt: 15, at: [0, 0.9, 0.78], zoom: 1.24 },
    poses: { a: mix(base, { k: low, pr: 0 }), b: mix(base, lift, { k: high, pr: reach }) },
    drive(p) { p.armL = arm(p.k, p.pr); },
    seq: upDown('Schräg nach vorn oben drücken', 'Langsam vor die Schulter senken', { u: 1.2, d: 1.8, hold: 0.4, holdLabel: 'Schulter mit nach vorn schieben' }),
    gear(k) {
      k.box(0.34, 0.016, 0.34, [P[0], 0.008, P[2]], { m: 'dark' }); k.disc([P[0], 0.03, P[2]], 0.05, 0.04, [0, 1, 0], 'accent');
      const g = k.groupAt(P); // bar along local Z
      k.rod([0, 0, -0.03], [0, 0, 0.3], 0.036, 'dark', g); k.rod([0, 0, 0.3], [0, 0, 1.62], 0.0142, 'steel', g);
      k.rod([0, 0, 1.6], [0, 0, 1.625], 0.036, 'steel', g); k.rod([0, 0, 1.6], [0, 0, len + 0.07], 0.022, 'steel', g);
      for (const [r, m, w] of [[0.18, 'rubber', 0.045], [0.075, 'accent', 0.052]]) k.disc([0, 0, 1.65], r, w, [0, 0, 1], m, g);
      k.onAfter((rig, pose) => { g.quaternion.setFromUnitVectors(vec([0, 0, 1]), dir(pose.k)); });
    },
  };
}

/** Seated press with two D-handles between low pulleys, the cables pull the hands apart. */
function cableShoulderPress() {
  const y = 0.47, back = 82, base = seat(y, back), S = shoulderOf(base), thumb = [-1, 0, -0.12], poles = [[0.6, -1, 0.2], [0.7, -0.6, 0.6]]; // elbows slightly in front, clear of the cables
  const a = [0.4, S[1] + 0.07, S[2] + 0.07], b = [0.15, 0, S[2] + 0.03];
  b[1] = lockout(base, { grip: b, thumb, pole: poles[1] }, 10);
  return {
    view: { yaw: 24, pitch: 8, pad: 0.36, alt: 70, at: [0, 0.96, 0], zoom: 1.05 },
    poses: { a: mix(base, { t: 0 }), b: mix(base, { t: 1 }) },
    drive(p) { const t = p.t; p.arms = { grip: [lerp(a[0], b[0], t ** 1.6), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], thumb, pole: blend(poles[0], poles[1], t) }; },
    seq: upDown('Hoch und leicht einwärts drücken', 'Langsam auf Schulterhöhe zurück', { u: 1.3, d: 1.9, hold: 0.4, holdLabel: 'Gegen den Zug halten' }),
    gear(k) {
      k.bench({ y, back, backLen: 0.74 });
      const t = crossover(k, { x: 1.2, z: -0.22, pulley: 0.2 });
      for (const s of 'LR') k.cable(t[s], k.handle(s, bow(s, t[s])));
    },
  };
}

// ---------- shoulder press machines ----------

/** Shoulder press machine, the lever arms turn about axles behind the head. plates: two independent converging arms with discs, otherwise one yoke with a weight stack. */
function shoulderMachine({ plates = false } = {}) {
  const y = 0.47, back = 80, R = 0.7;
  const body = onBench({ y, back, u: 0.11, n: 0.122 }, { neck: [4, 0, 0], legs: { foot: [0.22, 0, 0.44], yaw: 14 } }), S = shoulderOf(body);
  const px = plates ? 0.35 : 0.34, P = [px, S[1] + 0.2, S[2] - 0.6], tilt = plates ? 17 : 0, low = -13.5;
  const axis = (s) => [cos(tilt), s * sin(tilt), 0], thumb = plates ? [-1, 0, -0.45] : [-1, 0, 0], pole = plates ? [0.7, -1, 0.35] : [0.8, -1, 0.15];
  const turn = (a, v) => vec(v).applyAxisAngle(vec(axis(1)), -a * RAD);
  const arm = (a) => ({ grip: turn(a, [0, 0, R]).add(vec(P)).toArray(), thumb: turn(a, thumb).toArray(), pole });
  const high = extend(body, arm, 10, 70, 12);
  let L, Q, stack;
  return {
    view: plates ? { yaw: 34, pitch: 10, pad: 0.24, alt: 80 } : { yaw: 40, pitch: 10, pad: 0.24, alt: 90 },
    poses: { a: mix(body, { k: low }), b: mix(body, { k: high }) },
    drive(p) { L.set(-p.k); Q?.set(-p.k); p.arms = arm(p.k); stack?.lift(0.3 * (p.k - low) / (high - low)); },
    seq: upDown(plates ? 'Beide Hebel gleichmäßig hochdrücken' : 'Griffe nach oben drücken', plates ? 'Bis kurz vor Anschlag senken' : 'Langsam bis Schulterhöhe ablassen', { u: 1.2, d: 1.9, hold: 0.35, holdLabel: 'Rücken bleibt am Polster' }),
    gear(k) {
      const at = (u, n) => [0, y + sin(back) * u + cos(back) * n, -cos(back) * u + sin(back) * n];
      k.pad(0.38, 0.08, 0.4, [0, y - 0.04, 0.2]); k.pad(0.32, 0.08, 0.7, at(0.42, -0.04), { rot: [back, 0, 0] });
      k.beam([0, 0.03, 0.2], [0, y - 0.08, 0.2], 0.08); k.box(0.5, 0.05, 0.07, [0, 0.026, 0.27]);
      const [, py, pz] = P, side = 0.13, grip = (s, g) => { // handle that points inwards from the end of the arm, with a second one pointing forward
        const t = vec(thumb).normalize(), h = (d) => [s * t.x * d, t.y * d, R + t.z * d];
        k.rod(h(-0.1), h(0.085), 0.0165, 'rubber', g); k.disc(h(0.09), 0.022, 0.014, [s * t.x, t.y, t.z], 'dark', g);
        return h(-0.1);
      };
      if (plates) {
        const make = (s) => {
          const l = k.lever([s * px, py, pz], axis(s)), g = l.group, e = grip(s, g);
          k.beams([[0, 0, 0], [s * 0.07, 0, 0.2], [s * side, 0.01, R - 0.12], e], 0.048, 'dark', g);
          k.disc([0, 0, 0], 0.055, 0.08, [1, 0, 0], 'frame', g);
          k.rod([s * 0.06, 0, 0.28], [s * 0.33, 0, 0.28], 0.023, 'steel', g);
          for (const x of [0.17, 0.217]) { k.disc([s * x, 0, 0.28], 0.2, 0.042, [1, 0, 0], 'rubber', g); k.disc([s * x, 0, 0.28], 0.08, 0.048, [1, 0, 0], 'accent', g); }
          return l;
        };
        L = make(1); Q = make(-1);
        for (const s of [-1, 1]) {
          k.beam([s * 0.3, 0.03, pz - 0.28], [s * 0.3, 0.03, 0.3], 0.06); k.beam([s * 0.3, 0.03, pz - 0.16], [s * px, py, pz], 0.06); k.beam([s * 0.3, 0.03, 0.02], [s * 0.3, 0.62, -0.32], 0.05);
          k.beam([s * 0.3, 0.62, -0.32], [s * 0.325, 0.75, pz - 0.07], 0.05);
        }
        for (const [h, z] of [[0.03, pz - 0.28], [py - 0.06, pz], [0.62, -0.32]]) k.beam([-0.3, h, z], [0.3, h, z], 0.055);
        k.beam(at(0.3, -0.09), [0, 0.62, -0.32], 0.05);
      } else {
        L = k.lever([0, py, pz]); const g = L.group;
        for (const s of [-1, 1]) {
          const o = k.groupAt([s * px, 0, 0], null, g), e = grip(s, o);
          k.beams([[s * (0.2 - px), 0, 0], [s * side, 0, 0.12], [s * side, 0, R], e], 0.048, 'dark', o);
          k.disc([s * (0.2 - px), 0, 0], 0.06, 0.05, [1, 0, 0], 'accent', o);
        }
        k.rod([-0.2, 0, 0], [0.2, 0, 0], 0.026, 'steel', g); k.disc([0, 0, 0], 0.12, 0.03, [1, 0, 0], 'dark', g);
        const z = pz - 0.24; stack = k.stack({ at: [0, 0, z], h: py + 0.16 });
        for (const s of [-1, 1]) k.beam([s * 0.17, py, z], [s * 0.17, py, pz], 0.055);
        k.beam([0, 0.03, z], [0, 0.03, 0.3], 0.08); k.beam([0, 0.6, z + 0.02], at(0.18, -0.09), 0.05); k.box(0.62, 0.05, 0.07, [0, 0.026, z - 0.1]);
      }
    },
  };
}

// ---------- presses with the own body weight ----------

/** Hip position between the ankle and the shoulder (both [y, z]) for a leg of length `leg`, the upper one of the two possible points. */
function hipBetween(A, S, leg, trunk = 0.483) {
  const dy = S[0] - A[0], dz = S[1] - A[1], d = Math.min(Math.hypot(dy, dz), leg + trunk - 1e-4), a = Math.acos((leg * leg + d * d - trunk * trunk) / (2 * leg * d)) + Math.atan2(dy, dz);
  return [A[0] + Math.sin(a) * leg, A[1] + Math.cos(a) * leg];
}

/** Pike push-up: hips high, the head sinks in front of the hands and forms a triangle with them. gap: distance from the toes to the palms. */
function pikePushUp({ gap = 0.84, w = 0.26 } = {}) {
  const leg = 0.848, tips = [40, 58], low = [0.31, gap + 0.045], wrist = [0.03, gap - 0.07]; // points are [y, z]
  const ankle = (tip) => [0.085 * cos(tip) + 0.125 * sin(tip), 0.085 * sin(tip) - 0.125 * cos(tip)];
  const body = (S, tip) => {
    const h = hipBetween(ankle(tip), S, leg);
    return {
      pelvis: { p: [0, ...h], r: [90 + Math.atan2(h[0] - S[0], S[1] - h[1]) / RAD, 0, 0] }, spine: [0, 0, 0], chest: [0, 0, 0], hands: 'open',
      legs: { foot: [0.09, 0, -0.125], yaw: 0, tip, pole: [0, -0.2, 1] }, arms: { palm: [w, 0, gap], thumb: [-1, 0, 0.15], fingers: [0.1, 0, 1], pole: [0.75, 0.3, -1] },
    };
  };
  // top: wrists, shoulders and hips on one line, v = distance from the wrist to the shoulder
  const line = (v) => { const h = hipBetween(ankle(tips[0]), wrist, leg, 0.483 + v); return blend(wrist, h, v / (0.483 + v)); };
  const top = line(stretch((v) => body(line(v), tips[0]), 0.45, 0.62, 6));
  return {
    view: { yaw: 66, pitch: 9, pad: 0.12, alt: 15 },
    poses: { a: { t: 0 }, b: { t: 1 } },
    drive(p) { Object.assign(p, body(blend(top, low, p.t), lerp(...tips, p.t)), { neck: [lerp(4, -4, p.t), 0, 0] }); },
    seq: downUp('Kopf vor die Hände senken', 'Boden kräftig wegschieben', { d: 1.8, u: 1.1, holdLabel: 'Hüfte bleibt hoch' }),
    gear() {},
  };
}

/** Handstand push-up with the heels sliding on a wall, the head comes down on a pad. The figure is turned over, so its back faces +Z. */
function handstandPushUp({ w = 0.27, wall = 0.3, mat = 0.05 } = {}) {
  const long = 0.483 + DIM.thigh + DIM.shin, heel = 0.115; // shoulder to ankle, ankle to the wall
  const body = ([y, z]) => { // shoulders at height y and depth z, the straight body leans so that the heels touch the wall
    const a = Math.asin((wall - heel - z) / long);
    return {
      pelvis: { p: [0, y + 0.483 * Math.cos(a), z + 0.483 * Math.sin(a)], r: [180 + a / RAD, 0, 0] }, spine: [0, 0, 0], chest: [0, 0, 0], hands: 'open',
      legs: { el: 1, az: 90, rot: 0, knee: 0, ankle: 42, toe: 5 }, arms: { palm: [w, 0, 0], thumb: [-1, 0, 0.1], fingers: [0.2, 0, 1], pole: [0.8, 0.2, -1] },
    };
  };
  const top = [stretch((y) => body([y, 0]), 0.5, 0.68, 6), 0], low = [mat + 0.314, 0.075];
  return {
    view: { yaw: 128, pitch: 6, pad: 0.16, alt: 90 },
    poses: { a: { t: 0 }, b: { t: 1 } },
    drive(p) { Object.assign(p, body(blend(top, low, p.t)), { neck: [lerp(-4, 0, p.t), 0, 0] }); },
    seq: downUp('Kopf langsam zum Polster senken', 'Senkrecht nach oben drücken', { d: 2.2, u: 1.4, hold: 0.3, top: 0.5, holdLabel: 'Kopf nur antippen' }),
    gear(k) {
      k.box(1.25, 2.1, 0.07, [0, 1.05, wall + 0.035], { m: 'mat' }); k.box(1.25, 0.09, 0.085, [0, 0.045, wall + 0.03], { m: 'dark' });
      k.pad(0.34, mat, 0.32, [0, mat / 2, wall - 0.2]);
    },
  };
}

export const MOVES = {
  benchFly, cableFly, flyMachine, overheadPress, arnoldPress, kettlebellPress, seatedBarPress, pushPress, zPress, landminePress, cableShoulderPress,
  shoulderMachine, pikePushUp, handstandPushUp,
};

/** Exercise id -> [family, options] */
export const ANIM = {
  'butterfly-maschine': ['flyMachine'],
  'fliegende-kh': ['benchFly'],
  'schraege-fliegende-kh': ['benchFly', { back: 32 }],
  'kabelzug-ueberkreuz': ['cableFly', { cross: true }],
  'kabelzug-ueberkreuz-hoch': ['cableFly', { from: 'high' }],
  'kabelzug-ueberkreuz-tief': ['cableFly', { from: 'low' }],
  'kabel-fly-einarmig': ['cableFly', { single: true }],
  'kabel-fly-sitzend': ['cableFly', { seated: true }],
  'kabel-fly-flachbank': ['benchFly', { gear: 'cable' }],
  'kabel-fly-schraegbank': ['benchFly', { gear: 'cable', back: 32 }],
  'schulterdruecken-lh': ['overheadPress'],
  'schulterdruecken-lh-sitzend': ['overheadPress', { seated: true }],
  'schulterdruecken-kh-sitzend': ['overheadPress', { gear: 'db', seated: true }],
  'schulterdruecken-kh': ['overheadPress', { gear: 'db' }],
  'schulterdruecken-kh-einarmig': ['overheadPress', { gear: 'db', single: true }],
  'arnold-press': ['arnoldPress'],
  'schulterdruecken-smith': ['seatedBarPress'],
  'schulterpresse-maschine': ['shoulderMachine'],
  'schulterpresse-scheiben': ['shoulderMachine', { plates: true }],
  'nackendruecken': ['seatedBarPress', { behind: true }],
  'push-press': ['pushPress'],
  'z-press': ['zPress'],
  'landmine-press': ['landminePress'],
  'schulterdruecken-kabel': ['cableShoulderPress'],
  'schulterdruecken-kb': ['kettlebellPress'],
  'pike-liegestuetz': ['pikePushUp'],
  'handstand-liegestuetz': ['handstandPushUp'],
};
