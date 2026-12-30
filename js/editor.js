// The set table: running workout ('live'), editing the log ('log') and templates ('tpl').
// Cards are redrawn one by one, the number pad writes straight into the open cell.

import { S, exercise, lastSession, pref, setPref, recordsOf, jumpOf, emit, saveActive } from './store.js';
import { DEFAULTS } from '../data/defaults.js';
import { TYPES, TYPE_KEYS, FIELDS, MAIN, isWork, filled, advise, e1rm, sideReps } from './calc.js';
import { clone, newItem, fieldsOf, prevFor, hints, fill, groupAt, inGroup, tidyGroups, link, unlink, follow, nextSet, addDrops, retarget, endOfChain, clean, cls } from './session.js';
import { num, clock, esc, parseNum, digitsToSec, secToDigits, plural } from './format.js';
import { setText, repText, effortText, goalText, badgeText } from './settext.js';
import { startRest, stopRest, beep } from './live.js';
import { actions, $, $$, haptic, calm, segments, setSegment, toggle, stepper } from './ui/dom.js';
import { ic } from './ui/icons.js';
import { thumb } from './ui/thumb.js';
import { openSheet, menu, promptText, toast } from './ui/sheet.js';
import { showKeypad, hideKeypad, keypadHead, keypadHeight } from './ui/keypad.js';
import { swipeRows, sortable } from './ui/gestures.js';
import { pickExercises } from './ui/picker.js';
import { swapSheet } from './ui/swap.js';
import { plateText, platesSheet, warmSheet, restSheet, goalSheet, jumpSheet, hasBar } from './ui/tools.js';

const raw = (x) => (x === undefined || x === null ? '' : String(Math.round(x * 100) / 100).replace('.', ','));
const wrap = (v) => v.replaceAll('+', '+<wbr>');
const TPL = { w: 'gw', r: 'lo', s: 'gs', d: 'gd' };
export const defaultsOf = (ex) => DEFAULTS[ex] || [8, 12, 120];
export const goalOf = (ex) => pref(ex).goal || defaultsOf(ex).slice(0, 2);

/** New block with the sets of the last session, otherwise three empty ones. */
export function makeItem(ex, docId, tpl = false) {
  const e = exercise(ex), last = lastSession(ex, docId), old = last?.items[0], byReps = FIELDS[e.kind].includes('r');
  let sets = old?.sets.filter((s) => s.done).map((s) => clean({ t: s.t, lo: s.lo, hi: s.hi, tempo: s.tempo }));
  if (!sets?.length) sets = Array.from({ length: e.kind === 'd' ? 1 : 3 }, () => ({ t: 'n' }));
  if (tpl && byReps) { const [lo, hi] = goalOf(ex); for (const s of sets) if (s.t !== 'w' && s.t !== 'd' && !s.lo) Object.assign(s, { lo, hi }); }
  return newItem(ex, sets, { sides: old?.sides });
}
let jump = null;
/** Adds an exercise to the running workout from another page, the editor shows it when it opens. */
export function addToWorkout(ex) { const it = makeItem(ex, S.active.id); S.active.items.push(it); jump = it.k; saveActive(); }

export class Editor {
  /** changed(): called after every change. finished(): no open set left. */
  constructor(root, doc, { mode, changed, finished }) {
    Object.assign(this, { root, doc, mode, changed: changed || (() => {}), finished, edit: null, cur: null });
    this.live = mode === 'live'; this.tpl = mode === 'tpl';
    this.offs = [actions(root, this.map())];
    swipeRows(root, '.set', (row) => this.removeSet(+row.dataset.i, +row.dataset.j));
    if (this.live) { this.cur = this.upNext(); requestAnimationFrame(() => this.place()); }
    this.render();
  }
  /** Set that follows the last finished one. */
  upNext() {
    let at = null, last = 0;
    this.items.forEach((it, i) => it.sets.forEach((s, j) => { if (s.done > last) { last = s.done; at = [i, j]; } }));
    const next = at && follow(this.items, ...at).next;
    return next ? this.items[next[0]].sets[next[1]] : null;
  }
  /** Back in the workout: go on where it was left. */
  place() {
    const el = jump ? $(`#x-${jump}`, this.root) : scrollY > 0 ? null : $('.set.cur', this.root);
    jump = null; el?.scrollIntoView({ block: 'center' });
  }
  destroy() { this.close(); this.offs.forEach((f) => f()); clearInterval(this.watchTimer); }

  get items() { return this.doc.items; }
  ex(i) { return exercise(this.items[i].ex); }
  fields(i) { const f = fieldsOf(this.items[i], this.ex(i).kind); return this.tpl ? f.filter((x) => x !== 'r2') : f; }
  last(i) { return lastSession(this.items[i].ex, this.doc.id, this.mode === 'log' ? this.doc.start : Infinity); }
  hints(i) { return hints(this.items[i].sets, this.tpl ? [] : prevFor(this.items, i, this.last(i))); }
  goal(i, s) { return s?.lo ? [s.lo, s.hi || s.lo] : goalOf(this.items[i].ex); }
  restFor(i, s) {
    if (s?.t === 'w') return S.settings.warmRest;
    const [a, b] = groupAt(this.items, i);
    return Math.max(...this.items.slice(a, b + 1).map((it) => it.rest ?? pref(it.ex).rest ?? defaultsOf(it.ex)[2] ?? 120));
  }

  // ---------- Drawing ----------
  render() {
    this.root.innerHTML = this.items.length
      ? this.items.map((it, i) => this.card(i)).join('')
      : `<div class="empty">${ic('dumbbell')}<p>${this.tpl ? 'Noch keine Übungen in dieser Vorlage.' : 'Füge deine erste Übung hinzu. Die Werte vom letzten Mal stehen dann schon drin.'}</p></div>`;
    this.runWatch();
  }
  redraw(i) {
    const old = $(`#x-${this.items[i]?.k}`, this.root);
    if (!old) return this.render();
    const t = document.createElement('template'), a = document.activeElement?.dataset?.a, at = a && old.contains(document.activeElement) ? $$(`[data-a="${a}"]`, old).indexOf(document.activeElement) : -1;
    t.innerHTML = this.card(i);
    const fresh = t.content.firstElementChild;
    old.replaceWith(fresh);
    // the open set may have moved here from another exercise
    for (const r of $$('.set.cur', this.root)) if (this.items[r.dataset.i]?.sets[r.dataset.j] !== this.cur) r.classList.remove('cur');
    // keyboard and VoiceOver stay on the button they just used
    if (at >= 0) $$(`[data-a="${a}"]`, fresh)[at]?.focus({ preventScroll: true });
    this.runWatch();
  }
  save() { this.changed(); }

