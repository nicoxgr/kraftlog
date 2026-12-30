// Settings, import, export, backup.

import { S, on, exercise, setSetting, byName, addWorkouts, backup, readBackup, restore, wipe, saveFolder, saveTemplate, persist } from '../store.js';
import { importStrong, exportCSV } from '../csv.js';
import { TYPES } from '../calc.js';
import { toTemplate } from '../session.js';
import { goalOf } from '../editor.js';
import { APP_VERSION } from '../version.js';
import { EXERCISES } from '../../data/exercises.js';
import { date, num, plural, uid, esc, clock, ago, DAY } from '../format.js';
import { beep, unlockAudio } from '../live.js';
import { go, refresh } from '../nav.js';
import { $, segments, setSegment, toggle, stepper } from '../ui/dom.js';
import { ic } from '../ui/icons.js';
import { openSheet, confirm, ask, toast, promptText } from '../ui/sheet.js';
import { head, link } from '../ui/parts.js';
import { cloud, statusText, disconnect } from '../sync.js';
import { alarmKnown, alarmOn, switchAlarm } from '../alarm.js';
import { openCloud } from './cloud.js';
import { openAlarm, turnOn } from './alarm.js';

const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25, 0.5], BARS = [['lh', 'Langhantel'], ['sz', 'SZ-Stange'], ['sm', 'Multipresse']];
const line = (label, sub, right) => `<div class="line"><span class="grow"><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</span>${right}</div>`;
const row = (a, icon, label, sub, cls = '') => `<button type="button" class="row-btn ${cls}" data-a="${a}">${ic(icon)}<span class="grow"><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</span></button>`;

