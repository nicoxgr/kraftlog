// Readable summary of a Kraftlog file, for talking about the training without the app.
// node tools/report.mjs [file] [--weeks=8] [--last=3] [--ex=<id or part of a name>]
// file: backup or copy from the cloud, by default ../kraftlog-daten/kraftlog.json. A coach.json next to it adds the answers to the tips.

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BY_ID } from '../data/exercises.js';
import { GROUPS, TYPES, muscleSets, zone, bests, trend, totals, isWork, RECORDS } from '../js/calc.js';
import { reordered } from '../js/session.js';
import { num, date, dayStart, DAY, fold } from '../js/format.js';
import { readPosts } from '../js/coach.js';

const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('='))), file = process.argv.slice(2).find((a) => !a.startsWith('--')) || fileURLToPath(new URL('../../kraftlog-daten/kraftlog.json', import.meta.url));
const data = JSON.parse(readFileSync(file, 'utf8')), weeks = +opt.weeks || 8, now = Date.now(), W = 7 * DAY;
const customs = new Map(data.customs.map((c) => [c.id, { secondary: [], names: [], ...c }])), exOf = (id) => BY_ID[id] || customs.get(id) || { id, name: `Gelöschte Übung (${id})`, kind: 'w', primary: [], secondary: [] };
const log = [...data.workouts].sort((a, b) => a.start - b.start), recent = log.filter((w) => w.start > now - weeks * W), out = (...x) => console.log(...x), h = (t) => out(`\n## ${t}\n`);
const day = (t) => date(t, 'dayY');

const amount = (s) => [s.w ? `${num(s.w)} kg` : '', s.r ? `${s.r}${s.r2 != null ? `/${s.r2}` : ''}${s.mini?.length ? `+${s.mini.join('+')}` : ''}` : '', s.s ? `${s.s} s` : '', s.d ? `${num(s.d)} m` : ''].filter(Boolean).join(' × ');
const setText = (s) => `${amount(s)}${s.t !== 'n' ? ` [${TYPES[s.t]?.name || s.t}]` : ''}${s.fail ? ' Versagen' : s.rir != null ? ` RIR ${num(s.rir)}` : ''}${s.p ? ` +${s.p} Teil-Wdh.` : ''}${s.note ? ` „${s.note}“` : ''}`;
const line = (it) => `- ${exOf(it.ex).name}${it.was ? ` (statt ${exOf(it.was).name})` : ''}${it.ss ? ` (Supersatz ${it.ss})` : ''}: ${it.sets.filter((s) => s.done).map(setText).join(', ')}${it.note ? ` · Notiz: ${it.note}` : ''}`;
/** Main value of an exercise in one session. */
const KEY = { w: 'e1rm', b: 'reps', r: 'reps', a: 'assist', t: 'time', tw: 'time', d: 'distance', dw: 'distance' };
const value = (sets, kind) => { const b = bests(sets, kind), k = b[KEY[kind]] ? KEY[kind] : kind === 'b' ? 'weight' : KEY[kind]; return b[k] && { k, v: b[k].value }; };
const show = (k, v) => (k === 'assist' ? `${num(1000 - v)} kg Hilfe` : `${num(Math.round(v * 10) / 10)}${{ e1rm: ' kg', weight: ' kg', time: ' s', distance: ' m', reps: ' Wdh.' }[k] || ''}`);

const byEx = new Map();
for (const w of log) { const seen = new Map(); for (const it of w.items) seen.set(it.ex, [...(seen.get(it.ex) || []), ...it.sets]); for (const [ex, sets] of seen) if (sets.some((s) => s.done && isWork(s))) byEx.set(ex, [...(byEx.get(ex) || []), { w, sets }]); }

if (opt.ex) {
  const q = fold(opt.ex), hit = [...byEx.keys()].filter((id) => id === opt.ex || fold(exOf(id).name).includes(q));
  if (!hit.length) out('Keine Übung im Verlauf passt.');
  for (const id of hit) {
    h(`${exOf(id).name} (${id})`);
    for (const { w, sets } of byEx.get(id).slice(-(+opt.last || 12))) { const v = value(sets, exOf(id).kind); out(`- ${day(w.start)}: ${sets.filter((s) => s.done).map(setText).join(', ')}${v ? ` → ${RECORDS[v.k]} ${show(v.k, v.v)}` : ''}`); }
  }
  process.exit();
}

out(`# Trainingsstand\n\nDatei vom ${data.created ? new Date(data.created).toLocaleString('de-DE') : 'unbekannt'}. ${log.length} Trainings${log.length ? `, ${day(log[0].start)} bis ${day(log.at(-1).start)}` : ''}. Wochenziel: ${data.settings?.goalPerWeek ?? '?'} Trainings.`);
if (!log.length) process.exit();