  card(i) {
    const it = this.items[i], e = exercise(it.ex), F = this.fields(i), H = this.hints(i), [a, b] = groupAt(this.items, i), grouped = b > a, p = pref(it.ex);
    const goal = this.goal(i, it.sets.find((s) => isWork(s) && s.t === 'n' && s.lo) || null), rest = this.restFor(i, null);
    const kinds = e.kind, label = { w: kinds === 'b' ? '+kg' : kinds === 'a' ? '−kg' : 'kg', r: it.sides && !this.tpl ? 'Links' : 'Wdh.', r2: 'Rechts', s: 'Zeit', d: kinds === 'd' ? 'km' : 'm' };
    const prs = this.live ? this.records(i) : new Map();
    let n = 0;
    const rows = it.sets.map((s, j) => this.row(i, j, s, H[j], F, kinds, isWork(s) && cls(s) === 'n' ? ++n : 0, prs.get(s))).join('');
    const hint = this.live && S.settings.hints && !it.sets.some((s) => s.done && isWork(s)) && !it.told ? this.advice(i) : '';
    return `<section class="card ex${grouped ? ` ss ss-${((it.ss - 1) % 6) + 1}${i === a ? ' ss-a' : ''}${i === b ? ' ss-z' : ''}` : ''}" id="x-${it.k}" data-i="${i}">
      ${grouped && i === a ? `<button type="button" class="ss-tag" data-a="ssmenu" data-i="${i}">${ic('link')}Supersatz ${String.fromCharCode(64 + it.ss)}<small>${b - a + 1} Übungen</small></button>` : ''}
      <header class="ex-head"><button type="button" class="ex-name" data-a="show" data-i="${i}">${thumb(e, 'sm')}<span class="grow"><b>${esc(e.name)}</b></span></button><button type="button" class="icon-btn" data-a="exmenu" data-i="${i}" aria-label="Optionen für ${esc(e.name)}">${ic('more')}</button></header>
      <div class="ex-meta"><button type="button" class="tiny" data-a="goal" data-i="${i}" aria-label="Zielbereich ${goalText(goal, kinds)}, ändern">${ic('target')}${goalText(goal, kinds)}</button><button type="button" class="tiny" data-a="rest" data-i="${i}" aria-label="Pause ${rest ? clock(rest) : 'aus'}, ändern">${ic('timer')}${rest ? clock(rest) : 'Aus'}</button></div>
      ${this.tpl || !it.was ? '' : `<p class="ex-was">${ic('swap')}<span>Statt ${esc(exercise(it.was).name)}</span></p>`}
      ${p.note ? `<button type="button" class="ex-note pinned" data-a="pinned" data-i="${i}">${ic('pin')}<span>${esc(p.note)}</span></button>` : ''}
      ${it.note ? `<button type="button" class="ex-note" data-a="note" data-i="${i}">${ic('note')}<span>${esc(it.note)}</span></button>` : ''}
      ${hint}
      <div class="sets f${F.length}${this.live ? ' live' : ''}${this.tpl ? ' tpl' : ''}">
        ${it.sets.length ? `<div class="set-head" aria-hidden="true"><span>Satz</span>${this.tpl ? '' : '<span>Vorher</span>'}${F.map((f) => `<span>${label[f]}</span>`).join('')}${this.live ? '<span></span>' : ''}</div>` : ''}
        ${rows}
      </div>
      <footer class="ex-foot"><button type="button" class="btn soft slim" data-a="addset" data-i="${i}">${ic('plus')}Satz</button><button type="button" class="btn soft slim" data-a="special" data-i="${i}">${ic('bolt')}Spezial</button></footer>
    </section>`;
  }

