// Progress tab: week goal, volume per muscle, strength trends, records, body measurements.

import { S, exercise, usedExercises, saveMeasure, removeMeasure, measuresOf } from '../store.js';
import { weekStart, addDays, dayStart, date, num, mass, plural, esc, DAY, ago } from '../format.js';
import { trend, totals } from '../calc.js';
import { badgeText, setText } from '../settext.js';
import { refresh } from '../nav.js';
import { $, segments, setSegment } from '../ui/dom.js';
import { ic } from '../ui/icons.js';
import { bodyMap } from '../ui/body.js';
import { lineChart, spark, bars } from '../ui/charts.js';
import { openSheet, toast } from '../ui/sheet.js';
import { stats, head, link, empty, heat, muscleBars, zoneLegend, setsOf, recordSets } from '../ui/parts.js';
import { METRICS, series } from '../ui/exdetail.js';
import { streak } from './train.js';

/** Charts end today, or with the last workout after a long break. */
const anchor = () => (Date.now() - S.workouts[0].start < 56 * DAY ? Date.now() : S.workouts[0].start);
const late = () => anchor() !== S.workouts[0].start;
const view = { metric: 'n', span: 28, all: false };
const between = (a, b) => S.workouts.filter((w) => w.start >= a && w.start < b);
const lastWeeks = (n) => { const l = [weekStart(anchor())]; while (l.length < n) l.unshift(weekStart(addDays(l[0], -3))); return l; };

function ring() {
  const goal = S.settings.goalPerWeek, done = between(weekStart(Date.now()), Infinity).length, r = 37, c = 2 * Math.PI * r, n = streak();
  return `<section class="card goal-ring"><svg viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="${r}"/>${done ? `<circle class="v" cx="42" cy="42" r="${r}" stroke-dasharray="${(Math.min(1, done / goal) * c).toFixed(1)} ${c.toFixed(1)}"/>` : ''}</svg><div class="grow"><b>${done} von ${goal}</b><p class="muted">Trainings diese Woche</p>${n > 1 ? `<p class="hint">${ic('flame', 'sm')} ${n} Wochen in Folge</p>` : ''}</div></section>`;
}
function weeks() {
  const W = lastWeeks(8), m = view.metric;
  const rows = W.map((t, i) => { const l = between(t, W[i + 1] ?? Infinity), v = m === 'n' ? l.length : l.reduce((a, w) => { const x = totals(w, exercise); return a + (m === 'sets' ? x.sets : x.volume / 1000); }, 0); return { label: i === W.length - 1 && late() ? 'Jetzt' : date(t, 'short').replace(/\s/g, ''), value: Math.round(v * 10) / 10, on: i === W.length - 1, title: `Woche ab ${date(t, 'day')}` }; });
  return bars(rows, { goal: m === 'n' ? S.settings.goalPerWeek : 0, height: 150, unit: m === 'vol' ? ' t' : '' });
}
function muscles() {
  const from = view.span === 7 ? weekStart(anchor()) : anchor() - view.span * DAY, l = between(from, Infinity), first = S.workouts.at(-1).start;
  // in the first weeks the average only covers the time since the first workout
  const n = Math.min(view.span / 7, Math.max(1, Math.ceil((anchor() - first) / (7 * DAY))));
  if (!l.length) return `<p class="muted center">${view.span === 7 ? 'Diese Woche hast du noch nicht trainiert.' : 'In diesem Zeitraum gibt es kein Training.'}</p>`;
  const s = Object.fromEntries(Object.entries(setsOf(l, false)).map(([k, v]) => [k, v / n]));
  return `${bodyMap(heat(s, 14))}${muscleBars(s, { zones: true })}${zoneLegend}${n < view.span / 7 ? `<p class="hint">Schnitt seit deinem ersten Training am ${date(first, 'day')}.</p>` : ''}`;
}

