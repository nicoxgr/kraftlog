// Everything about one exercise: how it works, sessions, charts, records. Used as a page and as a sheet.

import { S, exercise, historyOf, recordsOf, pref, setPref, removeCustom, on, saveActive } from '../store.js';
import { MUSCLES, BY_ID, levels } from '../../data/exercises.js';
import { bests, RECORDS, isWork, sideReps, setVolume, weightFor, trend } from '../calc.js';
import { recordText, setText, goalText } from '../settext.js';
import { defaultsOf, goalOf } from '../editor.js';
import { date, esc, num, plural, clock, DAY } from '../format.js';
import { newItem } from '../session.js';
import { $, actions, segments, setSegment } from './dom.js';
import { ic } from './icons.js';
import { bodyMap } from './body.js';
import { lineChart } from './charts.js';
import { gearOf } from './exlist.js';
import { setLines, empty } from './parts.js';
import { openSheet, closeSheets, menu, confirm, promptText, toast } from './sheet.js';
import { restSheet, goalSheet, jumpSheet } from './tools.js';
import { go, back, path } from '../nav.js';

const TABS = [['how', 'Technik'], ['log', 'Verlauf'], ['chart', 'Kurven'], ['rec', 'Rekorde']];
/** The catalogue exercise whose movement and description fit. */
const model = (e) => (e.custom ? BY_ID[e.like] || null : e);
const names = (l) => l.map((m) => MUSCLES[m]).join(', ');

async function how(e) {
  const m = model(e), t = m && (await import(`../../data/texts/${m.group}.js`)).default[m.id], [lo, hi, rest] = defaultsOf(e.id), g = goalOf(e.id);
  const own = pref(e.id).goal ? g : t && !e.custom ? [lo, hi] : null;
  return `${m ? '<div class="player" data-player></div>' : ''}
    ${e.custom && m ? `<p class="hint">Animation und Anleitung stammen von „${esc(m.name)}“.</p>` : ''}
    <section class="card"><div class="legend">${e.primary.length ? `<span><i></i><b>${names(e.primary)}</b></span>` : ''}${e.secondary.length ? `<span><i class="lo"></i>${names(e.secondary)}</span>` : ''}</div>${bodyMap(levels(e))}</section>
    ${t ? `<section class="card"><h3>So geht’s</h3><ol class="how">${t.steps.map((s) => `<li><span>${esc(s)}</span></li>`).join('')}</ol></section>
    <section class="card"><h3>Worauf es ankommt</h3><ul class="cues">${t.cues.map((c) => `<li>${ic('check')}<span>${esc(c)}</span></li>`).join('')}</ul></section>
    <section class="card"><h3>Häufige Fehler</h3><div class="errs">${t.errors.map(([a, b]) => `<div><b>${ic('x')}<span>${esc(a)}</span></b><p>${esc(b)}</p></div>`).join('')}</div></section>
    ${t.tip ? `<div class="tip">${ic('info')}<p>${esc(t.tip)}</p></div>` : ''}` : `<p class="hint">Eigene Übung ohne Anleitung. Über „Bearbeiten“ kannst du eine ähnliche Übung wählen, dann erscheinen hier ihre Animation und Anleitung.</p>`}
    ${own ? `<section class="card kv"><span>${pref(e.id).goal ? 'Dein Zielbereich' : 'Empfohlener Bereich'}</span><b>${goalText(own, e.kind)}</b><span>${pref(e.id).rest ? 'Deine Pause' : 'Empfohlene Pause'}</span><b>${clock(pref(e.id).rest || rest)}</b></section>` : ''}`;
}

