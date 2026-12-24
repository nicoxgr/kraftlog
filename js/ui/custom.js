// Form for own exercises.

import { saveCustom, exercise, allExercises } from '../store.js';
import { MUSCLES, GEAR, BY_ID, levels } from '../../data/exercises.js';
import { esc, fold } from '../format.js';
import { openSheet, menu, toast } from './sheet.js';
import { $, toggle } from './dom.js';
import { ic } from './icons.js';
import { bodyMap } from './body.js';

const KINDS = { w: ['Gewicht und Wdh.', 'Zum Beispiel Bankdrücken'], b: ['Körpergewicht und Wdh.', 'Zusatzgewicht möglich, zum Beispiel Klimmzüge'], a: ['Mit Unterstützung', 'Gegengewicht an der Maschine'], r: ['Nur Wdh.', 'Ohne Gewicht'], t: ['Zeit', 'Zum Beispiel Unterarmstütz'], tw: ['Gewicht und Zeit', 'Haltearbeit mit Zusatzgewicht'], d: ['Strecke und Zeit', 'Zum Beispiel Laufen'], dw: ['Gewicht und Strecke', 'Zum Beispiel Farmer’s Walk'] };

/** Creates or edits an own exercise. Resolves with the record or undefined. */
export function editCustom(old = {}) {
  const c = { gear: 'ma', kind: 'w', uni: false, primary: [], secondary: [], ...old, name: old.name || '' }, isNew = !old.id;
  const muscles = () => Object.entries(MUSCLES).map(([m, l]) => { const p = c.primary.includes(m), s = c.secondary.includes(m); return `<button type="button" class="pick${p || s ? ' on' : ''}" data-a="muscle" data-m="${m}" aria-label="${l}: ${p ? 'Hauptmuskel' : s ? 'Hilfsmuskel' : 'nicht gewählt'}">${l}<small>${p ? 'Haupt' : s ? 'Hilfe' : ' '}</small></button>`; }).join('');
  const select = (a, label, value, icon) => `<div class="field"><span>${label}</span><button type="button" class="select" data-a="${a}">${ic(icon)}<span class="grow">${esc(value)}</span>${ic('down')}</button></div>`;
  const draw = (d) => {
    $('[data-sel]', d).innerHTML = `<div class="two">${select('gear', 'Gerät', GEAR[c.gear], 'dumbbell').replace(ic('dumbbell'), '')}${select('kind', 'Eintragen', KINDS[c.kind][0], 'edit').replace(ic('edit'), '')}</div>${select('like', 'Ähnliche Übung für Animation und Anleitung', c.like ? exercise(c.like).name : 'Keine gewählt', 'play')}<div class="list flat" style="margin:0">${toggle('uni', c.uni, 'Seiten einzeln', 'Links und rechts getrennt eintragen')}</div>`;
    $('[data-map]', d).innerHTML = bodyMap(levels(c)); $('[data-mus]', d).innerHTML = muscles();
  };
  let el;
  return openSheet({
    title: isNew ? 'Eigene Übung' : 'Übung bearbeiten', full: true,
    html: `<label class="field"><span>Name</span><input name="name" maxlength="70" autocomplete="off" value="${esc(c.name)}"></label><div class="form" data-sel></div><div class="field"><span>Muskeln: einmal tippen für Hauptmuskel, zweimal für Hilfsmuskel</span><div data-map></div><div class="grid-3" data-mus></div></div><button type="button" class="btn primary big" data-a="save">Speichern</button>`,
    on: {
      gear: async () => { const v = await menu('Gerät', Object.entries(GEAR).map(([id, label]) => ({ id, label, on: id === c.gear }))); if (v) { c.gear = v; draw(el); } },
      kind: async () => { const v = await menu('Was trägst du ein?', Object.entries(KINDS).map(([id, [label, sub]]) => ({ id, label, sub, on: id === c.kind }))); if (v) { c.kind = v; draw(el); } },
      uni: () => { c.uni = !c.uni; draw(el); },
      like: async () => {
        const { pickExercises } = await import('./picker.js'), r = await pickExercises({ title: 'Ähnliche Übung', multi: false }), e = r && BY_ID[r.ids[0]];
        if (!e) return;
        c.like = e.id; if (!c.primary.length) { c.primary = [...e.primary]; c.secondary = [...e.secondary]; if (isNew) Object.assign(c, { gear: e.gear, kind: e.kind, uni: e.uni }); }
        draw(el);
      },
      muscle: (b) => { const m = b.dataset.m, p = c.primary.includes(m), s = c.secondary.includes(m); c.primary = c.primary.filter((x) => x !== m); c.secondary = c.secondary.filter((x) => x !== m); if (!p && !s) c.primary.push(m); else if (p) c.secondary.push(m); draw(el); },
      save: (b, e, close) => {
        const name = $('input[name=name]', el).value.trim();
        if (!name) { toast('Gib der Übung einen Namen.'); return $('input[name=name]', el).focus(); }
        if (!c.primary.length) return toast('Wähl mindestens einen Hauptmuskel.');
        if (allExercises().some((x) => x.id !== c.id && fold(x.name) === fold(name))) return toast('Eine Übung mit diesem Namen gibt es schon.');
        close(saveCustom({ ...c, name }));
      },
    },
    mount(d) { el = d; draw(d); if (!c.name) setTimeout(() => $('input[name=name]', d)?.focus(), 250); },
  });
}
