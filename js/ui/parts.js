// Pieces shared by several views: stat tiles, workout cards, muscle bars, starting a workout.

import { S, exercise, badgesOf, saveTemplate } from '../store.js';
import { GROUPS, muscleSets, totals, zone, FIELDS, TYPES } from '../calc.js';
import { num, mass, dur, date, esc, plural, uid } from '../format.js';
import { setText, setExtras, badgeText, topSet, goalText, workoutText } from '../settext.js';
import { toTemplate, planned, reordered } from '../session.js';
import { start, discard } from '../live.js';
import { goalOf } from '../editor.js';
import { go } from '../nav.js';
import { ask, promptText, toast } from './sheet.js';
import { ic } from './icons.js';

/** rows: [[value, label, icon]] */
export const stats = (rows, cls = '') => `<div class="stats ${cls}">${rows.map(([v, l, i]) => `<div class="stat">${i ? ic(i) : ''}<b>${v}</b><small>${l}</small></div>`).join('')}</div>`;
export const head = (title, right = '') => `<div class="h"><h2>${esc(title)}</h2>${right}</div>`;
export const empty = (icon, text, more = '') => `<div class="empty">${ic(icon)}<p>${text}</p>${more}</div>`;
export const link = (href, icon, title, sub = '', cls = '') => `<a class="row-btn ${cls}" href="#${href}">${icon ? ic(icon) : ''}<span class="grow"><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>${ic('next', 'chev')}</a>`;

export const recordSets = (w) => w.items.flatMap((it) => it.sets.filter((s) => badgesOf(s).length).map((s) => ({ it, s, keys: badgesOf(s) })));
export function workoutStats(w) {
  const t = totals(w, exercise), pr = recordSets(w).length;
  return [[dur(w.end - w.start), 'Dauer', 'timer'], t.volume ? [mass(t.volume), 'Volumen', 'scale'] : [num(t.reps, 0), 'Wdh.', 'rotate'], [num(t.sets, 0), t.sets === 1 ? 'Satz' : 'Sätze', 'list'], [num(pr, 0), pr === 1 ? 'Rekord' : 'Rekorde', 'trophy']];
}
/** Replaced exercises of a workout as [new, planned]. */
export const swapsOf = (w) => [...new Map(w.items.filter((it) => it.was).map((it) => [`${it.ex}|${it.was}`, [exercise(it.ex).name, exercise(it.was).name]])).values()];
/** Card with the planned order, empty when nothing was moved. swaps: also list what was replaced. */
export function planCard(w, { swaps = false, foot = '' } = {}) {
  const l = swaps ? swapsOf(w) : [], moved = reordered(w);
  if (!l.length && !moved) return '';
  return `<section class="card plan-diff" data-plan><h3>${l.length ? 'Anders als geplant' : 'Andere Reihenfolge als geplant'}</h3>${l.map(([a, b]) => `<p>${ic('swap')}<span>${esc(a)} <small>statt ${esc(b)}</small></span></p>`).join('')}${moved ? `<p>${ic('sort')}<span>${l.length ? 'Andere Reihenfolge, geplant war' : 'Geplant war'}: <small>${planned(w).items.map((it) => esc(exercise(it.ex).name)).join(', ')}</small></span></p>` : ''}${foot ? `<p class="hint">${esc(foot)}</p>` : ''}</section>`;
}
/** Card in the log. */
export function workoutCard(w) {
  const st = workoutStats(w), n = 6, items = w.items.slice(0, n);
  return `<a class="card wcard" href="#/verlauf/${w.id}"><span class="wc-h"><b>${esc(w.name)}</b><small>${date(w.start, 'day')}, ${date(w.start, 'time')}</small></span><span class="wc-s">${st.filter((x, i) => i < 3 || recordSets(w).length).map(([v, , i]) => `<span>${ic(i)}${v}</span>`).join('')}</span><span class="wc-l">${items.map((it) => { const e = exercise(it.ex), b = topSet(it.sets, e.kind), c = it.sets.filter((s) => s.t !== 'w').length; return `<span><i>${c} × ${esc(e.name)}</i><em>${b ? setText(b, e.kind) : ''}</em></span>`; }).join('')}${w.items.length > n ? `<small>und ${plural(w.items.length - n, 'weitere Übung', 'weitere Übungen')}</small>` : ''}</span></a>`;
}

