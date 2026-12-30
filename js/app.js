// App shell: router, top bar, tab bar, bar of the running workout, service worker updates.

import { S, init, on, readDraft } from './store.js';
import { onNavigate, path, position, back, go, refresh } from './nav.js';
import { elapsed, restNow, resume, unlockAudio } from './live.js';
import { progress } from './session.js';
import { clock, esc } from './format.js';
import { $, $$, actions, calm } from './ui/dom.js';
import { ic } from './ui/icons.js';
import { closeSheets, sheetOpen, toast } from './ui/sheet.js';
import { hideKeypad } from './ui/keypad.js';
import { redrawMaps } from './ui/body.js';
import { startSync } from './sync.js';
import { startAlarm } from './alarm.js';

const load = { train: () => import('./views/train.js'), workout: () => import('./views/workout.js'), edit: () => import('./views/edit.js'), log: () => import('./views/log.js'), lib: () => import('./views/library.js'), stats: () => import('./views/stats.js'), learn: () => import('./views/learn.js'), settings: () => import('./views/settings.js'), coach: () => import('./views/coach.js') };
const ROUTES = [
  [/^\/$/, 'train', 'trainView', 'train', true],
  [/^\/workout$/, 'workout', 'workoutView', 'train'],
  [/^\/fertig\/(?<id>.+)$/, 'workout', 'doneView', 'train'],
  [/^\/vorlage\/(?<id>.+)$/, 'edit', 'templateView', 'train'],
  [/^\/tipps$/, 'coach', 'coachView', 'train'],
  [/^\/plaene$/, 'learn', 'plansView', 'learn'],
  [/^\/plan\/(?<id>.+)$/, 'learn', 'planView', 'learn'],
  [/^\/verlauf$/, 'log', 'logView', 'log', true],
  [/^\/verlauf\/(?<id>.+)$/, 'log', 'entryView', 'log'],
  [/^\/log\/(?<id>.+)$/, 'edit', 'entryEditView', 'log'],
  [/^\/fortschritt$/, 'stats', 'statsView', 'stats', true],
  [/^\/koerper$/, 'stats', 'bodyView', 'stats'],
  [/^\/uebungen$/, 'lib', 'libraryView', 'lib', true],
  [/^\/uebung\/(?<id>.+)$/, 'lib', 'exerciseView', 'lib'],
  [/^\/wissen$/, 'learn', 'learnView', 'learn', true],
  [/^\/wissen\/(?<id>.+)$/, 'learn', 'articleView', 'learn'],
  [/^\/einstellungen$/, 'settings', 'settingsView', null],
];
const TABS = { log: ['Verlauf', 'history'], stats: ['Fortschritt', 'chart'], train: ['Training', 'dumbbell'], lib: ['Übungen', 'list'], learn: ['Wissen', 'book'] };

const app = $('#app'), bar = $('#topbar'), mini = $('#mini'), root = document.documentElement;
const scroll = new Map();
let page = null, token = 0;

for (const a of $$('.tabbar a')) { const [label, icon] = TABS[a.dataset.tab]; a.innerHTML = `${ic(icon)}<span>${label}</span>`; }

// ---------- Router ----------
async function render(stay = false) {
  const now = path(), my = ++token;
  if (now === '/workout' && !S.active) return go('/', { replace: true });
  const r = ROUTES.find(([re]) => re.test(now));
  if (!r) return go('/', { replace: true });
  const [re, mod, name, tab, top] = r;
  let v;
  try { v = (await load[mod]())[name](re.exec(now).groups || {}); } catch (e) { console.error(e); if (my === token) app.innerHTML = '<div class="empty"><p>Diese Seite konnte nicht geladen werden.</p><button type="button" class="btn soft" onclick="location.reload()">Neu laden</button></div>'; return; }
  if (my !== token) return;
  if (!v) return go('/', { replace: true });

  const i = position(), from = page;
  if (from) { if (!stay) { closeSheets(); hideKeypad(); } from.offs.forEach((f) => f?.()); if (!stay) scroll.set(from.i, from.y); }
  const y = stay ? scrollY : 0;
  page = { i, offs: [], y: 0, path: now };
  root.classList.toggle('bare', v.tabs === false);
  bar.className = `topbar${v.head ? ' own' : ''}`;
  bar.innerHTML = v.head || `${top ? '' : `<button type="button" class="icon-btn" data-a="back" aria-label="Zurück">${ic('back')}</button>`}<h1${v.title.length > 19 ? ' class="long"' : ''}>${esc(v.title)}</h1><div class="acts">${v.actions || ''}${top ? `<a class="icon-btn" href="#/einstellungen" aria-label="Einstellungen">${ic('gear')}</a>` : ''}</div>`;
  bar.classList.toggle('sub', !top);
  document.title = v.title === 'Training' && top ? 'Kraftlog' : `${v.title} · Kraftlog`;
  app.className = `content ${v.cls || ''}`;
  app.dataset.dir = stay ? 'none' : !from ? 'none' : top && (!from.top || from.tab !== tab) && i >= from.i ? 'fade' : i < from.i ? 'back' : 'forward';
  Object.assign(page, { tab, top });
  app.innerHTML = `<div class="page">${v.html}</div>`;
  for (const a of $$('.tabbar a')) { const sel = a.dataset.tab === tab; a.classList.toggle('on', sel); if (sel) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
  drawMini();
  const map = { back: () => (v.leave ? v.leave() : back(v.back)), ...v.on };
  page.offs.push(actions(bar, map), actions(app, map));
  page.offs.push(v.mount?.(app.firstElementChild, bar));
  scrollTo(0, stay ? y : i < (from?.i ?? 0) ? scroll.get(i) || 0 : 0);
  if (!stay && from) app.focus({ preventScroll: true });
}
onNavigate(render);
addEventListener('hashchange', () => { if (history.state?.i === undefined) history.replaceState({ i: (page?.i ?? -1) + 1 }, ''); if (page?.path !== path()) render(); });
addEventListener('scroll', () => { if (page) page.y = scrollY; }, { passive: true });
$('.tabbar').addEventListener('click', (e) => { const a = e.target.closest('a'); if (a && a.getAttribute('href') === `#${path()}`) { e.preventDefault(); scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); } });

