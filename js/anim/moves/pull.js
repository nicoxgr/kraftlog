// Vertical pulls, hangs and pullovers.

import { Vector3 } from '../../../vendor/three.module.min.js';
import { Rig } from '../rig.js';
import { sit, hinge, onBench, mix, upDown, sin, cos, timeline, track, tracks } from './lib.js';

// ---------- helpers ----------

const probe = new Rig(); // scratch rig to find out where a pose puts a joint
const elbowBend = (rig) => rig.dir('uarmTL', [0, 1, 0]).angleTo(rig.dir('farmL', [0, 1, 0])) * 180 / Math.PI;

/** Searches a value (hip height, bar height) between lo and hi so that the left elbow is bent by `flex` degrees. set(v) writes it into the pose, growing v must stretch the arm. */
function stretch(pose, set, lo, hi, flex = 7) {
  for (let i = 0; i < 18; i++) {
    const v = (lo + hi) / 2; set(v);
    if (elbowBend(probe.solve(pose)) > flex) lo = v; else hi = v;
  }
  return pose;
}
/** Hangs the figure below its hands: only the hip height is changed. */
const hangBelow = (pose, h, flex) => stretch(pose, (v) => { pose.pelvis.p[1] = h - v; }, 0.85, 1.35, flex);

/** Long arms swung to `th` degrees in front of the body (0 = hanging, 90 = horizontal, 180 = overhead), measured in the room.
 *  x = distance of the hands from the middle, r = shoulder to grip, i.e. how far the elbows are bent. */
function longArms(body, { th, x, r = 0.625, ...arm }) {
  const p = mix(body, { arms: { el: th } }), a = th * Math.PI / 180;
  for (let i = 0; i < 4; i++) {
    const S = probe.solve(p).b.uarmL.p, l = Math.sqrt(r * r - (x - S.x) ** 2);
    p.arms = { ...arm, grip: [x, S.y - Math.cos(a) * l, S.z + Math.sin(a) * l] };
  }
  return p;
}
/** Leg field for a leg given in forward kinematics, so that it can blend with feet standing on something. */
function legAt(body, fk) {
  const rig = probe.solve(mix(body, { legs: null, legL: fk })), z = rig.dir('footL', [0, 0, 1]);
  return { foot: rig.sole('L', 0).toArray(), yaw: 4, pitch: Math.atan2(-z.y, z.z) * 180 / Math.PI, pole: [0.12, 0.1, 1] };
}

/** Seat with thigh rollers, facing the machine. */
function latSeat(k, y = 0.47) {
  k.pad(0.36, 0.08, 0.36, [0, y - 0.04, 0.02]); k.beam([0, 0, 0], [0, y - 0.08, 0]); k.beam([0, 0.04, -0.2], [0, 0.04, 1]);
  k.box(0.46, 0.05, 0.07, [0, 0.026, -0.2]);
  k.beam([0, 0.05, 0.5], [0, 0.69, 0.5], 0.05); k.beam([0, 0.67, 0.5], [0, 0.67, 0.27], 0.04);
  k.rod([-0.3, 0.67, 0.27], [0.3, 0.67, 0.27], 0.012); for (const s of [-1, 1]) k.roller([s * 0.16, 0.67, 0.27], 0.22, 0.055);
}
/** Lat station: seat and a tower with a boom over the head. Returns the tower for the cable. */
function latStation(k, { pulley = 2.0, z = 0.2 } = {}) {
  latSeat(k);
  return k.tower({ at: [0, 0, 1.02], yaw: 180, pulley, h: 2.1, reach: 1.02 - z });
}

// ---------- pulldowns ----------