h(`Letzte ${weeks} Wochen`);
out(`${recent.length} Trainings, ${num(Math.round(recent.length / weeks * 10) / 10)} pro Woche, im Schnitt ${recent.length ? Math.round(recent.reduce((a, w) => a + (w.end - w.start), 0) / recent.length / 6e4) : 0} Minuten.\n`);
const names = new Map(); for (const w of recent) names.set(w.name, (names.get(w.name) || 0) + 1); out([...names].sort((a, b) => b[1] - a[1]).map(([n, c]) => `${n}: ${c}`).join(', '));

h('Sätze pro Muskel und Woche');
out('Hauptmuskel zählt 1, Hilfsmuskel 0,5. Der aktuelle Block sind die letzten vier Wochen, davor die vier Wochen vorher. Tage rückwärts ab heute, keine Kalenderwochen.\n\n| Muskel | letzte 4 Wochen | 4 Wochen davor | Einordnung |\n|---|---|---|---|');
const vol = (from, to) => muscleSets(log.filter((w) => w.start > now - from * W && w.start <= now - to * W).flatMap((w) => w.items), exOf), a4 = vol(4, 0), b4 = vol(8, 4);
for (const [id, name] of GROUPS) out(`| ${name} | ${num(Math.round(a4[id] / 4 * 10) / 10)} | ${num(Math.round(b4[id] / 4 * 10) / 10)} | ${zone(a4[id] / 4).name} |`);

h(`Entwicklung je Übung (letzte ${Math.max(weeks, 12)} Wochen, mindestens 3 Einheiten)`);
out('Trend: Änderung entlang der Ausgleichsgeraden. Bestwert: über den ganzen Verlauf.\n\n| Übung | Einheiten | zuletzt | Trend | Bestwert | seit |\n|---|---|---|---|---|---|');
const rows = [];
for (const [id, all] of byEx) {
  const e = exOf(id), k = value(all.at(-1).sets, e.kind)?.k, pts = all.map((x) => [x.w.start, bests(x.sets, e.kind)[k]?.value || 0]).filter((p) => p[1]), late = pts.filter((p) => p[0] > now - Math.max(weeks, 12) * W);
  if (!k || late.length < 3) continue;
  const top = pts.reduce((m, p) => (p[1] > m[1] ? p : m)), t = k === 'assist' ? null : trend(late);
  rows.push([late.length, `| ${e.name} | ${late.length} | ${show(k, late.at(-1)[1])} (${date(late.at(-1)[0])}) | ${t ? `${t.pct > 0 ? '+' : ''}${num(Math.round(t.pct * 10) / 10)} % in ${Math.round(t.days / 7)} Wochen` : 'zu wenig Daten'} | ${show(k, top[1])} | ${top[0] === pts.at(-1)[0] ? 'aktuell' : `${Math.round((dayStart(now) - dayStart(top[0])) / DAY)} Tagen`} |`]);
}
for (const [, r] of rows.sort((a, b) => b[0] - a[0])) out(r);

h('Vorlagen');
for (const t of [...data.templates].sort((a, b) => a.order - b.order)) out(`- **${t.name}**: ${t.items.map((it) => `${exOf(it.ex).name} ${it.sets.filter(isWork).length}×`).join(', ')}`);

const body = new Map(); for (const m of [...data.measures].sort((a, b) => a.date - b.date)) body.set(m.type, [...(body.get(m.type) || []), m]);
if (body.size) { h('Körperwerte'); for (const [type, l] of body) out(`- ${type}: ${l.slice(-6).map((m) => `${num(m.value)} (${day(m.date)})`).join(', ')}`); }

const tips = join(dirname(file), 'coach.json');
if (existsSync(tips)) { h('Tipps'); for (const p of readPosts(JSON.parse(readFileSync(tips, 'utf8')))) out(`- ${p.date} ${p.title}: ${['abgelehnt', 'übernommen', 'gelesen'][data.settings?.coach?.[p.id]] || 'offen'}`); }

h('Letzte Trainings');
for (const w of log.slice(-(+opt.last || 3)).reverse()) { const t = totals(w, exOf); out(`### ${w.name}, ${day(w.start)}, ${Math.round((w.end - w.start) / 6e4)} min, ${t.sets} Arbeitssätze, ${num(Math.round(t.volume))} kg${reordered(w) ? ', andere Reihenfolge als geplant' : ''}\n${w.note ? `\n${w.note}\n` : ''}\n${w.items.filter((it) => it.sets.some((s) => s.done)).map(line).join('\n')}\n`); }
