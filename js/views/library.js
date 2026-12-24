// Exercise tab and the page of a single exercise.

import { exercise, S } from '../store.js';
import { EXERCISES } from '../../data/exercises.js';
import { mountList, freshState } from '../ui/exlist.js';
import { mountDetail, exActions, exHandlers } from '../ui/exdetail.js';
import { editCustom } from '../ui/custom.js';
import { go, back } from '../nav.js';
import { $ } from '../ui/dom.js';
import { ic } from '../ui/icons.js';

const state = freshState();

export function libraryView() {
  const create = async () => { const c = await editCustom({ name: state.q }); if (c) go(`/uebung/${c.id}`); };
  return {
    title: 'Übungen', actions: `<button type="button" class="icon-btn" data-a="create" aria-label="Eigene Übung anlegen">${ic('plus')}</button>`,
    html: '<div data-root></div>', on: { create },
    mount: (page) => mountList($('[data-root]', page), state, { onTap: (id) => go(`/uebung/${id}`), empty: `<button type="button" class="btn soft" data-a="create">${ic('plus')}Eigene Übung anlegen</button>` }).destroy,
  };
}

const tabs = new Map();
export function exerciseView({ id }) {
  const e = exercise(id); let d;
  if (!e.group && !S.customs.has(id)) return null;
  return {
    title: e.name, back: '/uebungen', cls: 'ex-page', actions: exActions(id), html: '<div data-root></div>',
    on: exHandlers(id, () => { d.redraw(); $('#topbar h1').textContent = exercise(id).name; }, () => back('/uebungen')),
    mount: (page) => { d = mountDetail($('[data-root]', page), id, tabs.get(id)); return () => { const t = $('[data-tabs] [aria-checked=true]', page)?.dataset.v; if (t) tabs.set(id, t); d.destroy(); }; },
  };
}
export const total = EXERCISES.length;