function log(e, n) {
  const l = historyOf(e.id);
  if (!l.length) return empty('history', 'Noch nicht trainiert. Nach dem ersten Mal siehst du hier jeden Satz.');
  return `<div class="list">${l.slice(0, n).map((h) => `<div class="hist"><a href="#/verlauf/${h.workout.id}" data-a="open" data-id="${h.workout.id}"><span>${date(h.workout.start, 'dayY')}</span><small>${esc(h.workout.name)}</small></a>${setLines(h.sets.filter((s) => s.done), e.kind)}${h.items.filter((it) => it.note).map((it) => `<p class="hint">${esc(it.note)}</p>`).join('')}</div>`).join('')}</div>${l.length > n ? '<button type="button" class="btn soft" data-a="more">Ältere anzeigen</button>' : ''}`;
}

const work = (sets) => sets.filter((s) => s.done && isWork(s)), sum = (l, f) => l.reduce((a, s) => a + (f(s) || 0), 0);
const best = (k) => (sets, kind) => bests(sets, kind)[k]?.value;
const VOL = ['vol', 'Volumen', (s, k) => sum(work(s), (x) => setVolume(x, k)), 'kg', 0], REPS = ['reps', 'Wdh.', (s) => sum(work(s), sideReps), '', 0];
const TOP = ['top', 'Bester Satz', (s) => Math.max(0, ...work(s).map(sideReps)), 'Wdh.', 0], KG = ['kg', 'Gewicht', best('weight'), 'kg', 1];
export const METRICS = {
  w: [['rm', '1RM', best('e1rm'), 'kg', 1], KG, VOL, REPS], b: [TOP, KG, REPS], r: [TOP, REPS],
  a: [['as', 'Unterstützung', (s) => Math.min(...work(s).map((x) => x.w || 0)), 'kg', 1], TOP, REPS],
  t: [['t', 'Längste Zeit', best('time'), 'time', 0], ['ts', 'Zeit gesamt', (s) => sum(work(s), (x) => x.s), 'time', 0]],
  tw: [['t', 'Längste Zeit', best('time'), 'time', 0], KG], dw: [KG, ['m', 'Strecke', (s) => sum(work(s), (x) => x.d), 'm', 0]],
  d: [['km', 'Strecke', (s) => sum(work(s), (x) => x.d) / 1000, 'km', 2], ['t', 'Zeit', (s) => sum(work(s), (x) => x.s), 'time', 0], ['v', 'Tempo', (s) => (best('pace')(s, 'd') || 0) * 3.6, 'km/h', 1]],
};
export const series = (id, metric, kind, from = 0) => historyOf(id).filter((h) => h.workout.start >= from).map((h) => [h.workout.start, metric[2](h.sets, kind)]).filter((p) => Number.isFinite(p[1]) && (p[1] > 0 || metric[0] === 'as')).reverse();

const view = { metric: {}, span: '365' };
function chart(e) {
  const M = METRICS[e.kind], m = M.find((x) => x[0] === view.metric[e.kind]) || M[0], all = series(e.id, m, e.kind), pts = view.span === '0' ? all : all.filter((p) => p[0] > Date.now() - view.span * DAY);
  if (all.length < 2) return empty('chart', all.length ? 'Ab dem zweiten Training zeichnet sich hier deine Kurve.' : 'Noch keine Daten für eine Kurve.');
  const t = trend(pts), less = m[0] === 'as', good = t && (less ? -t.pct : t.pct);
  return `${M.length > 1 ? segments('metric', M.map((x) => [x[0], x[1]]), m[0], 'Messwert') : ''}
    <section class="card">${pts.length > 1 ? lineChart(pts, { unit: m[3], digits: m[4], label: `${m[1]} im Verlauf`, height: 220 }) : '<p class="muted center">In diesem Zeitraum gibt es zu wenige Trainings.</p>'}
    ${t ? `<p class="trend ${good > 1 ? 'up' : 'down'}">${Math.abs(t.pct) < 1 ? 'Stabil' : `${ic(t.pct > 0 ? 'arrowUp' : 'arrowDown')}${num(Math.abs(t.pct), 0)} % ${t.pct > 0 ? 'mehr' : 'weniger'}`} in ${t.days < 60 ? `${Math.round(t.days / 7)} Wochen` : `${Math.round(t.days / 30.4)} Monaten`}</p>` : ''}</section>
    ${segments('span', [['90', '3 Monate'], ['365', '1 Jahr'], ['0', 'Alles']], view.span, 'Zeitraum')}
    ${m[0] === 'rm' ? '<p class="hint">Das 1RM ist aus Gewicht und Wiederholungen geschätzt (Mittel aus Epley und Brzycki). Am genauesten ist es bei 3 bis 8 Wiederholungen.</p>' : ''}`;
}

