// Start page: this week, start a workout, templates in folders.

import { cloud, trouble } from '../sync.js';
import { S, exercise, pref, lastRun, nextTemplate, templateById, folderById, saveTemplate, removeTemplate, saveFolder, removeFolder, reorder } from '../store.js';
import { weekStart, addDays, dayStart, date, ago, plural, esc, dur, uid, num, DAY } from '../format.js';
import { emptyWorkout, fromTemplate, clone, progress } from '../session.js';
import { defaultsOf } from '../editor.js';
import { go, refresh } from '../nav.js';
import { ic } from '../ui/icons.js';
import { thumb } from '../ui/thumb.js';
import { bodyMap } from '../ui/body.js';
import { $, segments, setSegment } from '../ui/dom.js';
import { openSheet, menu, confirm, ask, promptText, toast } from '../ui/sheet.js';
import { sortable } from '../ui/gestures.js';
import { tipsNews, tipsLink } from './coach.js';
import { begin, planLine, planTime, setsOf, muscleBars, zoneLegend, heat, head, link } from '../ui/parts.js';

const restOf = (it) => it.rest ?? pref(it.ex).rest ?? defaultsOf(it.ex)[2];

/** Weeks in a row with at least one workout, the running week counts once it has one. */
export function streak() {
  const weeks = new Set(S.workouts.map((w) => weekStart(w.start)));
  let t = weekStart(Date.now()), n = 0;
  if (!weeks.has(t)) t = weekStart(addDays(t, -3));
  while (weeks.has(t)) { n++; t = weekStart(addDays(t, -3)); }
  return n;
}
function week() {
  const from = weekStart(Date.now()), today = dayStart(Date.now()), days = new Set(S.workouts.filter((w) => w.start >= from).map((w) => dayStart(w.start)));
  const done = S.workouts.filter((w) => w.start >= from).length, goal = S.settings.goalPerWeek, n = streak();
  return `<a class="card week" href="#/verlauf"><span class="week-d">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d, i) => { const t = addDays(from, i), k = dayStart(t); return `<span class="${days.has(k) ? 'on' : ''}${k === today ? ' now' : ''}"><small>${d}</small><i>${days.has(k) ? ic('check') : new Date(t).getDate()}</i></span>`; }).join('')}</span><span class="week-f"><span>${goal ? `<b>${done} von ${goal}</b> Trainings diese Woche` : `<b>${plural(done, 'Training', 'Trainings')}</b> diese Woche`}</span>${n > 1 ? `<span class="fire">${ic('flame')}${n} Wochen am Stück</span>` : ''}</span></a>`;
}

const card = (t) => { const at = lastRun(t.id); return `<button type="button" class="card tpl" data-a="open" data-id="${t.id}"><b>${esc(t.name)}</b><span class="tpl-x">${t.items.map((it) => esc(exercise(it.ex).name.replace(/ \(.+\)$/, ''))).join(', ') || 'Noch leer'}</span><small>${at ? ago(at) : 'Noch nicht trainiert'}</small></button>`; };
const row = (f) => S.templates.filter((t) => (t.folder && folderById(t.folder) ? t.folder : null) === f);

function first() {
  return `<section class="card hello"><h2>Willkommen bei Kraftlog</h2><p>Trag deine Sätze ein, sieh jede Übung in Bewegung und lies nach, was beim Muskelaufbau wirklich zählt.</p><div class="list flat">${link('/einstellungen', 'save', 'Daten aus Strong übernehmen', 'Alle Trainings per CSV-Export')}${link('/plaene', 'plan', 'Fertigen Plan wählen', 'Ganzkörper, Oberkörper/Unterkörper, Push Pull Legs und mehr')}<button type="button" class="row-btn" data-a="newtpl">${ic('edit')}<span class="grow"><b>Eigene Vorlage bauen</b><small>Übungen, Sätze und Pausen frei zusammenstellen</small></span>${ic('next', 'chev')}</button></div></section>`;
}

