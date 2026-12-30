// The running workout and the summary after it.

import { S, exercise, saveActive, saveTemplate, templateById, templateOf, workoutById, emit, on } from '../store.js';
import { Editor, goalOf } from '../editor.js';
import { progress, openSets, doneSets, toTemplate, differs, planned, fieldsOf, fill } from '../session.js';
import { elapsed, finish, discard, startRest, shiftRest, stopRest, restNow } from '../live.js';
import { totals, muscleSets } from '../calc.js';
import { clock, esc, plural, date, mass, num } from '../format.js';
import { badgeText, setText } from '../settext.js';
import { go, back } from '../nav.js';
import { $ } from '../ui/dom.js';
import { ic } from '../ui/icons.js';
import { bodyMap } from '../ui/body.js';
import { ask, confirm, promptText, toast, hideToast } from '../ui/sheet.js';
import { restSheet } from '../ui/tools.js';
import { stats, workoutStats, recordSets, muscleBars, heat, head, asTemplate, shareWorkout, planCard } from '../ui/parts.js';

let lastRest = 120;
/** Seconds until the template can be changed after a workout, so that nobody does it by accident. */
const WAIT = 5;

export function workoutView() {
  const w = S.active;
  let ed;
  const noteHtml = () => (w.note ? `<button type="button" class="ex-note" data-a="wnote">${ic('note')}<span>${esc(w.note)}</span></button>` : `<button type="button" class="btn ghost" data-a="wnote">${ic('note')}Notiz zum Training</button>`);
  const quit = async () => {
    if (doneSets(w) && !(await confirm('Training verwerfen?', `${plural(doneSets(w), 'eingetragener Satz geht', 'eingetragene Sätze gehen')} verloren.`, 'Verwerfen'))) return;
    ed.close(); const old = w; discard(); go('/', { replace: true });
    toast('Training verworfen', { label: 'Rückgängig', run: async () => { const { start } = await import('../live.js'); start(old); go('/workout'); } }, 8000);
  };
  const end = async () => {
    ed.close(); ed.stopWatch();
    const open = openSets(w), done = doneSets(w); let tidied;
    if (!done && !w.items.some((it, i) => it.sets.some((s, j) => ready(i, j)))) {
      const a = await ask('Noch kein Satz abgehakt', 'Ohne Sätze gibt es nichts zu speichern.', [{ id: 'stay', label: 'Weiter trainieren', cls: 'primary' }, { id: 'quit', label: 'Training verwerfen', cls: 'danger' }]);
      if (a === 'quit') quit();
      return;
    }
    if (open) {
      const a = await ask(`${plural(open, 'Satz ist', 'Sätze sind')} noch offen`, 'Offene Sätze werden nicht gespeichert.', [...(done ? [{ id: 'skip', label: 'Offene weglassen und beenden', cls: 'primary' }] : []), { id: 'all', label: 'Alle abhaken und beenden', cls: done ? 'soft' : 'primary' }, { id: 'stay', label: 'Weiter trainieren', cls: 'soft' }]);
      if (a !== 'skip' && a !== 'all') return;
      if (a === 'all') {
        // forgotten for hours: the time of the last real set counts, not the moment of tidying up
        const now = Date.now(), last = Math.max(0, ...w.items.flatMap((it) => it.sets.map((s) => s.done || 0))), at = last && now - last > 45 * 60000 ? last : !last && now - w.start > 4 * 36e5 ? w.start + 59 * 60000 : now;
        tidied = at;
        w.items.forEach((it, i) => { const h = ed.hints(i), k = exercise(it.ex).kind; it.sets.forEach((s, j) => { if (!s.done && fill(s, h[j], fieldsOf(it, k), k)) s.done = at; }); });
      }
      if (!doneSets(w)) return toast('Ohne Werte lässt sich kein Satz abhaken.');
    }
    const saved = finish(tidied); hideToast();
    go(`/fertig/${saved.id}`, { replace: true });
  };
  /** Would this open set count with the suggested values? */
  const ready = (i, j) => { const it = w.items[i], k = exercise(it.ex).kind; return fill({ ...it.sets[j] }, ed.hints(i)[j], fieldsOf(it, k), k); };

  return {
    title: 'Training', tabs: false, cls: 'live',
    head: `<button type="button" class="icon-btn" data-a="min" aria-label="Minimieren">${ic('down')}</button><button type="button" class="w-title" data-a="rename"><b>${esc(w.name)}</b><small><span data-time></span> · <span data-prog></span></small></button><button type="button" class="icon-btn pill" data-a="timer" aria-label="Pause starten"></button><button type="button" class="btn primary slim" data-a="end">Beenden</button><i class="w-bar"></i>`,
    html: `<div data-ed></div><button type="button" class="btn soft big" data-a="add">${ic('plus')}Übung hinzufügen</button><div class="w-foot"><div data-note>${noteHtml()}</div><button type="button" class="btn ghost danger" data-a="quit">Training verwerfen</button></div>
      <div class="dock" hidden role="group" aria-label="Pause"><i class="dock-bar"></i><button type="button" class="icon-btn txt" data-a="less" aria-label="15 Sekunden weniger">−15</button><button type="button" class="dock-t" data-a="timer" aria-label="Pause einstellen"><b></b><small></small></button><button type="button" class="icon-btn txt" data-a="more" aria-label="15 Sekunden mehr">+15</button><button type="button" class="btn soft slim" data-a="skip">Weiter</button></div>`,
    on: {
      min: () => back('/'), end, quit, add: () => ed.add(),
      rename: async () => { ed.close(); const n = await promptText('Name des Trainings', { value: w.name, max: 60 }); if (n) { w.name = n; saveActive(); $('.w-title b').textContent = n; } },
      wnote: async (el) => { ed.close(); const t = await promptText('Notiz zum Training', { value: w.note || '', label: 'Notiz', long: true, max: 600 }); if (t !== undefined) { if (t) w.note = t; else delete w.note; saveActive(); el.parentElement.innerHTML = noteHtml(); } },
      timer: async () => { ed.close(); const r = await restSheet(restNow() ? Math.ceil(restNow().left) : lastRest, { title: 'Pausentimer' }); if (!r) return; if (r.sec) { lastRest = r.sec; startRest(r.sec); } else stopRest(); },
      less: () => shiftRest(-15), more: () => shiftRest(15), skip: () => stopRest(),
    },
    mount(page, bar) {
      const time = $('[data-time]', bar), prog = $('[data-prog]', bar), line = $('.w-bar', bar), pill = $('.pill', bar), dock = $('.dock', page), dt = $('.dock-t b', dock), dn = $('.dock-t small', dock), db = $('.dock-bar', dock);
      const count = () => { const p = progress(w); prog.textContent = p.all ? `${p.done} von ${p.all} Sätzen` : 'noch keine Sätze'; line.style.width = `${p.all ? (p.done / p.all) * 100 : 0}%`; };
      const tick = () => {
        if (S.active !== w) return;
        time.textContent = clock(elapsed() / 1000);
        const r = restNow(); dock.hidden = !r; document.documentElement.classList.toggle('has-dock', !!r);
        pill.classList.toggle('on', !!r); pill.innerHTML = r ? clock(Math.ceil(r.left)) : ic('timer');
        if (r) { dt.textContent = clock(Math.ceil(r.left)); dn.textContent = r.kind === 'mini' ? 'Kurze Pause' : `Pause von ${clock(Math.round(r.total))}`; db.style.transform = `scaleX(${r.part})`; dock.classList.toggle('low', r.left <= 5); }
      };
      ed = new Editor($('[data-ed]', page), w, { mode: 'live', changed: () => { saveActive(); count(); }, finished: () => toast('Alle Sätze geschafft', { label: 'Beenden', run: end }, 12000) });
      count(); tick();
      const offs = [on('tick', tick), on('rest', tick)];
      return () => { offs.forEach((f) => f()); ed.destroy(); document.documentElement.classList.remove('has-dock'); if (S.active === w) emit('active'); };
    },
  };
}

