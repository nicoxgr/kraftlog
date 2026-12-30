// End-to-end test in real browsers: node tools/e2e.mjs
// Needs Playwright with Chromium and WebKit. WebKit is the closest thing to Safari on the iPhone.
// Walks every screen, runs a whole workout and reports console errors, layout problems and broken behaviour.
// Options: --only=webkit|chrome, --part=<name of a section>, --shots=<dir>

import { chromium, webkit, devices } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { serve } from './serve.mjs';
import { ARTICLES } from '../data/wissen/index.js';
import { PLANS } from '../data/plans.js';

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')));
if (args.shots) mkdirSync(args.shots, { recursive: true });

// `bump` pretends that a new release was deployed.
const state = { bump: false };
const srv = await serve(0, (path, body) => (state.bump && ['/sw.js', '/js/version.js'].includes(path) ? Buffer.from(body.toString().replace(/(\d+\.\d+\.)(\d+)/, (m, a, b) => a + (Number(b) + 100))) : body));

const results = [];
let engine = '', section = '';
const ok = (name, cond, detail = '') => { results.push(!!cond); if (!cond) console.log(`  FAIL [${engine}/${section}] ${name}${detail ? `: ${detail}` : ''}`); };

/** Layout and accessibility, evaluated inside the page. An open dialog hides the rest. */
const AUDIT = () => {
  const out = [], vw = innerWidth, root = [...document.querySelectorAll('dialog[open]')].at(-1) || document.body;
  const seen = (n) => { const r = n.getBoundingClientRect(), s = getComputedStyle(n); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && !n.closest('[hidden]'); };
  const what = (n) => `${n.tagName.toLowerCase()}${typeof n.className === 'string' && n.className ? `.${n.className.trim().split(/\s+/).join('.')}` : ''} "${(n.textContent || '').trim().slice(0, 30)}"`;
  const scroller = (n) => { for (let p = n.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth + 1) return true; return false; };
  if (document.documentElement.scrollWidth > vw + 1) out.push(`page scrolls sideways (${document.documentElement.scrollWidth} > ${vw})`);
  for (const n of root.querySelectorAll('a[href], button, summary, input:not([hidden]):not([type=hidden]), textarea, select')) {
    if (!seen(n) || n.disabled || n.closest('sup, p')) continue; // sources and links inside running text
    const r = n.getBoundingClientRect();
    if ((r.right > vw + 1 || r.left < -1) && !scroller(n)) out.push(`off screen: ${what(n)}`);
    if (r.width < (vw < 340 ? 38 : 39.5) || r.height < 39.5) out.push(`touch target ${Math.round(r.width)}x${Math.round(r.height)}: ${what(n)}`);
    if (!(n.getAttribute('aria-label') || n.getAttribute('aria-labelledby') || n.textContent || n.placeholder || '').trim() && !n.labels?.length) out.push(`no accessible name: ${what(n)}`);
  }
  for (const n of root.querySelectorAll('.btn, .chip, .seg button, .badge')) if (seen(n) && n.scrollWidth > n.clientWidth + 1 && getComputedStyle(n).display !== 'inline') out.push(`text cut off: ${what(n)}`);
  for (const n of root.querySelectorAll('[role=img]')) if (seen(n) && !n.getAttribute('aria-label')) out.push(`image without label: ${what(n)}`);
  for (const n of root.querySelectorAll('h1, h2, h3, p, li, .card')) if (seen(n) && n.getBoundingClientRect().right > vw + 1 && !scroller(n)) out.push(`wider than the screen: ${what(n)}`);
  if (/undefined|NaN|\[object|Invalid Date/.test(root.innerText)) out.push(`broken text: ${root.innerText.match(/.{0,30}(undefined|NaN|\[object|Invalid Date).{0,20}/)?.[0]}`);
  return [...new Set(out)];
};

/** Waits until every finite animation is over. */
async function settle(page, ms = 120) {
  await page.waitForTimeout(ms);
  await page.evaluate(() => Promise.race([Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 2500))]));
  await page.waitForTimeout(50);
}
const go = async (page, route) => { await page.evaluate((r) => { location.hash = r; }, route); await settle(page, 200); };
const audit = async (page, where) => { const x = await page.evaluate(AUDIT); ok(`layout ${where}`, !x.length, x.slice(0, 8).join(' | ')); if (args.shots) await page.screenshot({ path: join(args.shots, `${engine}-${section}-${where.replace(/[^\w-]+/g, '_')}.png`) }); };
const toast = (page) => page.locator('#msg').textContent({ timeout: 2000 }).catch(() => '');

// Eight weeks of made-up training, in the format of the Strong app.
const CSV = (() => {
  const rows = ['Datum,Workout-Name,Dauer,Name der Übung,Reihenfolge festlegen,Gewicht,Wiederh.,Entfernung,Sekunden,Notizen,Workout-Notizen,RPE'];
  const add = (d, name, list) => { for (const [ex, w, r, n] of list) for (let i = 0; i < n; i++) rows.push(`${d} 17:30:00,${name},1h 5min,${ex},${i ? i : 'W'},${i ? w : w / 2},${r - (i > 2)},0,0.0,,,`); };
  for (let k = 0; k < 8; k++) {
    const day = (n) => new Date(Date.now() - ((7 - k) * 7 + n) * 864e5).toISOString().slice(0, 10);
    add(day(5), 'Oberkörper', [['Bench Press (Barbell)', 70 + k * 2.5, 8, 4], ['Lat Pulldown (Cable)', 55 + k * 2.5, 10, 4], ['Mein Spezialzug (Kabel)', 25, 12, 3]]);
    add(day(3), 'Unterkörper', [['Squat (Barbell)', 90 + k * 2.5, 6, 4], ['Leg Extension (Machine)', 50 + k, 12, 3]]);
  }
  return rows.join('\n');
})();
/** History, a folder and two templates, straight through the store. */
const seed = async (page) => {
  await page.evaluate(async (csv) => {
    const { importStrong } = await import('./js/csv.js'), st = await import('./js/store.js'), r = importStrong(csv, st.byName);
    await st.addWorkouts(r.workouts, r.customs);
    st.saveFolder({ id: 'f1', name: 'Oberkörper / Unterkörper' });
    const mk = (id, name, list) => st.saveTemplate({ id, name, folder: 'f1', items: list.map(([ex, n, lo, hi, ss]) => ({ ex, ...(ss ? { ss } : {}), sets: Array.from({ length: n }, () => ({ t: 'n', lo, hi })) })) });
    mk('t1', 'Oberkörper A', [['bankdruecken-lh', 3, 5, 8], ['rudern-brustgestuetzt-kh', 3, 8, 12], ['seitheben-kabel', 3, 12, 15, 1], ['face-pull', 3, 12, 15, 1]]);
    mk('t2', 'Unterkörper A', [['kniebeuge-lh', 3, 5, 8], ['beinstrecker', 2, 10, 15]]);
    (await import('./js/nav.js')).refresh?.();
  }, CSV);
  await settle(page, 300);
};
/** Reads from the store in the page. */
const store = (page, fn, arg) => page.evaluate(([src, a]) => import('./js/store.js').then((s) => (0, eval)(`(${src})`)(s, a)), [fn.toString(), arg]);