export function trainView() {
  const next = nextTemplate(), a = S.active, loose = row(null), fresh = !S.workouts.length && !S.templates.length;
  const sick = trouble(), late = !cloud() && S.workouts.length > 9 && Date.now() - Math.max(S.settings.lastBackup || 0, S.workouts.at(-1).start) > 30 * DAY && Date.now() - (S.settings.lastBackup || 0) > 30 * DAY;
  const start = a
    ? `<a class="btn primary big" href="#/workout">${ic('play')}Training fortsetzen<small>${progress(a).done} von ${progress(a).all} Sätzen</small></a>`
    : `${next ? `<section class="card next"><small>Als Nächstes dran</small><div class="next-r"><span class="grow"><b>${esc(next.name)}</b><small>${plural(next.items.length, 'Übung', 'Übungen')} · etwa ${dur(planTime(next.items, restOf))}</small></span><button type="button" class="btn primary" data-a="start" data-id="${next.id}">${ic('play')}Starten</button></div></section>` : ''}<button type="button" class="btn ${next ? 'soft' : 'primary'} big" data-a="blank">${ic('plus')}Leeres Training starten</button>`;
  return {
    title: 'Training',
    html: `${fresh ? '' : week()}<div class="starts">${start}</div>${fresh ? first() : ''}
      ${tipsNews()}
      ${sick ? `<a class="note-row" href="#/einstellungen">${ic('cloud')}<span class="grow">Cloud-Sync: ${sick}.</span>${ic('next', 'chev')}</a>` : ''}
      ${late ? `<a class="note-row" href="#/einstellungen">${ic('save')}<span class="grow">${S.settings.lastBackup ? 'Dein letztes Backup ist über 30 Tage her.' : 'Du hast noch kein Backup.'} Sicher deine Daten.</span>${ic('next', 'chev')}</a>` : ''}
      ${head('Vorlagen', `<span class="h-acts"><button type="button" class="icon-btn" data-a="newfolder" aria-label="Ordner anlegen">${ic('folder')}</button><button type="button" class="icon-btn" data-a="newtpl" aria-label="Vorlage anlegen">${ic('plus')}</button></span>`)}
      ${S.folders.map((f) => `<section class="folder"><button type="button" class="folder-h" data-a="folder" data-id="${f.id}">${ic('folder')}<b>${esc(f.name)}</b>${ic('more')}</button>${row(f.id).length ? `<div class="tpls">${row(f.id).map(card).join('')}</div>` : '<p class="hint">Dieser Ordner ist leer. Verschiebe Vorlagen über ihr Menü hierher.</p>'}</section>`).join('')}
      ${loose.length ? `<section class="folder">${S.folders.length ? '<h3 class="folder-h plain">Ohne Ordner</h3>' : ''}<div class="tpls">${loose.map(card).join('')}</div></section>` : ''}
      ${!S.templates.length && !fresh ? `<p class="muted">Vorlagen sparen dir das Zusammenstellen vor jedem Training.</p>` : ''}
      <div class="list">${link('/plaene', 'plan', 'Fertige Pläne', 'Bewährte Splits für 2 bis 6 Tage pro Woche')}${tipsLink()}</div>`,
    on: {
      blank: () => begin(() => emptyWorkout(new Date().getHours() < 11 ? 'Training am Morgen' : new Date().getHours() < 17 ? 'Training am Mittag' : 'Training am Abend')),
      start: (el) => begin(() => fromTemplate(templateById(el.dataset.id))),
      open: (el) => preview(templateById(el.dataset.id)),
      newtpl: () => go('/vorlage/neu'),
      newfolder: async () => { const name = await promptText('Neuer Ordner', { max: 40 }); if (name) { saveFolder({ id: uid('f-'), name }); refresh(); } },
      folder: (el) => folderMenu(folderById(el.dataset.id)),
    },
  };
}