/** Exercises of the last four training months with their development. */
function trends() {
  const end = S.workouts[0].start, from = end - 120 * DAY;
  return usedExercises().filter((u) => u.last > from).map((u) => { const e = exercise(u.id), m = METRICS[e.kind][0], pts = series(u.id, m, e.kind, from), t = trend(pts); return { e, m, pts, t, good: t && (m[0] === 'as' ? -t.pct : t.pct) }; }).filter((x) => x.pts.length > 1 && x.e.group !== 'reha').sort((a, b) => ['w', 'b'].includes(b.e.kind) - ['w', 'b'].includes(a.e.kind) || b.pts.length - a.pts.length);
}
const show = (m, v) => (m[3] === 'time' ? `${Math.floor(v / 60)}:${String(Math.round(v % 60)).padStart(2, '0')}` : `${num(v, m[4])}${m[3] ? ` ${m[3]}` : ''}`);
const trendRow = ({ e, m, pts, t, good }) => `<a class="trend-row" href="#/uebung/${e.id}"><span class="grow"><b>${esc(e.name)}</b><small>${m[1]}</small></span>${spark(pts.map((p) => p[1]))}<em>${show(m, pts.at(-1)[1])}${t ? `<small class="${Math.abs(t.pct) < 1 ? '' : good > 0 ? 'up' : 'down'}">${Math.abs(t.pct) < 1 ? 'stabil' : `${t.pct > 0 ? '+' : '−'}${num(Math.abs(t.pct), 0)} %`}</small>` : ''}</em></a>`;

export function statsView() {
  if (!S.workouts.length) return { title: 'Fortschritt', html: `${empty('chart', 'Nach den ersten Trainings siehst du hier dein Volumen pro Muskel, deine Kraftentwicklung und deine Rekorde.')}<div class="list">${link('/koerper', 'scale', 'Körpermaße', 'Gewicht, Umfänge, Körperfett')}${link('/einstellungen', 'save', 'Aus Strong importieren')}</div>` };
  const T = trends(), stuck = T.filter((x) => x.pts.length >= 6 && x.t?.days >= 42 && x.good < 1.5 && ['w', 'b'].includes(x.e.kind));
  const pr = []; for (const w of S.workouts) { for (const r of recordSets(w).reverse()) pr.push({ ...r, w }); if (pr.length > 5) break; }
  const sum = S.workouts.reduce((a, w) => { const x = totals(w, exercise); a.v += x.volume; a.s += x.sets; a.t += Math.min(w.end - w.start, 3 * 36e5); return a; }, { v: 0, s: 0, t: 0 }), weight = measuresOf('weight').at(-1);
  return {
    title: 'Fortschritt',
    html: `${ring()}
      <section class="card"><h3>${late() ? 'Letzte 8 Wochen' : `8 Wochen bis ${date(S.workouts[0].start, 'dayY')}`}</h3>${segments('metric', [['n', 'Trainings'], ['sets', 'Sätze'], ['vol', 'Tonnen']], view.metric, 'Messwert')}<div data-weeks style="margin-top:14px">${weeks()}</div></section>
      ${head('Sätze pro Muskel und Woche')}<section class="card">${segments('span', [[7, late() ? 'Diese Wo.' : '1 Wo.'], [28, 'Ø 4 Wo.'], [84, 'Ø 12 Wo.']], view.span, 'Zeitraum')}<div data-mus style="margin-top:14px">${muscles()}</div></section>
      ${T.length ? `${head('Kraftentwicklung')}<div class="card pad0" data-trends>${T.slice(0, view.all ? 99 : 6).map(trendRow).join('')}</div>${T.length > 6 && !view.all ? `<button type="button" class="btn soft" data-a="all">Alle ${T.length} Übungen anzeigen</button>` : ''}<p class="hint">Trend über deine letzten vier Trainingsmonate bis ${date(S.workouts[0].start, 'dayY')}.</p>` : ''}
      ${stuck.length ? `<details class="card fold"><summary><span class="grow">${stuck.length === 1 ? 'Eine Übung ohne Fortschritt' : `${stuck.length} Übungen ohne Fortschritt`}</span></summary><p>${esc(stuck.slice(0, 4).map((x) => x.e.name).join(', '))}: seit mindestens sechs Wochen kaum mehr Kraft. Das hilft oft:</p><ul class="dots"><li>Ein bis zwei Sätze mehr pro Woche, wenn du unter 10 Sätzen liegst.</li><li>Eine leichtere Woche, wenn du dich seit Längerem platt fühlst.</li><li>Einen anderen Wiederholungsbereich oder eine ähnliche Übung für 6 bis 8 Wochen.</li></ul><a class="btn soft" href="#/wissen/progression">Mehr über Progression</a></details>` : ''}
      ${pr.length ? `${head('Letzte Rekorde')}<div class="list">${pr.slice(0, 6).map(({ it, s, keys, w }) => { const e = exercise(it.ex); return `<a class="row-btn" href="#/verlauf/${w.id}">${ic('trophy', 'gold')}<span class="grow"><b>${esc(e.name)}</b><small>${esc(badgeText(keys[0], s, e.kind))}</small></span><small class="muted">${date(w.start, 'day')}</small></a>`; }).join('')}</div>` : ''}
      ${head('Körper')}<div class="list">${link('/koerper', 'scale', 'Körpermaße', weight ? `${num(weight.value, 1)} kg, ${ago(weight.date)}` : 'Gewicht, Umfänge, Körperfett')}</div>
      ${head('Insgesamt')}<section class="card">${stats([[num(S.workouts.length, 0), 'Trainings', 'dumbbell'], [`${num(sum.t / 36e5, 0)} h`, 'Trainiert', 'timer'], [num(sum.s, 0), 'Sätze', 'list'], [mass(sum.v), 'Bewegt', 'scale']], 'four')}<p class="hint center" style="margin-top:12px">Seit ${date(S.workouts.at(-1).start, 'dayY')}</p></section>`,
    on: {
      metric: (el) => { view.metric = el.dataset.v; setSegment(el); $('[data-weeks]').innerHTML = weeks(); },
      span: (el) => { view.span = +el.dataset.v; setSegment(el); $('[data-mus]').innerHTML = muscles(); },
      all: (el) => { view.all = true; $('[data-trends]').innerHTML = T.map(trendRow).join(''); el.remove(); },
    },
  };
}