/** Lat pulldown on a cable tower. kind: 'lat' | 'v' | 'bar' | 'row', grip: half grip width, under: supinated, single: left arm with a D-handle. */
function latPulldown({ kind = 'lat', grip = 0.42, under = false, neutral = kind === 'v' || kind === 'row', lean = -8, single = false, yaw = 128, alt = 40 } = {}) {
  const body = sit({ y: 0.47, foot: [0.17, 0, 0.36], lean });
  const thumb = neutral ? [0, 0.1, -1] : under ? [1, 0, 0] : [-1, 0, 0];
  const pole = [grip > 0.3 ? 0.9 : 0.35, -1, neutral || under ? 0.35 : -0.1];
  let a = mix(body, { spine: [0, 0, 0], chest: [0, 0, 0], neck: [-6, 0, 0], arms: { thumb, pole, grip: [grip, 1.6, 0.2], shrug: 10, protract: 4 } });
  let b = mix(body, { pelvis: { r: [lean - 9, 0, 0] }, spine: [-3, 0, 0], chest: [-9, 0, 0], neck: [8, 0, 0], arms: { thumb, pole, grip: [grip, neutral ? 1.02 : 1.045, neutral ? 0.045 : 0.035], shrug: -8, protract: -8 } });
  if (single) {
    const armR = { palm: [0.17, 0.74, 0.27], thumb: [-1, 0, 0.2], fingers: [0, -0.35, 1], pole: [0.8, -1, -0.5] };
    a = mix(a, { arms: null, spine: [0, -5, 0], chest: [0, -5, 4], armR, armL: { thumb: [-1, 0, -0.5], pole: [0.8, -1, 0.1], grip: [0.17, 1.6, 0.2], shrug: 12, protract: 4 } });
    b = mix(b, { arms: null, spine: [-2, 5, 0], chest: [-6, 6, -4], armR, armL: { thumb: [0.2, 0.1, -1], pole: [0.3, -1, -0.5], grip: [0.23, 1.05, 0.05], shrug: -10, protract: -8 } });
  }
  const arm = single ? a.armL : a.arms;
  stretch(a, (v) => { arm.grip[1] = v; }, 1.3, 1.85);
  return {
    view: { yaw, pitch: 8, pad: 0.12, alt, at: [0, 1.02, 0.12] },
    poses: { a, b },
    seq: upDown(single ? 'Ellbogen zur Hüfte ziehen' : 'Ellbogen nach unten ziehen', 'Langsam in die Dehnung', { hold: 0.4, holdLabel: 'Brust raus, kurz halten' }),
    gear(k) {
      const t = latStation(k);
      k.cable(t, single ? k.handle('L', t) : k.attachment(kind, { w: kind === 'lat' ? Math.max(0.5, grip + 0.1) : grip }));
    },
  };
}

// Per kind: pivot of the left arm, grip centre relative to it, thumb direction, tilt of the axle (spreads the hands on the way down), lever angle at the top and bottom.
const LAT_ARMS = {
  stack: { pivot: [0.3, 1.43, 0.87], hand: [0.12, 0, -0.84], thumb: [-1, 0.28, -0.12], tilt: 0, k: [18.5, -26] },
  plates: { pivot: [0.24, 1.45, 0.89], hand: [0.02, 0, -0.84], thumb: [-0.45, 0.12, -1], tilt: 10, k: [18.5, -28] },
};

/** Lat machine: swinging arms with the pivot in front of the user, thighs fixed under rollers.
 *  plates: two independent arms loaded with discs behind the pivot, otherwise one yoke that lifts a weight stack. */
