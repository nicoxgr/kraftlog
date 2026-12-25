// Searchable exercise list with filters. Used by the tab and by the picker inside a workout.

import { allExercises, usedExercises, pref } from '../store.js';
import { PARTS, GEAR, MUSCLES } from '../../data/exercises.js';
import { esc, fold, plural } from '../format.js';
import { ic } from './icons.js';
import { thumb } from './thumb.js';
import { $, actions } from './dom.js';
import { menu } from './sheet.js';

const TAGS = { cardio: 'Cardio', reha: 'Reha und Mobilität', whole: 'Ganzkörper' };
const partFor = (e) => PARTS.find((p) => p[2].includes(e.primary[0]));
/** Filter that shows similar exercises. */
export const partKey = (e) => (TAGS[e.tag] && e.tag !== 'whole' ? e.tag : partFor(e)?.[0] || (TAGS[e.tag] ? e.tag : null));
export const partOf = (e) => (e.tag === 'cardio' ? 'Cardio' : e.primary[0] === 'adductors' ? 'Adduktoren' : (PARTS.find((p) => p[2].includes(e.primary[0]))?.[1] || TAGS[e.tag] || 'Sonstiges'));
export const gearOf = (e) => GEAR[e.gear] || 'Sonstiges';
export const freshState = () => ({ q: '', part: null, gear: null, fav: false });

const texts = new Map();
/** Name, aliases, muscles and gear in one folded string. */
function hay(e) {
  if (e.custom || !texts.has(e.id)) texts.set(e.id, fold([e.name, ...e.names, gearOf(e), partOf(e), ...[...e.primary, ...e.secondary].map((m) => MUSCLES[m])].join(' ')).replace(/[-/]/g, ' '));
  return texts.get(e.id);
}
const inPart = (e, part) => (TAGS[part] ? e.tag === part : e.tag !== 'reha' && e.tag !== 'cardio' && PARTS.find((p) => p[0] === part)[2].some((m) => e.primary.includes(m)));

/** Matches in ranked order. */
export function search(state, used) {
  const words = fold(state.q).replace(/[-/]/g, ' ').split(/\s+/).filter(Boolean), out = [];
  for (const e of allExercises()) {
    if (state.part && !inPart(e, state.part)) continue;
    if (state.gear && e.gear !== state.gear) continue;
    if (state.fav && !pref(e.id).fav) continue;
    let score = Math.min(6, (used.get(e.id)?.count || 0) / 4);
    if (words.length) {
      const h = hay(e), n = fold(e.name).replace(/[-/]/g, ' ');
      if (!words.every((w) => h.includes(w))) continue;
      const q = words.join(' ');
      if (n === q) score += 100;
      if (n.startsWith(q)) score += 30; else if (n.includes(q)) score += 18;
      for (const w of words) score += new RegExp(`(^| )${w.replace(/[^a-z0-9]/g, '')}`).test(n) ? 8 : n.includes(w) ? 4 : 0;
      if (e.names.some((x) => fold(x) === q)) score += 40;
      if (e.tag === 'reha') score -= 6;
      score -= n.length / 60;
    }
    out.push([score, e]);
  }
  return words.length ? out.sort((a, b) => b[0] - a[0]).map((x) => x[1]) : out.map((x) => x[1]).sort((a, b) => a.name.localeCompare(b.name, 'de'));
}

/**
 * opts: { onTap(id), selected: [ids] | null, onInfo(id), empty: html }
 * Returns { redraw, destroy }.
 */
