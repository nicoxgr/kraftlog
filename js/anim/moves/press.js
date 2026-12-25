// Pressing movements for the chest: benches, floor press, chest press machines, cable, push-ups, dips.

import { Rig, DIM } from '../rig.js';
import { onBench, supine, stand, mix, downUp, upDown, sin, cos } from './lib.js';

/** Left shoulder joint of a body pose, to place hands relative to it. */
const shoulderOf = (body) => new Rig().solve(mix(body, { arms: { el: 0 } })).b.uarmL.p.toArray();
/** Pole that puts the elbow next to the point `below` metres under the grip, i.e. a vertical forearm. */
const elbowUnder = (S, grip, { out = 0, fwd = 0, below = 0.35 } = {}) => [grip[0] + out - S[0], grip[1] - below - S[1], grip[2] + fwd - S[2]];
/** Trunk position for a given shoulder point: 0.483 along the spine, 0.012 behind it. */
const hipFor = (y, z, pitch) => [0, y - cos(pitch) * 0.483 - sin(pitch) * 0.012, z - sin(pitch) * 0.483 + cos(pitch) * 0.012];

// ---------- free weights and smith machine ----------

/** Two uprights with cups behind the head, as on a bench press station. */
function uprights(k, { z = -0.8, h = 1.1, w = 1.08 } = {}) {
  for (const s of [-1, 1]) {
    k.beam([s * w / 2, 0.03, z - 0.2], [s * w / 2, 0.03, z + 0.3], 0.055);
    k.beam([s * w / 2, 0.03, z], [s * w / 2, h + 0.06, z], 0.055);
    k.box(0.05, 0.022, 0.1, [s * w / 2, h - 0.026, z + 0.07], { m: 'accent' });
    k.box(0.05, 0.07, 0.016, [s * w / 2, h, z + 0.112], { m: 'accent' });
  }
  k.beam([-w / 2, 0.3, z], [w / 2, 0.3, z], 0.05);
}

/** Pads at the raised end of a decline bench: the knees hang over the upper roller, the lower one holds the ankles. */
function legHold(k, knee, ankle) {
  const up = [0, knee.y - 0.115, knee.z - 0.005], low = [0, ankle.y + 0.07, ankle.z + 0.1], foot = [0, 0.03, up[2] - 0.06];
  k.roller(up, 0.44, 0.052); k.roller(low, 0.44, 0.05);
  k.beam(foot, up, 0.05); k.beam([0, 0.3, foot[2]], low, 0.045); k.box(0.44, 0.05, 0.07, [0, 0.026, foot[2]]);
}

/** Bench press variants. gear: 'bar' | 'db' | 'smith', back: bench angle (0 flat, 30 incline, -18 decline), grip: half grip width,
 *  reverse: supinated grip, neutral: palms facing each other, floor: lying on the floor, squeeze: dumbbells pressed together,
 *  single: left arm only, pause: seconds on the chest, larsen: legs held straight in the air. */