// ---------- Running workout ----------
function drawMini() {
  const show = !!S.active && path() !== '/workout';
  root.classList.toggle('has-mini', show); mini.hidden = !show;
  if (!show) return;
  const p = progress(S.active);
  mini.innerHTML = `<a href="#/workout"><i class="live-dot"></i><span class="grow"><b>${esc(S.active.name)}</b><small>${p.done} von ${p.all} Sätzen</small></span><span class="mini-t"></span>${ic('up')}</a><i class="mini-bar"></i>`;
  tickMini();
}
function tickMini() {
  if (mini.hidden || !S.active) return;
  const r = restNow(), t = $('.mini-t', mini);
  t.innerHTML = r ? `${ic('timer')}${clock(Math.ceil(r.left))}` : clock(elapsed() / 1000); t.classList.toggle('rest', !!r);
  $('.mini-bar', mini).style.width = r ? `${r.part * 100}%` : '0';
}
on('rest', ({ detail: d }) => {
  if (!d?.over || (d.kind === 'mini' && d.late < 5)) return;
  if (d.late >= 5) toast(`Pause seit ${clock(d.late)} vorbei`, null, 8000);
  else if (!$('#msg:not([hidden]) button')) toast('Pause vorbei', null, 2500);
});
on('tick', tickMini); on('rest', tickMini); on('active', drawMini);
// the workout went on in a second window
on('sync', () => { if (['/', '/workout'].includes(path()) && !sheetOpen()) refresh(); else drawMini(); });
on('posts', () => { if (['/', '/tipps', '/einstellungen'].includes(path()) && !sheetOpen()) refresh(); });

// ---------- Settings ----------
export function applyLook() {
  const t = S.settings.theme;
  if (t === 'auto') delete root.dataset.theme; else root.dataset.theme = t;
  try { if (t === 'auto') localStorage.removeItem('kraftlog-theme'); else localStorage.setItem('kraftlog-theme', t); } catch { /* storage blocked */ }
  tint(); redrawMaps();
}
/** The status bar has the colour of the header. */
const tint = () => { $('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--ink').trim(); };
on('settings', applyLook);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { tint(); redrawMaps(); });
let told = 0;
on('error', () => { if (Date.now() - told > 20000) { told = Date.now(); toast('Speichern hat nicht geklappt. Ist der Speicher voll oder privates Surfen an?'); } });

// iOS text size: follow it, but cap it so the set table stays intact
if (parseFloat(getComputedStyle(root).fontSize) > 21) root.style.fontSize = '21px';
// touchend and click are the events iOS accepts for sound
for (const t of ['touchend', 'click']) document.addEventListener(t, () => { if (S.active) unlockAudio(); }, { capture: true, passive: true });

// ---------- Start ----------
try { await init(); } catch (e) { console.error(e); toast('Der Speicher ist nicht erreichbar. Eingaben gehen beim Schließen verloren.'); S.ready = true; }
applyLook();
if (history.state?.i === undefined) history.replaceState({ i: 0 }, '');
resume();
// iOS closes installed apps in the background after a while: back into the running workout, not to the start page
if (S.active && path() === '/' && (navigator.standalone || matchMedia('(display-mode: standalone)').matches)) history.pushState({ i: 1 }, '', '#/workout');
await render();
root.classList.add('up');
startSync(); startAlarm();
const left = readDraft();
if (left && left.key !== path()) toast('Du hast nicht gesicherte Änderungen', { label: 'Weiter bearbeiten', run: () => go(left.key) }, 9000);

// ---------- Service worker ----------
// Not on localhost, so local changes show up without clearing the cache.
if ('serviceWorker' in navigator && !(['localhost', '127.0.0.1'].includes(location.hostname) && !globalThis.name.includes('sw'))) {
  let had = !!navigator.serviceWorker.controller, done = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (done) return; if (!had) { had = true; return; } done = true; location.reload(); });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
    // right after launch a new version takes over silently, later it asks first
    const offer = (w) => { if (performance.now() < 5000 && !S.active) w.postMessage('skipWaiting'); else toast('Neue Version verfügbar.', { label: 'Neu laden', run: () => w.postMessage('skipWaiting') }, 20000); };
    if (reg.waiting && had) offer(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); });
    // an installed app on iOS is resumed, not reloaded, so it looks for updates when it comes back
    let last = Date.now();
    document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible' || Date.now() - last < 60000) return; last = Date.now(); reg.update().catch(() => {}); });
  }).catch((e) => console.warn(e));
}