const SECTIONS = {
  // ---- every screen, empty and filled ----
  async screens({ page }) {
    ok('first start greets', await page.locator('.hello').count());
    for (const r of ['/', '/plaene', '/verlauf', '/fortschritt', '/koerper', '/uebungen', '/wissen', '/einstellungen', '/vorlage/neu', '/log/neu']) { await go(page, r); await audit(page, `empty ${r}`); }
    await go(page, '/'); await seed(page);
    const w = await store(page, (s) => s.S.workouts[0].id);
    for (const r of ['/', '/verlauf', `/verlauf/${w}`, `/log/${w}`, `/fertig/${w}`, '/fortschritt', '/koerper', '/uebungen', '/uebung/bankdruecken-lh', '/vorlage/t1', '/einstellungen', ...PLANS.map((p) => `/plan/${p.id}`), ...ARTICLES.map((a) => `/wissen/${a.id}`)]) {
      await go(page, r);
      ok(`${r} has content`, (await page.locator('#app .page').innerText()).length > 40);
      await audit(page, r);
    }
    for (const t of ['stats', 'lib', 'learn', 'log', 'train']) { await page.click(`.tabbar a[data-tab=${t}]`); await settle(page); ok(`tab ${t} is marked`, await page.locator(`.tabbar a[data-tab=${t}][aria-current]`).count()); }
    await go(page, '/gibt-es-nicht'); ok('unknown route goes home', await page.evaluate(() => location.hash === '#/' || location.hash === ''));
  },

  async dark({ page }) {
    await seed(page); await go(page, '/einstellungen'); await page.click('[data-a=theme][data-v=dark]'); await settle(page);
    ok('theme is set', await page.evaluate(() => document.documentElement.dataset.theme === 'dark'));
    for (const r of ['/', '/verlauf', '/fortschritt', '/uebungen', '/uebung/bankdruecken-lh', '/wissen']) { await go(page, r); await audit(page, r); }
    await page.reload(); await up(page); ok('theme survives a reload', await page.evaluate(() => document.documentElement.dataset.theme === 'dark'));
  },

  // ---- a whole workout ----
  async workout({ page }) {
    await seed(page);
    await page.click('.tpl[data-id=t1]'); await settle(page); await audit(page, 'preview'); await page.click('.preview .btn.primary'); await page.waitForSelector('.ex'); await settle(page, 300);
    const ex = (i) => page.locator('.ex').nth(i), set = (i, j) => ex(i).locator('.set').nth(j), active = (fn) => store(page, (s, f) => (0, eval)(`(${f})`)(s.S.active), fn.toString());
    const key = async (t) => { for (const c of t) await page.click(`.keypad .k[data-k="${c}"]`); };
    ok('template is loaded', (await page.locator('.ex').count()) === 4 && (await ex(0).locator('.set').count()) === 3);
    ok('last time is shown', /87,5/.test(await set(0, 0).locator('.prev').innerText()), await set(0, 0).locator('.prev').innerText());
    await audit(page, 'workout');

    await set(0, 0).locator('.cell[data-f=w]').click(); await settle(page); await audit(page, 'keypad');
    await key('90'); await key(','); await key('5'); await page.click('.keypad .k.next'); await key('8'); await page.click('.keypad .eff[data-k=rir1]'); await page.click('.keypad .k.next'); await settle(page);
    let s = await active((a) => a.items[0].sets[0]);
    ok('weight, reps and effort are stored', s.w === 90.5 && s.r === 8 && s.rir === 1 && s.done, JSON.stringify(s));
    ok('rest timer runs', await page.locator('.dock .dock-t b').count());
    const left = await page.locator('.dock-t b').innerText(); await page.click('.dock [data-a=more]'); await page.waitForTimeout(150);
    ok('rest can be extended', (await page.locator('.dock-t b').innerText()) > left, `${left} → ${await page.locator('.dock-t b').innerText()}`);
    if (await page.locator('.keypad').isVisible().catch(() => false)) { await page.click('.keypad .k[data-k=hide]').catch(() => {}); await settle(page); }

    // drop set, failure, supersets, special sets
    await ex(0).locator('[data-a=special]').click(); await settle(page); await audit(page, 'special sets');
    await page.click('.menu-row[data-id=d1]'); await settle(page);
    ok('drop set is added', await active((a) => a.items[0].sets.some((x) => x.t === 'd')), JSON.stringify(await active((a) => a.items[0].sets.map((x) => x.t))));
    await set(0, 1).locator('.settag').click(); await settle(page); await audit(page, 'set sheet');
    await page.click('.set-sheet [data-a=fail]'); ok('failure can be switched on', (await page.locator('.set-sheet [data-a=fail]').getAttribute('aria-checked')) === 'true');
    await page.fill('.set-sheet input[name=tempo]', '3-1-1'); await page.fill('.set-sheet input[name=note]', 'sauber');
    await closeTop(page);
    s = await active((a) => a.items[0].sets[1]); ok('failure, tempo and note are stored', s.fail && s.tempo === '3-1-1' && s.note === 'sauber', JSON.stringify(s));
    const n = await ex(0).locator('.set').count(); await ex(0).locator('[data-a=addset]').click(); await settle(page); ok('a set can be added', (await ex(0).locator('.set').count()) === n + 1);
    for (const id of ['warm', 'rp', 'my', 'am']) { await ex(1).locator('[data-a=special]').click(); await settle(page); if (await page.locator(`.menu-row[data-id=${id}]`).count()) { await page.click(`.menu-row[data-id=${id}]`); await settle(page); } else { ok(`special set ${id} is offered`, false); await closeTop(page); } if (id === 'warm') { ok('warm-up asks for the weight', await page.locator('dialog[open] input[name=w]').count()); await page.fill('dialog[open] input[name=w]', '40'); await audit(page, 'warm-up'); await page.click('dialog[open] [data-a=ok]'); await settle(page); } }
    await audit(page, 'many special sets');

    // swipe to delete and undo
    const before = await ex(0).locator('.set').count(), last = set(0, before - 1); await last.evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 300)); await settle(page);
    await swipe(page, last, -0.75); await settle(page, 300);
    ok('swiping deletes a set', (await ex(0).locator('.set').count()) === before - 1);
    await page.locator('#msg button').click(); await settle(page); ok('and undo brings it back', (await ex(0).locator('.set').count()) === before);

    // superset order: after the first exercise comes the partner
    await set(2, 0).locator('.cell[data-f=w]').click(); await key('10'); await page.click('.keypad .k.next'); await key('12'); await page.click('.keypad .k.next'); await settle(page);
    const cur = await page.evaluate(() => document.querySelector('.set.cur')?.dataset.i); ok('superset jumps to the partner', cur === '3', cur);
    await page.click('.keypad .k[data-k=hide]').catch(() => {}); await settle(page);

    // picker
    await page.click('[data-a=add]'); await settle(page, 300); await audit(page, 'picker'); await page.fill('.picker .search input', 'beinpresse'); await settle(page);
    await page.locator('.picker .ex-main').first().click(); await page.click('.picker .sheet-bar [data-a=add]'); await settle(page, 300);
    ok('exercise is added', (await page.locator('.ex').count()) === 5);
    await ex(4).locator('[data-a=exmenu]').click(); await settle(page); await audit(page, 'exercise menu'); await closeTop(page);
    await ex(0).locator('[data-a=show]').first().click(); await settle(page, 500); ok('exercise sheet opens', await page.locator('dialog.ex-sheet').count()); await audit(page, 'exercise sheet'); await closeTop(page);

    // reload keeps everything, the bar leads back
    await page.reload(); await up(page); ok('workout survives a reload', (await active((a) => a.items.length)) === 5);
    await go(page, '/verlauf'); ok('bar of the running workout', await page.locator('#mini').isVisible()); await audit(page, 'history with bar'); await page.click('#mini a, #mini button'); await settle(page); ok('leads back', await page.evaluate(() => location.hash === '#/workout'));

    await page.click('[data-a=end]'); await settle(page); await audit(page, 'finish question'); await page.click('.sheet [data-id=skip]'); await settle(page, 500);
    ok('finish page', await page.locator('.finish').count()); await audit(page, 'finish page');
    const w = await store(page, (x) => ({ n: x.S.workouts.length, items: x.S.workouts.find((y) => y.tpl === 't1')?.items.map((i) => i.sets.length), active: x.S.active }));
    ok('only done sets are kept', w.n === 17 && !w.active && JSON.stringify(w.items) === '[1,1]', JSON.stringify(w));
    if (await page.locator('[data-tpl] [data-a=update]').count()) { ok('changing the template has to wait', await page.locator('[data-tpl] [data-a=update]').isDisabled()); await page.locator('[data-tpl]').scrollIntoViewIfNeeded(); await audit(page, 'question about the template'); await page.click('[data-tpl] [data-a=update]'); await settle(page); ok('template can be updated', await store(page, (x) => x.templateById('t1').items.length >= 2)); }
  },

  // ---- rest, sets and the way back from the background ----
  async rest({ page }) {
    const turn = (v) => page.evaluate((x) => { if (x === 'hidden') Object.defineProperty(document, 'visibilityState', { value: x, configurable: true }); else delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); }, v);
    const rest = (sec, kind = 'set') => page.evaluate(([n, k]) => import('./js/live.js').then((m) => m.startRest(n, {}, k)), [sec, kind]), sets = () => store(page, (st) => st.S.active.items[0].sets.map((x) => ({ w: x.w, r: x.r, rir: x.rir, fail: !!x.fail })));
    const hush = () => page.evaluate(() => { const m = document.querySelector('#msg'); if (m) { m.hidden = true; m.textContent = ''; } });
    await store(page, (st) => st.setActive({ id: 'w-r', name: 'Beine', start: Date.now(), items: [{ k: 'k1', ex: 'beinpresse', sets: [1, 2, 3].map((r) => ({ t: 'n', w: 100, r: 10 + r, done: 1 })) }] })); await go(page, '/workout');

    // effort of one set stays with that set
    const tag = (j) => page.locator('.ex .set').nth(j).locator('.settag');
    await tag(1).click(); await settle(page, 300); ok('sheet names the set', /^Satz 2: /.test(await page.locator('.set-sheet h2').innerText()) && /100 kg × 12/.test(await page.locator('.set-now').innerText()), await page.locator('.set-sheet').innerText()); await page.click('.set-sheet [data-a=fail]');
    ok('table follows at once', /^F$/.test((await tag(1).innerText()).trim()), await tag(1).innerText()); await closeTop(page); await tag(2).click(); await settle(page, 300); ok('third set is named', /^Satz 3: /.test(await page.locator('.set-sheet h2').innerText())); await page.click('.set-sheet [data-a=rir][data-v="0.5"]'); await settle(page);
    const half = await sets(); ok('half a rep in reserve only there', half[1].fail && half[1].rir === 0 && half[2].rir === 0.5 && !half[2].fail && half[0].rir === undefined, JSON.stringify(half));
    const late = await page.evaluate(() => { const d = document.querySelector('.set-sheet'); d.querySelector('[data-a=close]').click(); d.querySelector('[data-a=rir][data-v="4"]').click(); return true; }); await settle(page, 300); ok('a closing sheet takes no taps', late && (await sets())[2].rir === 0.5, JSON.stringify(await sets()));
    await page.locator('.ex .set').nth(0).locator('.cell[data-f=r]').click(); await settle(page); const size = page.viewportSize(); await page.setViewportSize({ width: 320, height: 568 }); await settle(page, 300); await audit(page, 'keypad small'); await page.setViewportSize(size); await page.click('.keypad .eff[data-k="rir0.5"]'); await settle(page); ok('keypad knows 0.5', (await sets())[0].rir === 0.5 && (await sets())[1].fail, JSON.stringify(await sets())); await page.click('.keypad .k[data-k=hide]').catch(() => {}); await settle(page);

    // end of the rest
    await page.click('.topbar h1').catch(() => {}); await rest(1); await page.waitForTimeout(1500); ok('end of the rest is shown', /^Pause vorbei/.test(await toast(page)), await toast(page)); await hush();
    await page.evaluate(() => import('./js/store.js').then((st) => { st.S.active.rest = { kind: 'set', start: Date.now() - 170e3, until: Date.now() - 80e3 }; })); await turn('hidden'); await turn('visible'); await page.waitForTimeout(150); ok('late return says how long', /^Pause seit 1:2\d vorbei/.test(await toast(page)), await toast(page)); await hush();
    await rest(60); await turn('hidden'); await turn('visible'); await page.waitForTimeout(150); ok('a running rest goes on', /^(1:00|0:5\d)$/.test(await page.locator('.dock-t b').innerText()) && !(await toast(page)), await page.locator('.dock-t b').innerText());

    // sound: the context works, and an element steps in when it does not
    const heard = await page.evaluate(async () => {
      const m = await import('./js/live.js'), log = [], start = AudioScheduledSourceNode.prototype.start, play = HTMLMediaElement.prototype.play;
      AudioScheduledSourceNode.prototype.start = function (...a) { log.push('ctx'); return start.apply(this, a); }; HTMLMediaElement.prototype.play = function () { log.push(this.src.slice(0, 5)); return Promise.resolve(); };
      if (!navigator.audioSession) Object.defineProperty(navigator, 'audioSession', { value: { type: 'auto' }, configurable: true });
      m.unlockAudio(); await new Promise((r) => setTimeout(r, 300)); await m.beep([880]); const a = log.splice(0);
      const state = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'state'); Object.defineProperty(BaseAudioContext.prototype, 'state', { get: () => 'interrupted', configurable: true }); await m.beep([880, 1320]); const b = log.splice(0); Object.defineProperty(BaseAudioContext.prototype, 'state', state);
      AudioScheduledSourceNode.prototype.start = start; HTMLMediaElement.prototype.play = play; return { a: a.join(), b: b.join(), type: navigator.audioSession.type };
    });
    ok('sound falls back', ['ctx', 'blob:'].includes(heard.a) && heard.b === 'blob:' && heard.type === 'ambient', JSON.stringify(heard));

    // killed in the background
    await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true })); await page.evaluate(() => { location.hash = '#/'; }); await page.reload(); await up(page); ok('installed app returns to the workout', await page.evaluate(() => location.hash === '#/workout')); await page.click('[data-a=min]'); await settle(page, 300); ok('and the way back works', await page.evaluate(() => ['', '#/'].includes(location.hash)), await page.evaluate(() => location.hash));
  },

  async blank({ page }) {
    await page.click('[data-a=blank]'); await settle(page, 300); await audit(page, 'empty workout'); await page.click('[data-a=add]'); await settle(page, 300);
    await page.fill('.picker .search input', 'bankdr'); await settle(page); for (const i of [0, 1]) await page.locator('.picker .ex-main').nth(i).click();
    await page.click('.picker .sheet-bar [data-a=ss]'); await settle(page, 300); ok('two exercises as a superset', await store(page, (s) => s.S.active.items.length === 2 && s.S.active.items[0].ss && s.S.active.items[0].ss === s.S.active.items[1].ss));
    await page.click('.ex [data-a=ssmenu]'); await settle(page); await audit(page, 'superset menu'); await closeTop(page);
    await page.locator('.ex .cell[data-f=w]').first().click(); for (const k of ['5', '0', 'next', '8', 'next']) await page.click(`.keypad .k[data-k="${k}"]`); await settle(page); await page.click('[data-a=quit]'); await settle(page); await page.click('.sheet [data-id=yes]'); await settle(page, 300); ok('workout is discarded', await store(page, (s) => !s.S.active));
    await page.locator('#msg button').click(); await settle(page, 300); ok('and can be restored', await store(page, (s) => s.S.active?.items.length === 2));
  },

  // ---- machine taken: another exercise, another order, the template stays ----
  async plan({ page }) {
    const T = { id: 'tp', name: 'Probe', order: 9, items: ['latzug-breit', 'beinpresse', 'seitheben-kabel'].map((ex) => ({ ex, sets: [1, 2].map(() => ({ t: 'n', w: 40, lo: 8, hi: 12 })) })) };
    await seed(page); await store(page, (s, t) => s.saveTemplate(t), T); await go(page, '/verlauf'); const plan = await store(page, (s) => JSON.stringify(s.templateById('tp')));
    const begin = async () => { await go(page, '/verlauf'); await go(page, '/'); await page.click('.tpl[data-id=tp]'); await settle(page); await page.click('.preview .btn.primary'); await page.waitForSelector('.ex'); await settle(page, 300); };
    const ex = (i) => page.locator('.ex').nth(i), act = (fn) => store(page, (s, f) => (0, eval)(`(${f})`)(s.S.active), fn.toString()), menu = async (i, id) => { await ex(i).locator('[data-a=exmenu]').click(); await settle(page); await page.click(`.menu-row[data-id=${id}]`); await settle(page, 300); };
    const tick = async (i) => { for (let n = 0; n < 2; n++) { const s = ex(i).locator('.set:not(.done)').first(), w = s.locator('.cell[data-f=w]'); await w.click(); await settle(page); for (const k of ['4', '0', 'next', '9', 'next']) await page.click(`.keypad .k[data-k="${k}"]`); await settle(page, 200); if (await page.locator('.keypad').isVisible().catch(() => false)) { await page.click('.keypad .k[data-k=hide]').catch(() => {}); await settle(page); } } };
    const end = async () => { await page.click('[data-a=end]'); await settle(page); if (await page.locator('.sheet [data-id=yes], .sheet [data-id=ok]').count()) await page.locator('.sheet [data-id=yes], .sheet [data-id=ok]').first().click(); await page.waitForSelector('.finish'); await settle(page, 400); };

    await begin(); await menu(0, 'swap'); await audit(page, 'alternatives'); ok('alternatives are offered', (await page.locator('.swap .ex-main').count()) === 8 && await page.locator('.swap .ex-main[data-id=latzug-maschine]').count() && /Vorlage/.test(await page.locator('.swap .hint').innerText()));
    await page.locator('.swap [data-a=info]').first().click(); await settle(page, 400); ok('an alternative can be looked at', await page.locator('dialog.ex-sheet').count()); await closeTop(page); await settle(page, 200);
    await page.click('.swap .ex-main[data-id=latzug-maschine]'); await settle(page, 300); const x = await act((a) => a.items[0]); ok('the plan goes on with the alternative', x.ex === 'latzug-maschine' && x.was === 'latzug-breit' && x.sets.length === 2 && x.sets[0].lo === 8 && /Statt Latzug breit/.test(await ex(0).locator('.ex-was').innerText()), JSON.stringify(x)); await audit(page, 'replaced exercise');
    await menu(0, 'swap'); ok('the planned one is on top', (await page.locator('.swap .ex-main').first().getAttribute('data-id')) === 'latzug-breit'); await page.locator('.swap .ex-main').first().click(); await settle(page, 300); ok('and comes back', await act((a) => a.items[0].ex === 'latzug-breit' && !a.items[0].was && a.items.length === 3) && !(await page.locator('.ex-was').count()));
    await menu(0, 'swap'); await page.click('.swap .ex-main[data-id=latzug-maschine]'); await settle(page, 300);
    await tick(2); await tick(0); await tick(1); await end(); await audit(page, 'finish page with changes'); ok('no leftover message', !(await page.locator('#msg:not([hidden])').count()));
    const w = await store(page, (s) => s.S.workouts.find((y) => y.tpl === 'tp')); ok('the log has the real order', w.items.map((i) => i.ex).join() === 'seitheben-kabel,latzug-maschine,beinpresse', JSON.stringify(w.items.map((i) => [i.ex, i.pos, i.was])));
    const diff = await page.locator('[data-plan]').innerText(); ok('the summary says what was different', /statt Latzug breit/.test(diff) && /Reihenfolge/.test(diff) && /bleibt/.test(diff), diff); ok('no question about the template', !(await page.locator('[data-tpl]').count()));
    ok('the template is untouched', (await store(page, (s) => JSON.stringify(s.templateById('tp')))) === plan);
    await go(page, `/verlauf/${w.id}`); await audit(page, 'entry with changes'); ok('the entry shows both', /Geplant war: Latzug breit.*Beinpresse.*Seitheben/s.test(await page.locator('[data-plan]').innerText()) && await page.getByText('Statt Latzug breit (Kabel)').count());
    await begin(); ok('next time starts as planned', await act((a) => a.items.map((i) => i.ex).join() === 'latzug-breit,beinpresse,seitheben-kabel'));
    for (const i of [0, 1, 2]) await tick(i); await end(); ok('the usual way needs no note', !(await page.locator('[data-plan]').count()) && !(await page.locator('[data-tpl]').count()));
  },

  // ---- taps with a finger, corrections, unsaved changes ----
  async edits({ page }) {
    await seed(page); await store(page, (s) => { const t = s.templateById('t1'); return s.saveTemplate({ ...t, items: [...t.items, { ex: 'crunch', sets: [{ t: 'n', lo: 10, hi: 15 }] }] }); });
    await page.click('.tpl[data-id=t1]'); await settle(page); await page.click('.preview .btn.primary'); await settle(page, 300);
    const act = (fn) => store(page, (s, f) => (0, eval)(`(${f})`)(s.S.active), fn.toString()), menu = async (i, id) => { await page.locator('.ex').nth(i).locator('[data-a=exmenu]').click(); await settle(page); await page.click(`.menu-row[data-id=${id}]`); await settle(page, 300); };
    const tap = async (k) => { await page.tap(`.keypad [data-k="${k}"]`); await page.waitForTimeout(60); }, pick = async (word) => { await page.fill('.picker .search input', word); await settle(page); await page.locator('.picker .ex-main').first().click(); await settle(page, 300); };
    await page.tap('.set .cell[data-f=w]'); await settle(page); await tap('8'); await tap('0'); await tap('next'); await tap('6'); await tap('fail'); ok('failure stays on after a tap', await page.locator('.keypad [data-k=fail]').getAttribute('aria-pressed') === 'true' || await page.locator('.keypad [data-k=fail].on').count()); await tap('next'); await settle(page, 400);
    const s0 = await act((a) => a.items[0].sets[0]); ok('one tap per key', s0.w === 80 && s0.r === 6 && s0.fail && s0.done, JSON.stringify(s0)); ok('rest keeps running after the tap', await act((a) => !!a.rest) && await page.locator('.dock-t b').count());
    ok('typing goes on in the next set', await page.evaluate(() => document.querySelector('.set.cur')?.dataset.j) === '1'); if (await page.locator('.keypad').isVisible()) { await tap('hide'); await settle(page); }

    // place in the workout, exercise from its own page
    await page.locator('.ex').nth(2).locator('.cell[data-f=w]').first().click(); for (const k of ['5', 'next', '9', 'next']) await tap(k); await settle(page); await go(page, '/verlauf'); await go(page, '/workout'); await settle(page, 300);
    ok('comes back to the open set', await page.evaluate(() => { const c = document.querySelector('.set.cur'), r = c?.getBoundingClientRect(); return c?.dataset.i === '3' && r.top > 40 && r.bottom < innerHeight - 40; }));
    await go(page, '/uebung/beinstrecker'); await page.click('#topbar [data-a=exmenu]'); await settle(page); await page.click('.menu-row[data-id=add]'); await settle(page, 500);
    ok('exercise goes into the running workout', await act((a) => a.items.length === 6 && a.items[5].sets.length >= 3) && await page.evaluate(() => { const r = document.querySelectorAll('.ex')[5]?.getBoundingClientRect(); return location.hash === '#/workout' && r?.top < innerHeight && r?.bottom > 0; }));

    // a superset moves as a whole, one step at a time
    await menu(0, 'order'); await page.locator('.sort-list [data-grip]').nth(2).focus(); for (let i = 0; i < 2; i++) { await page.keyboard.press('ArrowUp'); await settle(page); } await page.locator('.sort-list [data-grip]').nth(3).focus(); for (let i = 0; i < 2; i++) { await page.keyboard.press('ArrowUp'); await settle(page); } await closeTop(page);
    const o = await act((a) => a.items.map((x) => `${x.ex}${x.ss ? '*' : ''}`)); ok('moving keeps the superset', o[0] === 'seitheben-kabel*' && o[1] === 'face-pull*' && !o[2].endsWith('*'), o.join());

    // removing and undoing, with something entered in between
    await menu(5, 'del'); ok('exercise is removed', await act((a) => a.items.length === 5)); await page.locator('.ex').nth(2).locator('.set:not(.done) .tick').first().click(); await settle(page); if (!(await page.locator('#msg button').count())) ok('undo is still offered', false); else { await page.locator('#msg button').click(); await settle(page); ok('undo keeps what was entered since', await act((a) => a.items.length === 6 && a.items[2].sets.filter((s) => s.done).length === 2)); }
    // another exercise halfway: finished sets stay, the plan moves on
    const at = await act((a) => a.items.findIndex((x) => x.ex === 'bankdruecken-lh')); await menu(at, 'swap'); await page.click('.swap [data-a=all]'); await settle(page, 300); await audit(page, 'picker with filter'); await pick('schrägbankdrücken kurzhantel');
    const sw = await act((a) => a.items.map((x) => [x.ex, x.sets.length, x.sets.filter((s) => s.done).length, x.sets.at(-1).lo])); ok('swapping keeps finished sets and the plan', sw[at][0] === 'bankdruecken-lh' && sw[at][1] === 2 && sw[at][2] === 2 && sw[at + 1][1] === 1 && sw[at + 1][3] === 5, JSON.stringify(sw));
    await page.click('[data-a=end]'); await settle(page); await page.click('.sheet [data-id=skip]'); await settle(page, 500);

    // correcting an entry
    const id = await store(page, (s) => s.S.workouts[1].id), entry = () => store(page, (s, i) => s.workoutById(i).items, id), vals = (x) => JSON.stringify(x.sets.map((s) => [s.t, s.w, s.r])), was = await entry();
    await go(page, `/log/${id}`); await page.click('#topbar [data-a=back]'); await settle(page, 300); ok('no question without changes', !(await page.locator('dialog[open]').count()) && !(await page.evaluate(() => location.hash.startsWith('#/log'))));
    await go(page, `/log/${id}`); await menu(0, 'swap'); ok('an entry has no hint about the template', !(await page.locator('.swap .hint').count())); await page.click('.swap [data-a=all]'); await settle(page, 300); await pick('frontkniebeuge langhantel'); await page.click('#topbar [data-a=save]'); await settle(page, 300); const now = await entry(); ok('swapping in an entry keeps the values', now[0].ex !== was[0].ex && vals(now[0]) === vals(was[0]), `${now[0].ex} ${vals(now[0])}`);
    await go(page, `/log/${id}`); await page.fill('input[name=name]', 'Halb fertig'); await page.waitForTimeout(600); await page.reload(); await up(page); ok('unsaved changes survive a reload', (await page.locator('input[name=name]').inputValue()) === 'Halb fertig' && await page.locator('[data-a=drop]').count()); await audit(page, 'unsaved changes');
    await page.evaluate(() => { history.replaceState(null, '', '#/'); }); await page.reload(); await up(page); ok('and are offered at the start', /nicht gesicherte/i.test(await toast(page))); await page.locator('#msg button').click(); await settle(page, 300);
    await page.click('#topbar [data-a=back]'); await settle(page); ok('leaving asks', await page.locator('dialog[open] [data-id=stay]').count()); await audit(page, 'leave question'); await page.click('dialog[open] [data-id=stay]'); await settle(page); ok('staying keeps the change', (await page.locator('input[name=name]').inputValue()) === 'Halb fertig');
    await page.click('#topbar [data-a=back]'); await settle(page); await page.click('dialog[open] [data-id=drop]'); await settle(page, 300); ok('discarding leaves the entry alone', (await store(page, (s, i) => s.workoutById(i).name, id)) !== 'Halb fertig' && !(await page.evaluate(() => localStorage.getItem('kraftlog-draft'))));

    // messages are visible above a sheet and move back when it closes
    await go(page, '/'); await page.click('.tpl[data-id=t1]'); await settle(page); await page.evaluate(() => import('./js/ui/sheet.js').then((m) => m.toast('Hallo'))); await settle(page);
    ok('toast shows above a sheet', await page.evaluate(() => { const m = document.querySelector('#msg'), r = m.getBoundingClientRect(); return !!m.closest('dialog[open]') && m.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); })); await closeTop(page); ok('and survives closing it', await page.evaluate(() => document.querySelector('#msg')?.parentElement === document.body));
  },

  // ---- templates, folders, plans ----
  async templates({ page }) {
    await go(page, '/vorlage/neu'); await page.fill('input[name=name]', 'Push Test'); await page.click('[data-a=add]'); await settle(page, 300); await page.fill('.picker .search input', 'schulterdr'); await settle(page); await page.locator('.picker .ex-main').first().click(); await page.click('.picker .sheet-bar [data-a=add]'); await settle(page, 300);
    await audit(page, 'editor'); await page.click('#topbar [data-a=save]'); await settle(page, 300);
    const t = await store(page, (s) => s.S.templates.map((x) => [x.name, x.items.length])); ok('template is saved', JSON.stringify(t) === '[["Push Test",1]]', JSON.stringify(t));
    const id = await store(page, (s) => s.S.templates[0].id); await go(page, `/vorlage/${id}`); await page.fill('input[name=name]', 'Anders'); await go(page, '/'); await page.locator('#msg button').click().catch(() => {}); await settle(page, 300);
    ok('unsaved changes can be picked up again', (await page.locator('input[name=name]').inputValue().catch(() => '')) === 'Anders');
    await page.click('#topbar [data-a=save]'); await settle(page, 300); await seed(page); await go(page, '/'); await audit(page, 'home');
    await page.click('.folder-h[data-a=folder]'); await settle(page); await audit(page, 'folder menu'); await page.click('.menu-row[data-id=sort]'); await settle(page); await audit(page, 'sorting');
    const names = () => page.locator('.sort-list > *').allInnerTexts(), first = await names(); await page.locator('.sort-list [data-grip]').first().focus(); await page.keyboard.press('ArrowDown'); await settle(page); ok('order can be changed', (await names())[1] === first[0], (await names()).join('/')); await closeTop(page);
    await page.locator('.tpl[data-id=t2] [data-a=more], .tpl[data-id=t2]').last().click(); await settle(page); if (await page.locator('.preview [data-a=more]').count()) { await page.click('.preview [data-a=more]'); await settle(page); }
    await audit(page, 'template menu'); await page.click('.menu-row[data-id=copy]'); await settle(page, 300); ok('template is copied', (await store(page, (s) => s.S.templates.length)) === 4);
  },

  async plans({ page }) {
    await go(page, '/plaene'); const all = await page.locator('.plan-card').count(); await audit(page, 'plans'); const list = async (i) => { await page.locator('[data-a=days]').nth(i).click(); await settle(page); return (await page.locator('.plan-card b').allInnerTexts()).join(); }; ok('days change the list', (await list(0)) !== (await list(3)) && all > 0);
    await go(page, `/plan/${PLANS[0].id}`); await page.click('[data-a=take]'); await settle(page, 400); if (await page.locator('dialog[open] .btn.primary').count()) { await page.click('dialog[open] .btn.primary'); await settle(page, 300); }
    const r = await store(page, (s) => [s.S.folders.length, s.S.templates.length]); ok('plan becomes a folder with templates', r[0] === 1 && r[1] === PLANS[0].list.length, JSON.stringify(r)); ok('plan sets the weekly goal', await store(page, (s) => s.S.settings.goalPerWeek) === PLANS[0].days);
    await go(page, '/'); await audit(page, 'home with a plan'); await page.click('[data-a=start]'); await settle(page, 300); ok('next workout starts', await store(page, (s) => s.S.active?.items.length > 2)); await audit(page, 'planned workout');
  },

  // ---- library, own exercises, player ----
  async library({ page }) {
    await seed(page); await go(page, '/uebungen'); const all = await page.locator('.ex-main').count(); ok('library is full', all > 60, all);
    await page.fill('.search input', 'pec deck'); await settle(page); ok('search finds other names', (await page.locator('.ex-main').count()) >= 1); await page.fill('.search input', ''); await settle(page);
    await page.locator('[data-a=part]').first().click(); await settle(page); await audit(page, 'filter'); await closeTop(page);
    await go(page, '/uebung/bankdruecken-lh'); await page.waitForSelector('.player[data-ready]', { timeout: 25000 }).catch(() => {}); ok('player is ready', await page.locator('.player[data-ready]').count());
    const px = () => page.evaluate(() => { const c = document.querySelector('.player canvas'), g = c.getContext('webgl2') || c.getContext('webgl'); return [c.width, c.height, !!g && !g.isContextLost()]; }), p = await px(); ok('canvas has a size and a context', p[0] > 300 && p[2], p.join());
    await audit(page, 'player');
    const look = () => page.evaluate(() => document.querySelector('.player').classList.contains('dark')); await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await settle(page, 200); const dark = await look(); await page.evaluate(() => { delete document.documentElement.dataset.theme; }); await settle(page, 200); ok('player follows the theme', dark && !(await look()));
    await page.evaluate(() => { const c = document.querySelector('.player canvas'); (c.getContext('webgl2') || c.getContext('webgl')).getExtension('WEBGL_lose_context').loseContext(); }); await page.waitForSelector('.player button.wait', { timeout: 5000 }).catch(() => {}); const lost = await page.locator('.player button.wait').count(); if (lost) await page.click('.player button.wait'); await page.waitForSelector('.player[data-ready]', { timeout: 25000 }).catch(() => {}); ok('lost 3D context can be reloaded', lost && await page.locator('.player[data-ready] canvas').count());
    for (const t of ['log', 'chart', 'rec', 'how']) { await page.click(`[data-tabs] [data-v=${t}]`); await settle(page, 200); await audit(page, `tab ${t}`); }
    await page.click('#topbar [data-a=fav]'); ok('favourite is stored', await store(page, (s) => s.pref('bankdruecken-lh').fav)); await page.click('#topbar [data-a=exmenu]'); await settle(page); await audit(page, 'menu'); await page.click('.menu-row[data-id=note]'); await settle(page); await page.fill('dialog [name=v]', 'Sitzhöhe 4'); await page.click('dialog[open] .btn.primary'); await settle(page); ok('pinned note is stored', (await store(page, (s) => s.pref('bankdruecken-lh').note)) === 'Sitzhöhe 4');
    for (let i = 0; i < 6; i++) await go(page, ['/uebung/kniebeuge-lh', '/uebung/latzug-breit', '/uebung/bankdruecken-lh'][i % 3]); await page.waitForSelector('.player[data-ready]', { timeout: 25000 }).catch(() => {}); ok('player survives many changes', await page.locator('.player[data-ready]').count());
    await go(page, '/uebungen'); await page.click('[data-a=create]'); await settle(page, 300); await audit(page, 'own exercise'); await page.fill('input[name=name]', 'Kabelzug Spezial'); await page.locator('[data-a=muscle]').first().click(); await page.click('[data-a=save]'); await settle(page, 300);
    ok('own exercise is saved', await store(page, (s) => [...s.S.customs.values()].some((c) => c.name === 'Kabelzug Spezial')));
  },

  // ---- history, progress, body ----
  async history({ page }) {
    await seed(page); await go(page, '/verlauf'); const n = await page.locator('.wcard').count(); await page.locator('.wcard').first().click(); await settle(page); await audit(page, 'entry');
    await page.click('#topbar [data-a=menu]'); await settle(page); await audit(page, 'entry menu'); await page.click('.menu-row[data-id=edit]'); await settle(page, 300); await audit(page, 'entry editor'); await page.fill('input[name=name]', 'Umbenannt'); await page.click('#topbar [data-a=save]'); await settle(page, 300);
    ok('entry is changed', await store(page, (s) => s.S.workouts[0].name === 'Umbenannt')); await page.click('#topbar [data-a=menu]'); await settle(page); await page.click('.menu-row[data-id=tpl]'); await settle(page, 300); if (await page.locator('dialog[open] .btn.primary').count()) { await page.click('dialog[open] .btn.primary'); await settle(page); } ok('entry becomes a template', (await store(page, (s) => s.S.templates.length)) === 3);
    const id = await store(page, (s) => s.S.workouts[0].id); await go(page, `/verlauf/${id}`); await page.click('#topbar [data-a=menu]'); await settle(page); await page.click('.menu-row[data-id=del]'); await settle(page); if (await page.locator('.sheet [data-id=yes]').count()) await page.click('.sheet [data-id=yes]'); await settle(page, 300); ok('entry is deleted', (await store(page, (s) => s.S.workouts.length)) === 15 && n > 5, n);
    await go(page, '/fortschritt'); for (const v of ['7', '28', '84']) { await page.click(`[data-a=span][data-v="${v}"]`); await settle(page); await audit(page, `progress ${v}`); } for (const v of ['sets', 'vol', 'n']) { await page.click(`[data-a=metric][data-v=${v}]`); await settle(page); }
    await go(page, '/koerper'); for (const [w, d] of [['82,4', '2026-12-01'], ['81.9', '2026-12-08']]) { await page.click('[data-a=add]'); await settle(page); await audit(page, 'body sheet'); await page.fill('dialog [name=weight]', w); await page.fill('dialog [name=date]', d).catch(() => {}); await page.click('dialog [data-a=save]'); await settle(page, 300); }
    ok('weights are stored', JSON.stringify(await store(page, (s) => s.measuresOf('weight').map((m) => m.v ?? m.value))) === '[82.4,81.9]', JSON.stringify(await store(page, (s) => s.S.measures))); await audit(page, 'body with values'); await page.locator('.trend-row[data-a=open]').first().click(); await settle(page, 300); await audit(page, 'body detail');
  },

  async knowledge({ page }) {
    await go(page, '/wissen'); await audit(page, 'index');
    const seen = new Set(); for (const g of new Set(ARTICLES.map((a) => a.group))) {
      await page.click(`[data-a=topic][data-v=${g}]`); await settle(page); await audit(page, `topic ${g}`);
      const l = await page.locator('[data-topic] .art-row:not(.tip-row)').evaluateAll((x) => x.map((e) => e.getAttribute('href').split('/').pop())), tips = await page.locator('[data-topic] .tip-row').count();
      ok(`topic ${g} lists its articles`, l.length === ARTICLES.filter((a) => a.group === g).length && tips >= 4, `${l.length} articles, ${tips} tips`); l.forEach((x) => seen.add(x));
    }
    ok('every article has a topic', seen.size === ARTICLES.length, seen.size);
    await page.locator('[data-topic] .tip-row').first().click(); await settle(page, 300); await page.goBack(); await settle(page, 300); ok('topic is kept after reading', await page.locator('[data-a=topic][data-v=alltag].on[aria-pressed=true]').count());
    await page.click('[data-a=topic][data-v=""]'); await settle(page); ok('all topics are back', await page.locator('[data-topic] .art-row').count() === ARTICLES.length - 1);
    const src = ARTICLES.find((a) => /^/.test(a.id)); await go(page, `/wissen/${src.id}`); const b = page.locator('sup button[data-a=src]').first();
    if (await b.count()) { await b.click(); await settle(page, 400); ok('source is shown', await page.locator('details[data-sources][open] .src.hit').count()); } else ok('article has sources', false);
  },

  // ---- import, backup, restore, wipe ----
  async data({ page }) {
    const file = join(tmpdir(), 'kraftlog-test.csv'), choose = async (a, path) => { const f = page.waitForEvent('filechooser'); await page.click(`[data-a=${a}]`); await (await f).setFiles(path); await settle(page, 400); }; writeFileSync(file, CSV);
    await go(page, '/einstellungen'); await choose('import', file); await audit(page, 'import question'); await page.click('.sheet [data-id=go]'); await settle(page, 600);
    ok('history is imported', (await store(page, (s) => s.S.workouts.length)) === 16); ok('unknown exercise is created', (await store(page, (s) => [...s.S.customs.values()].map((c) => c.name).join())) === 'Mein Spezialzug (Kabel)');
    ok('templates are offered', await page.locator('[data-a=make]').count()); await audit(page, 'templates from history'); await page.click('[data-a=make]'); await settle(page, 400); ok('templates are made', (await store(page, (s) => s.S.templates.length)) === 2);
    // newest is Unterkörper, although imported workouts carry no template
    ok('imported history counts for the templates', !(await page.locator('.tpl').allInnerTexts()).some((t) => t.includes('Noch nicht trainiert')) && (await page.locator('.next b').innerText()) === 'Oberkörper', (await page.locator('.next').innerText()).replace(/\n/g, ' '));
    ok('next template', await store(page, (s) => {
      const T = s.S.templates, W = s.S.workouts, day = (n) => Date.now() - n * 864e5, ask = (names, runs) => { s.S.templates = names.map((name) => ({ id: name, name, folder: 'x', items: [] })); s.S.workouts = runs.map(([name, n, tpl]) => ({ id: `${name}${n}`, name, tpl, start: day(n), items: [] })); return s.nextTemplate()?.name; };
      const got = [ask(['C', 'A', 'B'], [['C', 1], ['A', 5], ['B', 6]]), ask(['C', 'A', 'B'], [['b ', 1], ['C', 3], ['A', 5]]), ask(['A', 'B', 'C'], [['A', 1, 'A']]), ask(['A', 'B', 'C'], [['x', 1, 'B'], ['A', 3, 'A']]), ask(['A', 'B', 'C'], [['A', 1], ['B', 3], ['C', 90]]), ask(['A', 'B'], []), ask(['A'], [['A', 1]])];
      s.S.templates = T; s.S.workouts = W; return got.join();
    }) === 'B,A,B,C,B,A,', 'wrong order');
    await go(page, '/einstellungen'); await choose('import', file); if (await page.locator('.sheet [data-id=go]').count()) await page.click('.sheet [data-id=go]'); await settle(page, 400); ok('a second import adds nothing', (await store(page, (s) => s.S.workouts.length)) === 16); await closeTop(page);
    await go(page, '/einstellungen'); const get = async (a) => { const d = page.waitForEvent('download'); await page.click(`[data-a=${a}]`); const x = await d; return [x.suggestedFilename(), await x.path()]; };
    const [bn, bp] = await get('backup'), dump = JSON.parse(readFileSync(bp, 'utf8')); ok('backup file', /kraftlog.*\.json$/i.test(bn) && dump.workouts.length === 16, bn); const copy = join(tmpdir(), 'kraftlog-test.json'); writeFileSync(copy, JSON.stringify(dump));
    const [cn, cp] = await get('csv'); ok('csv file', /\.csv$/.test(cn) && readFileSync(cp, 'utf8').split('\n').length > 90, cn); await settle(page);
    await page.click('[data-a=wipe]'); await settle(page); await page.click('.sheet [data-id=yes]'); await settle(page); await page.fill('dialog[open] [name=v]', 'LÖSCHEN'); await page.click('dialog[open] .btn.primary'); await settle(page, 700); await up(page); ok('everything is deleted', await store(page, (s) => !s.S.workouts.length && !s.S.templates.length));
    await go(page, '/einstellungen'); await choose('restore', copy); await settle(page, 700); await up(page); ok('backup is restored', await store(page, (s) => s.S.workouts.length === 16 && s.S.templates.length === 2));
    await go(page, '/einstellungen'); await choose('restore', file); ok('a wrong file is refused', await store(page, (s) => s.S.workouts.length === 16)); await closeTop(page);
    writeFileSync(copy, JSON.stringify({ ...dump, workouts: [{ ...dump.workouts[0], items: null }] })); await choose('restore', copy); ok('a broken backup is refused', /beschädigt/.test(await toast(page)) && await store(page, (s) => s.S.workouts.length === 16), await toast(page));
    await page.reload(); await up(page); ok('data survives a reload', (await store(page, (s) => s.S.workouts.length)) === 16);
    for (const a of ['goal', 'autoRest', 'warm', 'sound', 'awake', 'hints', 'effort', 'plate']) { await go(page, '/einstellungen'); const el = page.locator(`[data-a=${a}]`).last(); if (!(await el.count())) { ok(`setting ${a}`, false); continue; } await el.click(); await settle(page); if (await page.locator('dialog[open]').count()) { await audit(page, `setting ${a}`); await closeTop(page); } }
  },

  // ---- tips from the repository ----
  async tips({ page }) {
    const gh = await github(page), sync = () => page.evaluate(() => import('./js/sync.js').then(async (m) => { await m.sync(); return m.cloud(); })), again = async () => { await page.reload(); await up(page); await page.waitForTimeout(500); await settle(page); };
    const text = () => page.locator('#app .page').innerText(), count = (ex) => store(page, (st, id) => [st.S.workouts.filter((w) => w.items.some((it) => it.ex === id)).length, st.S.templates.filter((t) => t.items.some((it) => it.ex === id)).length, st.historyOf(id).length].join(), ex), post = (id, title, changes) => ({ id, date: id.slice(0, 10), title, text: 'Erster Absatz <b>x</b>.\n\nZweiter Absatz.', changes });
    const posts = [post('2026-01-05-hantel', 'Bankdrücken mit Kurzhanteln', [{ op: 'replace', from: 'bankdruecken-lh', to: 'bankdruecken-kh' }]), post('2026-01-04-plan', 'Mehr Arbeit für die Beine', [{ op: 'sets', template: 'Unterkörper A', ex: 'beinstrecker', n: 4 }, { op: 'add', template: 'Unterkörper A', ex: 'beinpresse', after: 'kniebeuge-lh', n: 3, range: [10, 15] }, { op: 'create', name: 'Arme', items: [{ ex: 'schraegbank-curl', n: 3 }] }, { op: 'remove', template: 'Gelöscht', ex: 'plank' }]), post('2026-01-03-lesen', 'Gut geschlafen?'), post('2026-01-02-neu', 'Aus der Zukunft', [{ op: 'fliegen' }])], put = (l) => { gh.tips = JSON.stringify({ app: 'kraftlog-coach', format: 1, posts: l }); };
    await seed(page); await go(page, '/tipps'); ok('empty page explains itself', /Cloud-Sync/.test(await text())); await audit(page, 'without sync'); await go(page, '/'); ok('nothing on the start page', !(await page.locator('a[href="#/tipps"]').count()));
    put(posts); await page.evaluate((k) => localStorage.setItem('kraftlog-sync', JSON.stringify({ repo: 'ich/daten', token: k })), KEY); await sync(); await settle(page, 300);
    ok('tips arrive by themselves', /4 neue Tipps/.test(await text()) && await page.locator('a[href="#/tipps"]').count() === 2, await text()); await audit(page, 'start'); ok('nothing is changed on its own', await count('bankdruecken-lh') === '8,1,8'); const calls = gh.calls; await sync(); ok('looks once a minute', gh.calls === calls);
    await page.click('a[href="#/tipps"]'); await settle(page, 300); await audit(page, 'open'); const size = page.viewportSize(); await page.emulateMedia({ colorScheme: 'dark' }); await page.setViewportSize({ width: 320, height: 568 }); await page.waitForTimeout(300); await audit(page, 'open small and dark'); ok('buttons stay inside the card', await page.evaluate(() => [...document.querySelectorAll('.post')].every((c) => [...c.querySelectorAll('*')].every((e) => e.getBoundingClientRect().right <= c.getBoundingClientRect().right - 8)))); await page.emulateMedia({ colorScheme: null }); await page.setViewportSize(size); await settle(page); ok('text is not markup', /<b>x<\/b>/.test(await text())); ok('changes are described', /Statt Bankdrücken \(Langhantel\), ändert 8 Trainings, 1 Vorlage/.test(await text()) && /bisher 2/.test(await text()) && /Vorlage gibt es nicht mehr/.test(await text()), await text()); ok('unknown change asks for an update', /versteht deine Version/.test(await text()));

    // a running workout takes part, its sets stay
    await store(page, (st) => st.setActive({ id: 'w-jetzt', name: 'Läuft', start: Date.now(), items: [{ k: 'k1', ex: 'bankdruecken-lh', sets: [{ t: 'n', w: 80, r: 8, done: 1 }] }] }));
    await page.click('.post [data-a=take]'); await settle(page, 400); ok('taken over', await count('bankdruecken-kh') === '8,1,8' && await count('bankdruecken-lh') === '0,0,0' && /Übernommen/.test(await toast(page)), await count('bankdruecken-kh')); ok('running workout too', await store(page, (st) => st.S.active.items[0].ex === 'bankdruecken-kh' && JSON.parse(localStorage.getItem('kraftlog-active')).items[0].ex === 'bankdruecken-kh'));
    await page.click('#msg button'); await settle(page, 400); ok('undo brings it back', await count('bankdruecken-lh') === '8,1,8' && await count('bankdruecken-kh') === '0,0,0' && await store(page, (st) => st.S.active.items[0].ex === 'bankdruecken-lh' && !Object.keys(st.S.settings.coach).length)); await store(page, (st) => st.setActive(null)); await page.click('.post [data-a=take]'); await settle(page, 400);
    await store(page, (st) => st.keepDraft({ key: '/vorlage/t2', doc: st.S.templates.find((t) => t.id === 't2') })); await page.click('.post:has-text("Beine") [data-a=take]'); await settle(page); ok('an unsaved draft comes first', /nicht gesicherte/.test(await toast(page))); await store(page, (st) => st.keepDraft(null));
    await page.click('.post:has-text("Beine") [data-a=take]'); await settle(page, 400); ok('template is changed', await store(page, (st) => st.S.templates.find((t) => t.id === 't2').items.map((it) => `${it.ex} ${it.sets.length} ${it.sets[0].lo}`).join() === 'kniebeuge-lh 3 5,beinpresse 3 10,beinstrecker 4 10' && st.S.templates.some((t) => t.name === 'Arme')));
    await page.click('.post:has-text("geschlafen") [data-a=read]'); await settle(page, 300); await page.click('.post:has-text("Zukunft") [data-a=read]'); await settle(page, 300); ok('all done', !(await page.locator('article.post').count())); await page.locator('.post summary').first().click(); await settle(page, 200); await audit(page, 'archive');
    await again(); ok('answers survive', await count('bankdruecken-kh') === '8,1,8' && !(await page.locator('article.post').count())); await sync(); ok('answers reach the repository', JSON.stringify(gh.json().settings.coach) === '{"2026-01-05-hantel":1,"2026-01-04-plan":1,"2026-01-03-lesen":2,"2026-01-02-neu":2}', JSON.stringify(gh.json().settings.coach));

    put([post('2026-01-06', 'Noch einer', [{ op: 'note', ex: 'beinstrecker', text: 'Lehne 3' }]), ...posts]); await go(page, '/'); await again(); ok('single tip shows its title', /Noch einer/.test(await text())); await go(page, '/tipps'); await page.click('.post [data-a=no]'); await settle(page, 300); ok('declined', await store(page, (st) => st.S.settings.coach['2026-01-06'] === 0 && !st.pref('beinstrecker').note));
    await page.locator('.post summary').first().click(); await settle(page, 200); await page.locator('.post[open] [data-a=take]').click(); await settle(page, 300); ok('taken over after all', await store(page, (st) => st.pref('beinstrecker').note === 'Lehne 3'));
    gh.offline = true; await again(); ok('readable offline', await page.locator('.post').count() === 5); gh.offline = false; gh.tips = '{"kaputt'; await again(); const c = await sync(); ok('a broken file does no harm', !c.error && !c.conflict && !(await page.locator('.post').count()), JSON.stringify(c)); await page.evaluate(() => import('./js/sync.js').then((m) => m.disconnect())); ok('disconnect forgets the tips', await page.evaluate(() => !localStorage.getItem('kraftlog-coach')));
  },

  // ---- alarm for the locked phone ----
  async alarm({ page }) {
    const gh = await github(page), got = [], srv = { up: true, lose: false }, turn = (v) => page.evaluate((x) => { if (x === 'hidden') Object.defineProperty(document, 'visibilityState', { value: x, configurable: true }); else delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); }, v);
    await page.route('https://heim.test.ts.net/**', async (route) => {
      const q = route.request(), send = (body) => route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify(body) });
      if (!srv.up) return route.abort('connectionrefused');
      if (q.method() === 'GET') return send({ app: 'kraftlog-alarm', topic: 'thema-1234567890abcdef' });
      got.push({ ...JSON.parse(q.postData()), method: q.method() }); if (srv.lose) { srv.lose = false; return route.abort('connectionreset'); } return send({ ok: true });
    });
    const live = (fn, ...a) => page.evaluate(([f, x]) => import('./js/live.js').then((m) => { m[f](...x); }), [fn, a]).then(() => page.waitForTimeout(300)), last = () => got.at(-1), near = (x, ms) => x?.left > ms - 3000 && x.left <= ms, hush = () => page.evaluate(() => { const m = document.querySelector('#msg'); m.hidden = true; m.textContent = ''; });
    const put = async (alarm) => { gh.tips = JSON.stringify({ app: 'kraftlog-coach', format: 1, alarm, posts: [] }); await page.reload(); await up(page); await page.evaluate(() => import('./js/sync.js').then((m) => m.sync())); await settle(page, 300); };
    await seed(page); await go(page, '/einstellungen'); ok('no switch without a service', !(await page.locator('[data-a=alarm]').count()));
    await page.evaluate((k) => localStorage.setItem('kraftlog-sync', JSON.stringify({ repo: 'ich/daten', token: k })), KEY); await put('https://boese.example.com'); ok('foreign address is ignored', !(await page.locator('[data-a=alarm]').count())); await put('https://heim.test.ts.net'); ok('switch appears', await page.locator('[data-a=alarm][aria-checked=false]').count() === 1);

    srv.up = false; await page.click('[data-a=alarm]'); await settle(page, 400); ok('stays off when the server is away', /Tailscale/.test(await toast(page)) && await page.locator('[data-a=alarm][aria-checked=false]').count() === 1, await toast(page)); await hush();
    srv.up = true; await page.click('[data-a=alarm]'); await settle(page, 500); ok('shows the topic', await page.locator('.sheet input').inputValue() === 'thema-1234567890abcdef'); await audit(page, 'alarm sheet');
    await page.click('[data-a=trial]'); await settle(page, 300); ok('trial is set', /gestellt/.test(await toast(page)) && last()?.left === 10000 && /-t$/.test(last().id), JSON.stringify(got)); await hush(); await closeTop(page); await audit(page, 'settings with alarm'); ok('switch is on', await page.locator('[data-a=alarm][aria-checked=true]').count() === 1 && await page.locator('[data-a=alarmset]').count() === 1);

    // every change of the rest reaches the service
    await store(page, (st) => st.setActive({ id: 'w-a', name: 'Beine', start: Date.now(), items: [{ k: 'k1', ex: 'beinpresse', sets: [{ t: 'n', w: 100, r: 10, done: 1 }] }] })); await go(page, '/workout'); got.length = 0;
    await live('startRest', 90, {}, 'set'); ok('rest is told', got.length === 1 && near(last(), 90000), JSON.stringify(got)); await live('shiftRest', 15); ok('longer rest is told', got.length === 2 && near(last(), 105000) && got[1].n > got[0].n, JSON.stringify(got)); await live('stopRest'); ok('skipped rest is called off', got.length === 3 && last().left === null, JSON.stringify(got));
    await live('startRest', 30, {}, 'mini'); await live('stopRest'); ok('short breaks inside a set do not ring', got.length === 3, JSON.stringify(got));
    await live('startRest', 1, {}, 'set'); await page.waitForTimeout(1300); ok('app on screen calls off', got.length === 5 && last().left === null, JSON.stringify(got));
    await live('startRest', 1, {}, 'set'); await turn('hidden'); await page.waitForTimeout(1300); ok('app in the background lets it ring', got.length === 6 && last().left > 0, JSON.stringify(got)); await turn('visible'); await page.waitForTimeout(200); await hush();
    srv.lose = true; await live('startRest', 90, {}, 'set'); await page.waitForTimeout(1300); ok('lost request is repeated', got.length === 8 && got[7].n === got[6].n && got[7].left < got[6].left, JSON.stringify(got.slice(6)));
    await page.reload(); await up(page); await page.waitForTimeout(300); ok('told again after a restart', got.length === 9 && near(last(), 90000), JSON.stringify(got.slice(8))); await store(page, (st) => st.setActive(null)); await page.waitForTimeout(300); ok('end of the workout calls off', got.length === 10 && last().left === null, JSON.stringify(got.slice(8)));

    // server away: one hint, everything else goes on
    srv.up = false; await store(page, (st) => st.setActive({ id: 'w-b', name: 'Beine', start: Date.now(), items: [{ k: 'k1', ex: 'beinpresse', sets: [{ t: 'n', w: 100, r: 10, done: 1 }] }] })); await go(page, '/workout'); await live('startRest', 90, {}, 'set'); await page.waitForTimeout(10500); ok('hint when the server is away', /erreicht deinen Server nicht/.test(await toast(page)), await toast(page)); await audit(page, 'workout with hint'); await hush();
    await live('startRest', 90, {}, 'set'); await page.waitForTimeout(10500); ok('only once per workout', !(await toast(page)), await toast(page)); srv.up = true; await live('stopRest'); const n = got.length; await go(page, '/einstellungen'); await page.click('[data-a=alarm]'); await settle(page, 300); await live('startRest', 90, {}, 'set'); ok('silent when switched off', got.length === n && await page.locator('[data-a=alarm][aria-checked=false]').count() === 1, JSON.stringify(got.slice(n)));
    ok('device state is in no backup', await store(page, (st) => !/kraftlog-alarm|heim\.test/.test(JSON.stringify(st.backup()))));
  },

  async cloud({ page }) {
    const gh = await github(page), sync = () => page.evaluate(() => import('./js/sync.js').then(async (m) => { await m.sync(); return m.cloud(); })), text = () => page.locator('[data-a=cloud] small').innerText();
    const fill = async (repo, key) => { await page.fill('.sheet [name=repo]', repo); await page.fill('.sheet [name=key]', key); await page.click('.sheet .btn.primary'); await settle(page, 500); }, open = async () => { await go(page, '/'); await go(page, '/einstellungen'); await page.click('[data-a=cloud]'); await settle(page); };
    const add = (name, start = Date.now()) => store(page, (s, a) => { s.saveWorkout({ id: `w-${a[1]}`, name: a[0], start: a[1], end: a[1] + 36e5, items: [{ ex: 'bankdruecken-lh', sets: [{ t: 'n', w: 80, r: 8, done: 1 }] }] }); }, [name, start]);
    await seed(page); await open(); await audit(page, 'connect');
    ok('key link is filled in', await page.evaluate(() => { document.querySelector('.sheet [name=repo]').value = 'https://github.com/ich/daten.git'; document.querySelector('.sheet [name=repo]').dispatchEvent(new Event('input')); const u = new URL(document.querySelector('[data-key]').href).searchParams; return u.get('target_name') === 'ich' && u.get('contents') === 'write' && u.get('expires_in') === '366'; }));
    await fill('daten', KEY); ok('repo needs an owner', /name\/repo/.test(await toast(page))); await fill('ich/daten', 'kurz'); ok('short key is refused', /ganzen Schlüssel/.test(await toast(page)) && !gh.calls);
    await fill('ich/daten', KEY.replace('a', 'z')); ok('wrong key is refused', /ungültig/.test(await toast(page))); await fill('ich/anders', KEY); ok('unknown repo is refused', /nicht erreichbar/.test(await toast(page)));
    gh.private = false; await fill('ich/daten', KEY); ok('public repo is refused', /öffentlich/.test(await toast(page)) && !gh.puts.length && !(await page.evaluate(() => localStorage.getItem('kraftlog-sync')))); gh.private = true;
    await fill('https://github.com/ich/daten', KEY); ok('connected and uploaded', gh.puts.length === 1 && /eingerichtet/.test(await toast(page)), await toast(page)); ok('state is shown', /^Aktuell/.test(await text()), await text()); await audit(page, 'settings connected');
    ok('file is complete', gh.json().workouts.length === 16 && gh.json().templates.length === 2 && gh.json().customs.length === 1 && /^Sync: 16 workouts, last Unterkörper on \d{4}-\d\d-\d\d$/.test(gh.puts[0]), gh.puts[0]); ok('one record per line', gh.file.toString().split('\n').filter((l) => l.startsWith('{"id":"s-')).length === 16);
    ok('key is in no backup', await store(page, (s, k) => !JSON.stringify(s.backup()).includes(k), KEY) && !gh.file.includes(KEY));
    await sync(); await page.reload(); await up(page); await page.waitForTimeout(400); ok('nothing new, no upload', gh.puts.length === 1, `${gh.puts.length}`);

    // a finished workout goes up by itself
    await store(page, (s) => { s.setActive({ id: 'w-neu', name: 'Brust "schwer" 💪', start: Date.now(), items: [] }); }); await add('Brust 💪'); await store(page, (s) => s.setActive(null)); await page.waitForTimeout(2200); ok('finished workout is uploaded', gh.puts.length === 2 && gh.json().workouts[0].name === 'Brust 💪', gh.puts.at(-1));
    await store(page, (s) => s.setSetting({ goalPerWeek: 5 })); await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); delete document.visibilityState; }); await page.waitForTimeout(500); ok('leaving the app uploads at once', gh.puts.length === 3 && gh.json().settings.goalPerWeek === 5);

    // trouble on the way
    gh.offline = true; await add('Offline'); let c = await sync(); ok('offline is remembered', c.error === 'offline' && gh.puts.length === 3); await go(page, '/'); ok('offline does not bother', !(await page.locator('.note-row').count())); gh.offline = false; await page.evaluate(() => dispatchEvent(new Event('online'))); await page.waitForTimeout(500); ok('caught up when online', gh.puts.length === 4 && gh.json().workouts.length === 18);
    gh.lose = true; await add('Verloren'); c = await sync(); ok('answer got lost', c.error === 'offline' && gh.puts.length === 5); gh.offline = true; await add('Danach'); await sync(); gh.offline = false; c = await sync(); ok('own upload is recognised', !c.conflict && !c.error && gh.puts.length === 6 && gh.json().workouts.length === 20, JSON.stringify(c));
    gh.status = 403; await add('Gesperrt'); c = await sync(); ok('missing right is told', c.error === 'write'); gh.status = 401; c = await sync(); ok('expired key is told', c.error === 'key'); await go(page, '/uebungen'); await go(page, '/'); ok('start page asks for help', /abgelaufen/.test(await page.locator('.note-row').innerText())); await audit(page, 'start with trouble');
    gh.status = 0; await open(); await audit(page, 'state'); await page.click('[data-a=key]'); await settle(page, 400); await fill('ich/daten', KEY); c = await sync(); ok('new key keeps the link', !c.conflict && !c.error && gh.json().workouts.length === 21, JSON.stringify(c));

    // the other side changed: nobody wins without a question
    const other = gh.json(); other.workouts = other.workouts.slice(0, 12); gh.file = Buffer.from(JSON.stringify(other)); await add('Konflikt'); const n = gh.puts.length; c = await sync(); ok('conflict stops the upload', c.conflict === 'other' && gh.puts.length === n);
    await open(); await audit(page, 'conflict'); ok('both sides are described', /12 Trainings[\s\S]*22 Trainings/.test(await page.locator('.sheet').innerText()), await page.locator('.sheet').innerText()); await page.click('[data-id=push]'); await settle(page, 600); ok('phone wins on request', gh.puts.length === n + 1 && gh.json().workouts.length === 22);
    await page.evaluate(() => import('./js/store.js').then((s) => { for (const w of s.S.workouts.slice(3)) s.removeWorkout(w.id); })); c = await sync(); ok('a sudden loss is not uploaded', c.conflict === 'shrunk' && gh.json().workouts.length === 22);
    await open(); await page.click('[data-id=pull]'); await settle(page, 700); ok('cloud brings it back', (await store(page, (s) => s.S.workouts.length)) === 22); await page.reload(); await up(page); c = await sync(); ok('restored state is in step', !c.conflict && !c.error && gh.puts.length === n + 1 && await store(page, (s) => s.S.workouts.length === 22 && s.S.settings.goalPerWeek === 5), JSON.stringify([c, gh.puts.length - n]));

    // new phone
    await go(page, '/einstellungen'); await page.click('[data-a=wipe]'); await settle(page); ok('wipe says what happens to the copy', /Kopie auf GitHub bleibt/.test(await page.locator('.sheet').innerText())); await page.click('.sheet [data-id=yes]'); await settle(page); await page.fill('dialog[open] [name=v]', 'LÖSCHEN'); await page.click('dialog[open] .btn.primary'); await settle(page, 700); await up(page);
    ok('wiping disconnects, the copy stays', await page.evaluate(() => !localStorage.getItem('kraftlog-sync')) && gh.json().workouts.length === 22); await open(); await fill('ich/daten', KEY); ok('empty app is offered the copy', /22 Trainings[\s\S]*keine Trainings/.test(await page.locator('.sheet').innerText()) && !(await page.locator('[data-id=push]').count())); await page.click('[data-id=pull]'); await settle(page, 700); ok('new phone has everything', await store(page, (s) => s.S.workouts.length === 22 && s.S.templates.length === 2 && s.S.customs.size === 1) && gh.puts.length === n + 1);
    await open(); await page.click('[data-a=pull]'); await settle(page, 400); await audit(page, 'restore question'); await page.click('.ask [data-id=no]'); await settle(page, 300); await page.click('[data-a=off]'); await settle(page); await page.click('.ask [data-id=yes]'); await settle(page, 400); ok('disconnected', /^Sichert automatisch/.test(await text())); const calls = gh.calls; await add('Danach 2'); await sync(); ok('silent when disconnected', gh.calls === calls);
  },
};