function benchPress({ gear = 'bar', back = 0, grip = gear === 'db' ? 0.37 : 0.41, reverse = false, neutral = false, floor = false, squeeze = false, single = false, pause = 0, larsen = false } = {}) {
  const db = gear === 'db', decline = back < 0, incline = back > 15, tight = grip < 0.3 || squeeze;
  const y = floor ? 0.02 : decline ? 0.52 : 0.45;
  const body = floor ? supine(y, { legs: { foot: [0.17, 0, 0.42], yaw: 10 } }) : onBench({ y, back, arch: pause ? 13 : larsen ? 4 : 9 });
  if (decline) body.legs = { el: 5, az: 0, rot: 4, knee: 84, ankle: 8 }; // thighs in line with the pad, shins hang down
  else if (pause) body.legs = { foot: [0.27, 0, 0.3], yaw: 18 };
  else if (single) body.legs = { foot: [0.31, 0, 0.42], yaw: 18 };
  else if (larsen) body.legs = { el: 5, az: 0, rot: 4, knee: 4, ankle: 20 };

  // bench coordinates: u along the backrest from the hinge, n away from the pad
  const at = (x, u, n) => [x, y + sin(back) * u + cos(back) * n, -cos(back) * u + sin(back) * n];
  const S = shoulderOf(body);
  // bottom position: bar on the chest, dumbbells beside it, on the floor the elbows stop the movement
  const smith = gear === 'smith', touch = (incline ? 0.43 : decline ? 0.32 : tight ? 0.33 : 0.35) + (smith ? 0.04 : 0);
  let low = db ? at(grip + 0.03, touch + 0.05, 0.235) : at(grip, touch, 0.272);
  if (squeeze) low = at(0.066, 0.36, 0.325);
  if (floor) low = db ? [0.39, 0.405, -0.31] : [grip, 0.41, -0.28];
  // lock-out: arms vertical above the shoulders, whatever the bench angle
  const topX = squeeze ? 0.066 : db ? 0.2 : grip, side = topX - S[0];
  const topZ = smith ? low[2] : S[2] + 0.025, lean = topZ - S[2]; // the guide rods of the smith machine only allow a vertical path
  const top = [topX, S[1] + Math.sqrt(0.632 ** 2 - side * side - lean * lean), topZ];

  const thumb = reverse ? [1, 0, 0] : neutral || squeeze ? [0, 0.1, -1] : [-1, 0, 0];
  const turn = db && !neutral && !squeeze; // dumbbells turn slightly inwards at the bottom
  const press = {
    a: { grip: top, thumb: turn ? [-1, 0, -0.15] : thumb, pole: tight ? [0.5, -0.4, 0.8] : [1, -0.35, 0.45], protract: -4 },
    b: { grip: low, thumb: turn ? [-1, 0, floor ? -0.9 : -0.4] : thumb, pole: tight ? [0.45, -0.6, 0.55] : elbowUnder(S, low), protract: -10 },
  };
  const pose = (arm) => mix(body, single ? { armL: arm, armR: { palm: at(0.05, 0.2, 0.235), thumb: [0, 0.1, -1], fingers: [-1, 0.25, -0.2], pole: [1, -0.2, 0.2] }, handR: 'open' } : { arms: arm });
  const down = floor ? 'Senken, bis die Oberarme aufliegen' : squeeze ? 'Hanteln zusammenpressen und senken' : incline ? 'Zur oberen Brust absenken' : decline ? 'Zur unteren Brust absenken' : db ? 'Tief neben die Brust absenken' : 'Kontrolliert zur Brust absenken';
  const up = squeeze ? 'Mit Druck nach innen hochdrücken' : db ? 'Hochdrücken und zusammenführen' : 'Explosiv hochdrücken';
  return {
    view: { yaw: db ? 52 : 36, pitch: floor ? 20 : 16, pad: db ? 0.16 : 0.33, alt: db || smith ? 10 : 90, ...(smith && !incline ? { at: [0, 0.86, -0.2], zoom: 0.94 } : {}) },
    poses: { a: pose(press.a), b: pose(press.b) },
    seq: downUp(down, single ? 'Hochdrücken, Rumpf bleibt ruhig' : up, pause ? { hold: pause, holdLabel: 'Pause, Spannung halten' } : floor ? { hold: 0.6, holdLabel: 'Kurz auf dem Boden halten' } : undefined),
    gear(k) {
      if (floor) k.floorMat({ at: [0, 0, -0.1], d: 1.75 }); else k.bench({ y, back, seat: incline ? 6 : decline ? -back : 0, seatLen: decline ? 0.32 : 0.36 });
      if (decline) { const b = new Rig().solve(mix(body, { arms: { el: 0 } })).b; legHold(k, b.shinL.p, b.footL.p); }
      if (db) k.dumbbells({ sides: single ? 'L' : 'LR' });
      else if (smith) k.smith({ z: low[2], h: 1.8 });
      else {
        k.barbell();
        if (!floor) uprights(k, { z: S[2] - (incline ? 0.33 : 0.22), h: top[1] - 0.07 });
      }
    },
  };
}

// ---------- chest press machines ----------

