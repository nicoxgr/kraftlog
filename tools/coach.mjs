// Checks tips before they go to the app and shows what their changes would do to the current state.
// node tools/coach.mjs [folder]     by default ../kraftlog-daten, with coach.json and kraftlog.json. Changes no file.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BY_ID } from '../data/exercises.js';
import { DEFAULTS } from '../data/defaults.js';
import { readPosts, plan } from '../js/coach.js';

const dir = process.argv[2] || fileURLToPath(new URL('../../kraftlog-daten', import.meta.url)), json = (f) => JSON.parse(readFileSync(join(dir, f), 'utf8'));
const raw = json('coach.json'), data = json('kraftlog.json'), posts = readPosts(raw), customs = new Map(data.customs.map((c) => [c.id, c])), prefs = new Map(data.prefs.map((p) => [p.id, p]));
const exercise = (id) => BY_ID[id] || customs.get(id) || null, goalOf = (id) => prefs.get(id)?.goal || (DEFAULTS[id] || [8, 12]).slice(0, 2);
let bad = 0, n = 0;
const fail = (what) => { bad++; console.log(`  ✗ ${what}`); };

for (const [i, p] of raw.posts.entries()) if (!posts.some((x) => x.id === p?.id && x.title === p.title)) fail(`Beitrag ${i + 1} (${p?.id}) würde nicht erscheinen: id, date, title oder text stimmt nicht, oder die id ist doppelt`);
for (const p of posts) {
  const st = data.settings?.coach?.[p.id];
  console.log(`\n${p.date} ${p.title} [${p.id}] ${['abgelehnt', 'übernommen', 'gelesen'][st] || 'offen'}`);
  if (/\s[–—]\s/.test(`${p.title} ${p.text}`)) fail('Gedankenstrich im Text');
  if (p.broken) { fail('Änderungen haben das falsche Format, siehe js/coach.js'); continue; }
  if (st !== undefined) continue;
  for (const r of plan(p.changes, { ...data, prefs, active: null }, { exercise, goalOf, uid: (x) => `${x}${++n}` }).rows) { console.log(`  ${r.title} · ${[r.sub, r.state].filter(Boolean).join(', ')}`); if (r.skip) fail(r.skip); }
}
console.log(`\n${posts.length} Beiträge, ${bad ? `${bad} Fehler` : 'alles in Ordnung'}`);
process.exit(bad ? 1 : 0);