/** The GitHub endpoints the sync uses, backed by two files in memory. */
async function github(page) {
  const gh = { private: true, file: null, tips: null, puts: [], calls: 0, status: 0, lose: false, offline: false, hold: 0 }, sha = (b) => createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');
  gh.sha = () => gh.file && sha(gh.file); gh.json = () => JSON.parse(gh.file);
  await page.route('https://api.github.com/**', async (route) => {
    const q = route.request(), path = new URL(q.url()).pathname, headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'Authorization, Content-Type, X-GitHub-Api-Version', 'access-control-allow-methods': 'GET, PUT' }, send = (status, body) => route.fulfill({ status, headers, contentType: 'application/json', body: typeof body === 'string' ? body : JSON.stringify(body) });
    if (q.method() === 'OPTIONS') return send(200, '');
    gh.calls++; if (gh.offline) return route.abort('internetdisconnected');
    if (gh.status) return send(gh.status, { message: 'no' });
    if (q.headers().authorization !== `Bearer ${KEY}`) return send(401, { message: 'Bad credentials' });
    if (path === '/repos/ich/daten') return send(200, { private: gh.private });
    if (path === '/repos/ich/daten/contents/') return gh.file ? send(200, [{ name: 'README.md', sha: 'x' }, { name: 'kraftlog.json', sha: gh.sha() }, ...(gh.tips ? [{ name: 'coach.json', sha: sha(Buffer.from(gh.tips)) }] : [])]) : send(404, { message: 'This repository is empty.' });
    if (path === '/repos/ich/daten/contents/coach.json' && gh.tips && q.method() === 'GET') return send(200, gh.tips);
    if (path !== '/repos/ich/daten/contents/kraftlog.json') return send(404, { message: 'Not Found' });
    if (q.method() === 'GET') return gh.file ? send(200, gh.file.toString()) : send(404, {});
    const b = JSON.parse(q.postData()); if ((b.sha || null) !== gh.sha()) return send(b.sha ? 409 : 422, { message: 'does not match' });
    gh.file = Buffer.from(b.content, 'base64'); gh.puts.push(b.message); if (gh.lose) { gh.lose = false; return route.abort('connectionreset'); }
    return send(200, { content: { sha: gh.sha() } });
  });
  return gh;
}
const KEY = `github_pat_${'a1B2'.repeat(12)}`;

