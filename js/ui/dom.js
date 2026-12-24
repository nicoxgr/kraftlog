// Event delegation: elements carry data-a="name", the handlers get (element, event).

/** Clicks inside root. Returns a function that removes the listener. */
export function actions(root, map) {
  const fn = (e) => {
    const el = e.target.closest('[data-a]');
    if (!el || !root.contains(el) || el.disabled) return;
    const f = map[el.dataset.a];
    if (f) { if (el.tagName === 'A') e.preventDefault(); f(el, e); }
  };
  root.addEventListener('click', fn);
  return () => root.removeEventListener('click', fn);
}
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Segmented control. opts: [[value, label]] */
export const segments = (name, opts, value, label) => `<div class="seg" role="radiogroup" aria-label="${label}">${opts.map(([v, l]) => `<button type="button" role="radio" aria-checked="${v === value}" data-a="${name}" data-v="${v}">${l}</button>`).join('')}</div>`;
export function setSegment(el) { for (const b of el.parentElement.children) b.setAttribute('aria-checked', b === el); }
