// Bottom sheets on <dialog>: focus stays inside, Escape and a tap outside close it.

import { esc } from '../format.js';
import { ic } from './icons.js';
import { actions, $ } from './dom.js';

const open = new Set();

/**
 * openSheet({ title, html, cls, on: { action: (el, event, close) }, mount(root, close), full })
 * Resolves with the value passed to close(), undefined when dismissed.
 */
export function openSheet({ title, html, cls = '', on = {}, mount, full = false, head = '' }) {
  return new Promise((resolve) => {
    const d = document.createElement('dialog');
    d.className = `sheet ${full ? 'full' : ''} ${cls}`;
    d.setAttribute('aria-label', title || 'Auswahl');
    d.innerHTML = `<div class="sheet-in">${title === undefined ? '' : `<header class="sheet-head"><h2>${esc(title)}</h2>${head}<button type="button" class="icon-btn" data-a="close" aria-label="Schließen">${ic('x')}</button></header>`}<div class="sheet-body">${html}</div></div>`;
    document.body.append(d);
    let value, gone = false, cleanup;
    const close = (v) => {
      if (gone) return;
      gone = true; value = v; open.delete(close);
      cleanup?.();
      const end = () => { const m = $('#msg', d); if (m) document.body.append(m); d.close(); d.remove(); if (!open.size) document.documentElement.classList.remove('modal'); resolve(value); };
      d.classList.add('out');
      const t = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 170;
      if (t) setTimeout(end, t); else end();
    };
    // a closing sheet takes no more taps, and one that began before the sheet was there does not count
    let downOutside = false, down = false;
    const born = Date.now(), live = (f) => (el, e) => { if (!gone && (down || !e.detail || Date.now() - born > 400)) f(el, e, close); };
    actions(d, { close: live(() => close()), ...Object.fromEntries(Object.entries(on).map(([k, f]) => [k, live(f)])) });
    d.addEventListener('pointerdown', (e) => { down = true; downOutside = e.target === d; });
    d.addEventListener('click', (e) => { if (e.target === d && downOutside) close(); });
    d.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
    open.add(close);
    document.documentElement.classList.add('modal');
    d.showModal();
    // the first control would get a focus ring, the sheet itself is a calmer start
    const inner = $('.sheet-in', d); inner.tabIndex = -1; inner.focus({ preventScroll: true });
    cleanup = mount?.(d, close);
  });
}
export const closeSheets = () => { for (const c of [...open]) c(); };
export const sheetOpen = () => open.size > 0;

/** items: [{ id, label, icon, sub, danger, on, hidden }] resolves with the id */
export const menu = (title, items) => openSheet({
  title, cls: 'menu',
  html: `<div class="menu-list">${items.filter((x) => x && !x.hidden).map((x) => `<button type="button" class="menu-row${x.danger ? ' danger' : ''}" data-a="pick" data-id="${x.id}">${x.icon ? ic(x.icon) : ''}<span class="grow"><b>${esc(x.label)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</span>${x.on ? ic('check', 'on') : ''}</button>`).join('')}</div>`,
  on: { pick: (el, e, close) => close(el.dataset.id) },
});

/** Resolves with the id of the pressed button, undefined when dismissed. */
export const ask = (title, text, buttons, html = '') => openSheet({
  title, cls: 'ask',
  html: `${text ? `<p class="muted">${esc(text)}</p>` : ''}${html}<div class="stack">${buttons.map((b) => `<button type="button" class="btn ${b.cls || ''}" data-a="pick" data-id="${b.id}">${esc(b.label)}</button>`).join('')}</div>`,
  on: { pick: (el, e, close) => close(el.dataset.id) },
});
export const confirm = async (title, text, yes, danger = true) => (await ask(title, text, [{ id: 'yes', label: yes, cls: danger ? 'danger' : 'primary' }, { id: 'no', label: 'Abbrechen', cls: 'soft' }])) === 'yes';

export const promptText = (title, { value = '', label = 'Name', ok = 'Speichern', long = false, max = 80, hint = '' } = {}) => openSheet({
  title, cls: 'ask',
  html: `<form class="stack"><label class="field"><span>${esc(label)}</span>${long ? `<textarea name="v" rows="4" maxlength="${max}">${esc(value)}</textarea>` : `<input name="v" type="text" maxlength="${max}" value="${esc(value)}" autocomplete="off" enterkeyhint="done">`}</label>${hint ? `<p class="hint">${esc(hint)}</p>` : ''}<button class="btn primary">${esc(ok)}</button></form>`,
  mount(d, close) {
    const f = $('form', d), i = f.elements.v;
    f.onsubmit = (e) => { e.preventDefault(); close(i.value.trim()); };
    i.focus(); if (!long) i.select();
  },
});

let toastTimer = null;
/** Short message at the bottom. action: { label, run } */
export function toast(text, action, ms = 4000) {
  let t = $('#msg');
  if (!t) { t = document.createElement('div'); t.id = 'msg'; t.className = 'toast'; t.setAttribute('role', 'status'); }
  // an open dialog covers everything else on the page
  const top = [...document.querySelectorAll('dialog[open]:not(.out)')].at(-1) || document.body;
  if (t.parentElement !== top) top.append(t);
  t.innerHTML = `<span>${esc(text)}</span>${action ? `<button type="button">${esc(action.label)}</button>` : ''}`;
  t.hidden = false;
  if (action) t.querySelector('button').onclick = () => { t.hidden = true; action.run(); };
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, action ? Math.max(ms, 6000) : ms);
}
export function hideToast() { const t = $('#msg'); if (t) t.hidden = true; }