/** The app is running. */
const up = (page) => page.waitForFunction(() => document.documentElement.classList.contains('up') && document.querySelector('#app .page'), null, { timeout: 15000 }).then(() => settle(page), () => ok('app starts', false));
/** Closes the topmost sheet with Escape, like the close button does. */
async function closeTop(page) { if (await page.locator('dialog[open]').count()) { await page.keyboard.press('Escape'); await settle(page, 250); } }
/** Drags an element sideways by a share of its width, with touch pointer events. */
const swipe = (page, loc, share) => loc.evaluate(async (el, s) => {
  const r = el.getBoundingClientRect(), y = r.top + r.height / 2, x = s < 0 ? r.right - 60 : r.left + 60, at = document.elementFromPoint(x, y) || el, fire = (t, n, tgt = at) => tgt.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x + r.width * s * n, clientY: y, button: 0, buttons: t === 'pointerup' ? 0 : 1 }));
  fire('pointerdown', 0); for (let i = 1; i <= 10; i++) { fire('pointermove', i / 10); await new Promise((f) => requestAnimationFrame(f)); } fire('pointerup', 1);
}, share);

async function open(browser, device, init) {
  const ctx = await browser.newContext({ ...device, locale: 'de-DE', timezoneId: 'Europe/Berlin', acceptDownloads: true }), errors = [];
  await ctx.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true }); Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); });
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && !/GPU stall|GL Driver|WebGL|api\.github\.com|heim\.test\.ts\.net/.test(`${m.text()} ${m.location().url}`) && errors.push(`console: ${m.text()} ${m.location().url || ''}`));
  await page.goto(srv.url); await up(page);
  return { ctx, page, errors };
}

