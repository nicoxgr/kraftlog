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

/** Highest grip with `flex` degrees left in the elbow. */
function lockout(body, arm, flex = 7) {
  let lo = 1, hi = 2.4;
  for (let i = 0; i < 16; i++) {
    const m = (lo + hi) / 2;
    probe.solve(mix(body, { arms: { ...arm, grip: [arm.grip[0], m, arm.grip[2]] } }));
    if (probe.dir('uarmTL', [0, 1, 0]).angleTo(probe.dir('farmL', [0, 1, 0])) > flex * RAD) lo = m; else hi = m;
  }
  return lo;
}

/** Two uprights with cups behind a seated lifter. */
function pressStation(k, { z = -0.42, w = 1.06, h = 1.4 } = {}) {
  for (const s of [-1, 1]) {
    k.beam([s * w / 2, 0.03, z - 0.3], [s * w / 2, 0.03, z + 0.35], 0.055); k.beam([s * w / 2, 0.03, z], [s * w / 2, h + 0.3, z], 0.055);
    k.box(0.05, 0.022, 0.1, [s * w / 2, h, z + 0.07], { m: 'accent' }); k.box(0.05, 0.06, 0.016, [s * w / 2, h + 0.03, z + 0.112], { m: 'accent' });
  }
  k.beam([-w / 2, 0.3, z], [w / 2, 0.3, z], 0.05); k.beam([-w / 2, h + 0.3, z], [w / 2, h + 0.3, z], 0.05);
}

/** Overhead press. gear: 'bar' | 'db', seated: upright bench instead of standing, grip: half grip width at the start. */
function overheadPress({ gear = 'bar', seated = false, grip = gear === 'bar' ? 0.285 : 0.4 } = {}) {
  const bar = gear === 'bar', y = 0.47, back = 82;
  const base = seated ? onBench({ y, back, arch: 5 }, { legs: { foot: [0.25, 0, 0.38], yaw: 16 } }) : stand(0.15, { pelvis: { p: [0, 0.93, 0], r: [0, 0, 0] } });
  const flex = base.neck[0], S = shoulderOf(base);
  // start: bar on the front delts, dumbbells beside the chin with the forearms upright. End: weight above the shoulders
  const a = bar ? [grip, S[1] + 0.035, S[2] + 0.122] : [grip, S[1] + 0.12, S[2] + 0.075];
  const b = [bar ? grip : 0.165, 0, S[2] + 0.03];
  const thumb = bar ? [-1, 0, 0] : [-1, 0, -0.25], poles = bar ? [[0.25, -1, 0.3], [0.8, -0.3, 0.7]] : [[0.6, -1, 0.2], [1, -0.3, 0.25]];
  b[1] = lockout(base, { grip: b, thumb, pole: poles[1] });
  return {
    view: { yaw: 38, pitch: 7, pad: bar ? 0.3 : 0.18 },
    poses: { a: mix(base, { t: 0 }), b: mix(base, { t: 1 }) },
    drive(p) {
      const t = p.t, over = ramp(t, 0.42, 1); // the bar passes the face first, then moves back over the shoulders
      p.arms = {
        grip: [lerp(a[0], b[0], t ** 2.2), lerp(a[1], b[1], t), lerp(a[2] + (bar ? 0.03 * ramp(t, 0, 0.25) : 0), b[2], bar ? over : t)],
        thumb, pole: poles[0].map((v, i) => lerp(v, poles[1][i], t)),
      };
      if (bar) p.neck = [flex + lerp(-14, 4, over), 0, 0];
      if (!seated) { p.pelvis.r = [lerp(bar ? -4 : -2, 1, over), 0, 0]; }
    },
    seq: upDown(bar ? 'Nah am Gesicht hochdrücken' : 'Über dem Kopf zusammenführen', bar ? 'Kontrolliert zum Schlüsselbein senken' : 'Bis auf Ohrhöhe senken', { u: 1.2, d: 1.7, hold: 0.4, holdLabel: seated ? 'Rücken bleibt am Polster' : 'Bauch und Gesäß fest' }),
    gear(k) {
      if (seated) { k.bench({ y, back, backLen: 0.74 }); if (bar) pressStation(k); }
      if (bar) k.barbell(); else k.dumbbells();
    },
  };
}

export const MOVES = { benchFly, cableFly, flyMachine, overheadPress };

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
};