function records(e) {
  const l = historyOf(e.id), rec = recordsOf(e.id).best, of = new Map(l.flatMap((h) => h.sets.map((s) => [s, h.workout]))), keys = Object.keys(RECORDS).filter((k) => rec[k]);
  if (!keys.length) return empty('trophy', 'Hier sammeln sich deine Bestwerte.');
  const rows = keys.map((k) => { const { value, set } = rec[k], w = of.get(set); return `<a class="row-btn"${w ? ` href="#/verlauf/${w.id}" data-a="open" data-id="${w.id}"` : ''}>${ic('trophy', 'gold')}<span class="grow"><b>${RECORDS[k]}</b><small>${setText(set, e.kind)}${w ? `, ${date(w.start, 'dayY')}` : ''}</small></span><em>${recordText(k, value)}</em></a>`; }).join('');
  let table = '';
  if (e.kind === 'w' && rec.e1rm) {
    const sets = l.flatMap((h) => work(h.sets)).filter((s) => s.w > 0);
    table = `<section class="card"><h3>Bestes Gewicht je Wiederholungszahl</h3><table class="rm"><thead><tr><th>Wdh.</th><th>Geschafft</th><th>Geschätzt</th></tr></thead><tbody>${[1, 2, 3, 4, 5, 6, 8, 10, 12, 15].map((r) => { const b = Math.max(0, ...sets.filter((s) => sideReps(s) >= r).map((s) => s.w)); return `<tr><td>${r}</td><td><b>${b ? `${num(b)} kg` : '–'}</b></td><td>${num(weightFor(rec.e1rm.value, r), 1)} kg</td></tr>`; }).join('')}</tbody></table></section>`;
  }
  return `<div class="list">${rows}</div>${table}<p class="hint">Rekorde aus ${plural(l.length, 'Training', 'Trainings')}. Aufwärmsätze zählen nicht mit.</p>`;
}

export const favButton = (id) => { const f = !!pref(id).fav; return `<button type="button" class="icon-btn${f ? ' on' : ''}" data-a="fav" aria-pressed="${f}" aria-label="Favorit">${ic('star')}</button>`; };
export const exActions = (id) => `${favButton(id)}<button type="button" class="icon-btn" data-a="exmenu" aria-label="Mehr zu dieser Übung">${ic('more')}</button>`;

