// Shoulder raises, rear delts, upright rows and shrugs.

import { Vector3 } from '../../../vendor/three.module.min.js';
import { Rig, DIM } from '../rig.js';
import { stand, sit, hinge, onBench, mix, upDown, alternate, lerp, sin, cos } from './lib.js';

// ---------- helpers for the whole section ----------

const probe = new Rig(); // scratch rig, used to find out where a pose puts the shoulders
/** Left shoulder joint of a pose. */
const shoulderOf = (p) => probe.solve({ ...p, armL: { ...(p.armL || p.arms), grip: null, palm: null }, armR: {} }).b.uarmL.p.clone();

/** Arm swinging around the shoulder: the direction shoulder to hand turns from `s` to `e` on the shortest arc (t = 0..1), the reach stays,
 *  so the elbow keeps its bend. thumb and pole are blended from their first to their second value. Everything in chest space. */
function sweep({ s, e, reach = 0.625, thumb, pole, shrug = [0, 0], protract = [0, 0] }, t, o = {}) {
  const a = new Vector3(...s).normalize(), b = new Vector3(...e).normalize();
  const d = a.clone().applyAxisAngle(a.clone().cross(b).normalize(), a.angleTo(b) * t);
  const two = ([p, q]) => p.map((v, i) => lerp(v, q[i], t));
  return {
    space: 'chest', grip: DIM.shoulder.map((v, i) => v + d.getComponent(i) * reach), thumb: two(thumb), pole: two(pole),
    shrug: lerp(...shrug, t), protract: lerp(...protract, t), auto: false, ...o,
  };
}

/** Two cable columns left and right that face each other. Returns { L, R } as cable origins. */
function columns(k, { x = 1.3, z = 0, pulley = 1.4, h = 2.2, reach = 0.2 } = {}) {
  const t = {};
  for (const [n, s] of [['L', 1], ['R', -1]]) t[n] = k.tower({ at: [s * x, 0, z], yaw: -90 * s, pulley, h, reach });
  k.beam([-x, h, z], [x, h, z], 0.06);
  return t;
}
/** One cable and D-handle per hand, coming from the column on the opposite side. */
const crossed = (k, t) => { k.cable(t.R, k.handle('L', t.R)); k.cable(t.L, k.handle('R', t.L)); };

// ---------- lateral raises ----------

/** Lateral raise with both arms. gear: 'db' | 'band' (standing on the band), seated: on the end of a flat bench. */
function lateralRaise({ gear = 'db', seated = false } = {}) {
  const w = gear === 'band' ? 0.15 : 0.12;
  const body = seated ? sit({ lean: 2, foot: [0.13, 0, 0.36] }) : stand(w, { pelvis: { r: [6, 0, 0] } });
  return {
    view: { yaw: 22 },
    poses: { a: mix(body, { arms: { el: 9, az: 72, elbow: 14, pro: 20 } }), b: mix(body, { arms: { el: 88, az: 72, rot: 2, elbow: 14, pro: 4, auto: false, shrug: 3 } }) },
    seq: upDown('Seitlich bis Schulterhöhe heben', gear === 'band' ? 'Gegen den Bandzug ablassen' : 'Kontrolliert ablassen'),
    gear(k) {
      if (seated) k.bench({ z: -0.1, back: 0, backLen: 0.4 });
      if (gear === 'db') return k.dumbbells();
      const y = 0.012, z = 0.05, side = { L: [w + 0.055, y, z], R: [-w - 0.055, y, z] };
      k.rod(side.L, side.R, 0.009, 'band');
      for (const s of 'LR') k.band(side[s], k.handle(s, side[s]));
    },
  };
}