  tag(s, n) {
    const t = TYPES[s.t] || TYPES.n, text = t.tag || (s.fail ? 'F' : n);
    return `<span class="tag t-${s.t}${s.fail ? ' fail' : ''}">${text}${s.fail && t.tag ? '<i></i>' : ''}</span>`;
  }
  row(i, j, s, h, F, kind, n, pr) {
    const it = this.items[i], open = this.cur === s, prev = h.prev;
    const cells = F.map((f) => this.cell(i, j, s, h, f, kind)).join('');
    const prevCell = this.tpl ? '' : `<button type="button" class="prev" data-a="prev" data-i="${i}" data-j="${j}" ${prev ? `aria-label="Werte vom letzten Mal übernehmen: ${setText(prev, kind)}"` : 'disabled'}>${prev ? `${setText(prev, kind, false)}${prev.fail ? '<small>Versagen</small>' : prev.rir !== undefined && S.settings.effort !== 'off' ? `<small>${effortText(prev.rir, S.settings.effort)}</small>` : ''}` : '–'}</button>`;
    const extra = [s.p ? `+ ${plural(s.p, 'Teilwiederholung', 'Teilwiederholungen')}` : '', s.tempo ? `Tempo ${esc(s.tempo)}` : '', s.note ? esc(s.note) : ''].filter(Boolean).join(' · ');
    const name = TYPES[s.t]?.name || 'Satz';
    return `<div class="set${s.done && this.live ? ' done' : ''}${open ? ' cur' : ''} c-${cls(s)}" data-i="${i}" data-j="${j}"><div class="set-in"><button type="button" class="settag" data-a="set" data-i="${i}" data-j="${j}" aria-label="${n ? `Satz ${n}, ` : ''}${name}${s.fail ? ', bis Versagen' : ''}, ändern">${this.tag(s, n)}</button>${prevCell}${cells}${this.live ? `<button type="button" class="tick" data-a="check" data-i="${i}" data-j="${j}" aria-pressed="${!!s.done}" aria-label="Satz ${j + 1} von ${esc(exercise(it.ex).name)} ${s.done ? 'wieder öffnen' : 'abhaken'}">${ic('check')}</button>` : ''}${extra ? `<p class="set-x">${extra}</p>` : ''}${pr ? `<p class="set-pr">${ic('trophy')}${esc(badgeText(pr[0], s, kind))}</p>` : ''}</div></div>`;
  }
  cell(i, j, s, h, f, kind) {
    const E = this.edit, sel = E && E.s === s && E.f === f, NAME = { w: 'Gewicht', r: 'Wiederholungen', r2: 'Wiederholungen rechts', s: 'Zeit', d: 'Distanz' }[f];
    const [val, grey] = this.value(i, s, h, f, kind);
    let sub = '';
    if (f === 'r') {
      if (this.tpl) sub = s.gr !== undefined ? effortText(s.gr, S.settings.effort) : '';
      else if (s.fail) sub = '<em class="fail">Versagen</em>';
      else if (s.rir !== undefined && S.settings.effort !== 'off') sub = effortText(s.rir, S.settings.effort);
      else if (!s.done && isWork(s) && (s.lo || ['n', 'top', 'bo'].includes(s.t))) sub = [goalText(this.goal(i, s), 'w', false), s.gr !== undefined ? effortText(s.gr, S.settings.effort) : ''].filter(Boolean).join(' · ');
    }
    const run = this.live && f === 's' && S.active?.watch?.k === this.items[i].k && S.active.watch.j === j;
    return `<button type="button" class="cell${/\+.*\+/.test(val) ? ' mini' : ''}${grey ? ' ghost' : ''}${sel ? ' sel' : ''}${run ? ' run' : ''}" data-a="cell" data-i="${i}" data-j="${j}" data-f="${f}" aria-label="${NAME}${val ? `: ${val}` : ', leer'}${grey && val ? ' (Vorschlag)' : ''}"><b>${val ? wrap(val) : '<i>–</i>'}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
  }
  /** [text, is it only a suggestion] */
  value(i, s, h, f, kind) {
    const show = (v, q = s) => { if (v === undefined || v === null) return ''; if (f === 'r') return repText({ ...q, r: v, r2: undefined, p: 0 }); if (f === 's') return clock(v); if (f === 'd') return kind === 'd' ? num(v / 1000) : num(v, 0); return num(v); };
    if (this.tpl) { if (f === 'r') { const g = s.lo ? [s.lo, s.hi] : goalOf(this.items[i].ex); return [goalText(g, 'w', false), !s.lo]; } return [show(s[TPL[f]]), false]; }
    if (s[f] !== undefined) return [show(s[f]), false];
    return [show(h[f], {}), true];
  }
  /** New records within the running workout. */
  records(i) {
    const id = this.items[i].ex, sets = this.items.filter((it) => it.ex === id).flatMap((it) => it.sets.filter((s) => s.done));
    return sets.length ? recordsOf(id).check(sets).out : new Map();
  }
  advice(i) {
    const it = this.items[i], e = exercise(it.ex), last = this.last(i);
    const a = last && advise(e.kind, this.goal(i, it.sets.find((s) => s.lo && s.t === 'n')), prevFor(this.items, i, last), jumpOf(e));
    if (!a || a.dir === 'hold' || it.sets.some((s) => s.gw && isWork(s) && !s.auto)) return '';
    const [lo, hi] = this.goal(i);
    const text = a.dir === 'up' ? (e.kind === 'b' && !a.from ? `Zuletzt überall ${hi} Wdh. geschafft. Zeit für ${num(a.w)} kg Zusatzgewicht.` : `Zuletzt überall ${hi} Wdh. geschafft. Heute ${num(a.w)} kg statt ${num(a.from)} kg.`) : `Zuletzt unter ${lo} Wdh. geblieben. ${a.w ? `Mit ${num(a.w)} kg` : 'Ohne Zusatzgewicht'} kommst du wieder in den Zielbereich.`;
    return `<div class="advice ${a.dir}">${ic(a.dir === 'up' ? 'arrowUp' : 'arrowDown')}<p>${text}</p><button type="button" data-a="advice" data-i="${i}" data-w="${a.w}">Übernehmen</button><button type="button" class="icon-btn" data-a="noadvice" data-i="${i}" aria-label="Hinweis ausblenden">${ic('x')}</button></div>`;
  }

  // ---------- Actions ----------
  map() {
    const at = (f) => (el, ev) => f.call(this, +el.dataset.i, +el.dataset.j, el, ev);
    return {
      cell: at((i, j, el) => this.tap(i, j, el.dataset.f)),
      check: at((i, j) => this.check(i, j)),
      prev: at((i, j) => this.takePrev(i, j)),
      set: at((i, j) => this.setSheet(i, j)),
      addset: at((i) => { const it = this.items[i]; it.sets.push(nextSet(it)); this.save(); this.redraw(i); }),
      special: at((i) => this.special(i)),
      exmenu: at((i) => this.menu(i)),
      ssmenu: at((i) => this.ssMenu(i)),
      show: at(async (i) => { this.close(); const { exerciseSheet } = await import('./ui/exdetail.js'); exerciseSheet(this.items[i].ex); }),
      goal: at((i) => this.askGoal(i)),
      rest: at((i) => this.askRest(i)),
      note: at((i) => this.askNote(i)),
      pinned: at((i) => this.askPinned(i)),
      advice: at((i, j, el) => { const it = this.items[i], w = +el.dataset.w; it.told = true; for (const s of it.sets) if (!s.done && s.w === undefined && ['n', 'top', 'am'].includes(s.t)) s.gw = w; this.save(); this.redraw(i); }),
      noadvice: at((i) => { this.items[i].told = true; this.save(); this.redraw(i); }),
    };
  }

  settle() { tidyGroups(this.items); this.save(); this.render(); }
  /** Changes at once and offers to take it back. undo() only reverts this change, everything entered since then stays. */
  undoable(text, change, undo) {
    this.close(); change(); this.settle();
    toast(text, { label: 'Rückgängig', run: () => { this.close(); undo(); this.settle(); } });
  }
  removeSet(i, j) {
    const it = this.items[i], s = it.sets[j];
    if (this.live && S.active.watch?.k === it.k) this.stopWatch();
    if (it.sets.length === 1) return this.removeItem(i);
    this.undoable('Satz gelöscht', () => it.sets.splice(j, 1), () => it.sets.splice(Math.min(j, it.sets.length), 0, s));
  }
  removeItem(i) {
    const it = this.items[i], [a, b] = groupAt(this.items, i), mates = b > a ? this.items.slice(a, b + 1) : [];
    this.undoable(`${exercise(it.ex).name} entfernt`, () => this.items.splice(i, 1), () => { this.items.splice(Math.min(i, this.items.length), 0, it); for (const x of mates) x.ss = 3000; });
  }
  takePrev(i, j) {
    const s = this.items[i].sets[j], p = this.hints(i)[j].prev;
    if (!p) return;
    this.close();
    for (const f of ['w', 'r', 'r2', 's', 'd', 'mini', 'p']) if (p[f] !== undefined && (f !== 'r2' || this.items[i].sides)) s[f] = clone(p[f]);
    this.save(); this.redraw(i);
  }

  check(i, j) {
    const it = this.items[i], s = it.sets[j], e = exercise(it.ex), F = fieldsOf(it, e.kind);
    if (S.active?.watch?.k === it.k && S.active.watch.j === j) this.stopWatch();
    if (this.edit) this.close();
    if (s.done) { delete s.done; if (S.active.rest?.k === it.k && S.active.rest.j === j) stopRest(); this.cur = s; this.save(); this.redraw(i); return; }
    if (!fill(s, this.hints(i)[j], F, e.kind)) { this.save(); this.redraw(i); this.open(i, j, MAIN[e.kind]); return; }
    if (s.fail) s.rir = 0;
    s.done = Date.now(); haptic();
    retarget(it, j, S.settings.dropPercent, jumpOf(e) || 1, e.kind === 'a');
    const { rest, next } = follow(this.items, i, j), pr = this.records(i).get(s);
    this.cur = next ? this.items[next[0]].sets[next[1]] : null;
    const sec = this.restFor(i, s);
    if (rest && S.settings.autoRest && sec) startRest(sec, { k: it.k, j }); else stopRest();
    this.save(); this.redraw(i);
    if (pr) toast(`Neuer Rekord. ${badgeText(pr[0], s, e.kind)}`);
    if (next && next[0] !== i) { this.redraw(next[0]); this.reveal(next[0], next[1]); }
    if (!next) this.finished?.();
  }
  reveal(i, j) {
    const row = $(`.set[data-i="${i}"][data-j="${j}"]`, this.root);
    if (!row) return;
    const r = row.getBoundingClientRect(), top = 130, bottom = innerHeight - Math.max(keypadHeight(), 130) - 12;
    if (r.top < top || r.bottom > bottom) scrollBy({ top: r.top < top ? r.top - top : r.bottom - bottom, behavior: calm() ? 'auto' : 'smooth' });
  }

  // ---------- Stopwatch ----------
  startWatch(i, j) { S.active.watch = { k: this.items[i].k, j, start: Date.now() }; stopRest(); this.save(); this.redraw(i); }
  stopWatch() {
    const w = S.active?.watch;
    if (!w) return;
    const i = this.items.findIndex((it) => it.k === w.k), s = this.items[i]?.sets[w.j];
    delete S.active.watch; clearInterval(this.watchTimer); this.watchTimer = null;
    if (s) { s.s = Math.max(1, Math.round((Date.now() - w.start) / 1000)); this.save(); this.redraw(i); }
  }
  runWatch() {
    if (!this.live) return;
    clearInterval(this.watchTimer); this.watchTimer = null;
    const w = S.active?.watch;
    if (!w) return;
    const i = this.items.findIndex((it) => it.k === w.k), s = this.items[i]?.sets[w.j];
    if (!s) { delete S.active.watch; return; }
    const goal = s.gs || this.hints(i)[w.j].s;
    let rang = Date.now() - w.start > goal * 1000;
    const draw = () => { const b = $(`.cell.run b`, this.root), t = (Date.now() - w.start) / 1000; if (b) b.textContent = clock(Math.floor(t)); if (goal && !rang && t >= goal) { rang = true; beep([880, 1320]); } };
    draw(); this.watchTimer = setInterval(draw, 250);
  }

  // ---------- Number pad ----------
  tap(i, j, f) {
    const w = S.active?.watch;
    if (this.live && f === 's' && w && w.k === this.items[i].k && w.j === j) { this.stopWatch(); return; }
    const s = this.items[i].sets[j];
    if (this.edit?.s === s && this.edit.f === f) return this.close();
    this.open(i, j, f);
  }
  open(i, j, f) {
    const s = this.items[i].sets[j], e = exercise(this.items[i].ex), old = this.edit;
    this.edit = { it: this.items[i], s, f, e, kind: e.kind, fresh: true, buf: this.buffer(s, f, e.kind) };
    if (old && old.it !== this.items[i]) this.redraw(this.items.indexOf(old.it));
    this.redraw(i);
    this.pad();
    this.reveal(i, j);
  }
  buffer(s, f, kind) {
    if (this.tpl) { if (f === 'r') return s.lo ? (s.lo === s.hi ? `${s.lo}` : `${s.lo}–${s.hi}`) : ''; const v = s[TPL[f]]; return v === undefined ? '' : f === 's' ? secToDigits(v) : raw(f === 'd' && kind === 'd' ? v / 1000 : v); }
    if (s[f] === undefined) return '';
    if (f === 'r') return [s.r, ...(s.mini || [])].join('+');
    if (f === 's') return secToDigits(s.s);
    return raw(f === 'd' && kind === 'd' ? s.d / 1000 : s[f]);
  }
  pad() {
    const E = this.edit, { s, f, e, kind } = E, i = this.items.indexOf(E.it), F = this.fields(i), lastField = f === F.at(-1);
    const sep = f === 'w' || (f === 'd' && kind === 'd') ? ',' : f === 'r' ? (this.tpl ? '–' : TYPES[s.t]?.mini ? '+' : null) : null;
    let extra = null;
    if (f === 'w' && hasBar(e)) extra = { k: 'plates', icon: 'scale', label: 'Scheiben' };
    else if (f[0] === 'r' && !this.tpl) extra = { k: 'fail', icon: 'flame', label: 'Versagen', on: !!s.fail };
    else if (f === 's' && this.live && !s.done) extra = { k: 'watch', icon: 'timer', label: 'Stoppuhr' };
    const next = !lastField ? 'Weiter' : this.live && !s.done ? 'Satz fertig' : this.after(i, E.it.sets.indexOf(s)) ? 'Weiter' : 'Fertig';
    showKeypad({ owner: this, sep, step: !(this.tpl && f === 'r'), extra, next, head: this.head(), onKey: (k) => this.key(k), onHide: () => { if (this.edit) this.close(); } });
  }
  /** Line above the keys: plates and percentage for the weight, effort for the reps. */
  head() {
    const { s, f, e, kind } = this.edit, i = this.items.indexOf(this.edit.it), h = this.hints(i)[this.edit.it.sets.indexOf(s)], mode = S.settings.effort;
    if (f === 'w') {
      const w = this.tpl ? s.gw : s.w ?? h.w, best = recordsOf(e.id).best.e1rm?.value, out = [];
      if (hasBar(e) && w) out.push(`<span>Je Seite <b>${plateText(e, w)}</b></span>`);
      else if (e.gear === 'kh') out.push('<span>Gewicht einer Hantel</span>');
      else if (kind === 'b') out.push('<span>Zusatzgewicht, leer heißt nur Körpergewicht</span>');
      else if (kind === 'a') out.push('<span>Unterstützung, weniger ist schwerer</span>');
      if (best && w && kind === 'w') out.push(`<span class="r">${num((w / best) * 100, 0)} % 1RM</span>`);
      return out.join('') || '<span>Gewicht in kg</span>';
    }
    if (f[0] === 'r') {
      if (mode === 'off') return `<span>${this.tpl ? 'Zielbereich, zum Beispiel 8 bis 12' : `Ziel ${goalText(this.goal(i, s), 'w')}`}</span>`;
      const cur = this.tpl ? s.gr : s.rir;
      return `<span class="eff-l">${mode === 'rpe' ? 'RPE' : 'RIR'}</span>${[0, 0.5, 1, 2, 3, 4].map((x) => `<button type="button" class="eff${cur === x && !(s.fail && !this.tpl) ? ' on' : ''}" data-k="rir${x}" aria-pressed="${cur === x}" aria-label="${mode === 'rpe' ? `RPE ${num(10 - x, 1)}` : `${num(x, 1)} Wiederholungen in Reserve`}">${num(mode === 'rpe' ? 10 - x : x, 1)}${x === 4 && mode !== 'rpe' ? '+' : ''}</button>`).join('')}`;
    }
    if (f === 's') return '<span>Minuten und Sekunden, 130 heißt 1:30</span>';
    return `<span>${kind === 'd' ? 'Strecke in Kilometern' : 'Strecke in Metern'}</span>`;
  }
  key(k) {
    const E = this.edit;
    if (!E) return;
    const { s, f, e, kind } = E, i = this.items.indexOf(E.it), j = E.it.sets.indexOf(s);
    if (k === 'hide') return this.close();
    if (k === 'next') return this.next();
    if (k === 'plates') { this.close(); platesSheet(e, this.tpl ? s.gw : s.w ?? this.hints(i)[j].w).then((w) => { if (w) { s[this.tpl ? 'gw' : 'w'] = w; this.save(); } this.redraw(i); }); return; }
    if (k === 'watch') { this.close(); this.startWatch(i, j); return; }
    if (k === 'fail') { s.fail = !s.fail; if (s.fail) s.rir = 0; else { delete s.fail; delete s.rir; } haptic(); this.save(); this.pad(); this.redraw(i); return; }
    if (k.startsWith('rir')) { const n = +k.slice(3), key = this.tpl ? 'gr' : 'rir'; if (s[key] === n && !s.fail) delete s[key]; else s[key] = n; delete s.fail; haptic(); this.save(); this.pad(); this.redraw(i); return; }
    if (k === 'up' || k === 'down') {
      const d = k === 'up' ? 1 : -1, h = this.hints(i)[j], key = this.tpl ? TPL[f] : f;
      const step = { w: jumpOf(e) || 2.5, r: 1, r2: 1, s: 5, d: kind === 'd' ? 100 : 5 }[f], base = s[key] ?? (this.tpl ? 0 : h[f]) ?? 0;
      s[key] = Math.max(0, Math.round((base + d * step) * 100) / 100); if (f === 'w') delete s.auto;
      E.buf = this.buffer(s, f, kind); E.fresh = true;
      return this.typed(i, j);
    }
    if (k === 'back') { E.buf = E.fresh && f !== 'r' ? '' : E.buf.slice(0, -1); E.fresh = false; }
    else if (k === ',') { if (E.fresh) E.buf = ''; E.fresh = false; if (!E.buf.includes(',')) E.buf = `${E.buf || '0'},`; }
    else if (k === '+' || k === '–') {
      if (!E.buf && k === '+') { const h = this.hints(i)[j].r; if (h) E.buf = String(h); }
      if (!E.buf || /[+–]$/.test(E.buf) || (k === '–' && E.buf.includes('–'))) return;
      E.buf += k; E.fresh = false;
      if (k === '+' && this.live && !s.done) startRest(TYPES[s.t].rest, { k: E.it.k, j }, 'mini');
    } else if (/^\d$/.test(k)) {
      if (E.fresh) E.buf = '';
      E.fresh = false;
      const part = E.buf.split(/[+–]/).at(-1), max = f === 's' ? 6 : f[0] === 'r' ? 3 : f === 'd' && kind !== 'd' ? 5 : 4;
      if (part.includes(',') ? part.split(',')[1].length >= 2 : part.replace(/^0+/, '').length >= max) return;
      E.buf = E.buf === '0' ? k : E.buf + k;
    } else return;
    this.parse(s, f, kind, E.buf);
    this.typed(i, j);
  }
  /** Writes the typed text into the set. */
  parse(s, f, kind, buf) {
    const put = (key, v) => { if (v === null || Number.isNaN(v)) delete s[key]; else s[key] = v; };
    const key = this.tpl ? TPL[f] : f;
    if (f === 'r') {
      if (this.tpl) { const [a, b] = buf.split('–').map((x) => parseInt(x, 10)); put('lo', a || null); put('hi', a ? (b >= a ? b : a) : null); return; }
      const [a, ...m] = buf.split('+').map((x) => parseInt(x, 10));
      put('r', Number.isNaN(a) ? null : a);
      const mini = m.filter((x) => x > 0); if (mini.length) s.mini = mini; else delete s.mini;
    } else if (f === 'r2') put('r2', buf === '' ? null : parseInt(buf, 10));
    else if (f === 's') put(key, buf === '' ? null : digitsToSec(buf));
    else { const v = parseNum(buf); put(key, v === null ? null : f === 'd' && kind === 'd' ? Math.round(v * 1000) : v); if (f === 'w') delete s.auto; }
  }
  typed(i, j) {
    const E = this.edit;
    this.save(); this.redraw(i);
    // while typing "12+" or "62," the raw text stays visible
    if (/[+–,]$/.test(E.buf)) { const b = $('.cell.sel b', this.root); if (b) b.innerHTML = wrap(E.buf); }
    keypadHead(this.head());
  }
  /** Next set to fill in when editing the log or a template. */
  after(i, j) {
    if (this.live) return null;
    if (this.items[i].sets[j + 1]) return [i, j + 1];
    return this.items[i + 1]?.sets.length ? [i + 1, 0] : null;
  }
  next() {
    const { it, s, f } = this.edit, i = this.items.indexOf(it), j = it.sets.indexOf(s), F = this.fields(i), n = F.indexOf(f);
    if (n < F.length - 1) return this.open(i, j, F[n + 1]);
    if (this.live) { if (s.done) this.close(); else this.check(i, j); return; }
    const a = this.after(i, j);
    if (a) this.open(a[0], a[1], this.fields(a[0])[0]); else this.close();
  }
  close() {
    const E = this.edit;
    if (!E) return;
    this.edit = null;
    hideKeypad();
    const i = this.items.indexOf(E.it);
    if (E.s.done && !filled(E.s, E.kind) && this.live) delete E.s.done;
    if (E.f === 'w' && !this.tpl && i >= 0) retarget(E.it, E.it.sets.indexOf(E.s), S.settings.dropPercent, jumpOf(E.e) || 1, E.kind === 'a');
    this.save();
    if (i >= 0) this.redraw(i);
  }

  // ---------- Sheets ----------
  async setSheet(i, j) {
    this.close();
    const it = this.items[i], s = it.sets[j], e = exercise(it.ex), byReps = FIELDS[e.kind].includes('r'), mode = S.settings.effort, E = this.tpl ? 'gr' : 'rir';
    const now = () => (this.tpl ? '' : `<p class="set-now">${filled(s, e.kind) ? setText(s, e.kind) : 'Noch ohne Werte'}</p>`);
    const nth = isWork(s) && cls(s) === 'n' ? `Satz ${it.sets.slice(0, j + 1).filter((x) => isWork(x) && cls(x) === 'n').length}` : TYPES[s.t].name;
    const body = () => `${now()}<div class="types">${TYPE_KEYS.filter((k) => byReps || ['n', 'w', 'd', 'top', 'bo'].includes(k)).map((k) => `<button type="button" class="type${s.t === k ? ' on' : ''}" data-a="type" data-v="${k}" aria-pressed="${s.t === k}"><span class="tag t-${k}">${TYPES[k].tag || '1'}</span>${esc(TYPES[k].name)}</button>`).join('')}</div><p class="hint">${esc(TYPES[s.t].info)}</p>
      ${this.tpl ? '' : toggle('fail', s.fail, 'Bis zum Versagen', 'Keine saubere Wiederholung mehr möglich')}
      ${mode === 'off' || !byReps ? '' : `<div class="line"><span class="grow"><b>${mode === 'rpe' ? 'RPE' : 'Wiederholungen in Reserve'}</b></span></div>${segments('rir', [...[0, 0.5, 1, 1.5, 2, 3, 4].map((x) => [x, mode === 'rpe' ? num(10 - x, 1) : num(x, 1)]), ['', '–']], s[E] ?? '', 'Anstrengung')}`}
      ${this.tpl || !byReps ? '' : `<div class="line"><span class="grow"><b>Teilwiederholungen</b><small>Nach der letzten vollen Wiederholung</small></span>${stepper('p', s.p || 0, 'Teilwiederholungen')}</div>`}
      ${byReps ? `<label class="field inline"><span>Tempo <small>ab, unten, auf, oben</small></span><input name="tempo" type="text" maxlength="12" placeholder="3-1-1-0" value="${esc(s.tempo || '')}" autocomplete="off"></label>` : ''}
      ${this.tpl ? '' : `<label class="field"><span>Notiz zum Satz</span><input name="note" type="text" maxlength="140" value="${esc(s.note || '')}" autocomplete="off"></label>`}
      <div class="grid-3 acts"><button type="button" class="pick" data-a="copy">${ic('copy')}Duplizieren</button><button type="button" class="pick" data-a="drop">${ic('arrowDown')}Dropsatz</button><button type="button" class="pick danger" data-a="del">${ic('trash')}Löschen</button></div>`;
    const redo = (d) => { this.save(); this.redraw(i); const b = $('[data-body]', d), y = b.closest('.sheet-body').scrollTop; b.innerHTML = body(); bind(d); b.closest('.sheet-body').scrollTop = y; };
    const bind = (d) => { for (const n of $$('input', d)) n.oninput = () => { s[n.name] = n.value.trim() || undefined; if (!s[n.name]) delete s[n.name]; this.save(); }; };
    const act = await openSheet({
      title: `${nth}: ${e.name}`, cls: 'set-sheet', html: `<div data-body>${body()}</div>`,
      on: {
        type: (el) => { s.t = el.dataset.v; if (!TYPES[s.t].mini) delete s.mini; redo(el.closest('dialog')); },
        fail: (el) => { s.fail = !s.fail; if (s.fail) s.rir = 0; else { delete s.fail; delete s.rir; } redo(el.closest('dialog')); },
        rir: (el) => { if (el.dataset.v === '') delete s[E]; else s[E] = +el.dataset.v; if (s[E] !== 0) delete s.fail; redo(el.closest('dialog')); },
        p: (el) => { s.p = Math.max(0, (s.p || 0) + +el.dataset.v); if (!s.p) delete s.p; redo(el.closest('dialog')); },
        copy: (el, ev, close) => close('copy'), drop: (el, ev, close) => close('drop'), del: (el, ev, close) => close('del'),
      },
      mount: bind,
    });
    if (act === 'del') return this.removeSet(i, j);
    if (act === 'copy') { const c = clone(s); delete c.done; it.sets.splice(endOfChain(it.sets, j) + 1, 0, c); }
    if (act === 'drop') { const h = this.hints(i)[j]; addDrops(it, endOfChain(it.sets, j), 1, S.settings.dropPercent, this.tpl ? s.gw : it.sets[endOfChain(it.sets, j)].w ?? s.w ?? h.w, jumpOf(e) || 1, e.kind === 'a'); }
    this.save(); this.redraw(i);
  }

  async special(i) {
    this.close();
    const it = this.items[i], e = exercise(it.ex), byReps = FIELDS[e.kind].includes('r'), H = this.hints(i);
    const lastWork = it.sets.findLastIndex((s) => cls(s) === 'n'), weight = lastWork >= 0 ? (this.tpl ? it.sets[lastWork].gw : it.sets[lastWork].w ?? H[lastWork].w) : undefined;
    const pick = await menu('Spezialsätze', [
      { id: 'warm', label: 'Aufwärmsätze berechnen', icon: 'warm', sub: 'Rampe bis zum Arbeitsgewicht', hidden: e.kind !== 'w' },
      { id: 'd1', label: 'Dropsatz', icon: 'arrowDown', sub: 'Einmal Gewicht runter, ohne Pause weiter' },
      { id: 'd2', label: 'Doppelter Dropsatz', icon: 'arrowDown', sub: 'Zweimal runter' },
      { id: 'd3', label: 'Dreifacher Dropsatz', icon: 'arrowDown', sub: 'Dreimal runter' },
      { id: 'rp', label: 'Rest-Pause', icon: 'bolt', sub: '15 bis 20 s Pause, dann Mini-Sätze', hidden: !byReps },
      { id: 'my', label: 'Myo-Reps', icon: 'bolt', sub: 'Aktivierungssatz und Mini-Sätze mit 3 bis 5 Wdh.', hidden: !byReps },
      { id: 'cl', label: 'Cluster', icon: 'bolt', sub: 'Schwere Blöcke mit kurzen Pausen', hidden: !byReps },
      { id: 'top', label: 'Top-Satz und Back-off', icon: 'flame', sub: 'Ein schwerer Satz, danach zwei mit 12 % weniger', hidden: !byReps },
      { id: 'am', label: 'AMRAP', icon: 'flame', sub: 'So viele saubere Wiederholungen wie möglich', hidden: !byReps },
      { id: 'lp', label: 'Lengthened Partials', icon: 'sides', sub: 'Teilwiederholungen in der Dehnung', hidden: !byReps },
      { id: 'ec', label: 'Exzentrisch betont', icon: 'arrowDown', sub: '3 bis 5 s ablassen', hidden: !byReps },
      { id: 'bf', label: 'Blood Flow Restriction', icon: 'target', sub: '30, 15, 15, 15 Wdh. mit 20 bis 40 % vom 1RM', hidden: !byReps },
    ]);
    if (!pick) return;
    if (pick === 'warm') return this.warmUp(i);
    if (pick[0] === 'd' && pick.length === 2) {
      if (lastWork < 0) it.sets.push({ t: 'n' });
      const at = it.sets.findLastIndex((s) => cls(s) === 'n');
      addDrops(it, endOfChain(it.sets, at), +pick[1], S.settings.dropPercent, weight, jumpOf(e) || 1, e.kind === 'a');
    } else if (pick === 'top') {
      const open = it.sets.filter((s) => s.t === 'n' && !s.done);
      const set = [{ t: 'top', lo: 4, hi: 6 }, { t: 'bo' }, { t: 'bo' }];
      // open sets are turned into the new scheme, otherwise it is added below
      if (open.length) { const at = it.sets.indexOf(open[0]); it.sets = it.sets.filter((s) => !open.includes(s)); it.sets.splice(at, 0, ...set); } else it.sets.push(...set);
    } else if (pick === 'bf') {
      const best = recordsOf(it.ex).best.e1rm?.value, w = best ? Math.round((best * 0.3) / (jumpOf(e) || 1)) * (jumpOf(e) || 1) : undefined;
      it.sets.push(...[30, 15, 15, 15].map((r) => clean({ t: 'bf', gw: w, lo: r, hi: r })));
    } else {
      const l = nextSet(it);
      it.sets.push(clean({ ...l, t: pick, ...({ my: { lo: 12, hi: 20 }, cl: { lo: 3, hi: 5 }, ec: { tempo: '4-0-1-0' } }[pick] || {}) }));
    }
    this.save(); this.redraw(i);
  }

  async menu(i) {
    this.close();
    const it = this.items[i], e = exercise(it.ex), grouped = inGroup(this.items, i), byReps = FIELDS[e.kind].includes('r');
    const pick = await menu(e.name, [
      { id: 'warm', label: 'Aufwärmsätze berechnen', icon: 'warm', hidden: e.kind !== 'w' },
      { id: 'ss', label: grouped ? 'Weitere Übung in den Supersatz' : 'Supersatz bilden', icon: 'link' },
      { id: 'unss', label: 'Aus dem Supersatz lösen', icon: 'x', hidden: !grouped },
      { id: 'swap', label: 'Übung ersetzen', icon: 'swap', sub: this.live ? 'Passende Alternativen, nur für dieses Training' : 'Passende Alternativen' },
      { id: 'order', label: 'Reihenfolge ändern', icon: 'sort', hidden: this.items.length < 2 },
      { id: 'note', label: 'Notiz', icon: 'note', sub: this.tpl ? 'Steht in jedem Training mit dieser Vorlage' : 'Nur für dieses Training' },
      { id: 'pin', label: 'Angeheftete Notiz', icon: 'pin', sub: 'Erscheint immer bei dieser Übung, zum Beispiel Sitzhöhe 4' },
      { id: 'goal', label: 'Zielbereich', icon: 'target' },
      { id: 'rest', label: 'Pausenzeit', icon: 'timer' },
      { id: 'jump', label: 'Gewichtssprung', icon: 'scale', sub: `Aktuell ${num(jumpOf(e))} kg`, hidden: !FIELDS[e.kind].includes('w') },
      { id: 'sides', label: 'Seiten getrennt eintragen', icon: 'sides', sub: 'Eigene Wiederholungen für links und rechts', on: it.sides, hidden: !byReps },
      { id: 'del', label: 'Übung entfernen', icon: 'trash', danger: true },
    ]);
    if (pick === 'warm') return this.warmUp(i);
    if (pick === 'ss') return this.join(i);
    if (pick === 'unss') { unlink(this.items, i); this.save(); this.render(); }
    if (pick === 'swap') return this.swap(i);
    if (pick === 'order') return this.order();
    if (pick === 'note') return this.askNote(i);
    if (pick === 'pin') return this.askPinned(i);
    if (pick === 'goal') return this.askGoal(i);
    if (pick === 'rest') return this.askRest(i);
    if (pick === 'jump') { await jumpSheet(e); this.redraw(i); }
    if (pick === 'sides') { it.sides = !it.sides; if (!it.sides) { delete it.sides; for (const s of it.sets) delete s.r2; } this.save(); this.redraw(i); }
    if (pick === 'del') this.removeItem(i);
  }
  async warmUp(i) {
    const it = this.items[i], H = this.hints(i), first = it.sets.findIndex((s) => isWork(s)), old = first < 0 ? undefined : this.tpl ? it.sets[first].gw : it.sets[first].w ?? H[first].w;
    const list = await warmSheet(exercise(it.ex), old);
    if (!list?.length) return;
    // a weight typed there is meant for the work sets too
    if (!this.tpl && list.target !== old) it.sets.forEach((s, j) => { if (!s.done && cls(s) === 'n' && s.w === undefined && H[j].w === old) s.gw = list.target; });
    if (this.live && (!this.cur || it.sets.includes(this.cur)) && !it.sets.some((s) => s.done && isWork(s))) this.cur = null;
    it.sets = [...list.map((x) => ({ t: 'w', gw: x.w, lo: x.r, hi: x.r })), ...it.sets.filter((s) => s.t !== 'w' || s.done)];
    if (this.live && !this.cur) this.cur = it.sets.find((s) => !s.done);
    this.save(); this.redraw(i);
  }
  async ssMenu(i) {
    this.close();
    const [a, b] = groupAt(this.items, i);
    const pick = await menu(`Supersatz ${String.fromCharCode(64 + this.items[i].ss)}`, [
      { id: 'add', label: 'Weitere Übung in den Supersatz', icon: 'plus' }, { id: 'order', label: 'Reihenfolge ändern', icon: 'sort' }, { id: 'off', label: 'Supersatz auflösen', icon: 'x' },
    ]);
    if (pick === 'add') return this.join(b);
    if (pick === 'order') return this.order();
    if (pick === 'off') { for (let k = a; k <= b; k++) delete this.items[k].ss; tidyGroups(this.items); this.save(); this.render(); }
  }
  /** Chooses the partner for a superset: another exercise of this workout or a new one. */
  async join(i) {
    const [a, b] = groupAt(this.items, i), rest = this.items.map((it, k) => k).filter((k) => k < a || k > b);
    let k = 'new';
    if (rest.length) k = await menu('Supersatz mit', [...rest.map((x) => ({ id: String(x), label: this.ex(x).name, icon: 'link' })), { id: 'new', label: 'Neue Übung hinzufügen', icon: 'plus' }]);
    if (k === undefined) return;
    if (k === 'new') {
      const r = await pickExercises({ title: 'Partner für den Supersatz' });
      if (!r) return;
      this.items.splice(b + 1, 0, ...r.ids.map((id) => this.make(id)));
      for (let n = 0; n < r.ids.length; n++) link(this.items, b + n, b + n + 1);
    } else {
      const from = +k, [moved] = this.items.splice(from, 1), at = from < a ? b - 1 : b;
      delete moved.ss; tidyGroups(this.items);
      this.items.splice(at + 1, 0, moved); link(this.items, at, at + 1);
    }
    this.save(); this.render();
  }
  async swap(i) {
    const it = this.items[i], ex = await swapSheet({
      ex: it.ex, was: it.was, skip: this.items.map((x) => x.ex), docId: this.doc.id,
      note: this.live && S.active.tpl ? 'Gilt nur für dieses Training, deine Vorlage bleibt, wie sie ist.' : '',
    });
    if (!ex || ex === it.ex) return;
    const F = FIELDS[exercise(ex).kind], same = F.includes('r') === FIELDS[this.ex(i).kind].includes('r');
    if (this.mode === 'log') {
      // the sets were done, only the name was wrong: keep every value the new exercise can hold
      const lost = [...['w', 'r', 's', 'd'].filter((f) => !F.includes(f)), ...(F.includes('r') ? [] : ['r2', 'mini', 'p', 'lo', 'hi'])];
      const next = clean({ ...it, ex, was: it.was === ex ? undefined : it.was, rest: undefined, sets: it.sets.map((s) => { const o = { ...s }; for (const f of lost) delete o[f]; return o; }) });
      return this.undoable(`Ersetzt durch ${exercise(ex).name}`, () => { this.items[i] = next; }, () => { const at = this.items.indexOf(next); if (at >= 0) this.items[at] = it; });
    }
    if (this.live && S.active.watch?.k === it.k) this.stopWatch();
    const done = it.sets.filter((s) => s.done), open = it.sets.filter((s) => !s.done), from = open.findIndex((s) => cls(s) !== 'd'), fresh = this.make(ex);
    // the plan stays, only its weights belong to the old exercise
    const sets = same && from >= 0 ? open.slice(from).map((s) => clean({ t: s.t, lo: s.lo, hi: s.hi, gr: s.gr, gs: s.gs, gd: s.gd, tempo: s.tempo })) : done.length ? fresh.sets.slice(0, Math.max(1, open.length)) : fresh.sets;
    // the plan is remembered, the log then shows what was replaced
    const plan = it.was || it.ex, before = this.items[i - 1], next = clean({ ...fresh, ss: it.ss, rest: it.rest, pos: it.pos, was: this.live && it.pos && plan !== ex ? plan : undefined, sets });
    if (!done.length && it.pos && before?.pos === it.pos && before.ex === ex) { before.sets.push(...sets); this.items.splice(i, 1); }
    else if (done.length) { it.sets = done; this.items.splice(i + 1, 0, next); } else this.items[i] = next;
    if (open.includes(this.cur)) this.cur = sets[0];
    this.save(); this.render();
  }
  async order() {
    await openSheet({
      title: 'Reihenfolge', html: `<div class="sort-list">${this.items.map((it, i) => `<div class="sort-row" data-id="${it.k}">${thumb(this.ex(i), 'sm')}<span class="grow"><b>${esc(this.ex(i).name)}</b><small>${plural(it.sets.length, 'Satz', 'Sätze')}${it.ss ? ` · Supersatz ${String.fromCharCode(64 + it.ss)}` : ''}</small></span><button type="button" class="icon-btn" data-grip aria-label="${esc(this.ex(i).name)} verschieben">${ic('sort')}</button></div>`).join('')}</div><button type="button" class="btn primary" data-a="ok">Fertig</button>`,
      on: { ok: (el, ev, close) => close() },
      mount: (d) => { sortable($('.sort-list', d), (list) => { this.doc.items = list.map((k) => this.items.find((it) => it.k === k)); this.save(); }); },
    });
    // only now, a superset that is moved one by one is torn apart in between
    this.settle();
  }
  async askNote(i) {
    this.close();
    const it = this.items[i], t = await promptText('Notiz', { value: it.note || '', label: exercise(it.ex).name, long: true, max: 400 });
    if (t === undefined) return;
    if (t) it.note = t; else delete it.note;
    this.save(); this.redraw(i);
  }
  async askPinned(i) {
    this.close();
    const id = this.items[i].ex, t = await promptText('Angeheftete Notiz', { value: pref(id).note || '', label: exercise(id).name, long: true, max: 400, hint: 'Steht ab jetzt immer bei dieser Übung.' });
    if (t !== undefined) { setPref(id, { note: t || null }); this.render(); }
  }
  async askGoal(i) {
    this.close();
    const it = this.items[i], r = await goalSheet(this.goal(i, it.sets.find((s) => s.lo && isWork(s) && s.t === 'n')), exercise(it.ex).kind, { keep: this.tpl ? null : true });
    if (!r) return;
    for (const s of it.sets) if (!s.done && ['n', 'bo'].includes(s.t)) { if (r.keep || !FIELDS[exercise(it.ex).kind].includes('r')) { delete s.lo; delete s.hi; } else [s.lo, s.hi] = r.goal; }
    if (r.keep || !FIELDS[exercise(it.ex).kind].includes('r')) setPref(it.ex, { goal: r.goal });
    this.save(); this.render();
  }
  async askRest(i) {
    this.close();
    const it = this.items[i], r = await restSheet(this.restFor(i, null), { keep: this.tpl ? null : true });
    if (!r) return;
    if (r.keep) { delete it.rest; setPref(it.ex, { rest: r.sec }); } else it.rest = r.sec;
    this.save(); this.render();
  }

  // ---------- Exercises ----------
  make(ex) { return makeItem(ex, this.doc.id, this.tpl); }
  async add() {
    this.close();
    const r = await pickExercises();
    if (!r?.ids.length) return;
    const at = this.items.length;
    this.items.push(...r.ids.map((id) => this.make(id)));
    if (r.ss) for (let k = at; k < this.items.length - 1; k++) link(this.items, k, k + 1);
    this.save(); this.render(); emit('tick');
    $(`#x-${this.items[at].k}`, this.root)?.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
  }
}
/** Percent of the one rep max, for the detail pages. */
export const percent = (s, best) => (best ? (e1rm(s.w, sideReps(s)) / best) * 100 : 0);
