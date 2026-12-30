// Replacing an exercise: what fits best first, the whole list one tap away.

import { exercise, allExercises, usedExercises, lastSession, pref } from '../store.js';
import { alternatives } from '../similar.js';
import { topSet, setText } from '../settext.js';
import { esc } from '../format.js';
import { ic } from './icons.js';
import { thumb } from './thumb.js';
import { partKey, gearOf } from './exlist.js';
import { openSheet } from './sheet.js';
import { pickExercises } from './picker.js';

const all = async (e) => (await pickExercises({ title: 'Übung ersetzen', multi: false, part: partKey(e) }))?.ids[0];

/** Resolves with the id of the replacement. was: planned exercise, skip: already in the workout, docId: entry being edited, note: text on top. */
export async function swapSheet({ ex, was, skip = [], docId, note = '' }) {
  const e = exercise(ex), plan = was && exercise(was), used = new Map(usedExercises().map((u) => [u.id, u.count]));
  const list = alternatives(plan || e, allExercises(), { uses: (id) => used.get(id) || 0, fav: (id) => !!pref(id).fav, skip: [...skip, ex], n: 8 });
  if (!list.length && !plan) return all(e);
  const row = (x) => {
    const last = lastSession(x.id, docId), top = last && topSet(last.sets, x.kind);
    return `<div class="ex-row"><button type="button" class="ex-main" data-a="pick" data-id="${x.id}">${thumb(x)}<span class="grow"><b>${esc(x.name)}</b><small>${esc(gearOf(x))}${top ? ` · zuletzt ${setText(top, x.kind)}` : ''}</small></span></button><button type="button" class="icon-btn" data-a="info" data-id="${x.id}" aria-label="Ausführung ansehen: ${esc(x.name)}">${ic('info')}</button></div>`;
  };
  const id = await openSheet({
    title: 'Übung ersetzen', cls: 'swap',
    html: `${note ? `<p class="hint">${esc(note)}</p>` : ''}${plan ? `<h3 class="list-h">Geplant</h3>${row(plan)}` : ''}${list.length ? `<h3 class="list-h">Passt statt ${esc((plan || e).name)}</h3>${list.map(row).join('')}` : ''}<button type="button" class="btn soft" data-a="all">${ic('search')}Alle Übungen</button>`,
    on: {
      pick: (el, ev, close) => close(el.dataset.id), all: (el, ev, close) => close('*'),
      info: async (el) => { const { exerciseSheet } = await import('./exdetail.js'); exerciseSheet(el.dataset.id); },
    },
  });
  return id === '*' ? all(e) : id;
}