// Per kind: backrest angle, seat height, lever pivot and handle at the start (left side), travel in degrees, turn = tilt of the axis
// that brings the handles together. The path of the handles follows from the pivot: above the hands = straight ahead,
// above and behind = upwards, below = downwards.
const MACHINES = {
  flat: { back: 80, y: 0.48, pivot: [0.5, 1.64, 0.2], hand: [0.37, 0.95, 0.19], travel: 38, turn: 15 },
  iso: { back: 78, y: 0.48, pivot: [0.52, 1.68, 0.1], hand: [0.37, 0.94, 0.18], travel: 36, turn: 16 },
  incline: { back: 52, y: 0.42, pivot: [0.5, 1.55, -0.62], hand: [0.36, 0.97, 0.03], travel: 27, turn: 14 },
  decline: { back: 74, y: 0.5, pivot: [0.5, 0.24, 0.12], hand: [0.36, 0.9, 0.19], travel: 24, turn: 14 },
};

/** Seated chest press with two converging lever arms. kind: 'flat' | 'incline' | 'decline', plates: plate loaded arms instead of a weight stack. */
function chestPressMachine({ kind = 'flat', plates = false } = {}) {
  const m = MACHINES[kind === 'flat' && plates ? 'iso' : kind], { y, back, pivot, hand } = m;
  const body = onBench({ y, back, u: 0.11, n: 0.122 }, { neck: [kind === 'incline' ? 14 : 4, 0, 0], legs: { foot: [0.2, 0, 0.46], yaw: 12 } });
  const h = hand.map((v, i) => v - pivot[i]); // handle relative to the pivot
  const dir = kind === 'decline' ? 1 : -1;    // forwards is a positive turn above the pivot, a negative one below it
  let L, R, stack;
  return {
    view: { yaw: kind === 'flat' ? 38 : 50, pitch: 10, pad: kind === 'flat' ? 0.32 : 0.26, alt: kind === 'flat' ? 90 : 12 },
    poses: {
      a: mix(body, { k: 0, arms: { pole: [0.75, -0.55, -0.6], protract: -10 } }),
      b: mix(body, { k: 1, arms: { pole: [1, -0.6, -0.3], protract: 2 } }),
    },
    drive(p) {
      L.set(dir * m.travel * p.k); R.set(dir * m.travel * p.k);
      p.arms = { ...p.arms, grip: L.world(h).toArray(), thumb: L.dir([-1, 0.12, 0]).toArray() };
      stack?.lift(0.26 * p.k);
    },
    seq: upDown(kind === 'incline' ? 'Schräg nach oben drücken' : kind === 'decline' ? 'Nach vorn unten drücken' : plates ? 'Beide Arme gleichmäßig vordrücken' : 'Griffe nach vorn drücken', 'Langsam in die Dehnung zurück', { hold: 0.3 }),
    gear(k) {
      const [px, py, pz] = pivot;
      // seat, backrest and column
      const at = (u, n) => [0, y + sin(back) * u + cos(back) * n, -cos(back) * u + sin(back) * n];
      k.pad(0.38, 0.08, 0.4, [0, y - 0.04, 0.2]); k.pad(0.36, 0.08, 0.76, at(0.44, -0.04), { rot: [back, 0, 0] });
      k.beam([0, 0.03, 0.2], [0, y - 0.08, 0.2], 0.07); k.beam([0, 0.03, 0.42], [0, 0.03, -0.5], 0.06); k.box(0.5, 0.05, 0.07, [0, 0.026, 0.42]);
      k.beam(at(0.5, -0.1), [0, 0.03, at(0.5, -0.1)[2] - 0.12], 0.06);
      const lever = (s) => {
        const l = k.lever([s * px, py, pz], [cos(m.turn), 0, -s * dir * sin(m.turn)]);
        k.beams(kind === 'decline' ? [[0, 0, 0], [0, h[1] * 0.75, h[2] - 0.07], [0, h[1] + 0.03, h[2]]] : [[0, 0, 0], [0, h[1] * 0.6, h[2] * 0.5], [0, h[1], h[2]]], 0.05, 'dark', l.group);
        k.rod([0, h[1], h[2]], [s * (h[0] - 0.08), h[1] + 0.026, h[2]], 0.017, 'rubber', l.group);
        k.disc([0, 0, 0], 0.048, 0.07, [1, 0, 0], 'accent', l.group);
        if (plates) { // horn with two plates, below the pivot or on the counter arm behind it
          const w = kind === 'decline' ? [0, 0.1, -0.62] : [0, h[1] * 0.36, h[2] * 0.36];
          if (kind === 'decline') k.beam([0, 0, 0], w, 0.05, 'dark', l.group);
          k.rod(w, [s * 0.24, w[1], w[2]], 0.022, 'steel', l.group);
          for (const [x, r] of [[0.075, 0.2], [0.12, 0.16]]) { k.disc([s * x, w[1], w[2]], r, 0.038, [1, 0, 0], 'rubber', l.group); k.disc([s * x, w[1], w[2]], r * 0.4, 0.043, [1, 0, 0], 'accent', l.group); }
        }
        return l;
      };
      L = lever(1); R = lever(-1);
      if (kind === 'decline') {
        for (const s of [-1, 1]) { k.beam([s * 0.44, 0.03, -0.5], [s * 0.44, 0.03, 0.4]); k.beam([s * 0.44, 0.03, pz], [s * 0.44, py, pz]); k.rod([s * 0.42, py, pz], [s * px, py, pz], 0.022); }
        k.beam([-0.44, 0.03, -0.5], [0.44, 0.03, -0.5]);
      } else if (plates) {
        for (const s of [-1, 1]) { k.beam([s * 0.44, 0.03, -0.75], [s * 0.44, 0.03, 0.3]); k.beams([[s * 0.44, 0.03, -0.62], [s * 0.44, 1.36, -0.46], [s * 0.44, py, pz]], 0.06); k.rod([s * 0.42, py, pz], [s * px, py, pz], 0.022); }
        k.beam([-0.44, 0.03, -0.6], [0.44, 0.03, -0.6]); k.beam([-0.44, py - 0.03, pz], [0.44, py - 0.03, pz], 0.06);
      } else {
        // the stack stands behind the backrest and carries the axle of both arms
        const z = kind === 'incline' ? -1.02 : -0.66;
        stack = k.stack({ at: [0, 0, z], yaw: 90, h: py });
        k.beam([0, py, z], [0, py, pz], 0.07); k.beam([-px + 0.03, py, pz], [px - 0.03, py, pz], 0.055);
        k.beam([0, 0.03, z], [0, 0.03, -0.45], 0.06);
      }
    },
  };
}