// ---------- Template ----------
async function preview(t) {
  const sets = setsOf([t]), n = t.items.reduce((a, it) => a + it.sets.filter((s) => s.t !== 'w').length, 0), at = lastRun(t.id);
  const act = await openSheet({
    title: t.name, cls: 'preview', head: `<button type="button" class="icon-btn" data-a="more" aria-label="Mehr Optionen">${ic('more')}</button>`,
    html: `<p class="muted">${plural(n, 'Satz', 'Sätze')} · etwa ${dur(planTime(t.items, restOf))} · ${at ? `zuletzt ${ago(at)}` : 'noch nicht trainiert'}</p>${t.note ? `<p class="ex-note">${ic('note')}<span>${esc(t.note)}</span></p>` : ''}
      <div class="plan-list">${t.items.map((it) => { const e = exercise(it.ex); return `<button type="button" class="plan-row${it.ss ? ` ss ss-${((it.ss - 1) % 6) + 1}` : ''}" data-a="show" data-id="${it.ex}">${thumb(e, 'sm')}<span class="grow"><b>${esc(e.name)}</b><small>${planLine(it)}</small></span></button>`; }).join('') || '<p class="muted center">Diese Vorlage hat noch keine Übungen.</p>'}</div>
      ${n ? `<details class="fold"><summary>Muskeln und Sätze</summary>${bodyMap(heat(sets, 6))}${muscleBars(sets)}</details>` : ''}
      <div class="foot"><button type="button" class="btn soft" data-a="edit">${ic('edit')}Bearbeiten</button><button type="button" class="btn primary" data-a="start">${ic('play')}Starten</button></div>`,
    on: { start: (el, e, close) => close('start'), edit: (el, e, close) => close('edit'), more: (el, e, close) => close('more'), show: async (el) => (await import('../ui/exdetail.js')).exerciseSheet(el.dataset.id) },
  });
  if (act === 'start') return begin(() => fromTemplate(t));
  if (act === 'edit') return go(`/vorlage/${t.id}`);
  if (act !== 'more') return;
  const pick = await menu(t.name, [
    { id: 'edit', label: 'Bearbeiten', icon: 'edit' }, { id: 'copy', label: 'Duplizieren', icon: 'copy' },
    { id: 'move', label: 'In Ordner verschieben', icon: 'folder' }, { id: 'sort', label: 'Reihenfolge ändern', icon: 'sort', hidden: row(t.folder || null).length < 2 }, { id: 'del', label: 'Löschen', icon: 'trash', danger: true },
  ]);
  if (pick === 'edit') return go(`/vorlage/${t.id}`);
  if (pick === 'copy') { const c = clone(t); saveTemplate({ ...c, id: uid('t-'), name: `${t.name} Kopie`, order: undefined }); refresh(); }
  if (pick === 'move') { const f = await pickFolder(t.folder); if (f !== undefined) { saveTemplate({ ...t, folder: f || undefined }); refresh(); } }
  if (pick === 'sort') await sort('templates', row(t.folder || null));
  if (pick === 'del') { removeTemplate(t.id); refresh(); toast('Vorlage gelöscht', { label: 'Rückgängig', run: () => { saveTemplate(t); refresh(); } }); }
}
/** Resolves with the folder id, '' for none, undefined when dismissed. */
export async function pickFolder(now) {
  const f = await menu('Ordner', [{ id: '', label: 'Ohne Ordner', on: !now }, ...S.folders.map((x) => ({ id: x.id, label: x.name, icon: 'folder', on: x.id === now })), { id: '+', label: 'Neuer Ordner', icon: 'plus' }]);
  if (f !== '+') return f;
  const name = await promptText('Neuer Ordner', { max: 40 });
  return name ? saveFolder({ id: uid('f-'), name }).id : undefined;
}
async function sort(kind, list) {
  await openSheet({ title: 'Reihenfolge', html: `<div class="sort-list">${list.map((t) => `<div class="sort-row" data-id="${t.id}"><span class="grow"><b>${esc(t.name)}</b></span><button type="button" class="icon-btn" data-grip aria-label="${esc(t.name)} verschieben">${ic('sort')}</button></div>`).join('')}</div><button type="button" class="btn primary" data-a="close">Fertig</button>`, mount: (d) => { sortable($('.sort-list', d), (ids) => reorder(kind, ids)); } });
  refresh();
}

// ---------- Folder ----------
async function folderMenu(f) {
  const list = row(f.id);
  const pick = await menu(f.name, [
    { id: 'plan', label: 'Plan auswerten', icon: 'chart', sub: 'Sätze pro Muskel und Woche', hidden: !list.length }, { id: 'name', label: 'Umbenennen', icon: 'edit' },
    { id: 'sort', label: 'Vorlagen sortieren', icon: 'sort', hidden: list.length < 2 }, { id: 'folders', label: 'Ordner sortieren', icon: 'folder', hidden: S.folders.length < 2 }, { id: 'del', label: 'Ordner löschen', icon: 'trash', danger: true },
  ]);
  if (pick === 'plan') return analyse(f.name, list);
  if (pick === 'name') { const name = await promptText('Ordner umbenennen', { value: f.name, max: 40 }); if (name) { saveFolder({ ...f, name }); refresh(); } }
  if (pick === 'sort') return sort('templates', list);
  if (pick === 'folders') return sort('folders', S.folders);
  if (pick === 'del') {
    const a = list.length ? await ask('Ordner löschen', `Was soll mit ${list.length === 1 ? 'der Vorlage' : `den ${list.length} Vorlagen`} darin passieren?`, [{ id: 'keep', label: 'Vorlagen behalten', cls: 'primary' }, { id: 'all', label: 'Alles löschen', cls: 'danger' }]) : (await confirm('Ordner löschen', f.name, 'Löschen')) && 'keep';
    if (a) { removeFolder(f.id, a === 'all'); refresh(); }
  }
}
/** Weekly volume of a group of templates. */
export function analyse(title, list, times = 1) {
  const body = () => { const s = setsOf(list), o = Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v * times])); return `${bodyMap(heat(o, 14))}${muscleBars(o, { zones: true })}${zoneLegend}`; };
  return openSheet({
    title, html: `<p class="muted">Sätze pro Woche, wenn du jede Vorlage so oft machst:</p>${segments('x', [1, 2, 3].map((n) => [n, `${num(n)}×`]), times, 'Durchläufe pro Woche')}<div data-out>${body()}</div>`,
    on: { x: (el) => { times = +el.dataset.v; setSegment(el); $('[data-out]', el.closest('dialog')).innerHTML = body(); } },
  });
}
