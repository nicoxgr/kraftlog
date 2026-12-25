// Number pad docked to the bottom. It only reports keys, the owner keeps the value.
// Also listens to a hardware keyboard while it is open.

import { ic } from './icons.js';
import { esc } from '../format.js';

let el = null, cur = null, hold = null;
const KEYS = ['1', '2', '3', 'hide', '4', '5', '6', 'step', '7', '8', '9', 'extra', 'sep', '0', 'back', 'next'];
const NAMES = { hide: 'Zahlenfeld schließen', back: 'Löschen', up: 'Mehr', down: 'Weniger', ',': 'Komma', '+': 'Mini-Satz anhängen', '–': 'bis' };

function build() {
  el = document.createElement('div');
  el.className = 'keypad'; el.hidden = true;
  el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Zahlenfeld');
  document.body.append(el);
  const fire = (b) => { if (!b.disabled && cur) cur.onKey(b.dataset.k, b); };
  const stop = () => { clearTimeout(hold); clearInterval(hold); hold = null; };
  // pointerdown reacts faster than click and allows typing with two thumbs
  el.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-k]');
    // keys that redraw or close the pad wait for the click, otherwise it lands on what is there by then
    if (!b || e.button || !/^(\d|[,+–]|back|up|down)$/.test(b.dataset.k)) return;
    e.preventDefault(); b.dataset.p = '1'; fire(b); stop();
    if (['up', 'down', 'back'].includes(b.dataset.k)) hold = setTimeout(() => { hold = setInterval(() => fire(b), 90); }, 420);
  });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(t, stop);
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (!b) return; if (b.dataset.p) delete b.dataset.p; else fire(b); });
  document.addEventListener('keydown', (e) => {
    if (!cur || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]') || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
    const k = /^\d$/.test(e.key) ? e.key : { ',': 'sep', '.': 'sep', Backspace: 'back', Delete: 'back', ArrowUp: 'up', ArrowDown: 'down', Enter: 'next', Tab: 'next', Escape: 'hide', '+': 'sep', '-': 'sep' }[e.key];
    if (!k || (e.key === 'Enter' && document.activeElement?.closest('.keypad'))) return;
    e.preventDefault(); cur.onKey(k === 'sep' ? cur.sep : k);
  });
}

/** o: { sep: ','|'+'|'–'|null, step: bool, extra: { k, icon, label, on } | null, next: label, head: html, onKey(key), onHide() } */
export function showKeypad(o) {
  if (!el) build();
  const same = cur?.owner === o.owner && !el.hidden;
  cur = o;
  const key = (k) => {
    if (k === 'hide') return `<button type="button" class="k side" data-k="hide" aria-label="${NAMES.hide}">${ic('hide')}</button>`;
    if (k === 'back') return `<button type="button" class="k" data-k="back" aria-label="${NAMES.back}">${ic('del')}</button>`;
    if (k === 'next') return `<button type="button" class="k next" data-k="next">${esc(o.next)}</button>`;
    if (k === 'step') return o.step ? `<span class="k-two"><button type="button" class="k side" data-k="down" aria-label="${NAMES.down}">${ic('minus')}</button><button type="button" class="k side" data-k="up" aria-label="${NAMES.up}">${ic('plus')}</button></span>` : '<span class="k side off"></span>';
    if (k === 'extra') return o.extra ? `<button type="button" class="k side${o.extra.on ? ' on' : ''}" data-k="${o.extra.k}"${o.extra.on === undefined ? '' : ` aria-pressed="${!!o.extra.on}"`}>${ic(o.extra.icon)}<small>${esc(o.extra.label)}</small></button>` : '<span class="k side off"></span>';
    if (k === 'sep') return o.sep ? `<button type="button" class="k" data-k="${o.sep}" aria-label="${NAMES[o.sep]}">${o.sep === '+' ? '<small>+ Mini</small>' : o.sep === '–' ? '<small>bis</small>' : o.sep}</button>` : '<span class="k off"></span>';
    return `<button type="button" class="k" data-k="${k}">${k}</button>`;
  };
  el.innerHTML = `<div class="kp-head">${o.head || ''}</div><div class="kp-grid">${KEYS.map(key).join('')}</div>`;
  el.hidden = false;
  document.documentElement.classList.add('kp');
  if (!same) { el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); }
  document.documentElement.style.setProperty('--kp-h', `${el.offsetHeight}px`);
}
export function hideKeypad() {
  if (!cur) return;
  const o = cur; cur = null; clearTimeout(hold); clearInterval(hold);
  el.hidden = true; document.documentElement.classList.remove('kp');
  o.onHide?.();
}
export const keypadOpen = () => !!cur;
export const keypadHead = (html) => { if (cur) el.querySelector('.kp-head').innerHTML = html; };
export const keypadHeight = () => (cur ? el.offsetHeight : 0);