/** Colour levels of the figure from sets per muscle group. full: sets for the strongest colour. */
export function heat(sets, full = 12) {
  const o = {};
  for (const [id, , parts] of GROUPS) if (sets[id]) for (const m of parts) o[m] = Math.min(1, 0.18 + (0.82 * sets[id]) / full);
  return o;
}
/** Bars with sets per muscle group. zones: compare with the productive range per week. */
export function muscleBars(sets, { zones = false, max = 0 } = {}) {
  const rows = GROUPS.map(([id, name]) => [id, name, sets[id] || 0]), top = Math.max(max, zones ? 22 : 1, ...rows.map((r) => r[2]));
  const on = rows.filter((r) => r[2] > 0), off = rows.filter((r) => !(r[2] > 0));
  if (!zones) on.sort((a, b) => b[2] - a[2]);
  return `<div class="mbars${zones ? ' zones' : ''}">${on.map(([id, name, n]) => { const z = zone(n); return `<div class="mbar z-${zones ? z.id : 'plain'}"><span>${name}</span><div class="track">${zones ? `<i class="band" style="left:${(10 / top) * 100}%;width:${(10 / top) * 100}%"></i>` : ''}<i style="width:${Math.min(100, (n / top) * 100).toFixed(1)}%"></i></div><b>${num(n, 1)}</b>${zones ? `<small>${z.name}</small>` : ''}</div>`; }).join('')}${off.length && zones ? `<p class="hint">Ohne Sätze: ${off.map((r) => r[1]).join(', ')}</p>` : ''}</div>`;
}
export const zoneLegend = '<p class="hint">Gezählt werden harte Sätze pro Woche. Hauptmuskeln zählen ganz, Hilfsmuskeln und Dropsätze halb. Der helle Bereich markiert 10 bis 20 Sätze.</p>';

/** Lines "3 × 8–12" of a template block. */
export function planLine(it) {
  const e = exercise(it.ex), groups = [];
  for (const s of it.sets) {
    const goal = s.lo ? goalText([s.lo, s.hi || s.lo], 'w', false) : s.s ? goalText([s.s, s.s], 't') : s.d ? `${num(s.d, 0)} m` : FIELDS[e.kind].includes('r') ? goalText(goalOf(it.ex), 'w', false) : goalText(goalOf(it.ex), e.kind);
    const key = `${s.t}|${goal}`, l = groups.at(-1);
    if (l?.key === key) l.n++; else groups.push({ key, t: s.t, goal, n: 1 });
  }
  const tag = { w: 'Aufwärmen', d: 'Drop', top: 'Top', bo: 'Back-off', rp: 'Rest-Pause', my: 'Myo', cl: 'Cluster', am: 'AMRAP', lp: 'Partials', ec: 'Exzentrisch', bf: 'BFR' };
  return groups.filter((g) => g.t !== 'w').map((g) => (g.t === 'd' ? `${g.n} × Drop` : `${g.n} × ${g.goal}${tag[g.t] ? ` ${tag[g.t]}` : ''}`)).join(', ');
}
/** Rough duration of a template in milliseconds. */
export const planTime = (items, restOf) => items.reduce((a, it) => a + it.sets.reduce((b, s) => b + (s.t === 'd' ? 25 : s.t === 'w' ? 75 : 40 + (it.ss ? 0.55 : 1) * restOf(it)), 0) + 45, 0) * 1000;
export const setsOf = (list, planned = true) => { const o = {}; for (const w of list) for (const [k, v] of Object.entries(muscleSets(w.items, exercise, planned))) o[k] = (o[k] || 0) + v; return o; };

/** Starts a workout, asks first when another one is running. */
export async function begin(make) {
  if (S.active?.items.length) {
    const a = await ask('Es läuft schon ein Training', S.active.name, [{ id: 'go', label: 'Laufendes fortsetzen', cls: 'primary' }, { id: 'new', label: 'Verwerfen und neu starten', cls: 'danger' }]);
    if (a === 'go') return go('/workout');
    if (a !== 'new') return;
  }
  if (S.active) discard();
  start(make()); go('/workout');
}
export async function asTemplate(w) {
  const name = await promptText('Als Vorlage speichern', { value: w.name, max: 60 });
  if (!name) return null;
  const t = saveTemplate({ ...toTemplate(w, goalOf, (id) => exercise(id).kind), id: uid('t-'), name });
  toast('Vorlage gespeichert', { label: 'Ansehen', run: () => go(`/vorlage/${t.id}`) });
  return t;
}
export async function shareWorkout(w) {
  const text = workoutText(w, exercise);
  try { if (navigator.share) { await navigator.share({ title: w.name, text }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text); toast('Training kopiert'); } catch { toast('Teilen wird hier nicht unterstützt.'); }
}

/** Sets of an exercise as lines: number or type, values, record badges, extras. */
export function setLines(sets, kind) {
  let n = 0;
  return sets.map((s) => {
    const t = TYPES[s.t] || TYPES.n, x = setExtras(s, S.settings.effort), b = badgesOf(s), label = s.t === 'n' ? ++n : t.tag;
    return `<div class="log-set"><span class="tag t-${s.t}${s.fail && s.t === 'n' ? ' fail' : ''}"${s.t === 'n' ? '' : ` title="${t.name}"`}>${label}${s.fail && s.t !== 'n' ? '<i></i>' : ''}</span><b>${setText(s, kind)}</b>${b.length ? `<span class="badge amber" title="${esc(b.map((k) => badgeText(k, s, kind)).join(', '))}">${ic('trophy')}${b.includes('e1rm') ? '1RM' : b.includes('weight') ? 'Gewicht' : b.some((k) => k === 'rep' || k === 'reps') ? 'Wdh.' : 'Rekord'}</span>` : ''}${x.length ? `<p>${esc(x.join(' · '))}</p>` : ''}</div>`;
  }).join('');
}