/** Offline start and update of the service worker. It only runs on localhost when the window asks for it. */
async function worker(browser, device) {
  state.bump = false;
  const { ctx, page, errors } = await open(browser, device, () => { window.name = 'sw'; });
  ok('service worker is ready', await page.evaluate(() => Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise((r) => setTimeout(() => r(false), 60000))])));
  await page.reload(); await up(page); ok('page is controlled', await page.evaluate(() => !!navigator.serviceWorker.controller));
  await ctx.setOffline(true); await page.reload(); await up(page); await go(page, '/uebung/kniebeuge-lh'); await page.waitForSelector('.player[data-ready]', { timeout: 25000 }).catch(() => {}); ok('starts and animates offline', await page.locator('.player[data-ready]').count()); await go(page, `/wissen/${ARTICLES[0].id}`); ok('article opens offline', (await page.locator('#app .page').innerText()).length > 400); await ctx.setOffline(false);
  const version = () => page.evaluate(() => import('./js/version.js').then((m) => m.APP_VERSION)), old = await version(); await go(page, '/'); await page.waitForTimeout(5200); state.bump = true;
  await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update())); await page.waitForFunction(() => /Neue Version/.test(document.querySelector('#msg')?.textContent || ''), null, { timeout: 60000 }).catch(() => {}); ok('update is offered', /Neue Version/.test(await toast(page)));
  await page.locator('#msg button').click().catch(() => {}); await page.waitForTimeout(1500); await up(page); ok('update is installed', (await version()) !== old, old); state.bump = false; ok('no errors', !errors.length, errors.join(' | ')); await ctx.close();
}

