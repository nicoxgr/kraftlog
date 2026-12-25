// Small calculators and settings that belong to an exercise: plates, warm-up, rest, rep range.

import { S, barOf, jumpOf, setPref } from '../store.js';
import { plates, warmup, roundTo } from '../calc.js';
import { num, clock, plural } from '../format.js';
import { goalText } from '../settext.js';
import { openSheet } from './sheet.js';
import { $, $$, segments, setSegment, toggle, stepper } from './dom.js';

export const hasBar = (e) => ['lh', 'sz', 'sm'].includes(e.gear);

/** "25 · 10 · 1,25" for one side of the bar, null for exercises without a bar. */
export function plateText(e, w) {
  if (!hasBar(e) || !(w > 0)) return null;
  const bar = barOf(e), p = plates(w, bar, S.settings.plates);
  if (w < bar) return `Stange allein wiegt ${num(bar)} kg`;
  if (!p.plates.length) return p.left ? `${num(p.left)} kg nicht steckbar` : 'nur die Stange';
  return `${p.plates.map((x) => num(x)).join(' · ')}${p.left ? ` (${num(p.left)} kg fehlen)` : ''}`;
}
/** Side view of the loaded bar. */
export function plateArt(list) {
  const H = { 25: 88, 20: 88, 15: 76, 10: 62, 5: 48, 2.5: 38, 1.25: 30, 1: 28, 0.5: 24 }, W = { 25: 16, 20: 14, 15: 12, 10: 11, 5: 9, 2.5: 8, 1.25: 7 };
  let x = 74; const out = [];
  for (const p of list) { const h = H[p] || 34, w = W[p] || 8; out.push(`<rect class="p p${String(p).replace('.', '_')}" x="${x}" y="${50 - h / 2}" width="${w}" height="${h}" rx="3"/>`); x += w + 2.5; }
  const end = Math.max(x + 26, 220);
  return `<svg class="plates" viewBox="0 0 ${end + 6} 100" role="img" aria-label="Je Seite ${list.length ? list.map((p) => num(p)).join(', ') : 'keine Scheiben'}"><rect class="bar" x="4" y="47" width="64" height="6" rx="2"/><rect class="bar" x="64" y="41" width="8" height="18" rx="2"/><rect class="bar" x="72" y="44" width="${end - 72}" height="12" rx="3"/>${out.join('')}</svg>`;
}
/** Shows how to load the bar. Resolves with a new total when one was chosen. */
export function platesSheet(e, total) {
  let w = total || barOf(e);
  const bars = [...new Set([barOf(e), ...(e.gear === 'sz' ? [6, 8, 10, 12] : e.gear === 'sm' ? [0, 10, 15, 20] : [10, 15, 20, 25])])].sort((a, b) => a - b);
  const body = () => {
    const bar = barOf(e), p = plates(w, bar, S.settings.plates);
    return `<div class="big-num"><b>${num(w)}</b> kg</div>${plateArt(p.plates)}<p class="center">${p.plates.length ? `Je Seite: <b>${p.plates.map((x) => num(x)).join(' + ')}</b>` : 'Nur die Stange'}${p.left > 0 ? `<br><span class="warn-t">${num(p.left)} kg lassen sich mit deinen Scheiben nicht stecken.</span>` : ''}${p.left < 0 ? '<br><span class="warn-t">Weniger als die Stange allein.</span>' : ''}</p>`;
  };
  return openSheet({
    title: 'Scheiben', html: `<div data-out>${body()}</div><div class="center">${stepper('w', '±', 'Gewicht')}</div><h3 class="list-h">Gewicht der Stange</h3>${segments('bar', bars.map((b) => [b, `${num(b)}`]), barOf(e), 'Gewicht der Stange in kg')}<button type="button" class="btn primary" data-a="ok">Übernehmen</button>`,
    on: {
      w: (el, ev, close) => { w = Math.max(barOf(e), roundTo(w + Number(el.dataset.v) * (jumpOf(e) || 2.5), 0.25)); $('[data-out]', el.closest('dialog')).innerHTML = body(); },
      bar: (el) => { setPref(e.id, { bar: Number(el.dataset.v) }); setSegment(el); $('[data-out]', el.closest('dialog')).innerHTML = body(); },
      ok: (el, ev, close) => close(w),
    },
  });
}

/** Resolves with [{ w, r }], target is the working weight it was calculated for. */
export function warmSheet(e, target) {
  let n = target >= 60 ? 3 : 2, w = target || 0;
  const plan = () => warmup(w, { bar: barOf(e), step: hasBar(e) ? 2.5 : jumpOf(e) || 1, sets: n });
  const body = () => { const l = plan(); return l.length ? `<ol class="steps-num">${l.map((s) => `<li><b>${num(s.w)} kg × ${s.r}</b><small>${Math.round((s.w / w) * 100)} %${plateText(e, s.w) ? ` · ${plateText(e, s.w)}` : ''}</small></li>`).join('')}</ol>` : `<p class="muted center">${w ? 'Bei diesem Gewicht reicht der erste Arbeitssatz als Aufwärmen.' : 'Trag dein Arbeitsgewicht ein, dann stehen hier die Sätze.'}</p>`; };
  const draw = (el) => { $('[data-out]', el.closest('dialog')).innerHTML = body(); };
  return openSheet({
    title: 'Aufwärmsätze', html: `<label class="field inline"><span>Arbeitsgewicht in kg</span><input name="w" type="text" inputmode="decimal" value="${w ? num(w).replace('.', '') : ''}"></label>${segments('n', [1, 2, 3, 4].map((x) => [x, plural(x, 'Satz', 'Sätze')]), n, 'Anzahl')}<div data-out>${body()}</div><p class="hint">Wenige Wiederholungen, damit du frisch bleibst. Aufwärmsätze zählen nicht zum Volumen.</p><button type="button" class="btn primary" data-a="ok">Einfügen</button>`,
    on: { n: (el) => { n = Number(el.dataset.v); setSegment(el); draw(el); }, ok: (el, ev, close) => close(Object.assign(plan(), { target: w || undefined })) },
    mount(d) { const i = $('input', d); i.oninput = () => { w = parseFloat(i.value.replace(',', '.')) || 0; draw(i); }; },
  });
}