/** One-armed lateral raise at a low pulley, the left arm works, the right hand holds on to the column. behind: the cable runs behind the back. */
function cableLateral({ behind = false } = {}) {
  const X = -0.74, z = behind ? -0.24 : 0.1; // the column stands on the right side of the figure
  const arc = behind
    ? { s: [-0.2, -0.9, -0.38], e: [1, 0.02, 0.06], thumb: [[-0.5, 0, 0.9], [0.05, 0, 1]], pole: [[0.8, 0, -0.6], [0, -0.5, -1]] }
    : { s: [-0.32, -0.9, 0.34], e: [1, 0.02, 0.3], thumb: [[-0.8, -0.1, 0.5], [-0.15, 0, 1]], pole: [[1, 0, -0.5], [0, -0.5, -1]] };
  const body = stand(0.13, { pelvis: { p: [-0.01, 0.93, -0.01], r: [4, 0, 1] }, armR: { grip: [-X - 0.005, 1.2, z + 0.17], thumb: [0, 1, 0], pole: [0.3, -1, -0.5] } });
  return {
    view: behind ? { yaw: 152, pitch: 9, pad: 0.17, alt: 60 } : { yaw: 26, pitch: 9, pad: 0.17, alt: 100 },
    poses: { a: mix(body, { t: 0 }), b: mix(body, { t: 1 }) },
    drive(p) { p.armL = sweep({ ...arc, shrug: [0, 3] }, p.t); },
    seq: upDown(behind ? 'Hinter dem Rücken seitlich heben' : 'Seitlich bis Schulterhöhe heben', behind ? 'Langsam hinter den Körper zurück' : 'Langsam vor den Körper zurück', { u: 1.3, d: 1.9 }),
    gear(k) { const t = k.tower({ at: [X, 0, z], yaw: 90, pulley: 0.2, h: 2.1 }); k.cable(t, k.handle('L', t)); },
  };
}

/** Lateral raise machine: two levers turn about the shoulder joints, the pads lie on the outside of the elbows. */
function lateralMachine() {
  const y = 0.5, back = 86, body = onBench({ y, back, u: 0.108, n: 0.122 }, { legs: { foot: [0.17, 0, 0.42], yaw: 10 }, neck: [2, 0, 0] });
  const S = shoulderOf(mix(body, { arms: { el: 0 } })), bz = -0.27; // bz = plane of the lever arms behind the backrest
  const lv = {}; let st;
  return {
    view: { yaw: 32, pitch: 11, pad: 0.2, alt: 118 },
    poses: { a: mix(body, { k: 14 }), b: mix(body, { k: 90 }) },
    drive(p) {
      p.arms = { el: p.k, az: 90, rot: -4, elbow: 86, pro: 0, auto: false };
      lv.L.set(p.k); lv.R.set(-p.k); st.lift(0.3 * (p.k - 14) / 76);
    },
    seq: upDown('Ellbogen seitlich hochdrücken', 'Langsam ablassen', { u: 1.2, d: 1.9 }),
    gear(k) {
      const q = (u, n) => [0, y + sin(back) * u + cos(back) * n, -cos(back) * u + sin(back) * n];
      k.pad(0.4, 0.08, 0.42, [0, y - 0.04, 0.2]); k.pad(0.3, 0.07, 0.62, q(0.37, -0.035), { rot: [back, 0, 0] });
      k.beam([0, 0.03, 0.2], [0, y - 0.08, 0.2], 0.07); k.beam([0, 0.03, -0.7], [0, 0.03, 0.42], 0.07); k.box(0.5, 0.05, 0.07, [0, 0.026, 0.4]);
      k.beam([0, 0.03, -0.2], [0, S.y + 0.03, -0.2], 0.07);
      k.beam([-0.27, S.y, bz + 0.05], [0.27, S.y, bz + 0.05], 0.06);
      st = k.stack({ at: [0, 0, -0.62], h: 1.45 });
      for (const [n, s] of [['L', 1], ['R', -1]]) {
        const l = lv[n] = k.lever([S.x * s, S.y, S.z], [0, 0, 1]), g = l.group, o = s * 0.085, z = bz - S.z;
        k.disc([0, 0, z], 0.05, 0.075, [0, 0, 1], 'accent', g);
        k.beams([[0, 0, z], [o, -0.24, z], [o, -0.27, 0.36]], 0.04, 'dark', g);
        k.pad(0.15, 0.045, 0.24, [s * 0.064, -0.27, 0.06], { rot: [0, 0, s * 90], parent: g });
        k.rod([0, -0.36, 0.352], [0, -0.23, 0.352], 0.015, 'rubber', g); k.rod([o, -0.285, 0.352], [0, -0.355, 0.352], 0.01, 'steel', g);
      }
    },
  };
}

