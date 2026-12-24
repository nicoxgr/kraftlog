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

let sw = null;
/** Light tap in the hand. iOS has no vibration API, toggling a native switch gives the same feedback. */
export function haptic() {
  try {
    if (navigator.vibrate) { navigator.vibrate(12); return; }
    if (!sw) { sw = document.createElement('label'); sw.style.display = 'none'; sw.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.head.append(sw); }
    sw.click();
  } catch { /* only a nicety */ }
}
/** On/off switch as a row. */
export const toggle = (name, on, label, sub = '') => `<button type="button" class="row-btn" role="switch" aria-checked="${!!on}" data-a="${name}"><span class="grow"><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</span><i class="switch"></i></button>`;
export const stepper = (name, value, label) => `<div class="stepper" role="group" aria-label="${label}"><button type="button" class="icon-btn" data-a="${name}" data-v="-1" aria-label="${label}: weniger"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg></button><b data-out="${name}">${value}</b><button type="button" class="icon-btn" data-a="${name}" data-v="1" aria-label="${label}: mehr"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div>`;
