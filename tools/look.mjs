// node tools/look.mjs <script.mjs> [webkit]: opens the app on a phone sized page and hands it to the script. For looking at single screens while working.
import { chromium, webkit, devices } from 'playwright';
import { resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
import { serve } from './serve.mjs';

const [, , file, engine = 'chrome'] = process.argv;
mkdirSync('shots', { recursive: true });
const srv = await serve(0), b = await (engine === 'webkit' ? webkit : chromium).launch(engine === 'webkit' ? {} : { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ ...devices['iPhone 13'], ...(engine === 'webkit' ? {} : { defaultBrowserType: undefined }), locale: 'de-DE', timezoneId: 'Europe/Berlin', deviceScaleFactor: 1.5 });
const page = await ctx.newPage();
page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) console.log(`[${m.type()}]`, m.text(), m.location().url?.replace(srv.url, '')); });
page.on('pageerror', (e) => console.log('[pageerror]', e.stack || e));
page.on('requestfailed', (r) => console.log('[failed]', r.url()));
const go = async (h) => { await page.evaluate((x) => { location.hash = x; }, h); await page.waitForTimeout(350); };
const shot = (n, o = {}) => page.screenshot({ path: `shots/${n}.png`, ...o });
try { await page.goto(srv.url); await page.waitForFunction(() => document.documentElement.classList.contains('up'), null, { timeout: 15000 }).catch(() => console.log('app did not start')); await (await import(resolve(file))).default({ page, ctx, go, shot, url: srv.url }); } finally { await b.close(); srv.close(); }