/** Leaning lateral raise: feet at the foot of an upright, the straight body hangs sideways from the right arm. */
function leaningRaise() {
  const lean = 18, x = -0.27, X = -0.53; // centre between the feet, position of the upright
  const body = {
    pelvis: { p: [x + sin(lean) * 0.9, 0.872, 0], r: [3, 0, -lean] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, -8, 0],
    legL: { foot: [x + 0.09, 0, 0], yaw: 8 }, legR: { foot: [-x + 0.06, 0, 0], yaw: 8 },
    armR: { grip: [-X, 1.2, 0], thumb: [0, 1, 0], pole: [0.3, -1, -0.4] },
  };
  return {
    view: { yaw: 16, pitch: 8, pad: 0.16 },
    poses: { a: mix(body, { armL: { el: 20, az: 76, elbow: 12, pro: 20 } }), b: mix(body, { armL: { el: 104, az: 76, rot: 2, elbow: 12, pro: 4, auto: false, shrug: 5 } }) },
    seq: upDown('Arm bis Schulterhöhe heben', 'Langsam ablassen', { u: 1.2, d: 1.9 }),
    gear(k) {
      for (const z of [0, -0.85]) k.beam([X, 0, z], [X, 2.1, z], 0.06);
      k.beam([X, 0.03, -1.05], [X, 0.03, 0.3], 0.06); k.beam([X, 2.1, -0.88], [X, 2.1, 0.03], 0.06);
      k.dumbbells({ sides: 'L' });
    },
  };
}

/** Lateral raise lying with the right side on an inclined bench, the lower hand holds on to the edge of the pad. */
function inclineSideRaise() {
  const back = 45, y = 0.45;
  const at = (u, n, z) => [-cos(back) * u + sin(back) * n, y + sin(back) * u + cos(back) * n, z]; // u along the backrest that rises towards the right, n away from the pad
  const hold = at(0.3, -0.035, 0.17), roll = 38; // the shoulders are wider than the hips, so the trunk lies flatter than the pad
  const body = {
    pelvis: { p: at(0.12, 0.17, 0), r: [0, 0, roll] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 14, 0],
    legL: { foot: [0.67, 0, -0.1], yaw: 0 }, legR: { foot: [-0.6, 0, 0.14], yaw: 0 },
    armR: { grip: [-hold[0], hold[1], hold[2]], thumb: [1, 1, 0], pole: [0.2, -0.4, 1], protract: 22 },
  };
  const arc = { s: [-sin(roll), -cos(roll), 0.75], e: [1, -0.05, 0.22], thumb: [[0.2, 0.3, 1], [0, 0.1, 1]], pole: [[0.8, -0.2, -0.8], [0, -0.3, -1]] };
  return {
    view: { yaw: 14, pitch: 11, pad: 0.16, alt: 100 },
    poses: { a: mix(body, { t: 0 }), b: mix(body, { t: 1 }) },
    drive(p) { p.armL = sweep(arc, p.t); },
    seq: upDown('Arm seitlich nach oben heben', 'Langsam vor den Körper senken', { u: 1.3, d: 1.9 }),
    gear(k) { k.bench({ y, back, seat: -40, seatLen: 0.22, w: 0.32 }).rotation.y = Math.PI / 2; k.dumbbells({ sides: 'L' }); },
  };
}