/** Resolves with { sec, keep } */
export function restSheet(sec, { keep = null, title = 'Pause nach dem Satz' } = {}) {
  let v = sec, k = !!keep;
  const opts = [0, 30, 45, 60, 75, 90, 120, 150, 180, 210, 240, 300];
  const draw = (d) => { for (const b of $$('[data-a="v"]', d)) b.classList.toggle('on', Number(b.dataset.v) === v); $('.big-num', d).innerHTML = v ? `<b>${clock(v)}</b> min` : '<b>Aus</b>'; };
  return openSheet({
    title, html: `<div class="big-num"></div><div class="center">${stepper('s', '15 s', 'Pause')}</div><div class="grid-4">${opts.map((o) => `<button type="button" class="pick" data-a="v" data-v="${o}">${o ? clock(o) : 'Aus'}</button>`).join('')}</div>${keep === null ? '' : toggle('keep', k, 'Für diese Übung merken', 'Gilt dann in jedem Training')}<button type="button" class="btn primary" data-a="ok">Übernehmen</button>`,
    on: { v: (el) => { v = Number(el.dataset.v); draw(el.closest('dialog')); }, s: (el) => { v = Math.max(0, Math.min(900, v + 15 * Number(el.dataset.v))); draw(el.closest('dialog')); }, keep: (el) => { k = !k; el.setAttribute('aria-checked', k); }, ok: (el, ev, close) => close({ sec: v, keep: k }) },
    mount: draw,
  });
}

/** Resolves with { goal: [lo, hi], keep } */
export function goalSheet(goal, kind, { keep = null } = {}) {
  let [lo, hi] = goal, k = !!keep;
  const time = { t: [[20, 40], [30, 60], [45, 75], [60, 120]], tw: [[20, 40], [30, 60], [45, 75], [60, 120]], d: [[5, 10], [10, 20], [20, 30], [30, 45]], dw: [[15, 25], [20, 40], [30, 50], [40, 80]] }[kind];
  const opts = time || [[1, 3], [3, 5], [4, 6], [5, 8], [6, 10], [8, 12], [10, 15], [12, 20], [15, 30]], step = time ? 5 : 1;
  const draw = (d) => { $('.big-num', d).innerHTML = `<b>${goalText([lo, hi], kind, false)}</b> ${goalText([1, 1], kind).slice(2)}`; $('[data-out="lo"]', d).textContent = lo; $('[data-out="hi"]', d).textContent = hi; for (const b of $$('[data-a="v"]', d)) b.classList.toggle('on', b.dataset.v === `${lo}-${hi}`); };
  return openSheet({
    title: 'Zielbereich', html: `<div class="big-num"></div><div class="grid-3">${opts.map((o) => `<button type="button" class="pick" data-a="v" data-v="${o.join('-')}">${o.join('–')}</button>`).join('')}</div><div class="two"><div><small>von</small>${stepper('lo', lo, 'Von')}</div><div><small>bis</small>${stepper('hi', hi, 'Bis')}</div></div>${keep === null ? '' : toggle('keep', k, 'Für diese Übung merken', 'Gilt dann in jedem Training')}<p class="hint">Schaffst du in allen Sätzen den oberen Wert, schlägt die App das nächste Gewicht vor.</p><button type="button" class="btn primary" data-a="ok">Übernehmen</button>`,
    on: {
      v: (el) => { [lo, hi] = el.dataset.v.split('-').map(Number); draw(el.closest('dialog')); },
      lo: (el) => { lo = Math.max(1, lo + step * Number(el.dataset.v)); hi = Math.max(lo, hi); draw(el.closest('dialog')); },
      hi: (el) => { hi = Math.max(1, hi + step * Number(el.dataset.v)); lo = Math.min(lo, hi); draw(el.closest('dialog')); },
      keep: (el) => { k = !k; el.setAttribute('aria-checked', k); }, ok: (el, ev, close) => close({ goal: [lo, hi], keep: k }),
    },
    mount: draw,
  });
}

/** Smallest jump in weight, used by the plus and minus keys and by the suggestions. */
export async function jumpSheet(e) {
  const opts = [0.5, 1, 1.25, 2, 2.5, 4, 5, 7.5, 10];
  const v = await openSheet({ title: 'Gewichtssprung', html: `<p class="muted">So viel kommt bei dieser Übung beim nächsten Schritt dazu.</p><div class="grid-3">${opts.map((o) => `<button type="button" class="pick${jumpOf(e) === o ? ' on' : ''}" data-a="v" data-v="${o}">${num(o)} kg</button>`).join('')}</div>`, on: { v: (el, ev, close) => close(Number(el.dataset.v)) } });
  if (v) setPref(e.id, { jump: v });
}
