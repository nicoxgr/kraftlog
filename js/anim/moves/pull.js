// Vertical pulls and pullovers.

import { sit, mix, upDown } from './lib.js';

/** Lat pulldown on a cable tower. kind: 'lat' | 'v' | 'bar' | 'row', grip: half grip width, under: supinated. */
function latPulldown({ kind = 'lat', grip = 0.42, under = false, neutral = kind === 'v' || kind === 'row', lean = -12 } = {}) {
  const thumb = neutral ? [0, 0.1, -1] : under ? [1, 0, 0] : [-1, 0, 0];
  const body = sit({ y: 0.47, foot: [0.17, 0, 0.38], lean });
  const arms = { thumb, pole: [grip > 0.3 ? 0.9 : 0.35, -1, neutral || under ? 0.35 : -0.1] };
  let t;
  return {
    view: { yaw: 40, pitch: 8, pad: 0.16 },
    poses: {
      a: mix(body, { spine: [0, 0, 0], arms: { ...arms, grip: [grip, 1.62, 0.2], shrug: 6 } }),
      b: mix(body, { pelvis: { r: [lean - 5, 0, 0] }, spine: [-3, 0, 0], chest: [-8, 0, 0], arms: { ...arms, grip: [grip, 1.13, 0.17], shrug: -9 } }),
    },
    seq: upDown('Ellbogen nach unten ziehen', 'Langsam in die Dehnung', { hold: 0.4 }),
    gear(k) {
      t = k.tower({ at: [0, 0, 1.02], yaw: 180, pulley: 2.18, h: 2.25, reach: 0.82 });
      k.pad(0.36, 0.08, 0.36, [0, 0.43, 0.02]); k.beam([0, 0, 0], [0, 0.39, 0]); k.beam([0, 0.04, -0.2], [0, 0.04, 1]);
      k.roller([0, 0.68, 0.27], 0.5, 0.05); k.beam([0, 0.05, 0.5], [0, 0.72, 0.5], 0.05); k.beam([0, 0.7, 0.5], [0, 0.7, 0.28], 0.04);
      k.cable(t, k.attachment(kind, { w: kind === 'lat' ? Math.max(0.5, grip + 0.06) : grip }));
    },
  };
}

export const MOVES = { latPulldown };

/** Exercise id -> [family, options] */
export const ANIM = {
  'latzug-breit': ['latPulldown'],
};
