// Full screen sheet to choose exercises for a workout or template.

import { openSheet } from './sheet.js';
import { mountList, freshState } from './exlist.js';
import { $ } from './dom.js';
import { esc, plural } from '../format.js';
import { ic } from './icons.js';

/** Resolves with { ids, ss } or undefined. multi: several exercises at once, ss: joined as a superset. */
export function pickExercises({ title = 'Übung hinzufügen', multi = true, part = null } = {}) {
  const selected = [], state = { ...freshState(), part };
  return openSheet({
    title, full: true, cls: 'picker', html: '<div data-root></div>',
    head: `<button type="button" class="icon-btn" data-a="create" aria-label="Eigene Übung anlegen">${ic('plus')}</button>`,
    on: {
      add: (el, e, close) => close({ ids: selected, ss: false }),
      ss: (el, e, close) => close({ ids: selected, ss: true }),
      create: async (el, e, close) => { const { editCustom } = await import('./custom.js'); const c = await editCustom({ name: state.q }); if (c) close({ ids: [...selected, c.id], ss: false }); },
    },
    mount(d, close) {
      const bar = document.createElement('div');
      bar.className = 'sheet-bar'; bar.hidden = true; $('.sheet-in', d).append(bar);
      const list = mountList($('[data-root]', d), state, {
        selected,
        empty: `<button type="button" class="btn soft" data-a="create">${ic('plus')}Eigene Übung anlegen</button>`,
        onTap(id) {
          if (!multi) return close({ ids: [id], ss: false });
          const i = selected.indexOf(id);
          if (i >= 0) selected.splice(i, 1); else selected.push(id);
          bar.hidden = !selected.length;
          bar.innerHTML = `${selected.length > 1 ? `<button type="button" class="btn soft" data-a="ss">${ic('link')}Als Supersatz</button>` : ''}<button type="button" class="btn primary" data-a="add">${esc(plural(selected.length, 'Übung', 'Übungen'))} hinzufügen</button>`;
        },
        async onInfo(id) { const { exerciseSheet } = await import('./exdetail.js'); exerciseSheet(id); },
      });
      return list.destroy;
    },
  });
}