// ---------- standing ----------

/** Single grip for cables that come from behind: the straps run back along the wrist to a ring on top of the forearm,
 *  so neither strap nor cable cuts through the arm. Returns the hook point for k.cable. */
function strapHandle(k, side, tower) {
  const g = [k.rod([0, 0, 0], [0, 1, 0], 0.015, 'rubber'), k.rod([0, 0, 0], [0, 1, 0], 0.006, 'dark'), k.rod([0, 0, 0], [0, 1, 0], 0.006, 'dark')];
  const ring = (rig) => {
    const c = rig.grip(side), arm = rig.at('farm' + side, [0, 0, 0]).sub(c).normalize();
    const v = tower.point.clone().sub(c).normalize().multiplyScalar(0.17), off = v.clone().addScaledVector(arm, -v.dot(arm));
    return c.add(v).addScaledVector(off.clone().normalize(), Math.max(0, 0.075 - off.length()));
  };
  k.onAfter((rig) => {
    const c = rig.grip(side), t = rig.thumb(side), q = ring(rig), a = c.clone().addScaledVector(t, 0.065), b = c.clone().addScaledVector(t, -0.065);
    g[0].userData.setEnds(a, b); g[1].userData.setEnds(a, q); g[2].userData.setEnds(b, q);
  });
  return ring;
}