function latMachine({ plates = false, yaw = 128 } = {}) {
  const m = LAT_ARMS[plates ? 'plates' : 'stack'], { pivot, hand: h, k: [top, low] } = m;
  const body = sit({ y: 0.47, foot: [0.17, 0, 0.36], lean: -8 });
  const pole = [plates ? 0.45 : 0.9, -1, plates ? 0.3 : -0.1];
  let L, R, stack;
  return {
    view: plates ? { yaw, pitch: 9, pad: 0.2, alt: 28, at: [0, 0.95, 0.34] } : { yaw, pitch: 9, pad: 0.14, alt: 40, at: [0, 0.95, 0.2] },
    poses: {
      a: mix(body, { spine: [0, 0, 0], chest: [0, 0, 0], neck: [-6, 0, 0], arms: { pole, shrug: 10, protract: 4 }, k: top }),
      b: mix(body, { pelvis: { r: [-17, 0, 0] }, spine: [-3, 0, 0], chest: [-9, 0, 0], neck: [8, 0, 0], arms: { pole, shrug: -8, protract: -8 }, k: low }),
    },
    drive(p) {
      L.set(p.k); R.set(p.k); stack?.lift((top - p.k) * 0.011);
      p.arms = { ...p.arms, grip: L.world(h).toArray(), thumb: L.dir(m.thumb).toArray() };
    },
    seq: upDown(plates ? 'Beide Seiten gleichmäßig ziehen' : 'Griffe zur Brust ziehen', 'Langsam in die Dehnung', { hold: 0.4, holdLabel: 'Brust raus, Schultern tief' }),
    gear(k) {
      latSeat(k);
      const [px, py, pz] = pivot, t = new Vector3(...m.thumb).normalize();
      const arm = (s) => {
        const l = k.lever([s * px, py, pz], [Math.cos(m.tilt * Math.PI / 180), s * Math.sin(m.tilt * Math.PI / 180), 0]);
        const g = (d) => [s * (h[0] + t.x * d), h[1] + t.y * d, h[2] + t.z * d]; // point on the handle, d towards the thumb
        k.rod(g(-0.1), g(0.1), 0.0165, 'rubber', l.group);
        if (plates) {
          // the handle continues the arm, the discs hang on the far side of the pivot
          k.beams([[0, 0, 0.3], [0, 0, 0], [s * 0.05, 0.03, -0.4], g(-0.1)], 0.05, 'dark', l.group);
          k.rod([0, 0, 0.3], [s * 0.26, 0, 0.3], 0.024, 'steel', l.group);
          for (const [x, r] of [[0.09, 0.2], [0.135, 0.2]]) { k.disc([s * x, 0, 0.3], r, 0.038, [1, 0, 0], 'rubber', l.group); k.disc([s * x, 0, 0.3], r * 0.4, 0.042, [1, 0, 0], 'accent', l.group); }
          k.disc([0, 0, 0], 0.05, 0.075, [1, 0, 0], 'frame', l.group);
        } else k.beams([[0, 0, 0], [0, 0.02, -0.5], g(0.1)], 0.045, 'dark', l.group);
        return l;
      };
      L = arm(1); R = arm(-1);
      if (plates) {
        for (const s of [-1, 1]) { k.beam([s * 0.13, 0.04, 1.42], [s * 0.13, py + 0.03, pz], 0.06); k.rod([s * 0.1, py, pz], [s * (px + 0.05), py, pz], 0.024); k.beam([s * 0.13, 0.04, 0.6], [s * 0.13, 0.75, 1.17], 0.05); }
        k.box(0.62, 0.05, 0.07, [0, 0.026, 1.42]); k.beam([0, 0.04, 0.9], [0, 0.04, 1.42]); k.beam([-0.13, 0.75, 1.17], [0.13, 0.75, 1.17], 0.05);
      } else {
        stack = k.stack({ at: [0, 0, 1.12], yaw: 180, h: 1.62 });
        k.rod([-px - 0.04, py, pz], [px + 0.04, py, pz], 0.026); k.disc([0, py, pz], 0.11, 0.035, [1, 0, 0], 'dark');
        for (const s of [-1, 1]) k.beam([s * 0.17, py, 1.12], [s * 0.17, py, pz - 0.03], 0.05);
      }
    },
  };
}

// ---------- pull-ups and hangs ----------

/** Pull-up station with the posts in front of the figure, so the view from behind stays clear. neutral: two handles that point to the user. */
function pullupStation(k, { h = 2.32, w = 1.24, z = 0.62, neutral = 0 } = {}) {
  const zb = neutral ? 0.15 : 0;
  k.rod([-w / 2, h, zb], [w / 2, h, zb], 0.016);
  if (neutral) for (const s of [-1, 1]) { k.rod([s * neutral, h, zb], [s * neutral, h, -0.09], 0.016); k.disc([s * neutral, h, -0.09], 0.021, 0.012, [0, 0, 1], 'dark'); }
  for (const s of [-1, 1]) {
    k.beam([s * w / 2, 0, z], [s * w / 2, h + 0.03, z], 0.06); k.beam([s * w / 2, h, z], [s * w / 2, h, zb - 0.025], 0.05);
    k.beam([s * w / 2, h - 0.28, z], [s * w / 2, h - 0.02, z - 0.28], 0.04); k.beam([s * w / 2, 0.03, z - 0.75], [s * w / 2, 0.03, z + 0.35], 0.06);
  }
  k.beam([-w / 2, h, z], [w / 2, h, z], 0.06); k.beam([-w / 2, 0.03, z + 0.3], [w / 2, 0.03, z + 0.3], 0.05);
}

const GRIPS = {
  over: { thumb: [-1, 0, 0], pole: [0.8, -1, -0.15] },
  under: { thumb: [1, 0, 0], pole: [0.25, -1, 0.5] },
  neutral: { thumb: [0, 0, -1], pole: [0.35, -1, 0.3] },
};
const LONG_LEGS = { el: 9, az: -20, rot: 4, knee: 5, ankle: 42, toe: 8 }; // hanging legs slightly in front, feet pointed