// ---------- Body ----------
const BODY = [['weight', 'Körpergewicht', 'kg', 1, [30, 250]], ['fat', 'Körperfett', '%', 1, [3, 60]], ['chest', 'Brust', 'cm', 1], ['shoulders', 'Schultern', 'cm', 1], ['armL', 'Oberarm links', 'cm', 1], ['armR', 'Oberarm rechts', 'cm', 1], ['waist', 'Taille', 'cm', 1], ['hips', 'Hüfte', 'cm', 1], ['thighL', 'Oberschenkel links', 'cm', 1], ['thighR', 'Oberschenkel rechts', 'cm', 1], ['calf', 'Wade', 'cm', 1], ['neck', 'Hals', 'cm', 1]];
const iso = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

function enter(type) {
  const list = type ? BODY.filter((b) => b[0] === type) : BODY;
  return openSheet({
    title: type ? list[0][1] : 'Messung eintragen',
    html: `<div class="form"><label class="field"><span>Datum</span><input type="date" name="date" value="${iso(Date.now())}" max="${iso(Date.now())}"></label><div class="two">${list.map(([id, label, unit]) => { const last = measuresOf(id).at(-1); return `<label class="field"><span>${label} (${unit})</span><input name="${id}" inputmode="decimal" autocomplete="off" placeholder="${last ? num(last.value, 1) : ''}"></label>`; }).join('')}</div><button type="button" class="btn primary big" data-a="save">Speichern</button></div>`,
    on: {
      save: (el, e, close) => {
        const d = el.closest('dialog'), [y, m, day] = ($('[name=date]', d).value || iso(Date.now())).split('-').map(Number), t = new Date(y, m - 1, day, 12).getTime(); let n = 0;
        for (const [id, label, unit, , [lo, hi] = [5, 250]] of list) {
          const raw = $(`[name=${id}]`, d).value.trim(), v = parseFloat(raw.replace(',', '.'));
          if (!raw) continue;
          if (!(v >= lo && v <= hi)) return toast(`${label}: Bitte einen Wert zwischen ${lo} und ${hi} ${unit} eintragen.`);
        }
        for (const [id] of list) { const v = parseFloat($(`[name=${id}]`, d).value.replace(',', '.')); if (!Number.isFinite(v)) continue; const same = measuresOf(id).find((x) => dayStart(x.date) === dayStart(t)); saveMeasure({ ...(same || {}), type: id, date: t, value: v }); n++; }
        if (!n) return toast('Trag mindestens einen Wert ein.');
        close(true);
      },
    },
  });
}
function detail(b) {
  const [id, label, unit] = b;
  const body = () => { const l = measuresOf(id); return `${l.length > 1 ? lineChart(l.map((m) => [m.date, m.value]), { unit, digits: 1, label, height: 200 }) : ''}<div class="list flat">${[...l].reverse().map((m) => `<div class="row-btn"><span class="grow"><b>${num(m.value, 1)} ${unit}</b><small>${date(m.date, 'dayY')}</small></span><button type="button" class="icon-btn" data-a="del" data-id="${m.id}" aria-label="Eintrag vom ${date(m.date, 'dayY')} löschen">${ic('trash')}</button></div>`).join('')}</div>`; };
  return openSheet({
    title: label, full: true, html: `<button type="button" class="btn soft" data-a="new">${ic('plus')}Wert eintragen</button><div data-out>${body()}</div>`,
    on: {
      new: async (el) => { const d = el.closest('dialog'); if (await enter(id)) $('[data-out]', d).innerHTML = body(); },
      del: (el, e, close) => { const m = measuresOf(id).find((x) => x.id === el.dataset.id), out = el.closest('[data-out]'); removeMeasure(m.id); if (!measuresOf(id).length) close(); else out.innerHTML = body(); toast('Eintrag gelöscht', { label: 'Rückgängig', run: () => { saveMeasure(m); if (out.isConnected) out.innerHTML = body(); else refresh(); } }); },
    },
  });
}