export function mountList(root, state, opts) {
  const pick = !!opts.selected;
  root.innerHTML = `<div class="finder"><label class="search">${ic('search')}<input type="search" placeholder="Übung, Muskel oder Gerät" aria-label="Übung suchen" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"></label><div class="chips" data-chips></div></div><div class="ex-list" data-list></div>`;
  const input = $('input', root), list = $('[data-list]', root), chips = $('[data-chips]', root);
  input.value = state.q;

  const row = (e, used) => {
    const n = pick ? opts.selected.indexOf(e.id) : -1, u = used.get(e.id);
    return `<div class="ex-row${n >= 0 ? ' on' : ''}" data-id="${e.id}"><button type="button" class="ex-main" data-a="tap" data-id="${e.id}"${pick ? ` aria-pressed="${n >= 0}"` : ''}>${thumb(e)}<span class="grow"><b>${esc(e.name)}</b><small>${esc(partOf(e))} · ${esc(gearOf(e))}</small></span>${n >= 0 ? `<i class="num">${n + 1}</i>` : u ? `<small class="uses">${u.count}×</small>` : ''}</button>${pick ? `<button type="button" class="icon-btn" data-a="info" data-id="${e.id}" aria-label="Ausführung ansehen: ${esc(e.name)}">${ic('info')}</button>` : ''}</div>`;
  };
  const section = (title, items, used) => (items.length ? `<h3 class="list-h">${esc(title)}</h3>${items.map((e) => row(e, used)).join('')}` : '');

  function redraw() {
    const used = new Map(usedExercises().map((u) => [u.id, u])), hits = search(state, used), filtered = state.q || state.part || state.gear || state.fav;
    chips.innerHTML = `<button type="button" class="chip${state.part ? ' on' : ''}" data-a="part">${esc(state.part ? TAGS[state.part] || PARTS.find((p) => p[0] === state.part)[1] : 'Körperteil')}${ic('down')}</button><button type="button" class="chip${state.gear ? ' on' : ''}" data-a="gear">${esc(state.gear ? GEAR[state.gear] : 'Gerät')}${ic('down')}</button><button type="button" class="chip${state.fav ? ' on' : ''}" data-a="fav" aria-pressed="${state.fav}">${ic('star')}Favoriten</button>${filtered ? `<button type="button" class="chip" data-a="reset">${ic('x')}Alle</button>` : ''}`;
    let html = '';
    if (!hits.length) html = `<div class="empty">${ic('search')}<p>${state.fav && !state.q ? 'Noch keine Favoriten. Tippe in einer Übung auf den Stern.' : 'Dazu gibt es keine Übung.'}</p>${opts.empty || ''}</div>`;
    else if (state.q) html = `<p class="count">${plural(hits.length, 'Übung', 'Übungen')}</p>${hits.map((e) => row(e, used)).join('')}`;
    else {
      const mine = hits.filter((e) => used.has(e.id)).sort((a, b) => used.get(b.id).last - used.get(a.id).last || used.get(b.id).count - used.get(a.id).count);
      if (filtered) html = section('Von dir trainiert', mine, used) + section(mine.length ? 'Weitere' : plural(hits.length, 'Übung', 'Übungen'), hits.filter((e) => !used.has(e.id)), used);
      else {
        html = section('Zuletzt trainiert', mine.slice(0, 8), used);
        let letter = '';
        for (const e of hits) { const l = fold(e.name)[0].toUpperCase(); if (l !== letter) { letter = l; html += `<h3 class="list-h">${/[A-Z]/.test(l) ? l : '#'}</h3>`; } html += row(e, used); }
      }
    }
    list.innerHTML = html;
  }
  const top = () => { const b = root.closest('.sheet-body') || document.scrollingElement; if (b.scrollTop > 0) b.scrollTop = 0; };
  input.addEventListener('input', () => { state.q = input.value; redraw(); top(); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
  const off = actions(root, {
    tap: (el) => {
      opts.onTap(el.dataset.id);
      if (!pick) return;
      // keep the scroll position and the focus, only the numbers change
      const used = new Map(usedExercises().map((u) => [u.id, u]));
      for (const r of [...list.querySelectorAll('.ex-row')]) {
        const id = r.dataset.id, on = opts.selected.includes(id);
        if (!on && !r.classList.contains('on')) continue;
        const t = document.createElement('template'); t.innerHTML = row(allExercises().find((e) => e.id === id), used); r.replaceWith(t.content);
      }
    },
    info: (el) => opts.onInfo?.(el.dataset.id),
    part: async () => { const v = await menu('Körperteil', [{ id: '', label: 'Alle', on: !state.part }, ...PARTS.map((p) => ({ id: p[0], label: p[1], on: state.part === p[0] })), ...Object.entries(TAGS).map(([id, label]) => ({ id, label, on: state.part === id }))]); if (v !== undefined) { state.part = v || null; redraw(); top(); } },
    gear: async () => { const v = await menu('Gerät', [{ id: '', label: 'Alle', on: !state.gear }, ...Object.entries(GEAR).map(([id, label]) => ({ id, label, on: state.gear === id }))]); if (v !== undefined) { state.gear = v || null; redraw(); top(); } },
    fav: () => { state.fav = !state.fav; redraw(); top(); },
    reset: () => { Object.assign(state, freshState()); input.value = ''; redraw(); top(); },
  });
  redraw();
  return { redraw, destroy: off };
}