/** Chest press between two cable towers, away from the pulleys, in a split stance. */
function cablePress() {
  const body = stand(0.12, {
    pelvis: { p: [0, 0.9, 0], r: [9, 0, 0] }, neck: [-6, 0, 0], legs: null,
    legL: { foot: [0.12, 0, 0.27], yaw: 6 }, legR: { foot: [0.13, 0, -0.26], yaw: 12, tip: 18 },
  });
  return {
    view: { yaw: 32, pitch: 9, pad: 0.2, alt: 80, at: [0, 1.08, -0.25], zoom: 1.02 },
    poses: {
      a: mix(body, { arms: null }, { arms: { grip: [0.37, 1.27, 0.14], thumb: [-1, 0, 0], pole: [0.7, -0.8, -0.6], protract: -10 } }),
      b: mix(body, { arms: null }, { arms: { grip: [0.12, 1.33, 0.7], thumb: [-1, 0, 0], pole: [1, -0.5, -0.2], protract: 6 } }),
    },
    seq: upDown('Griffe nach vorn zusammenführen', 'Langsam in die Dehnung zurück', { hold: 0.4, holdLabel: 'Brust kurz anspannen' }),
    gear(k) {
      for (const [n, s] of [['L', 1], ['R', -1]]) {
        const t = k.tower({ at: [s * 0.62, 0, -0.9], pulley: 1.6 });
        k.cable(t, strapHandle(k, n, t));
      }
      k.beam([-0.62, 2.15, -0.9], [0.62, 2.15, -0.9], 0.06); k.beam([-0.62, 0.03, -0.9], [0.62, 0.03, -0.9], 0.06);
    },
  };
}

/** Plate squeezed between the flat palms and pushed straight out from the chest. */
function svendPress() {
  const body = stand(0.14), arm = { thumb: [0, 1, 0.1], fingers: [0, 0.12, 1] };
  return {
    view: { yaw: 48, pitch: 10, pad: 0.1, alt: 0 },
    poses: {
      a: mix(body, { arms: null, hands: 'open' }, { arms: { ...arm, palm: [0.02, 1.27, 0.2], fingers: [0, 0.35, 1], pole: [1, -0.8, -0.2] } }),
      b: mix(body, { arms: null, hands: 'open' }, { arms: { ...arm, palm: [0.02, 1.33, 0.58], pole: [0.8, -1, 0], protract: 8 } }),
    },
    seq: upDown('Scheibe pressen und vorschieben', 'Mit Druck zur Brust zurück', { u: 1.5, d: 1.5, hold: 0.5, holdLabel: 'Handflächen fest zusammendrücken' }),
    gear(k) { k.plate((rig) => rig.at('handL', DIM.palm).add(rig.at('handR', [-DIM.palm[0], DIM.palm[1], DIM.palm[2]])).multiplyScalar(0.5), { r: 0.115, w: 0.036, axis: (rig) => rig.dir('handL', [1, 0, 0]) }); },
  };
}

// ---------- push-ups ----------

/** Finds x in [lo, hi] where the growing function f crosses zero. */
const root = (f, lo, hi) => { for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; } return (lo + hi) / 2; };

/** Flat bench standing crosswise in front of the figure, centre at z. */
function crossBench(k, { z, y = 0.45, len = 1.1 }) {
  k.pad(len, 0.07, 0.29, [0, y - 0.035, z]); k.box(len * 0.8, 0.04, 0.06, [0, y - 0.09, z]);
  for (const s of [-1, 1]) { k.beam([s * len * 0.36, 0.05, z], [s * len * 0.36, y - 0.08, z], 0.06); k.box(0.06, 0.05, 0.42, [s * len * 0.36, 0.026, z]); }
}

/** Push-up: the straight body turns about the balls of the feet or the knees. hands, feet: height of the support,
 *  w: half hand distance, drop: distance from the spine line down to the palms at the bottom, ahead: shoulders in front of the hands there, block: hands on two blocks. */
