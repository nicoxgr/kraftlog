// Log: calendar, all workouts by month, a single workout.

import { S, exercise, workoutById, removeWorkout, saveWorkout, on } from '../store.js';
import { date, dayStart, addDays, plural, esc, num } from '../format.js';
import { fromWorkout } from '../session.js';
import { muscleSets } from '../calc.js';
import { go, back } from '../nav.js';
import { $ } from '../ui/dom.js';
import { ic } from '../ui/icons.js';
import { bodyMap } from '../ui/body.js';
import { menu, confirm, toast } from '../ui/sheet.js';
import { workoutCard, workoutStats, stats, setLines, muscleBars, heat, begin, asTemplate, shareWorkout, empty, head, planCard } from '../ui/parts.js';

const PAGE = 20;
let shown = PAGE, month = null;
const monthOf = (t) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); };
const step = (t, n) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth() + n, 1).getTime(); };

function calendar() {
  const from = month, d = new Date(from), days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), lead = (d.getDay() + 6) % 7, today = dayStart(Date.now()), done = new Set(S.workouts.map((w) => dayStart(w.start))), now = monthOf(Date.now()), first = monthOf(S.workouts.at(-1)?.start ?? now);
  const cells = Array.from({ length: days }, (_, i) => { const t = dayStart(addDays(from, i)), cls = t === today ? ' class="now"' : ''; return done.has(t) ? `<button type="button"${cls} data-a="day" data-t="${t}" aria-label="Training am ${date(t, 'long')}"><i>${i + 1}</i></button>` : `<span${cls}><i>${i + 1}</i></span>`; });
  const n = S.workouts.filter((w) => w.start >= from && w.start < step(from, 1)).length;
  return `<div class="cal-h"><button type="button" class="icon-btn" data-a="cal" data-v="-1" aria-label="Voriger Monat"${from <= first ? ' disabled style="opacity:.3"' : ''}>${ic('back')}</button><span class="center"><b>${date(from, 'month')}</b><br><small class="muted">${plural(n, 'Training', 'Trainings')}</small></span><button type="button" class="icon-btn" data-a="cal" data-v="1" aria-label="Nächster Monat"${from >= now ? ' disabled style="opacity:.3"' : ''}>${ic('next')}</button></div><div class="cal-g">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((x) => `<small>${x}</small>`).join('')}${'<span></span>'.repeat(lead)}${cells.join('')}</div>`;
}
/** Cards from index a to b with a heading per month. */
function rows(a, b) {
  return S.workouts.slice(a, b).map((w, i) => {
    const m = monthOf(w.start), prev = S.workouts[a + i - 1], n = !prev || monthOf(prev.start) !== m ? S.workouts.filter((x) => monthOf(x.start) === m).length : 0;
    return `${n ? `<h2 class="month">${date(m, 'month')}<small>${plural(n, 'Training', 'Trainings')}</small></h2>` : ''}${workoutCard(w)}`;
  }).join('');
}

export function logView() {
  month ??= monthOf(Date.now());
  const all = S.workouts.length;
  return {
    title: 'Verlauf', actions: `<a class="icon-btn" href="#/log/neu" aria-label="Training nachtragen">${ic('plus')}</a>`,
    html: all ? `<section class="card cal" data-cal>${calendar()}</section>${rows(0, shown)}<div class="pageing" data-end>${shown < all ? '<span class="hint">Lädt …</span>' : `<span class="hint">${plural(all, 'Training', 'Trainings')} seit ${date(S.workouts.at(-1).start, 'month')}</span>`}</div>`
      : `${empty('history', 'Hier erscheint jedes Training mit allen Sätzen.')}<div class="stack"><a class="btn primary big" href="#/einstellungen">Aus Strong importieren</a><a class="btn soft big" href="#/log/neu">Training nachtragen</a></div>`,
    on: {
      cal: (el) => { month = step(month, +el.dataset.v); el.closest('[data-cal]').innerHTML = calendar(); },
      day: async (el) => { const l = S.workouts.filter((w) => dayStart(w.start) === +el.dataset.t); const id = l.length > 1 ? await menu(date(+el.dataset.t, 'long'), l.map((w) => ({ id: w.id, label: w.name, sub: date(w.start, 'time') }))) : l[0].id; if (id) go(`/verlauf/${id}`); },
    },
    mount(page) {
      const end = $('[data-end]', page);
      if (!end) return;
      const io = new IntersectionObserver(([x]) => { if (!x.isIntersecting || shown >= all) return; end.insertAdjacentHTML('beforebegin', rows(shown, shown + PAGE)); shown += PAGE; if (shown >= all) end.innerHTML = `<span class="hint">${plural(all, 'Training', 'Trainings')} seit ${date(S.workouts.at(-1).start, 'month')}</span>`; else { io.unobserve(end); io.observe(end); } }, { rootMargin: '900px' });
      io.observe(end);
      return () => io.disconnect();
    },
  };
}