/** Hang with long arms. The hips sit a little behind the bar. */
const hanging = (h, half, grip, o = {}, flex) => hangBelow(mix({
  pelvis: { p: [0, 1.1, -0.02], r: [-1, 0, 0] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [-4, 0, 0],
  legs: LONG_LEGS, arms: { ...GRIPS[grip], grip: [half, h, 0], shrug: 12, protract: 0 },
}, o), h, flex);
/** Top of a pull-up: chin over the bar, chest up, elbows beside the ribs. */
const topOf = (h, half, grip, o = {}) => mix({
  pelvis: { p: [0, h - 0.57, 0.035], r: [-17, 0, 0] }, spine: [-3, 0, 0], chest: [-8, 0, 0], neck: [6, 0, 0],
  legs: { ...LONG_LEGS, el: 0 }, arms: { ...GRIPS[grip], grip: [half, h, 0], shrug: -8, protract: -8 },
}, o);

/** Pull-up. grip: 'over' | 'under' | 'neutral', half: half grip width, assist: 'machine' (knee pad) | 'band'. */
function pullUp({ grip = 'over', half = 0.36, assist, yaw = 138, alt = 35 } = {}) {
  const h = 2.32;
  const legs = assist === 'machine' ? { el: 4, az: 0, rot: 0, knee: 86, ankle: 40 } : null;
  const a = hanging(h, half, grip, legs && { legs });
  const b = topOf(h, half, grip, legs && { legs: { ...legs, el: -8, knee: 82 } });
  if (assist === 'band') for (const p of [a, b]) {
    p.legL = { el: p === a ? 14 : 6, az: -24, rot: 2, knee: 4, ankle: -4 }; p.legR = { el: p === a ? 6 : -2, az: -45, rot: 4, knee: 26, ankle: 30 };
    delete p.legs;
  }
  let pad, stack, links;
  return {
    view: { yaw, pitch: 6, pad: 0.16, alt },
    poses: { a, b },
    seq: upDown(grip === 'under' ? 'Brust zur Stange ziehen' : 'Ellbogen nach unten ziehen', 'Langsam ganz aushängen', { u: 1.2, d: 2, hold: 0.4, rest: 0.35, holdLabel: 'Kinn über die Stange' }),
    drive: assist !== 'machine' ? undefined : (p) => {
      const q = probe.solve(p).b.shinL.p;
      pad.set(q.y - 0.06); pad.group.position.z = q.z;
      links.forEach((l, i) => l.userData.setEnds([l.userData.x, 0.78 + i % 2 * 0.12, 0.86], [l.userData.x, q.y - 0.2 + i % 2 * 0.12, q.z + 0.16]));
      stack.lift(1.2 - q.y);
    },
    gear(k) {
      if (assist !== 'machine') { pullupStation(k, { h, neutral: grip === 'neutral' ? half : 0 }); }
      if (assist === 'band') bandLoop(k, h);
      if (assist === 'machine') {
        pullupStation(k, { h, z: 0.86, w: 1.0 });
        stack = k.stack({ at: [0, 0, 1.05], yaw: 180, h: 2.0 });
        pad = k.slide([0, 0, 0], [0, 1, 0]);
        k.pad(0.46, 0.07, 0.42, [0, -0.035, -0.1], { parent: pad.group }); k.box(0.3, 0.16, 0.05, [0, -0.13, 0.13], { parent: pad.group });
        links = [-0.13, -0.13, 0.13, 0.13].map((x) => { const l = k.beam([x, 0.8, 0.86], [x, 0.8, 0.2], 0.035, 'dark'); l.userData.x = x; return l; });
        for (const s of [-1, 1]) { k.beam([s * 0.13, 0.03, 0.86], [s * 0.13, 1.0, 0.86], 0.05); k.box(0.2, 0.03, 0.2, [s * 0.4, 0.34, 0.66], { m: 'dark' }); }
      }
    },
  };
}
/** Resistance band tied around the bar, the left foot stands in the loop. */
function bandLoop(k, h) {
  k.roller([0, h, 0], 0.05, 0.026, null, 'band');
  for (const s of [-1, 1]) k.band([s * 0.018, h - 0.015, 0.018], (rig) => rig.sole('L', 0.045).add(new Vector3(s * 0.045, 0.012, 0)), { r: 0.013 });
  const under = k.box(0.1, 0.012, 0.035, [0, 0, 0], { m: 'band' });
  k.onAfter((rig) => { under.position.copy(rig.sole('L', 0.045)); under.quaternion.copy(rig.b.footL.q); });
}

/** Plyo box in front of the bar, its near edge at z = 0.17. */
const stepBox = (k, h) => k.plyo({ w: 0.5, h, d: 0.4, at: [0, 0, 0.37] });
/** Standing on that box with both hands on the bar. */
const onBox = (h, box, half, o = {}) => mix({
  pelvis: { p: [0, box + 0.915, 0.12], r: [2, 0, 0] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [-8, 0, 0],
  legs: { foot: [0.09, box, 0.27], yaw: 4, pitch: 0, pole: [0.12, 0.1, 1] }, arms: { ...GRIPS.over, grip: [half, h, 0], shrug: 2, protract: 0 },
}, o);
const KNEES_UP = { el: 62, az: 0, rot: 2, knee: 104, ankle: 4 }; // on the way from and to the box
/** Replaces the hanging legs of a pose by feet targets, so they can step on and off the box. */
const withFeet = (p, fk = LONG_LEGS) => mix(p, { legs: null }, { legs: legAt(p, fk) });

/** Negative pull-up: jump up from a box, lower as slowly as possible, step back onto the box. */
function negativePullUp({ half = 0.35 } = {}) {
  const h = 2.32, box = 0.42, hang = hanging(h, half, 'over');
  const back = { el: 2, az: 0, rot: 2, knee: 68, ankle: 38 }; // knees bent, so the feet pass behind the box
  return {
    view: { yaw: 128, pitch: 6, pad: 0.16, alt: 40 },
    poses: { a: onBox(h, box, half), b: withFeet(topOf(h, half, 'over'), { ...back, el: -10 }), c: withFeet(hang, back), d: withFeet(hang, KNEES_UP) },
    seq: [['b', 0.8, 'Von der Box hochspringen'], ['b', 0.5, 'Kinn über die Stange'], ['c', 4.2, 'So langsam wie möglich ablassen'], ['c', 0.4, 'Arme ganz strecken'], ['d', 0.6, 'Zurück auf die Box'], ['a', 0.8, 'Zurück auf die Box'], ['a', 0.3, 'Zurück auf die Box']],
    thumb: 2.9,
    gear(k) { pullupStation(k, { h }); stepBox(k, box); },
  };
}

/** Muscle-up: pull until the bar is at the lower chest, lean over it, then press up from the dip. The same way back.
 *  The keys give the shoulder relative to the bar (y, z), the lean of the trunk and the legs (el, knee). */
function muscleUp({ half = 0.34 } = {}) {
  const h = 2.2;
  const tl = timeline([[0.3, 'Schultern anspannen'], [1.15, 'Explosiv und weit nach oben ziehen'], [1.65, 'Brust schnell über die Stange bringen'], [2.4, 'Arme durchstrecken'], [2.75, 'Oben stabil bleiben'], [3.55, 'Brust zur Stange absenken'], [4.1, 'Kontrolliert unter die Stange zurück'], [5.3, 'Langsam ganz aushängen']]);
  return {
    view: { yaw: 118, pitch: 6, pad: 0.16, alt: 40 }, thumb: 2.6,
    poses: tl.poses, seq: tl.seq,
    drive(p) {
      const t = tl.now(p);
      const [y, z, lean, el, knee, shrug] = tracks(t, [
        [0, -0.62, 0, -1, 9, 5, 12], [0.3, -0.6, -0.02, -3, 12, 5, 4], [0.75, -0.3, -0.19, -20, 16, 8, 0], [1.12, -0.02, -0.28, -14, 24, 12, 0], [1.35, 0.12, -0.2, 18, 40, 14, 0], [1.6, 0.2, -0.04, 42, 48, 12, 2],
        [2.35, 0.6, -0.02, 12, 14, 4, -6], [2.75, 0.6, -0.02, 12, 14, 4, -6], [3.5, 0.2, -0.04, 42, 46, 12, 2], [3.8, 0.12, -0.2, 18, 38, 14, 0], [4.05, -0.02, -0.28, -12, 24, 12, 0], [4.55, -0.32, -0.17, -14, 14, 8, 0], [5.2, -0.62, 0, -1, 9, 5, 12], [5.3, -0.62, 0, -1, 9, 5, 12]]);
      const over = track(t, [0.9, 0], [1.6, 1], [3.5, 1], [4.2, 0]), up = track(t, [1.6, 0], [2.3, 1], [2.8, 1], [3.5, 0]), a = 180 - 45 * track(t, [0.3, 0], [1.1, 1], [4.05, 1], [5.1, 0]) - 65 * over - 15 * up;
      Object.assign(p, { pelvis: { p: [0, h + y - cos(lean) * 0.483 - sin(lean) * 0.012, z - sin(lean) * 0.483 + cos(lean) * 0.012], r: [lean, 0, 0] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [-lean * 0.4 - 2, 0, 0],
        legs: { ...LONG_LEGS, el, knee },
        arms: { grip: [half, h, 0], thumb: [-1, 0, 0], fingers: [0, -cos(a), sin(a)], pole: tracks(over, [[0, 0.7, -1, -0.2], [0.5, 0.8, -0.3, -0.8], [1, 0.5, 0.5, -1]]).map((v, i) => v + up * ([0.35, 0, -1][i] - v)), shrug } });
    },
    gear(k) { pullupStation(k, { h }); },
  };
}

/** Passive hang from the bar with a step box to get in and out. */
function deadHang({ half = 0.27 } = {}) {
  const h = 2.32, box = 0.3;
  const hang = hanging(h, half, 'over', { arms: { shrug: 20 }, neck: [2, 0, 0] });
  const breath = hanging(h, half, 'over', { arms: { shrug: 21.5 }, chest: [-3, 0, 0], spine: [-1, 0, 0], neck: [4, 0, 0] });
  const legs = { ...LONG_LEGS, el: 5 };
  return {
    view: { yaw: 138, pitch: 6, pad: 0.16, alt: 40 },
    poses: { a: onBox(h, box, half), b: withFeet(hang, legs), c: withFeet(breath, legs), d: withFeet(hang, KNEES_UP) },
    seq: [['d', 0.7, 'Von der Box ins Hängen'], ['b', 0.9, 'Von der Box ins Hängen'], ['c', 2.2, 'Schultern locker, lang werden'], ['b', 2.2, 'Ruhig weiteratmen'], ['c', 2.2, 'Schultern locker, lang werden'], ['b', 2.2, 'Ruhig weiteratmen'], ['d', 0.7, 'Zurück auf die Box'], ['a', 0.8, 'Zurück auf die Box'], ['a', 0.3, 'Zurück auf die Box']],
    gear(k) { pullupStation(k, { h }); stepBox(k, box); },
  };
}

/** Scapular pull-up: the arms stay long, only the shoulder blades pull down. */
function scapPullUp({ half = 0.3 } = {}) {
  const h = 2.32;
  return {
    view: { yaw: 150, pitch: 6, pad: 0.16, alt: 90 },
    poses: {
      a: hanging(h, half, 'over', { arms: { shrug: 18 } }),
      b: hanging(h, half, 'over', { pelvis: { p: [0, 1.1, 0.02], r: [-9, 0, 0] }, spine: [-3, 0, 0], chest: [-8, 0, 0], neck: [4, 0, 0], legs: { el: 3 }, arms: { shrug: -16, protract: -8 } }),
    },
    seq: upDown('Schulterblätter nach unten ziehen', 'Schultern hochkommen lassen', { u: 1, d: 1.4, hold: 0.8, rest: 0.4, holdLabel: 'Arme bleiben gestreckt' }),
    gear(k) { pullupStation(k, { h }); },
  };
}

// ---------- pullovers ----------

/** Straight-arm pulldown on a high pulley. rope: "lat prayer" with a deep hinge and a rope that is pulled apart at the hips. */
function straightArm({ rope = false } = {}) {
  const Zp = 0.86;
  const pose = rope ? {
    a: longArms(hinge(58, { y: 0.86, back: 0.3, w: 0.13 }, { spine: [4, 0, 0], neck: [-8, 0, 0] }), { th: 138, x: 0.09, r: 0.625, thumb: [0, 0.95, -0.35], pole: [1, -0.5, -0.2], shrug: 8, protract: 6 }),
    b: longArms(hinge(16, { y: 0.915, back: 0.09, w: 0.13 }, { spine: [0, 0, 0], chest: [-4, 0, 0], neck: [0, 0, 0] }), { th: 4, x: 0.235, r: 0.615, thumb: [-0.1, 0.55, 0.85], pole: [0.8, 0, -1], shrug: -8, protract: -8 }),
  } : {
    a: longArms(hinge(30, { y: 0.89, back: 0.17, w: 0.12 }, { neck: [-8, 0, 0] }), { th: 122, x: 0.2, r: 0.62, thumb: [-1, 0, 0], pole: [1, -0.7, 0], shrug: 6, protract: 4 }),
    b: longArms(hinge(12, { y: 0.92, back: 0.07, w: 0.12 }, { chest: [-3, 0, 0], neck: [0, 0, 0] }), { th: 16, x: 0.2, r: 0.615, thumb: [-1, 0, 0], pole: [1, 0, -0.8], shrug: -8, protract: -6 }),
  };
  return {
    view: { yaw: 104, pitch: 7, pad: 0.16, alt: 40, at: [0, 1.0, 0.2] },
    poses: pose,
    seq: upDown(rope ? 'Seil zu den Hüften ziehen' : 'Stange im Bogen zum Oberschenkel', 'Langsam in die Dehnung', { u: 1.3, d: 1.9, hold: 0.45, holdLabel: rope ? 'Seilenden auseinanderziehen' : 'Arme fast gestreckt halten' }),
    gear(k) {
      const t = k.tower({ at: [0, 0, Zp + 0.24], yaw: 180, pulley: 2.05, reach: 0.24 });
      k.cable(t, rope ? longRope(k, t.point) : k.attachment('bar', { w: 0.56, towards: towardsPulley(k, t.point) }));
    },
  };
}
/** Direction from the hands to a pulley, for attachments that swing along. */
function towardsPulley(k, point) {
  const d = new Vector3(0, 1, 0);
  k.onAfter((rig) => { d.copy(point).sub(rig.gripMid()).normalize(); });
  return () => d.clone();
}
/** Triceps rope with long ends (0.3 m to the hands). Returns the hook point for the cable. */
function longRope(k, point, len = 0.3) {
  const hook = (rig) => { const m = rig.gripMid(), half = rig.grip('L').distanceTo(rig.grip('R')) / 2; return m.addScaledVector(point.clone().sub(m).normalize(), Math.sqrt(Math.max(0.01, len * len - half * half))); };
  const ropes = ['L', 'R'].map((s) => [s, k.rod([0, 0, 0], [0, 1, 0], 0.013, 'rubber'), k.disc([0, 0, 0], 0.026, 0.035, [0, 1, 0], 'dark')]);
  const ring = k.disc([0, 0, 0], 0.022, 0.03, [1, 0, 0], 'steel');
  k.onAfter((rig) => {
    const h = hook(rig); ring.position.copy(h);
    for (const [s, r, e] of ropes) {
      const g = rig.grip(s), q = g.clone().addScaledVector(rig.thumb(s), -0.065); // the knob sits below the little finger
      r.userData.setEnds(h, g); e.position.copy(q); e.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), rig.thumb(s));
    }
  });
  return hook;
}

/** Pullover machine: arms with elbow pads and a cross bar turn about the shoulder joints. */
function pulloverMachine() {
  const y = 0.5, back = 80;
  const body = onBench({ y, back, u: 0.11, n: 0.12 }, { spine: [0, 0, 0], legs: { foot: [0.17, 0.1, 0.5], yaw: 8 } });
  const S = probe.solve(mix(body, { arms: { el: 80, auto: false } })).b.uarmL.p.clone();
  const hand = [0.15, -0.395, 0.335]; // grip relative to the axle, upper arm hanging
  let L;
  return {
    view: { yaw: 76, pitch: 8, pad: 0.2, alt: 135 },
    poses: {
      a: mix(body, { chest: [-4, 0, 0], neck: [6, 0, 0], arms: { shrug: 4, protract: 0 }, k: 158 }),
      b: mix(body, { chest: [4, 0, 0], neck: [6, 0, 0], arms: { shrug: -6, protract: 0 }, k: 8 }),
    },
    drive(p) {
      L.set(-p.k);
      p.arms = { ...p.arms, grip: L.world(hand).toArray(), thumb: [-1, 0, 0], pole: L.dir([0.12, -1, -0.35]).toArray() };
    },
    seq: upDown('Ellbogen nach unten drücken', 'Weit über den Kopf dehnen', { u: 1.4, d: 2, hold: 0.45, holdLabel: 'Bauch fest, kurz halten' }),
    gear(k) {
      const c = Math.cos(back * Math.PI / 180), s0 = Math.sin(back * Math.PI / 180);
      const p = (u, n) => [0, y + s0 * u + c * n, -c * u + s0 * n];
      k.pad(0.4, 0.08, 0.42, [0, y - 0.04, 0.2]); k.pad(0.3, 0.08, 0.66, p(0.36, -0.04), { rot: [back, 0, 0] });
      const w = 0.41, [, sy, sz] = S.toArray();
      L = k.lever([0, sy, sz]);
      for (const s of [-1, 1]) {
        k.beams([[s * w, 0.16, -0.05], [s * w, 0, 0], [s * w, hand[1], hand[2]]], 0.045, 'dark', L.group); // side arm with a counterweight
        k.disc([s * w, 0.2, -0.06], 0.075, 0.06, [1, 0, 0], 'rubber', L.group); k.disc([s * w, 0, 0], 0.06, 0.07, [1, 0, 0], 'frame', L.group);
        k.beam([s * w, -0.27, -0.075], [s * 0.26, -0.27, -0.075], 0.035, 'dark', L.group); k.beam([s * w, -0.05, 0], [s * w, -0.27, -0.075], 0.035, 'dark', L.group);
        k.pad(0.15, 0.04, 0.17, [s * 0.25, -0.265, -0.07], { rot: [90, 0, 0], parent: L.group });
        k.beam([s * 0.48, 0.03, sz], [s * 0.48, sy + 0.05, sz], 0.06); k.beam([s * 0.48, 0.03, -0.75], [s * 0.48, 0.03, 0.62], 0.06); k.rod([s * 0.5, sy, sz], [s * w, sy, sz], 0.022);
        k.beam([s * 0.48, sy, sz], [s * 0.2, sy, -0.72], 0.045);
      }
      k.rod([-w, hand[1], hand[2]], [w, hand[1], hand[2]], 0.0165, 'steel', L.group);
      k.beam([-0.48, 0.08, 0.6], [0.48, 0.08, 0.6], 0.05); k.beam([0, 0.03, -0.72], [0, 0.03, 0.6], 0.06); k.beam([0, 0.03, 0.2], [0, y - 0.08, 0.2], 0.07); k.beam(p(0.36, -0.09), [0, 0.6, -0.68], 0.05);
      const st = k.stack({ at: [0, 0, -0.76], h: 1.55 });
      k.onAfter((rig, pose) => st.lift((158 - pose.k) * 0.0028));
    },
  };
}

/** Dumbbell pullover lying along a bench, both palms under the upper plate of one dumbbell. */
function dbPullover() {
  const y = 0.45;
  const body = onBench({ y, back: 0, u: 0.02, arch: 6 }, { legs: { foot: [0.25, 0, 0.42], yaw: 16 } });
  // the dumbbell hangs almost vertically all the time: palms up, thumbs around the handle. tilt = lower end towards the head
  const pose = (th, r, tilt, o) => {
    const c = Math.cos(tilt * Math.PI / 180), s = Math.sin(tilt * Math.PI / 180), turn = ([a, b, d]) => [a, b * c - d * s, b * s + d * c];
    const p = longArms(body, { th, x: 0.055, r, thumb: turn([-0.72, 0, 0.7]), fingers: turn([-0.7, 0, -0.72]), pole: [1, 0, 0.5], ...o });
    p.arms.palm = p.arms.grip; delete p.arms.grip;
    return mix(p, { hands: 'open' });
  };
  return {
    view: { yaw: 68, pitch: 12, pad: 0.16, alt: 25 },
    poses: { a: pose(184, 0.6, 0, { shrug: 0, protract: 0 }), b: pose(262, 0.61, 25, { shrug: 8, protract: 0 }) },
    seq: upDown('Im Bogen hinter den Kopf senken', 'Im Bogen über die Brust ziehen', { u: 1.9, d: 1.3, hold: 0.4, rest: 0.4, holdLabel: 'Dehnung spüren, Rippen tief' }),
    gear(k) {
      k.bench({ y });
      k.sharedDumbbell({ r: 0.08, w: 0.08, handle: 0.14, axis: (rig) => rig.dir('handL', [-1, 0, 0]).add(rig.dir('handR', [1, 0, 0])), offset: (rig) => rig.at('handL', [-0.02, -0.075, 0]).add(rig.at('handR', [0.02, -0.075, 0])).multiplyScalar(0.5).sub(rig.gripMid()).addScaledVector(rig.dir('handL', [-1, 0, 0]).add(rig.dir('handR', [1, 0, 0])).normalize(), -0.07) });
    },
  };
}

export const MOVES = { latPulldown, latMachine, pullUp, muscleUp, negativePullUp, deadHang, scapPullUp, straightArm, pulloverMachine, dbPullover };

/** Exercise id -> [family, options] */
export const ANIM = {
  'latzug-breit': ['latPulldown'],
  'latzug-maschine': ['latMachine'],
  'latzug-eng': ['latPulldown', { kind: 'v', grip: 0.07, lean: -10 }],
  'latzug-untergriff': ['latPulldown', { kind: 'bar', grip: 0.2, under: true, yaw: 48, alt: 130 }],
  'latzug-neutral': ['latPulldown', { kind: 'row', grip: 0.25 }],
  'latzug-einarmig': ['latPulldown', { single: true, yaw: 120 }],
  'latzug-isolateral': ['latMachine', { plates: true }],
  'klimmzug': ['pullUp'],
  'chin-up': ['pullUp', { grip: 'under', half: 0.19, yaw: 125, alt: 35 }],
  'klimmzug-neutral': ['pullUp', { grip: 'neutral', half: 0.25 }],
  'klimmzug-unterstuetzt': ['pullUp', { assist: 'machine', yaw: 122 }],
  'klimmzug-band': ['pullUp', { assist: 'band', half: 0.33, yaw: 118 }],
  'klimmzug-negativ': ['negativePullUp'],
  'ueberzuege-kabel': ['straightArm'],
  'ueberzuege-kabel-seil': ['straightArm', { rope: true }],
  'ueberzuege-maschine': ['pulloverMachine'],
  'ueberzuege-kh': ['dbPullover'],
  'muscle-up': ['muscleUp'],
  'dead-hang': ['deadHang'],
  'scapula-klimmzug': ['scapPullUp'],
};