function pushUp({ knees = false, hands = 0, feet = 0, w = 0.29, drop = 0.16, ahead = 0.09, neck = -14, block = false } = {}) {
  const tip = 74, mat = knees ? 0.018 : 0, ground = hands || mat;
  // pivot of the rigid line (ankle or knee) with the ball of the foot or the knee at z = 0
  const P = knees ? [0.055 + mat, 0] : [feet + 0.085 * cos(tip) + 0.125 * sin(tip), 0.085 * sin(tip) - 0.125 * cos(tip)];
  const leg = knees ? DIM.thigh : (DIM.thigh + DIM.shin) * 0.999, len = leg + DIM.spineY + DIM.chestY + DIM.shoulder[1];
  const s = len - ahead, low = root((a) => P[0] + s * sin(a) - drop * cos(a) - ground, -60, 60);
  const palm = [w, ground, P[1] + s * cos(low) + drop * sin(low)];
  const top = root((a) => Math.hypot(P[0] + len * sin(a) - ground - 0.02, P[1] + len * cos(a) - palm[2] + 0.075, w - DIM.shoulder[0]) - 0.56, low + 5, 70);
  const legs = knees ? { el: 0, az: 0, rot: 3, knee: 62, ankle: 30 } : { foot: [0.085, feet, -0.125], yaw: 0, tip, pole: [0, -1, 0.1] };
  const pose = (ang, arm) => ({
    ang, pelvis: { p: [0, 0, 0], r: [0, 0, 0] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [neck, 0, 0], legs, hands: 'open',
    arms: { palm, thumb: [-1, 0, -0.12], fingers: [-0.12, 0, 1], ...arm },
  });
  return {
    view: { yaw: 62, pitch: 13, pad: 0.12, alt: 10 },
    poses: { a: pose(top, { pole: [0.7, 0, -1], protract: 8 }), b: pose(low, { pole: [0.75, 0.6, -0.8], protract: -10 }) },
    drive(p) { p.pelvis = { p: [0, P[0] + leg * sin(p.ang), P[1] + leg * cos(p.ang)], r: [90 - p.ang, 0, 0] }; },
    seq: downUp(block ? 'Tief zwischen die Blöcke senken' : hands ? 'Brust zur Kante senken' : 'Brust knapp über den Boden', knees ? 'Hüfte gestreckt, hochdrücken' : 'Körper gerade, hochdrücken', { d: 1.6, u: 1 }),
    gear(k) {
      if (knees) k.floorMat({ at: [0, 0, 0.42], d: 1.5 });
      if (feet) crossBench(k, { z: 0.02, y: feet });
      if (block) for (const x of [-1, 1]) k.box(0.2, hands, 0.3, [x * (w + 0.01), hands / 2, palm[2] + 0.01], { m: 'wood' });
      else if (hands) crossBench(k, { z: palm[2] + 0.02, y: hands, len: 1.2 });
    },
  };
}

// ---------- dips ----------

/** Dips with the trunk leaning forward. assisted: kneeling on the counterweight pad of a machine. */
function chestDip({ assisted = false } = {}) {
  const h = assisted ? 1.2 : 1.1, w = 0.28, probe = new Rig();
  const pose = (y, z, lean, o) => mix({ pelvis: { p: hipFor(h + y, z, lean), r: [lean, 0, 0] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [-lean * 0.4, 0, 0], arms: { grip: [w, h, 0], thumb: [0, 0, 1] } }, o);
  const legs = (lean) => (assisted ? { legs: { el: lean + 4, az: 0, rot: 2, knee: 94, ankle: 45 } } : { legL: { el: lean - 14, az: 0, rot: 13, knee: 88, ankle: 40 }, legR: { el: lean - 12, az: 0, rot: 13, knee: 70, ankle: 40 } });
  const [la, lb] = assisted ? [12, 26] : [20, 36];
  let pad;
  return {
    view: { yaw: assisted ? 70 : 50, pitch: 8, pad: 0.1, alt: assisted ? 140 : 100, at: assisted ? [0, 1.05, 0.2] : [0, 0.98, -0.1], zoom: 1.07 },
    poses: {
      a: pose(0.63, 0.05, la, { ...legs(la), arms: { pole: [0.35, 0, -1], shrug: -6 } }),
      b: pose(0.31, 0.17, lb, { ...legs(lb), arms: { pole: [0.9, 0.3, -0.9], shrug: 2, protract: -6 } }),
    },
    drive(p) { if (assisted) { const q = probe.solve(p).b.shinL.p; pad.set(q.y, q.z); } },
    seq: downUp(assisted ? 'Vorgebeugt absenken' : 'Vorbeugen und tief absenken', assisted ? 'Kissen hilft, hochdrücken' : 'Aus der Brust hochdrücken', { d: 1.8, u: 1.2 }),
    gear(k) {
      if (!assisted) return k.dipBars({ h, w: 2 * w });
      const st = k.stack({ at: [0, 0, 0.82], yaw: 90, h: 2 });
      for (const s of [-1, 1]) {
        k.beam([s * w, 0.03, -0.35], [s * w, 0.03, 0.95]); k.beam([s * w, 0.03, 0.62], [s * w, h + 0.02, 0.5]); // foot and upright
        k.rod([s * w, h, 0.5], [s * w, h, -0.2], 0.018); k.box(0.22, 0.03, 0.16, [s * (w + 0.13), 0.3, 0.5], { m: 'dark' });
      }
      k.beam([-w, 0.03, 0.82], [w, 0.03, 0.82]); k.beam([-w, 1.1, 0.51], [w, 1.1, 0.51], 0.05);
      // knee pad on a parallel linkage, its counterweight rises while the figure sinks
      const g = k.groupAt(); k.pad(0.42, 0.07, 0.44, [0, -0.035, 0], { parent: g }); k.box(0.3, 0.03, 0.34, [0, -0.085, 0], { parent: g });
      const arms = [0, 0.12].map((d) => [d, k.beam([0, 0, 0], [0, 1, 0], 0.04, 'dark')]); let first;
      pad = { set(y, z) {
        const t = y - 0.058; first ??= t; g.position.set(0, t, z - 0.17);
        for (const [d, b] of arms) b.userData.setEnds([0, t - 0.1 - d * 0.5, z - 0.02], [0, 0.72 - d, 0.66]);
        st.lift(first - t);
      } };
    },
  };
}

export const MOVES = { benchPress, chestPressMachine, cablePress, svendPress, pushUp, chestDip };

/** Exercise id -> [family, options] */
export const ANIM = {
  'bankdruecken-lh': ['benchPress'],
  'schraegbankdruecken-lh': ['benchPress', { back: 30 }],
  'negativbankdruecken-lh': ['benchPress', { back: -18 }],
  'bankdruecken-pause-lh': ['benchPress', { pause: 2, grip: 0.45 }],
  'larsen-press': ['benchPress', { larsen: true }],
  'floor-press-lh': ['benchPress', { floor: true }],
  'bankdruecken-kh': ['benchPress', { gear: 'db' }],
  'schraegbankdruecken-kh': ['benchPress', { gear: 'db', back: 30 }],
  'negativbankdruecken-kh': ['benchPress', { gear: 'db', back: -18 }],
  'squeeze-press-kh': ['benchPress', { gear: 'db', squeeze: true }],
  'bankdruecken-einarmig-kh': ['benchPress', { gear: 'db', single: true }],
  'floor-press-kh': ['benchPress', { gear: 'db', floor: true }],
  'bankdruecken-smith': ['benchPress', { gear: 'smith' }],
  'schraegbankdruecken-smith': ['benchPress', { gear: 'smith', back: 30 }],
  'brustpresse-maschine': ['chestPressMachine'],
  'brustpresse-isolateral': ['chestPressMachine', { plates: true }],
  'schraegbrustpresse-maschine': ['chestPressMachine', { kind: 'incline' }],
  'negativbrustpresse-maschine': ['chestPressMachine', { kind: 'decline', plates: true }],
  'brustpresse-kabel': ['cablePress'],
  'svend-press': ['svendPress'],
  'liegestuetz': ['pushUp'],
  'liegestuetz-knie': ['pushUp', { knees: true }],
  'liegestuetz-erhoeht': ['pushUp', { hands: 0.45 }],
  'liegestuetz-fuesse-erhoeht': ['pushUp', { feet: 0.4, drop: 0.185, ahead: 0, neck: -26 }],
  'liegestuetz-defizit': ['pushUp', { hands: 0.12, drop: 0.075, w: 0.33, block: true }],
  'dips-brust': ['chestDip'],
  'dips-brust-unterstuetzt': ['chestDip', { assisted: true }],
};
