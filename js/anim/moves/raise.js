// Shoulder raises, rear delts, upright rows and shrugs.

import { stand, sit, mix, upDown } from './lib.js';

/** Lateral raise with dumbbells. */
function lateralRaise({ seated = false } = {}) {
  const body = seated ? sit({ lean: 2, foot: [0.13, 0, 0.36] }) : stand(0.12, { pelvis: { r: [6, 0, 0] } });
  return {
    view: { yaw: 22 },
    poses: { a: mix(body, { arms: { el: 9, az: 72, elbow: 14, pro: 20 } }), b: mix(body, { arms: { el: 88, az: 72, rot: 2, elbow: 14, pro: 4, auto: false, shrug: 3 } }) },
    seq: upDown('Seitlich bis Schulterhöhe heben', 'Kontrolliert ablassen'),
    gear(k) { k.dumbbells(); if (seated) k.bench({ z: -0.1, back: 0, backLen: 0.4 }); },
  };
}

export const MOVES = { lateralRaise };

/** Exercise id -> [family, options] */
export const ANIM = {
  'seitheben-kh': ['lateralRaise'],
  'seitheben-kh-sitzend': ['lateralRaise', { seated: true }],
};