export function bodyView() {
  const w = measuresOf('weight'), t = trend(w.filter((m) => m.date > Date.now() - 60 * DAY).map((m) => [m.date, m.value]), 3), have = BODY.filter(([id]) => measuresOf(id).length), rest = BODY.filter(([id]) => !measuresOf(id).length), last = w.at(-1);
  const row = (b) => { const l = measuresOf(b[0]), a = l.at(-1), ref = l.findLast((m) => m.date <= a.date - 25 * DAY) || (l.length > 1 ? l[0] : null), diff = ref ? a.value - ref.value : 0; return `<button type="button" class="trend-row" data-a="open" data-id="${b[0]}"><span class="grow"><b>${b[1]}</b><small>${date(a.date, 'dayY')}</small></span>${spark(l.slice(-20).map((m) => m.value))}<em>${num(a.value, 1)} ${b[2]}${ref ? `<small>${diff > 0 ? '+' : diff < 0 ? '−' : '±'}${num(Math.abs(diff), 1)} seit ${date(ref.date, 'short')}</small>` : ''}</em></button>`; };
  return {
    title: 'Körpermaße', back: '/fortschritt', actions: `<button type="button" class="icon-btn" data-a="add" aria-label="Messung eintragen">${ic('plus')}</button>`,
    html: `${have.length ? '' : empty('scale', 'Trag dein Gewicht zwei- bis dreimal pro Woche morgens ein. Der Trend zählt, nicht der einzelne Tag.')}
      ${w.length > 1 ? `<section class="card"><h3>Körpergewicht</h3>${lineChart(w.map((m) => [m.date, m.value]), { unit: 'kg', digits: 1, label: 'Körpergewicht', height: 200 })}${t ? `<p class="trend">${t.perWeek > 0 ? '+' : '−'}${num(Math.abs(t.perWeek), 2)} kg pro Woche, das sind ${num(Math.abs(t.perWeek / last.value) * 100, 1)} % deines Gewichts</p>` : ''}</section><div class="list">${link('/wissen/aufbau-diaet', 'book', 'Wie schnell zu- oder abnehmen?')}</div>` : ''}
      ${have.length ? `<div class="card pad0">${have.map(row).join('')}</div>` : ''}
      <button type="button" class="btn primary big" data-a="add">Messung eintragen</button>
      ${have.length && rest.length ? `<p class="hint">Noch ohne Wert: ${rest.map((b) => b[1]).join(', ')}.</p>` : ''}`,
    on: { add: async () => { if (await enter()) refresh(); }, open: async (el) => { await detail(BODY.find((b) => b[0] === el.dataset.id)); refresh(); } },
  };
}