/** Y raise at two low pulleys with crossed cables, facing the machine. */
function yRaise() {
  const body = stand(0.14, { pelvis: { r: [5, 0, 0] } });
  const arc = { s: [-0.1, -0.88, 0.45], e: [0.5, 0.82, 0.3], thumb: [[-0.8, 0.1, 0.55], [-0.6, 0.55, -0.55]], pole: [[1, -0.2, -0.4], [0.9, -0.3, -0.7]], shrug: [0, 14], protract: [6, -4] };
  return {
    view: { yaw: 148, pitch: 9, pad: 0.18, alt: 78 },
    poses: { a: mix(body, { t: 0 }), b: mix(body, { t: 1, chest: [-6, 0, 0] }) },
    drive(p) { p.arms = sweep(arc, p.t); },
    seq: upDown('Arme als Y nach oben führen', 'Langsam vor den Körper senken', { u: 1.4, d: 1.9, holdLabel: 'Schulterblätter tief halten' }),
    gear(k) {
      const t = {};
      for (const [n, s] of [['L', 1], ['R', -1]]) t[n] = k.tower({ at: [s * 0.42, 0, 1.25], yaw: 180, pulley: 0.2, h: 2.1 });
      crossed(k, t);
    },
  };
}

// ---------- front raises ----------

/** Front raise. gear: 'db' (alternating) | 'bar' | 'plate' | 'cable' (low pulley behind, cable between the legs). */
function frontRaise({ gear = 'db' } = {}) {
  const w = gear === 'cable' ? 0.21 : 0.13, body = stand(w, { pelvis: { r: [2, 0, 0] } }), S = shoulderOf(body);
  const [x, low, top, reach] = { db: [0.2, 11, 91, 0.635], bar: [0.23, 17, 91, 0.635], plate: [0.195, 24, 92, 0.625], cable: [0.17, 17, 91, 0.63] }[gear];
  const arm = (a) => {
    const t = (a - low) / (top - low), plate = gear === 'plate';
    return {
      grip: [x, S.y - cos(a) * reach, S.z + sin(a) * reach], auto: false, shrug: 3 * t, protract: 4 * t,
      thumb: plate ? [0, lerp(0.7, 1, t), lerp(0.7, -0.06, t)] : [-1, 0, gear === 'db' ? lerp(0.25, 0, t) : 0], pole: plate ? [0.6, -1, -0.4] : [1, -0.5, -0.5],
    };
  };
  const up = 'Gestreckt bis Schulterhöhe heben', down = 'Langsam ablassen';
  return {
    view: { yaw: gear === 'cable' ? 62 : 48, pitch: 8, pad: gear === 'bar' ? 0.24 : 0.16, alt: gear === 'cable' ? 15 : 90 },
    poses: gear === 'db' ? { a: mix(body, { l: low, r: low }), b: mix(body, { l: top, r: low }), c: mix(body, { l: low, r: top }) } : { a: mix(body, { l: low, r: low }), b: mix(body, { l: top, r: top }) },
    drive(p) { p.armL = arm(p.l); p.armR = arm(p.r); },
    seq: gear === 'db' ? alternate('Bis Schulterhöhe', down, { u: 1.1, d: 1.6 }) : upDown(up, down, { u: 1.2, d: 1.9 }),
    gear(k) {
      if (gear === 'db') k.dumbbells();
      else if (gear === 'bar') k.barbell({ plates: [0.13], len: 1.6, inner: 1.0 });
      else if (gear === 'plate') k.plate((rig) => rig.gripMid(), { r: 0.2, axis: (rig) => new Vector3(1, 0, 0).cross(rig.thumb('L')) });
      else {
        const t = k.tower({ at: [0, 0, -0.56], pulley: 0.1, h: 2.1 });
        k.cable(t, k.attachment('bar', { w: 0.46, towards: () => t.point.clone().sub(new Vector3(0, 1.0, 0.45)) }));
      }
    },
  };
}

