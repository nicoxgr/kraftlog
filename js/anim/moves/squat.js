// Squats, leg presses, leg extensions, lunges.

import { stand, sit, onBench, mix, downUp, upDown } from './lib.js';

/** Barbell squat, high bar. depth: hip height at the bottom. */
function backSquat({ w = 0.17, yaw = 20, depth = 0.46, gear = 'bar' } = {}) {
  const legs = { foot: [w, 0, 0], yaw };
  const arms = { space: 'chest', grip: [0.42, 0.24, -0.125], thumb: [-1, 0, 0], pole: [0.3, -1, -0.25] };
  return {
    view: { yaw: 52, pitch: 8 },
    poses: {
      a: stand(w, { legs, arms }),
      b: { pelvis: { p: [0, depth, -0.24], r: [34, 0, 0] }, spine: [2, 0, 0], chest: [-6, 0, 0], neck: [-14, 0, 0], legs, arms },
    },
    seq: downUp('Hüfte und Knie beugen', 'Kraftvoll aufstehen', { d: 1.8, u: 1.3 }),
    gear(k) { if (gear === 'smith') k.smith({ z: -0.13 }); else k.barbell(); k.rack({ z: -0.62, hooks: 1.38 }); },
  };
}

/** 45 degree leg press: the feet follow a sliding footplate. */
function legPress({ w = 0.17, high = 0, yaw = 12, single = false } = {}) {
  const back = 38, y = 0.36; // backrest angle and seat height
  const body = onBench({ y, z: 0, back, u: 0.05 }, { neck: [14, 0, 0], arms: { palm: [0.3, 0.42, 0.12], thumb: [0, 0, 1], fingers: [0, -1, 0], pole: [0.6, 0, -1] } });
  const ang = 45, plate = 90 - ang; // the sled moves up and away at 45 degrees
  let sled;
  const P0 = [0, 0.62, 0.42];
  const drive = (p) => {
    sled.set(p.sled);
    const f = sled.world([w, 0.06 + high, 0.0]);
    const leg = { foot: f.toArray(), pitch: -(90 - plate) + 0, yaw, pole: [0.35, 1, -0.2] };
    p.legL = leg; p.legR = { ...leg };
    if (single) p.legR = { foot: [0.2, 0, 0.62], yaw: 12 };
  };
  return {
    view: { yaw: 68, pitch: 10, pad: 0.24, alt: 140 },
    poses: { a: mix(body, { sled: 0.38 }), b: mix(body, { sled: 0.0, pelvis: { r: [back - 90 - 2, 0, 0] } }) },
    drive, seq: downUp('Schlitten kontrolliert absenken', 'Über die ganze Sohle drücken', { d: 1.8, u: 1.2 }),
    gear(k) {
      sled = k.slide(P0, [0, 1, 1]);
      const g = k.groupAt([0, 0, 0], [-(90 - plate), 0, 0], sled.group); // local XZ plane is the footplate
      k.box(0.62, 0.03, 0.5, [0, -0.016, 0.05], { parent: g, m: 'dark' });
      for (const s of [-1, 1]) { k.rod([s * 0.31, -0.03, 0.05], [s * 0.62, -0.03, 0.05], 0.02, 'steel', g); k.disc([s * 0.5, -0.03, 0.05], 0.2, 0.05, [1, 0, 0], 'rubber', g); k.disc([s * 0.5, -0.03, 0.05], 0.08, 0.056, [1, 0, 0], 'accent', g); }
      for (const s of [-1, 1]) { k.beam([s * 0.34, 0.12, -0.12], [s * 0.34, 1.32, 1.08], 0.05); k.beam([s * 0.34, 0, 1.0], [s * 0.34, 1.24, 1.0], 0.05); }
      k.beam([-0.34, 0.03, 1], [0.34, 0.03, 1]); k.beam([-0.34, 1.28, 1.04], [0.34, 1.28, 1.04]);
      k.bench({ y, back, seat: 8, w: 0.36, seatLen: 0.3, backLen: 0.8 });
      for (const s of [-1, 1]) k.rod([s * 0.3, 0.42, 0.04], [s * 0.3, 0.42, 0.2], 0.016, 'dark');
    },
  };
}

/** Leg extension: a lever turning about the knee joint. */
function legExtension({ single = false } = {}) {
  const y = 0.62, knee = [0, 0.728, 0.435];
  const body = sit({ y, lean: -14 }, { spine: [4, 0, 0], neck: [6, 0, 0], arms: { palm: [0.29, 0.62, 0.02], thumb: [0, 0, 1], fingers: [0, -1, 0], pole: [0.6, 0, -1] } });
  let lever;
  return {
    view: { yaw: 66, pitch: 8, pad: 0.16 },
    poses: { a: mix(body, { k: 96 }), b: mix(body, { k: 4 }) },
    drive(p) {
      const leg = { el: 90 + 14 - 14, az: 0, rot: 0, ankle: -8 };
      leg.el = 90 - 14; // thigh horizontal although the pelvis leans back
      p.legL = { ...leg, knee: p.k }; p.legR = { ...leg, knee: single ? 96 : p.k };
      lever.set(p.k);
    },
    seq: upDown('Beine strecken', 'Langsam ablassen', { hold: 0.5, holdLabel: 'Oben kurz anspannen' }),
    gear(k) {
      k.pad(0.44, 0.09, 0.42, [0, y - 0.05, 0.12]); k.pad(0.44, 0.09, 0.62, [0, y + 0.33, -0.21], { rot: [76, 0, 0] });
      for (const s of [-1, 1]) { k.beam([s * 0.27, 0.03, -0.35], [s * 0.27, 0.03, 0.55]); k.beam([s * 0.27, 0.03, 0.4], [s * 0.27, 0.72, 0.435]); k.beam([s * 0.27, 0.03, -0.3], [s * 0.27, 0.6, -0.2]); k.beam([s * 0.27, 0.56, -0.2], [s * 0.27, 0.56, 0.42]); }
      k.stack({ at: [0, 0, -0.62], yaw: 0, h: 1.4 });
      lever = k.lever(knee);
      k.beam([0.23, 0, 0], [0.23, -0.02, 0.34], 0.035, 'frame', lever.group); // straight leg: lever points forward (+Z)
      k.roller([0, 0.085, 0.34], 0.5, 0.048, lever.group);
      k.beam([0.23, -0.02, 0.34], [0.23, 0.085, 0.34], 0.03, 'frame', lever.group);
    },
  };
}

export const MOVES = { backSquat, legPress, legExtension };

/** Exercise id -> [family, options] */
export const ANIM = {
  'kniebeuge-lh': ['backSquat'],
  'beinpresse': ['legPress'],
  'beinstrecker': ['legExtension'],
};