const DEVICE = { ...devices['iPhone 13'], defaultBrowserType: undefined };
for (const [name, type, opts] of [['chrome', chromium, { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }], ['webkit', webkit, {}]]) {
  if (args.only && args.only !== name) continue;
  engine = name; const browser = await type.launch(opts);
  for (const [key, fn] of Object.entries({ ...SECTIONS, small: null, worker: null })) {
    if (args.part && args.part !== key) continue;
    section = key; const t = Date.now();
    try {
      if (key === 'worker') await worker(browser, DEVICE);
      else {
        const { ctx, page, errors } = await open(browser, key === 'small' ? { ...DEVICE, viewport: { width: 320, height: 568 } } : DEVICE);
        try { await (fn || SECTIONS.screens)({ page, ctx }); } finally { if (args.shots) await page.screenshot({ path: join(args.shots, `${engine}-${key}-end.png`) }).catch(() => {}); ok('no errors', !errors.length, [...new Set(errors)].slice(0, 6).join(' | ')); await ctx.close(); }
      }
    } catch (e) { ok('runs through', false, e.message.split('\n').slice(0, 6).join(' ')); }
    console.log(`${name} ${key} ${((Date.now() - t) / 1000).toFixed(0)} s`);
  }
  await browser.close();
}
srv.close();
const bad = results.filter((x) => !x).length;
console.log(`${results.length} checks, ${bad ? `${bad} failed` : 'all fine'}`);
process.exit(bad ? 1 : 0);