// ---------- rear delts ----------

/** Reverse pec deck: chest on the pad, two overhead levers turn about vertical axes above the shoulders. */
function reverseButterfly() {
  const y = 0.5, body = sit({ y, z: -0.02, lean: 3, foot: [0.2, 0, 0.16], yaw: 22 }, { spine: [0, 0, 0], neck: [-2, 0, 0] });
  const S = shoulderOf(body), top = 1.68, r = 0.6, h = S.y - top, lv = {}; let st;
  return {
    view: { yaw: 138, pitch: 13, pad: 0.3, at: [0, 0.92, 0.12], alt: 40 },
    poses: { a: mix(body, { k: -8, arms: { protract: 10, pole: [1, -0.25, -0.2] } }), b: mix(body, { k: 92, arms: { protract: -14, pole: [0.2, -0.25, -1] } }) },
    drive(p) {
      lv.L.set(p.k); lv.R.set(-p.k); st.lift(0.32 * (p.k + 8) / 100);
      p.arms = { ...p.arms, grip: lv.L.world([0, h, r]).toArray(), thumb: [0, 1, 0], auto: false };
    },
    seq: upDown('Arme weit nach hinten öffnen', 'Langsam nach vorn zurück', { u: 1.3, d: 1.9, holdLabel: 'Hintere Schulter anspannen' }),
    gear(k) {
      k.pad(0.4, 0.08, 0.38, [0, y - 0.04, -0.02]); k.beam([0, 0.03, -0.02], [0, y - 0.08, -0.02], 0.07);
      k.beam([0, 0.03, -0.25], [0, 0.03, 0.9], 0.07); k.box(0.5, 0.05, 0.07, [0, 0.026, -0.25]);
      k.pad(0.26, 0.07, 0.42, [0, S.y - 0.13, 0.19], { rot: [93, 0, 0] }); k.beam([0, S.y - 0.13, 0.22], [0, S.y - 0.13, 0.78], 0.055);
      st = k.stack({ at: [0, 0, 0.86], yaw: 180, h: 1.78 });
      k.beam([0, top + 0.06, 0.86], [0, top + 0.06, S.z], 0.07); k.beam([-S.x - 0.04, top + 0.06, S.z], [S.x + 0.04, top + 0.06, S.z], 0.07);
      for (const [n, s] of [['L', 1], ['R', -1]]) {
        const l = lv[n] = k.lever([s * S.x, top, S.z], [0, 1, 0]), g = l.group;
        k.disc([0, 0, 0], 0.05, 0.06, [0, 1, 0], 'accent', g);
        k.beams([[0, -0.03, 0], [0, -0.03, r + 0.08], [0, h - 0.09, r + 0.08]], 0.042, 'dark', g);
        for (const v of [-0.08, 0.08]) k.rod([0, h + v, r + 0.08], [0, h + v, r], 0.011, 'steel', g);
        k.rod([0, h - 0.085, r], [0, h + 0.085, r], 0.0155, 'rubber', g);
      }
    },
  };
}