/** Gives a file to the user: share sheet on the phone, download elsewhere. Resolves false when cancelled. */
async function deliver(name, type, text) {
  const file = new File([text], name, { type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return true;
}
const pickFile = (accept) => new Promise((done) => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.hidden = true; document.body.append(i); i.onchange = () => { done(i.files[0]); i.remove(); }; i.oncancel = () => { done(null); i.remove(); }; i.click(); });
const stamp = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export async function saveBackup() {
  if (await deliver(`kraftlog-backup-${stamp()}.json`, 'application/json', JSON.stringify(backup()))) { setSetting({ lastBackup: Date.now() }); toast('Backup erstellt'); return true; }
  return false;
}

async function readFile(file) {
  if (!file) return;
  const text = await file.text();
  if (/^\s*\{/.test(text)) {
    let data; try { data = JSON.parse(text); } catch { return toast('Die Datei ist beschädigt.'); }
    try { readBackup(data); } catch (e) { return toast(e.message, null, 6000); }
    if ((S.workouts.length || S.templates.length) && !(await confirm('Backup einspielen?', `Das Backup vom ${date(data.created, 'dayY')} enthält ${plural(data.workouts.length, 'Training', 'Trainings')} und ${plural(data.templates?.length || 0, 'Vorlage', 'Vorlagen')}. Es ersetzt alles, was jetzt in der App ist.`, 'Ersetzen'))) return;
    try { await restore(data); toast('Backup eingespielt'); refresh(); } catch (e) { toast(e.message || 'Das Backup ließ sich nicht lesen.'); }
    return;
  }
  let r; try { r = importStrong(text, byName); } catch (e) { return toast(e.message || 'Diese Datei kann ich nicht lesen.', null, 6000); }
  if (!r.workouts.length) return toast('In der Datei stehen keine Trainings.');
  const sets = r.workouts.reduce((a, w) => a + w.items.reduce((b, it) => b + it.sets.length, 0), 0);
  const ok = await ask('Import prüfen', '', [{ id: 'go', label: `${plural(r.workouts.length, 'Training', 'Trainings')} importieren`, cls: 'primary' }], `<p>${plural(r.workouts.length, 'Training', 'Trainings')} mit ${num(sets, 0)} Sätzen, ${plural(r.known.length, 'Übung', 'Übungen')} erkannt.</p>${r.unknown.length ? `<p>Nicht in der Datenbank, wird als eigene Übung angelegt: ${esc(r.unknown.join(', '))}</p>` : ''}`);
  if (ok !== 'go') return;
  const n = await addWorkouts(r.workouts, r.customs);
  toast(n ? `${plural(n, 'Training', 'Trainings')} importiert` : 'Diese Trainings sind schon alle da.');
  if (n && !S.templates.length) await templatesFromLog(); else refresh();
}

/** Newest workout of each name, for turning the history into templates. */
export function templatesFromLog() {
  const seen = new Map(), last = S.workouts[0].start; for (const w of S.workouts.slice(0, 60)) if (!seen.has(w.name) && w.items.length) seen.set(w.name, w);
  const list = [...seen.values()].slice(0, 12), on = new Set(list.filter((w) => w.start > last - 40 * DAY).slice(0, 6).map((w) => w.id));
  const rows = () => list.map((w) => `<button type="button" class="row-btn" role="checkbox" aria-checked="${on.has(w.id)}" data-a="pick" data-id="${w.id}"><i class="check-box"></i><span class="grow"><b>${esc(w.name)}</b><small>${date(w.start, 'dayY')}, ${plural(w.items.length, 'Übung', 'Übungen')}</small></span></button>`).join('');
  return openSheet({
    title: 'Vorlagen erstellen', html: `<p class="muted">Aus diesen Trainings werden Vorlagen mit denselben Übungen und Sätzen. Du kannst sie danach beliebig ändern.</p><div class="list flat" data-out>${rows()}</div><button type="button" class="btn primary big" data-a="make">Vorlagen erstellen</button>`,
    on: {
      pick: (el) => { const id = el.dataset.id; if (on.has(id)) on.delete(id); else on.add(id); el.setAttribute('aria-checked', on.has(id)); },
      make: (el, e, close) => {
        const pick = list.filter((w) => on.has(w.id)); if (!pick.length) return toast('Wähl mindestens ein Training.');
        const f = saveFolder({ id: uid('f-'), name: 'Meine Vorlagen' });
        for (const w of pick) saveTemplate({ ...toTemplate(w, goalOf, (id) => exercise(id).kind), id: uid('t-'), name: w.name, folder: f.id });
        close(true); go('/'); toast(`${plural(pick.length, 'Vorlage', 'Vorlagen')} erstellt`);
      },
    },
  }).then((r) => { if (!r) refresh(); return r; });
}

export function settingsView() {
  const s = S.settings, set = (p) => { setSetting(p); refresh(); }, flip = (k) => (el) => { setSetting({ [k]: !s[k] }); el.setAttribute('aria-checked', S.settings[k]); }, clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const home = matchMedia('(display-mode: standalone)').matches || navigator.standalone, ios = /iPhone|iPad/.test(navigator.userAgent);
  return {
    title: 'Einstellungen', back: '/',
    html: `${home ? '' : `<section class="card install"><h3>Als App installieren</h3><p class="muted">${ios ? `Tipp in Safari auf ${ic('share', 'sm')} „Teilen“ und dann auf „Zum Home-Bildschirm“. Danach läuft Kraftlog im Vollbild, auch ohne Netz, und deine Daten bleiben dauerhaft gespeichert.` : 'Öffne die Seite auf dem iPhone in Safari und wähl „Teilen“, dann „Zum Home-Bildschirm“. Danach läuft Kraftlog im Vollbild und ohne Netz.'}</p></section>`}
      ${head('Darstellung')}<section class="card">${segments('theme', [['auto', 'Auto'], ['light', 'Hell'], ['dark', 'Dunkel']], s.theme, 'Darstellung')}</section>
      ${head('Training')}<div class="list">
        ${line('Trainings pro Woche', 'Dein Wochenziel', stepper('goal', s.goalPerWeek, 'Trainings pro Woche'))}
        ${toggle('autoRest', s.autoRest, 'Pausentimer automatisch', 'Startet nach jedem abgehakten Satz')}
        ${line('Pause nach Aufwärmsätzen', '', stepper('warm', clock(s.warmRest), 'Pause nach Aufwärmsätzen'))}
        ${toggle('sound', s.sound, 'Ton am Ende der Pause', 'Solange Kraftlog offen und das iPhone nicht stumm ist')}
        ${alarmKnown() ? toggle('alarm', alarmOn(), 'Alarm bei gesperrtem iPhone', 'Kommt als Mitteilung über die App ntfy') + (alarmOn() ? row('alarmset', 'timer', 'Alarm einrichten und testen', 'Thema in ntfy abonnieren, Probealarm') : '') : ''}
        ${toggle('awake', s.awake, 'Bildschirm anlassen', 'Solange ein Training läuft')}
        ${toggle('hints', s.hints, 'Progression vorschlagen', 'Hinweis, sobald du mehr Gewicht nehmen kannst')}
        ${line('Gewicht beim Dropsatz', 'Weniger als im Satz davor', stepper('drop', `${s.dropPercent} %`, 'Reduktion beim Dropsatz'))}</div>
      <section class="card"><h3>Anstrengung eintragen</h3>${segments('effort', [['rir', 'RIR'], ['rpe', 'RPE'], ['off', 'Aus']], s.effort, 'Anstrengung')}<p class="hint" style="margin-top:10px">${s.effort === 'off' ? 'Du trägst nur Gewicht und Wiederholungen ein. Versagen kannst du weiter markieren.' : s.effort === 'rpe' ? 'RPE beschreibt die Anstrengung von 1 bis 10. RPE 8 heißt: zwei Wiederholungen wären noch gegangen.' : 'RIR heißt „Reps in Reserve“. RIR 2 bedeutet: zwei Wiederholungen wären noch gegangen.'}</p></section>
      ${head('Ausrüstung')}<div class="list">${BARS.map(([id, label]) => line(label, 'Leergewicht', stepper(`bar-${id}`, `${num(s.bars[id])} kg`, `Leergewicht ${label}`))).join('')}</div>
      <section class="card"><h3>Hantelscheiben in deinem Gym</h3><div class="chips wrap">${PLATES.map((p) => `<button type="button" class="chip${s.plates.includes(p) ? ' on' : ''}" aria-pressed="${s.plates.includes(p)}" data-a="plate" data-v="${p}">${num(p)} kg</button>`).join('')}</div></section>
      ${head('Daten')}<div class="list">
        ${row('cloud', 'cloud', 'Cloud-Sync', esc(statusText()))}
        ${row('import', 'save', 'Aus Strong importieren', 'CSV-Datei aus Strong: Einstellungen, dann „Daten exportieren“')}
        ${S.workouts.length ? row('tpl', 'copy', 'Vorlagen aus dem Verlauf', 'Aus deinen letzten Trainings') : ''}
        ${row('backup', 'share', 'Backup sichern', s.lastBackup ? `Zuletzt ${ago(s.lastBackup)}` : 'Alle Daten in einer Datei, zum Beispiel für iCloud Drive')}
        ${row('restore', 'rotate', 'Backup einspielen', 'Ersetzt die Daten in der App')}
        ${S.workouts.length ? row('csv', 'list', 'Als Tabelle exportieren', 'CSV für Excel oder Numbers') : ''}
        ${row('wipe', 'trash', 'Alle Daten löschen', '', 'danger')}</div>
      <p class="hint">${cloud() ? 'Deine Daten liegen auf diesem Gerät und als Kopie in deinem privaten GitHub-Repo.' : 'Deine Daten liegen nur auf diesem Gerät, nichts wird übertragen. Sicher sie deshalb ab und zu oder schalte den Cloud-Sync ein.'} Der Pausentimer läuft weiter, wenn du das Handy sperrst, aber iOS lässt Web-Apps im Hintergrund nicht klingeln.${alarmOn() ? ' Das übernimmt ntfy.' : ''}</p>
      <p class="app-foot">Kraftlog ${APP_VERSION}, ${EXERCISES.length} Übungen<br>Figur auf Basis von MakeHuman (CC0), 3D mit three.js (MIT)</p>`,
    mount: (el) => on('cloud', () => { el.querySelector('[data-a=cloud] small').textContent = statusText(); }),
    on: {
      theme: (el) => { setSegment(el); setSetting({ theme: el.dataset.v }); }, effort: (el) => set({ effort: el.dataset.v }),
      goal: (el) => set({ goalPerWeek: clamp(s.goalPerWeek + +el.dataset.v, 1, 7) }), warm: (el) => set({ warmRest: clamp(s.warmRest + el.dataset.v * 15, 0, 300) }), drop: (el) => set({ dropPercent: clamp(s.dropPercent + el.dataset.v * 5, 5, 60) }),
      autoRest: flip('autoRest'), awake: flip('awake'), hints: flip('hints'), sound: (el) => { flip('sound')(el); if (S.settings.sound) { unlockAudio(); setTimeout(beep, 60); } },
      alarm: async (el) => { if (alarmOn()) { switchAlarm(false); refresh(); return; } el.disabled = true; await turnOn(); refresh(); }, alarmset: () => openAlarm(),
      ...Object.fromEntries(BARS.map(([id]) => [`bar-${id}`, (el) => set({ bars: { ...s.bars, [id]: clamp(s.bars[id] + el.dataset.v * 2.5, 0, 40) } })])),
      plate: (el) => { const p = +el.dataset.v, l = S.settings.plates, on = l.includes(p); if (on && l.length < 2) return; setSetting({ plates: (on ? l.filter((x) => x !== p) : [...l, p]).sort((a, b) => b - a) }); el.classList.toggle('on', !on); el.setAttribute('aria-pressed', !on); },
      import: async () => readFile(await pickFile('.csv,text/csv,text/comma-separated-values,text/plain')), restore: async () => readFile(await pickFile('.json,application/json')),
      cloud: () => openCloud(), tpl: () => templatesFromLog(), backup: async () => { if (await saveBackup()) refresh(); },
      csv: () => deliver(`kraftlog-${stamp()}.csv`, 'text/csv', exportCSV(S.workouts, exercise, TYPES)),
      wipe: async () => {
        if (!(await confirm('Alle Daten löschen?', `${plural(S.workouts.length, 'Training', 'Trainings')}, ${plural(S.templates.length, 'Vorlage', 'Vorlagen')} und alle Einstellungen verschwinden endgültig.${cloud() ? ' Der Cloud-Sync wird getrennt, die Kopie auf GitHub bleibt.' : ''}`, 'Weiter'))) return;
        const t = await promptText('Wirklich löschen?', { label: 'Tipp LÖSCHEN, um zu bestätigen', ok: 'Endgültig löschen' });
        if (t?.trim().toUpperCase() !== 'LÖSCHEN') return; if (alarmOn()) switchAlarm(false); disconnect(); await wipe(); go('/'); toast('Alle Daten gelöscht');
      },
    },
  };
}
