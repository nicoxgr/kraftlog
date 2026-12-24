// Editing a template or a finished workout. Unsaved changes survive leaving the page.

import { S, exercise, templateById, saveTemplate, workoutById, saveWorkout, folderById, removeWorkout } from '../store.js';
import { Editor } from '../editor.js';
import { openTemplate, closeTemplate, clone, finished } from '../session.js';
import { filled } from '../calc.js';
import { uid, esc, plural, date } from '../format.js';
import { go, back, path } from '../nav.js';
import { $ } from '../ui/dom.js';
import { ic } from '../ui/icons.js';
import { bodyMap } from '../ui/body.js';
import { toast } from '../ui/sheet.js';
import { setsOf, muscleBars, heat, head } from '../ui/parts.js';
import { pickFolder } from './train.js';

const drafts = new Map();

/** Common frame: draft handling, editor, save button. */
function editView({ title, fresh, mode, fields, more, wire, store }) {
  const key = path(), d = drafts.get(key) || { doc: fresh(), dirty: false };
  drafts.set(key, d);
  let ed, saved = false, drawMore = () => {};
  const touch = () => { d.dirty = true; drawMore(); };
  return {
    title, tabs: false, back: '/', cls: 'editing',
    actions: `<button type="button" class="btn primary slim" data-a="save">Sichern</button>`,
    html: `${fields(d.doc)}<div data-ed></div><button type="button" class="btn soft big" data-a="add">${ic('plus')}Übung hinzufügen</button><label class="field"><span>Notiz</span><textarea name="note" rows="3" maxlength="600">${esc(d.doc.note || '')}</textarea></label><div data-more></div>`,
    on: {
      add: () => ed.add(),
      save: () => { ed.close(); const to = store(d.doc); if (!to) return; saved = true; drafts.delete(key); if (to === true) back('/'); else go(to, { replace: true }); },
      ...wire?.on?.(d.doc, touch),
    },
    mount(page) {
      ed = new Editor($('[data-ed]', page), d.doc, { mode, changed: touch });
      $('[name=note]', page).oninput = (e) => { d.doc.note = e.target.value.trim(); touch(); };
      drawMore = () => { const m = $('[data-more]', page), o = !!$('details[open]', m); m.innerHTML = more?.(d.doc) || ''; if (o) $('details', m)?.setAttribute('open', ''); };
      drawMore(); wire?.mount?.(page, d.doc, touch);
      return () => { ed.destroy(); if (saved) return; if (d.dirty) toast('Änderungen nicht gesichert', { label: 'Weiter bearbeiten', run: () => go(key) }, 9000); else drafts.delete(key); };
    },
  };
}

export function templateView({ id }) {
  const t = id === 'neu' ? null : templateById(id);
  if (!t && id !== 'neu') return null;
  const folder = (d) => `${ic('folder')}<span class="grow">${esc(folderById(d.folder)?.name || 'Ohne Ordner')}</span>${ic('down')}`;
  return editView({
    title: t ? 'Vorlage bearbeiten' : 'Neue Vorlage', mode: 'tpl',
    fresh: () => (t ? openTemplate(t) : { id: uid('t-'), name: '', items: [] }),
    fields: (d) => `<div class="card form"><label class="field"><span>Name</span><input name="name" type="text" maxlength="60" value="${esc(d.name)}" placeholder="Zum Beispiel Push A" autocomplete="off" enterkeyhint="done"></label><button type="button" class="select" data-a="folder">${folder(d)}</button></div>`,
    more: (d) => { const n = d.items.reduce((a, it) => a + it.sets.filter((s) => s.t !== 'w').length, 0); if (!n) return ''; const s = setsOf([d]); return `<details class="card fold"><summary>Muskeln in dieser Vorlage<small>${plural(n, 'Satz', 'Sätze')}</small></summary>${bodyMap(heat(s, 6))}${muscleBars(s)}</details>`; },
    wire: {
      on: (d, touch) => ({ folder: async (el) => { const f = await pickFolder(d.folder); if (f === undefined) return; if (f) d.folder = f; else delete d.folder; el.innerHTML = folder(d); touch(); } }),
      mount: (page, d, touch) => { const i = $('[name=name]', page); i.oninput = () => { d.name = i.value; touch(); }; },
    },
    store: (d) => {
      if (!d.items.length) { toast('Füge zuerst eine Übung hinzu.'); return null; }
      d.name = d.name.trim() || 'Vorlage';
      saveTemplate(closeTemplate(d)); toast('Vorlage gesichert');
      return true;
    },
  });
}

const local = (t) => { const d = new Date(t); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
export function entryEditView({ id }) {
  const w = id === 'neu' ? null : workoutById(id);
  if (!w && id !== 'neu') return null;
  return editView({
    title: w ? 'Training bearbeiten' : 'Training nachtragen', mode: 'log',
    fresh: () => (w ? clone(w) : { id: uid('w-'), name: 'Training', start: Date.now() - 3600000, end: Date.now(), items: [] }),
    fields: (d) => `<div class="card form"><label class="field"><span>Name</span><input name="name" type="text" maxlength="60" value="${esc(d.name)}" autocomplete="off" enterkeyhint="done"></label><div class="two"><label class="field"><span>Beginn</span><input name="start" type="datetime-local" value="${local(d.start)}" max="${local(Date.now())}"></label><label class="field"><span>Dauer in Minuten</span><input name="min" type="text" inputmode="numeric" maxlength="3" value="${Math.round((d.end - d.start) / 60000)}"></label></div></div>`,
    wire: {
      mount: (page, d, touch) => {
        const q = (n) => $(`[name=${n}]`, page);
        q('name').oninput = () => { d.name = q('name').value; touch(); };
        q('start').onchange = () => { const t = new Date(q('start').value).getTime(); if (!t) return; const len = d.end - d.start; d.start = Math.min(t, Date.now()); d.end = d.start + len; touch(); };
        q('min').oninput = () => { const m = parseInt(q('min').value, 10); if (m > 0) { d.end = d.start + m * 60000; touch(); } };
      },
    },
    store: (d) => {
      const out = clone(d);
      for (const it of out.items) { const k = exercise(it.ex).kind; for (const s of it.sets) if (filled(s, k)) s.done ||= out.start; else delete s.done; }
      const f = finished(out, out.end);
      if (!f.items.length) { toast('Trag mindestens einen Satz mit Werten ein.'); return null; }
      f.name = f.name.trim() || 'Training'; if (!f.note) delete f.note;
      saveWorkout(f); toast('Training gesichert');
      return w ? true : `/verlauf/${f.id}`;
    },
  });
}