/** Reverse fly. gear: 'db' (bent over) | 'bench' (chest on an inclined bench) | 'cable' (standing between two columns, cables crossed). */
function reverseFly({ gear = 'db' } = {}) {
  const lean = { db: 74, bench: 55, cable: 3 }[gear], cable = gear === 'cable', y = 0.45, back = 35, u = 0.3, n = 0.12;
  const body = gear === 'db' ? hinge(lean, { y: 0.83, back: 0.27, w: 0.13 })
    : cable ? stand(0.13, { pelvis: { r: [lean, 0, 0] } })
      : {
        pelvis: { p: [0, y + sin(back) * u + cos(back) * n, cos(back) * u - sin(back) * n], r: [lean, 0, 0] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [-10, 0, 0],
        legs: { foot: [0.16, 0, -0.5], yaw: 4, tip: 40 },
      };
  // start: hands under the shoulders, or crossed in front of the chest at the cables
  const s = cable ? [-0.4, -0.02, 1] : [-0.1, -cos(lean), sin(lean)];
  const arc = { s, e: cable ? [1, -0.04, -0.02] : [1, 0.02, 0.1], reach: 0.62, thumb: [[0, 1, 0], [0, 1, 0.1]], pole: [[1, -0.1, -0.1], [0.1, cable ? -0.25 : -0.1, -1]], protract: [10, -12] };
  return {
    view: { db: { yaw: 48, pitch: 21, pad: 0.17, alt: 160 }, bench: { yaw: 132, pitch: 16, pad: 0.17, alt: 50 }, cable: { yaw: 166, pitch: 10, pad: 0.36, at: [0.06, 0.98, 0.2], alt: 20 } }[gear],
    poses: { a: mix(body, { t: 0 }), b: mix(body, { t: 1 }) },
    drive(p) { p.arms = sweep(arc, p.t); },
    seq: upDown(cable ? 'Arme weit zur Seite öffnen' : 'Seitlich bis Schulterhöhe heben', cable ? 'Langsam vor der Brust kreuzen' : 'Langsam ablassen', { u: 1.3, d: 1.9, holdLabel: 'Hintere Schulter anspannen' }),
    gear(k) {
      if (cable) return crossed(k, columns(k, { x: 1.16, z: 0.6, pulley: 1.85, reach: 0.14 }));
      if (gear === 'bench') k.bench({ y, back, seat: -35, seatLen: 0.2 }).rotation.y = Math.PI;
      k.dumbbells();
    },
  };
}

/** Rope for wide pulls: two ends of fixed length from one hook, each bends at the hand and leaves it on the thumb side. */
function longRope(k, towards, half = 0.34) {
  const parts = ['L', 'R'].map((s) => ({ s, a: k.rod([0, 0, 0], [0, 1, 0], 0.012, 'rubber'), b: k.rod([0, 0, 0], [0, 1, 0], 0.013, 'rubber'), e: k.disc([0, 0, 0], 0.024, 0.035, [0, 1, 0], 'dark') }));
  const inlet = (rig, s) => rig.grip(s).addScaledVector(rig.thumb(s), -0.05);
  const hook = (rig) => {
    const L = inlet(rig, 'L'), R = inlet(rig, 'R'), m = L.clone().add(R).multiplyScalar(0.5), d = L.distanceTo(R) / 2;
    return m.addScaledVector(towards.point.clone().sub(m).normalize(), Math.sqrt(Math.max(0.0025, half * half - d * d)));
  };
  k.onAfter((rig) => {
    const h = hook(rig);
    for (const { s, a, b, e } of parts) {
      const i = inlet(rig, s), o = rig.grip(s).addScaledVector(rig.thumb(s), 0.075);
      a.userData.setEnds(h, i); b.userData.setEnds(i, o); e.position.copy(o); e.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), rig.thumb(s));
    }
  });
  return hook;
}

/** Face pull: rope from above head height to the forehead, the forearms turn up and back at the end. */
function facePull() {
  const body = stand(0.12, { pelvis: { p: [0, 0.915, -0.05], r: [-3, 0, 0] }, legs: null, legL: { foot: [0.12, 0, 0.17], yaw: 8 }, legR: { foot: [0.12, 0, -0.2], yaw: 14, tip: 12 } });
  return {
    view: { yaw: 122, pitch: 9, pad: 0.2, alt: 30 },
    poses: {
      a: mix(body, { arms: { grip: [0.07, 1.5, 0.53], thumb: [-0.1, 0.8, -0.6], pole: [1, -0.4, 0], protract: 10 } }),
      b: mix(body, { chest: [-6, 0, 0], arms: { grip: [0.27, 1.64, 0.03], thumb: [-0.15, 0.15, -1], pole: [1, -0.25, -0.35], protract: -14 } }),
    },
    seq: upDown('Seil zur Stirn ziehen', 'Langsam nach vorn strecken', { u: 1.3, d: 1.8, hold: 0.5, holdLabel: 'Unterarme nach hinten drehen' }),
    gear(k) { const t = k.tower({ at: [0, 0, 1.55], yaw: 180, pulley: 1.85, h: 2.1 }); k.cable(t, longRope(k, t)); },
  };
}