export function entryView({ id }) {
  const w = workoutById(id);
  if (!w) return null;
  const sets = muscleSets(w.items, exercise), again = () => begin(() => fromWorkout(w));
  const letters = new Map(); for (const it of w.items) if (it.ss && !letters.has(it.ss)) letters.set(it.ss, letters.size + 1);
  return {
    title: w.name, back: '/verlauf',
    actions: `<button type="button" class="icon-btn" data-a="share" aria-label="Training teilen">${ic('share')}</button><button type="button" class="icon-btn" data-a="menu" aria-label="Mehr">${ic('more')}</button>`,
    html: `<section class="card"><p class="muted center" style="margin-bottom:12px">${date(w.start, 'long')}<br>${date(w.start, 'time')} bis ${date(w.end, 'time')}</p>${stats(workoutStats(w))}</section>
      ${w.note ? `<div class="ex-note" style="margin:0;width:100%">${ic('note')}<span>${esc(w.note)}</span></div>` : ''}
      ${planCard(w)}
      ${w.items.map((it) => { const e = exercise(it.ex), n = letters.get(it.ss); return `<section class="card log-ex${n ? ` ss ss-${((n - 1) % 6) + 1}` : ''}"><a href="#/uebung/${it.ex}"><span class="grow">${esc(e.name)}</span>${n ? `<span class="badge">Supersatz${letters.size > 1 ? ` ${String.fromCharCode(64 + n)}` : ''}</span>` : ''}</a>${it.was ? `<p class="hint">Statt ${esc(exercise(it.was).name)}</p>` : ''}${it.note ? `<p class="hint">${esc(it.note)}</p>` : ''}<div>${setLines(it.sets, e.kind)}</div></section>`; }).join('')}
      ${Object.keys(sets).length ? `${head('Trainierte Muskeln')}<section class="card">${bodyMap(heat(sets, 8))}${muscleBars(sets)}</section>` : ''}
      <div class="stack"><button type="button" class="btn primary big" data-a="again">${ic('rotate')}Nochmal trainieren</button></div>`,
    on: {
      share: () => shareWorkout(w), again,
      menu: async () => {
        const p = await menu(w.name, [{ id: 'edit', label: 'Bearbeiten', icon: 'edit' }, { id: 'again', label: 'Nochmal trainieren', icon: 'rotate' }, { id: 'tpl', label: 'Als Vorlage speichern', icon: 'copy' }, { id: 'share', label: 'Teilen', icon: 'share' }, { id: 'del', label: 'Löschen', icon: 'trash', danger: true }]);
        if (p === 'edit') go(`/log/${w.id}`); if (p === 'again') again(); if (p === 'tpl') asTemplate(w); if (p === 'share') shareWorkout(w);
        if (p === 'del' && (await confirm('Training löschen?', `${w.name} vom ${date(w.start, 'dayY')} mit ${plural(num(w.items.reduce((a, it) => a + it.sets.length, 0), 0), 'Satz', 'Sätzen')}.`, 'Löschen'))) { removeWorkout(w.id); back('/verlauf'); toast('Training gelöscht', { label: 'Rückgängig', run: () => { saveWorkout(w); go(`/verlauf/${w.id}`); } }, 8000); }
      },
    },
  };
}
