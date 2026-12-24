// Pressing movements for the chest.

import { onBench, mix, downUp, sin, cos } from './lib.js';

/** Bench press variants. gear: 'bar' | 'db' | 'smith' | 'machine', back: bench angle (0 flat, 30 incline, -18 decline), grip: half grip width, reverse: supinated grip. */
function benchPress({ gear = 'bar', back = 0, grip = gear === 'db' ? 0.34 : 0.41, reverse = false, neutral = false } = {}) {
  const y = 0.45, body = onBench({ y, back, arch: 9 });
  if (back < 0) { body.legs = { foot: [0.14, 0.42, 0.62], yaw: 4 }; body.pelvis.p[1] += 0.01; }
  // touch point on the chest and lock-out above the shoulder, in bench coordinates (u along the backrest, n away from it)
  const at = (x, u, n) => [x, y + sin(back) * u + cos(back) * n, -cos(back) * u + sin(back) * n];
  const db = gear === 'db';
  const thumb = reverse ? [1, 0, 0] : neutral ? [0, 0.2, -1] : [-1, 0, db ? -0.35 : 0];
  const pole = [1, -cos(back) * 0.75, -sin(back) * 0.75 + cos(back) * 0.3];
  const tight = grip < 0.3;
  const low = back > 15 ? 0.44 : 0.36;
  const a = mix(body, { arms: { grip: at(db ? 0.2 : grip, back > 15 ? 0.58 : 0.53, db ? 0.735 : grip > 0.36 ? 0.695 : 0.72), thumb, pole, protract: -4 } });
  const b = mix(body, { arms: { grip: at(db ? grip + 0.03 : grip, tight ? 0.33 : low + (db ? 0.06 : 0), db ? 0.29 : 0.272), thumb, pole: tight ? [0.4, -cos(back), 0.8] : pole, protract: -10 } });
  return {
    view: { yaw: 58, pitch: 14, pad: db ? 0.16 : 0.24 }, poses: { a, b }, seq: downUp('Kontrolliert zur Brust absenken', 'Explosiv hochdrücken'),
    gear(k) {
      k.bench({ y, back });
      if (db) k.dumbbells(); else if (gear === 'smith') k.smith({ z: at(0, low + 0.04, 0)[2] }); else k.barbell();
    },
  };
}

export const MOVES = { benchPress };

/** Exercise id -> [family, options] */
export const ANIM = {
  'bankdruecken-lh': ['benchPress'],
  'schraegbankdruecken-kh': ['benchPress', { gear: 'db', back: 30 }],
};