// ---------- upright rows ----------

/** Upright row, elbows lead. gear: 'ez' | 'cable' (low pulley in front) | 'db'. */
function uprightRow({ gear = 'ez' } = {}) {
  const body = stand(0.13, { pelvis: { r: [3, 0, 0] } });
  const x = { ez: 0.2, cable: 0.21, db: 0.2 }[gear], thumb = gear === 'ez' ? [-1, 0, 0.35] : [-1, 0, gear === 'db' ? 0.15 : 0];
  return {
    view: { yaw: gear === 'cable' ? 48 : 34, pitch: 8, pad: gear === 'db' ? 0.16 : 0.2, alt: 95 },
    poses: {
      a: mix(body, { arms: { grip: [x, gear === 'cable' ? 0.815 : 0.805, gear === 'cable' ? 0.18 : 0.15], thumb, pole: [1, 0, -0.5] } }),
      b: mix(body, { arms: { grip: [x + 0.03, 1.21, 0.185], thumb, pole: [1, 0.75, 0.15], shrug: 6, auto: false } }),
    },
    seq: upDown('Ellbogen nach oben führen', 'Kontrolliert ablassen', { u: 1.2, d: 1.8, holdLabel: 'Ellbogen auf Schulterhöhe' }),
    gear(k) {
      if (gear === 'db') k.dumbbells();
      else if (gear === 'ez') k.barbell({ kind: 'ez', plates: [0.13] });
      else { const t = k.tower({ at: [0, 0, 1.0], yaw: 180, pulley: 0.2, h: 2.1 }); k.cable(t, k.attachment('bar', { w: 0.56, towards: () => t.point.clone().sub(new Vector3(0, 1, 0.18)) })); }
    },
  };
}

/** Elbows up, turn the forearms upwards, press overhead, and the same way back. */
function cubanPress() {
  const body = stand(0.13, { pelvis: { r: [2, 0, 0] } }), arm = (o) => mix(body, { arms: { az: 78, pro: 0, auto: false, ...o } });
  return {
    view: { yaw: 28, pitch: 8, pad: 0.17, alt: 100 },
    poses: {
      a: arm({ el: 9, rot: -62, elbow: 10, shrug: 0 }), row: arm({ el: 86, rot: -84, elbow: 88, shrug: 4 }),
      turn: arm({ el: 88, rot: 84, elbow: 88, shrug: 3 }), top: arm({ el: 166, rot: 84, elbow: 12, shrug: 14 }),
    },
    seq: [['row', 1.1, 'Ellbogen seitlich hochziehen'], ['turn', 1.0, 'Unterarme nach oben drehen'], ['top', 0.9, 'Über Kopf drücken'], ['top', 0.25, 'Über Kopf drücken'], ['turn', 1.0, 'Auf Schulterhöhe absenken'], ['row', 1.0, 'Unterarme langsam zurückdrehen'], ['a', 1.1, 'Kontrolliert ablassen'], ['a', 0.3, 'Kontrolliert ablassen']],
    gear(k) { k.dumbbells({ r: 0.05, w: 0.055 }); },
  };
}

// ---------- shrugs ----------

