import { SPRITES } from '../../data/sprites.js';
import { EXERCISES } from '../../data/exercises.js';
import { ic } from './icons.js';

const pos = {}, count = {};
for (const e of EXERCISES) pos[e.id] = count[e.group] = (count[e.group] ?? -1) + 1;

/** Preview picture of an exercise, cut from the sprite of its section. */
export function thumb(e, cls = '') {
  const s = SPRITES[e.group];
  if (!s) return `<span class="th none ${cls}">${ic('dumbbell')}</span>`;
  const i = pos[e.id], [cols, rows, v] = s, at = (n, all) => (all > 1 ? (n / (all - 1)) * 100 : 0);
  return `<span class="th ${cls}" style="background-image:url(img/ex/${e.group}.webp?${v});background-size:${cols * 100}% ${rows * 100}%;background-position:${at(i % cols, cols).toFixed(3)}% ${at(Math.floor(i / cols), rows).toFixed(3)}%"></span>`;
}
