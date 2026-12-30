// Which exercises can stand in for another one, for example when a machine is taken.
// Pure functions, tested in tools/check.mjs.

import { BY_ID } from '../data/exercises.js';
import { GROUPS } from './calc.js';

const GROUP = Object.fromEntries(GROUPS.flatMap(([id, , parts]) => parts.map((m) => [m, `g-${id}`])));
const groupOf = (e) => e.group || BY_ID[e.like]?.group;
/** Muscles as weights. A part of each goes to its group, so upper and middle chest are close but not the same. */
function weights(e) {
  const o = {}, add = (l, x) => { for (const m of l) { o[m] = (o[m] || 0) + x * 0.6; const g = GROUP[m] || m; o[g] = (o[g] || 0) + x * 0.4; } };
  add(e.primary, 1); add(e.secondary, 0.5);
  return o;
}
/** Shared part of two weightings, 0 to 1. */
function overlap(a, b) {
  let lo = 0, hi = 0;
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { lo += Math.min(a[k] || 0, b[k] || 0); hi += Math.max(a[k] || 0, b[k] || 0); }
  return hi ? lo / hi : 0;
}
/** Standing on one leg is another kind of exercise than a squat or press, one arm at a time hardly matters. */
const single = (e) => groupOf(e) === 'squat' && (e.uni || /ausfallschritt/.test(e.id));
const LOAD = ['w', 'b', 'a'], GUIDED = ['ma', 'pl', 'sm'];
const main = (e) => e.primary.map((m) => GROUP[m] || m);

/**
 * The best n replacements for e out of list. uses(id): how often it was trained, fav(id), skip: ids to leave out.
 * Different equipment comes first, the usual reason is that something is taken.
 */
export function alternatives(e, list, { uses = () => 0, fav = () => false, skip = [], n = 6 } = {}) {
  const own = weights(e), mine = main(e), group = groupOf(e), left = [], out = [], gear = {};
  for (const x of list) {
    if (x.id === e.id || skip.includes(x.id) || (x.tag || null) !== (e.tag || null)) continue;
    // there is one muscle entry for the neck, but bending and stretching it are opposites
    if (e.primary.includes('neck')) continue;
    if (e.tag !== 'cardio' && !main(x).some((m) => mine.includes(m))) continue;
    const o = overlap(own, weights(x));
    if (e.tag !== 'cardio' && o < 0.35) continue;
    let score = 10 * o ** 0.7 + (group && groupOf(x) === group ? 3 : 0) + (x.kind === e.kind ? 1 : LOAD.includes(x.kind) === LOAD.includes(e.kind) ? 0 : -1.5) + (x.uni === e.uni ? 0.4 : 0) - (single(x) === single(e) ? 0 : 4) + (GUIDED.includes(x.gear) && GUIDED.includes(e.gear) ? 1 : 0);
    score += Math.min(2, uses(x.id) ? 0.8 + uses(x.id) / 10 : 0) + (fav(x.id) ? 1 : 0) - (x.gear === e.gear ? 0.8 : 0);
    left.push([score, x]);
  }
  while (left.length && out.length < n) {
    const worth = ([s, x]) => s - 1.2 * (gear[x.gear] || 0), best = left.reduce((a, b) => (worth(b) > worth(a) ? b : a));
    left.splice(left.indexOf(best), 1); out.push(best[1]); gear[best[1].gear] = (gear[best[1].gear] || 0) + 1;
  }
  return out;
}
