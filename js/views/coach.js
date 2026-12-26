// Tips from the private repository: read them, take over the proposed changes or decline them.

import { BY_ID } from '../../data/exercises.js';
import { S, exercise, setSetting, commit, readDraft } from '../store.js';
import { cloud, posts } from '../sync.js';
import { plan } from '../coach.js';
import { goalOf } from '../editor.js';
import { date, esc, plural, uid } from '../format.js';
import { refresh } from '../nav.js';
import { ic } from '../ui/icons.js';
import { thumb } from '../ui/thumb.js';
import { toast } from '../ui/sheet.js';
import { empty, link } from '../ui/parts.js';

const DONE = ['Abgelehnt', 'Übernommen', 'Gelesen'], stateOf = (p) => S.settings.coach[p.id];
const open = (p) => stateOf(p) === undefined;
const planOf = (p) => (p.broken ? { rows: [], ops: [], items: {} } : plan(p.changes, S, { exercise: (id) => (BY_ID[id] || S.customs.has(id) ? exercise(id) : null), goalOf, uid }));
const useful = (r) => r.ops.length > 0 || Object.keys(r.items).length > 0;

/** Rows for the start page: news on top, the archive further down. */
export function tipsNews() {
  const l = posts().filter(open);
  if (!l.length) return '';
  return `<div class="list">${link('/tipps', 'bell', l.length > 1 ? plural(l.length, 'neuer Tipp', 'neue Tipps') : l[0].title, l.length > 1 ? l.map((p) => p.title).join(' · ') : l[0].changes.length ? 'Neuer Tipp mit Vorschlag' : 'Neuer Tipp')}</div>`;
}
export const tipsLink = () => (posts().length ? link('/tipps', 'bell', 'Tipps', 'Hinweise und Vorschläge zu deinem Training') : '');

const text = (t) => t.trim().split(/\n\s*\n/).map((x) => `<p>${esc(x).replace(/\n/g, '<br>')}</p>`).join('');
function changes(p, r) {
  if (p.broken) return `<p class="hint">Diesen Vorschlag versteht deine Version von Kraftlog nicht. Lade die App neu, dann holt sie sich das Update.</p>`;
  if (!r.rows.length) return '';
  const row = (x) => { const now = open(p), sub = `${x.sub}${now && x.state ? `, ${x.state}` : ''}`, body = `<span class="grow"><b>${esc(x.title)}</b><small>${esc(sub)}</small>${now && x.skip ? `<small class="skip">${esc(x.skip)}</small>` : ''}</span>`; return x.ex ? `<button type="button" class="plan-row" data-a="show" data-id="${esc(x.ex)}">${thumb(exercise(x.ex), 'sm')}${body}</button>` : `<div class="plan-row"><span class="th none sm">${ic('plan')}</span>${body}</div>`; };
  return `<div class="plan-list">${r.rows.map(row).join('')}</div>`;
}
function card(p) {
  const r = planOf(p), st = stateOf(p), can = useful(r), btn = (a, label, cls) => `<button type="button" class="btn ${cls}" data-a="${a}" data-id="${p.id}">${label}</button>`, when = `<small>${date(Date.parse(`${p.date}T12:00`), 'dayY')}</small>`, body = `${text(p.text)}${changes(p, r)}`;
  if (open(p)) return `<article class="card post">${when}<h2>${esc(p.title)}</h2>${body}<div class="foot">${can ? btn('no', 'Ablehnen', 'soft') + btn('take', 'Übernehmen', 'primary') : btn('read', 'Gelesen', 'soft')}</div></article>`;
  return `<details class="card fold post"><summary><span class="grow">${esc(p.title)}<small>${DONE[st] || DONE[2]}</small></span></summary>${when}${body}${st === 0 && can ? btn('take', 'Doch übernehmen', 'soft') : ''}</details>`;
}

export function coachView() {
  const list = posts(), mark = (id, v) => setSetting({ coach: { ...S.settings.coach, [id]: v } }), byId = (el) => posts().find((p) => p.id === el.dataset.id);
  const unmark = (id, was) => { const c = { ...S.settings.coach }; if (was === undefined) delete c[id]; else c[id] = was; setSetting({ coach: c }); refresh(); };
  let busy = false;
  return {
    title: 'Tipps', back: '/',
    html: list.length ? [...list.filter(open), ...list.filter((p) => !open(p))].map(card).join('') : empty('bell', cloud() ? 'Noch keine Tipps.' : 'Tipps kommen über den Cloud-Sync. Richte ihn in den Einstellungen ein.'),
    on: {
      show: async (el) => (await import('../ui/exdetail.js')).exerciseSheet(el.dataset.id),
      read: (el) => { mark(el.dataset.id, 2); refresh(); },
      no: (el) => { const id = el.dataset.id, was = S.settings.coach[id]; mark(id, 0); refresh(); toast('Tipp abgelehnt', { label: 'Rückgängig', run: () => unmark(id, was) }); },
      take: async (el) => {
        const p = byId(el); if (!p || busy) return;
        const r = planOf(p), draft = readDraft()?.key, id = p.id, was = stateOf(p);
        // saving the old draft later would undo the change
        if (draft && r.ops.some(([s, x]) => draft === `/${s === 'templates' ? 'vorlage' : 'log'}/${x}`)) return toast('Du hast noch nicht gesicherte Änderungen. Sichere oder verwirf sie zuerst.', null, 6000);
        busy = true;
        try {
          const back = await commit(r); mark(id, 1); refresh();
          toast('Übernommen', { label: 'Rückgängig', run: async () => { try { await commit(back); unmark(id, was); } catch (e) { console.error(e); toast('Rückgängig hat nicht geklappt.'); } } }, 9000);
        } catch (e) { console.error(e); toast('Speichern hat nicht geklappt. Es ist alles beim Alten.'); } finally { busy = false; }
      },
    },
  };
}