/** Shrug with straight arms. gear: 'bar' | 'db' | 'smith' | 'cable' (low pulley in front). */
function shrug({ gear = 'bar' } = {}) {
  const db = gear === 'db', body = stand(0.13, { pelvis: { r: [db ? 2 : 5, 0, 0] }, neck: [2, 0, 0] });
  const x = { bar: 0.29, db: 0.27, smith: 0.29, cable: 0.2 }[gear], z = db ? 0.015 : gear === 'cable' ? 0.17 : 0.14;
  return {
    view: { yaw: gear === 'cable' ? 128 : 150, pitch: 8, pad: db ? 0.16 : 0.26, alt: 30 },
    poses: { a: mix(body, { arms: { shrug: -7 } }), b: mix(body, { arms: { shrug: 20 }, neck: [-2, 0, 0] }) },
    drive(p) { // straight arms hang from wherever the shoulders are
      const S = shoulderOf(p), dx = x - S.x, dz = z - S.z;
      p.arms = { ...p.arms, auto: false, grip: [x, S.y - Math.sqrt(0.645 ** 2 - dx * dx - dz * dz), z], thumb: db ? [0, 0, 1] : [-1, 0, 0], pole: [0.4, 0, -1] };
    },
    seq: upDown('Schultern zu den Ohren ziehen', 'Langsam in die Dehnung', { u: 1, d: 1.6, hold: 0.8, holdLabel: 'Oben kurz halten' }),
    gear(k) {
      if (db) k.dumbbells({ r: 0.075, w: 0.09 });
      else if (gear === 'smith') {
        const g = k.smith({ z, plates: [] }); // own plates on the outside of the uprights, the built-in ones would cut through them
        for (const s of [-1, 1]) { k.disc([s * 0.755, 0, 0], 0.2, 0.036, [1, 0, 0], 'rubber', g); k.disc([s * 0.755, 0, 0], 0.075, 0.042, [1, 0, 0], 'accent', g); }
      }
      else if (gear === 'bar') k.barbell();
      else { const t = k.tower({ at: [0, 0, 1.0], yaw: 180, pulley: 0.2, h: 2.1 }); k.cable(t, k.attachment('bar', { w: 0.52, towards: () => t.point.clone().sub(new Vector3(0, 0.8, 0.17)) })); }
    },
  };
}

export const MOVES = { lateralRaise, cableLateral, lateralMachine, leaningRaise, inclineSideRaise, yRaise, frontRaise, reverseButterfly, reverseFly, facePull, uprightRow, cubanPress, shrug };

/** Exercise id -> [family, options] */
export const ANIM = {
  'seitheben-kh': ['lateralRaise'],
  'seitheben-kh-sitzend': ['lateralRaise', { seated: true }],
  'seitheben-kabel': ['cableLateral'],
  'seitheben-kabel-hinter-ruecken': ['cableLateral', { behind: true }],
  'seitheben-maschine': ['lateralMachine'],
  'seitheben-angelehnt': ['leaningRaise'],
  'seitheben-schraegbank': ['inclineSideRaise'],
  'seitheben-band': ['lateralRaise', { gear: 'band' }],
  'y-raise-kabel': ['yRaise'],
  'frontheben-kh': ['frontRaise'],
  'frontheben-lh': ['frontRaise', { gear: 'bar' }],
  'frontheben-scheibe': ['frontRaise', { gear: 'plate' }],
  'frontheben-kabel': ['frontRaise', { gear: 'cable' }],
  'reverse-butterfly': ['reverseButterfly'],
  'reverse-fly-kh': ['reverseFly'],
  'reverse-fly-schraegbank': ['reverseFly', { gear: 'bench' }],
  'reverse-fly-kabel': ['reverseFly', { gear: 'cable' }],
  'face-pull': ['facePull'],
  'aufrechtes-rudern-sz': ['uprightRow'],
  'aufrechtes-rudern-kabel': ['uprightRow', { gear: 'cable' }],
  'aufrechtes-rudern-kh': ['uprightRow', { gear: 'db' }],
  'cuban-press': ['cubanPress'],
  'shrugs-lh': ['shrug'],
  'shrugs-kh': ['shrug', { gear: 'db' }],
  'shrugs-smith': ['shrug', { gear: 'smith' }],
  'shrugs-kabel': ['shrug', { gear: 'cable' }],
};