// ---------- Summary ----------
export function doneView({ id }) {
  const w = workoutById(id);
  if (!w) return null;
  const nth = S.workouts.filter((x) => x.start <= w.start).length, recs = recordSets(w), t = w.tpl && templateById(w.tpl), sets = muscleSets(w.items, exercise);
  const own = templateOf(w), before = S.workouts.find((x) => x.start < w.start && (own ? templateOf(x) === own : x.name === w.name)), v = totals(w, exercise).volume, v0 = before && totals(before, exercise).volume;
  const diff = v && v0 ? Math.round((v / v0 - 1) * 100) : null;
  const changed = t && differs(w, t);
  return {
    title: 'Geschafft', back: '/', cls: 'done-page',
    actions: `<button type="button" class="icon-btn" data-a="share" aria-label="Training teilen">${ic('share')}</button>`,
    html: `<section class="card finish"><i class="medal">${ic('trophy')}</i><h2>${esc(w.name)}</h2><p class="muted">Dein ${num(nth, 0)}. Training · ${date(w.start, 'long')}</p>${stats(workoutStats(w))}${diff !== null ? `<p class="trend ${diff >= 0 ? 'up' : 'down'}">${ic(diff >= 0 ? 'arrowUp' : 'arrowDown')}${Math.abs(diff)} % ${diff >= 0 ? 'mehr' : 'weniger'} Volumen als am ${date(before.start, 'short')} (${mass(v0)})</p>` : ''}</section>
      ${planCard(w, { swaps: true, foot: t ? `Deine Vorlage „${t.name}“ bleibt, wie sie ist.` : '' })}
      ${changed ? `<section class="card keep-card" data-tpl><b>Vorlage „${esc(t.name)}“ anpassen?</b><p class="muted">Du hast heute andere Übungen oder Sätze gemacht als geplant.${w.items.some((it) => it.pos) ? ' Getauschte Übungen und die Reihenfolge ändern sich dabei nicht.' : ''}</p><button type="button" class="btn primary big" data-a="keep">Nein, so lassen</button><button type="button" class="btn ghost slim" data-a="update" disabled>Ja, ändern<span data-wait> (${WAIT})</span></button></section>` : ''}
      ${recs.length ? `${head(plural(recs.length, 'neuer Rekord', 'neue Rekorde'))}<div class="list">${recs.map(({ it, s, keys }) => { const e = exercise(it.ex); return `<a class="row-btn" href="#/uebung/${it.ex}">${ic('trophy', 'gold')}<span class="grow"><b>${esc(e.name)}</b><small>${esc(badgeText(keys[0], s, e.kind))}</small></span><em>${setText(s, e.kind)}</em></a>`; }).join('')}</div>` : ''}
      ${Object.values(sets).some(Boolean) ? `${head('Trainierte Muskeln')}<section class="card">${bodyMap(heat(sets, 6))}${muscleBars(sets)}</section>` : ''}
      <div class="stack">${w.tpl ? '' : `<button type="button" class="btn soft" data-a="tpl">${ic('copy')}Als Vorlage speichern</button>`}<a class="btn soft" href="#/verlauf/${w.id}">Alle Sätze ansehen</a><a class="btn primary" href="#/">Fertig</a></div>`,
    on: {
      share: () => shareWorkout(w), tpl: async (el) => { if (await asTemplate(w)) el.remove(); },
      keep: (el) => el.closest('[data-tpl]').remove(),
      update: (el) => { const old = t; saveTemplate(toTemplate(planned(w), goalOf, (x) => exercise(x).kind, t)); el.closest('[data-tpl]').remove(); toast('Vorlage aktualisiert', { label: 'Rückgängig', run: () => saveTemplate(old) }); },
    },
    mount(page) {
      const card = $('[data-tpl]', page); if (!card) return undefined;
      let left = WAIT, timer;
      // counts only once the question is on the screen
      const seen = new IntersectionObserver((l) => {
        if (!l.some((x) => x.isIntersecting)) return;
        seen.disconnect();
        timer = setInterval(() => { left--; const n = $('[data-wait]', card); if (left > 0) n.textContent = ` (${left})`; else { clearInterval(timer); n.remove(); $('[data-a=update]', card).disabled = false; } }, 1000);
      }, { threshold: 0.6 });
      seen.observe(card);
      return () => { seen.disconnect(); clearInterval(timer); };
    },
  };
}