/** Handlers for the buttons from exActions. redraw() after a change, gone() after deleting. */
export const exHandlers = (id, redraw, gone) => ({
  fav: (el) => { const f = !pref(id).fav; setPref(id, { fav: f || null }); el.classList.toggle('on', f); el.setAttribute('aria-pressed', f); toast(f ? 'Zu den Favoriten hinzugefügt' : 'Aus den Favoriten entfernt'); },
  exmenu: async () => {
    const e = exercise(id), p = pref(id), pick = await menu(e.name, [
      { id: 'add', label: 'Ins laufende Training', icon: 'plus', hidden: !S.active },
      { id: 'goal', label: 'Zielbereich', icon: 'target', sub: goalText(goalOf(id), e.kind) },
      { id: 'rest', label: 'Pause', icon: 'timer', sub: clock(p.rest ?? defaultsOf(id)[2]) },
      { id: 'jump', label: 'Gewichtssprung', icon: 'scale', hidden: !['w', 'b', 'a', 'tw', 'dw'].includes(e.kind) },
      { id: 'note', label: 'Angeheftete Notiz', icon: 'pin', sub: p.note || 'Erscheint bei jedem Training, zum Beispiel Sitzhöhe 4' },
      { id: 'edit', label: 'Übung bearbeiten', icon: 'edit', hidden: !e.custom },
      { id: 'del', label: 'Übung löschen', icon: 'trash', danger: true, hidden: !e.custom },
    ]);
    if (pick === 'add') { S.active.items.push(newItem(id)); saveActive(); closeSheets(); go('/workout'); toast(`${e.name} hinzugefügt`); return; }
    if (pick === 'goal') { const g = await goalSheet(goalOf(id), e.kind); if (g) setPref(id, { goal: g.goal || g }); }
    if (pick === 'rest') { const r = await restSheet(p.rest ?? defaultsOf(id)[2]); if (r) setPref(id, { rest: r.sec }); }
    if (pick === 'jump') await jumpSheet(e);
    if (pick === 'note') { const n = await promptText('Angeheftete Notiz', { value: p.note || '', label: 'Notiz', long: true, max: 300 }); if (n !== undefined) setPref(id, { note: n || null }); }
    if (pick === 'edit') { const { editCustom } = await import('./custom.js'); await editCustom(S.customs.get(id)); }
    if (pick === 'del') { if (!(await confirm('Übung löschen?', historyOf(id).length ? 'Sie verschwindet aus den Listen. Deine bisherigen Trainings bleiben erhalten.' : 'Das lässt sich nicht rückgängig machen.', 'Löschen'))) return; removeCustom(id); return gone(); }
    if (pick) redraw();
  },
});

/** Fills root. Returns { redraw, destroy }. */
export function mountDetail(root, id, tab = 'how') {
  let stop = null, my = 0, n = 12;
  root.innerHTML = `<div class="exd"><div class="exd-meta" data-meta></div><div data-tabs></div><div class="exd" data-body></div></div>`;
  const body = $('[data-body]', root);
  async function draw() {
    const e = exercise(id), m = model(e), now = ++my;
    stop?.(); stop = null;
    $('[data-meta]', root).innerHTML = `${e.en ? `<span class="muted">${esc(e.en)}</span>` : ''}<span class="badge">${esc(gearOf(e))}</span>${e.uni ? '<span class="badge">Seiten einzeln</span>' : ''}${e.custom ? '<span class="badge violet">Eigene Übung</span>' : ''}`;
    $('[data-tabs]', root).innerHTML = segments('tab', TABS, tab, 'Bereich');
    const html = tab === 'how' ? await how(e) : tab === 'log' ? log(e, n) : tab === 'chart' ? chart(e) : records(e);
    if (now !== my) return;
    body.innerHTML = html;
    const box = $('[data-player]', body);
    if (box && m) { const { mountPlayer } = await import('../anim/player.js'); const off = await mountPlayer(box, m, levels(e)); if (now === my) stop = off; else off(); }
  }
  const off = actions(root, {
    tab: (el) => { tab = el.dataset.v; n = 12; setSegment(el); draw(); },
    metric: (el) => { view.metric[exercise(id).kind] = el.dataset.v; draw(); }, span: (el) => { view.span = el.dataset.v; draw(); },
    more: () => { n += 24; draw(); },
    open: (el) => { closeSheets(); go(`/verlauf/${el.dataset.id}`); },
  });
  draw();
  return { redraw: draw, destroy: () => { my++; stop?.(); stop = null; off(); } };
}

/** The same content as a sheet, for a quick look during a workout. */
export function exerciseSheet(id, tab) {
  let d;
  return openSheet({
    title: exercise(id).name, full: true, cls: 'ex-sheet', head: exActions(id), html: '<div data-root></div>',
    on: exHandlers(id, () => d.redraw(), () => closeSheets()),
    mount: (el) => { d = mountDetail($('[data-root]', el), id, tab); return d.destroy; },
  });
}
