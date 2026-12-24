// Curls and forearms.

import { stand, mix, upDown } from './lib.js';

/** Standing curl, both arms. gear: 'db' | 'bar' | 'ez'. hammer: neutral grip. */
function curl({ gear = 'db', hammer = false } = {}) {
  const pro = hammer ? 0 : -86, fixed = gear !== 'db';
  const body = stand(0.12, { chest: [-4, 0, 0] });
  const g = 0.23;
  const a = fixed ? { grip: [g, 0.82, 0.16], thumb: [1, 0, gear === 'ez' ? -0.35 : 0], pole: [0.1, -0.4, -1] } : { el: 5, az: 70, rot: -4, elbow: 8, pro: hammer ? 0 : -40 };
  const b = fixed ? { grip: [g, 1.24, 0.27], thumb: [1, 0, gear === 'ez' ? 0.35 : 0], pole: [0.15, -1, -0.25] } : { el: 15, az: 20, rot: -2, elbow: 132, pro };
  return {
    view: { yaw: 42 }, poses: { a: mix(body, { arms: a }), b: mix(body, { arms: b }) },
    seq: upDown('Nur die Ellbogen beugen', 'Langsam ablassen'),
    gear(k) { if (fixed) k.barbell({ kind: gear === 'ez' ? 'ez' : 'straight', plates: [0.13], len: 1.4, inner: 0.9 }); else k.dumbbells(); },
  };
}

export const MOVES = { curl };

/** Exercise id -> [family, options] */
export const ANIM = {
  'curl-kh': ['curl'],
  'curl-lh': ['curl', { gear: 'bar' }],
};
