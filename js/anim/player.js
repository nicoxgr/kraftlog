// Interactive 3D player for one exercise: play, slow motion, scrub, turn with a finger. Loaded only when it is shown.

import { loadBody, Figure } from './figure.js';
import { Stage } from './stage.js';
import { Clip } from './clip.js';
import { loadMove } from './moves/index.js';
import { levels } from '../../data/exercises.js';
import { isDark } from '../ui/body.js';
import { $, actions, calm } from '../ui/dom.js';
import { ic } from '../ui/icons.js';

const SPEEDS = [1, 0.5, 0.25];

/** e: catalogue exercise whose movement is shown. lv: muscle levels, defaults to those of e. Returns a cleanup function. */
export async function mountPlayer(root, e, lv = levels(e)) {
  let theme = isDark() ? 'dark' : 'light', dead = false;
  root.classList.toggle('dark', theme === 'dark');
  root.innerHTML = '<div class="wait" role="status">Animation lädt …</div>';
  let def, data;
  try { [def, data] = await Promise.all([loadMove(e.group, e.id), loadBody()]); } catch (err) { console.warn(err); if (root.isConnected) root.innerHTML = `<div class="wait">Die Animation ist gerade nicht verfügbar. Die Anleitung unten hilft dir weiter.</div>`; return () => {}; }
  if (!root.isConnected) return () => {};
  root.innerHTML = `<canvas role="img" aria-label="Animation: ${e.name}"></canvas><span class="pl-phase" aria-live="off"></span><div class="pl-top"><button type="button" class="pl-btn" data-a="view" aria-label="Ansicht wechseln">${ic('rotate')}</button><button type="button" class="pl-btn" data-a="speed" aria-label="Tempo ändern">1×</button></div><div class="pl-bar"><button type="button" class="pl-btn" data-a="play"></button><input type="range" min="0" max="1000" value="0" aria-label="Position in der Bewegung"></div>`;
  const canvas = $('canvas', root), phase = $('.pl-phase', root), bar = $('input', root), play = $('[data-a=play]', root);
  let stage;
  try { stage = new Stage(canvas, { theme }); } catch (err) { console.warn(err); root.innerHTML = '<div class="wait">Dein Browser kann hier keine 3D-Grafik anzeigen.</div>'; return () => {}; }
  const clip = new Clip(def, theme), fig = new Figure(data, theme);
  fig.paint(lv); stage.scene.add(fig.group, clip.kit.group);

  let t = 0, last = 0, raf = 0, on = !calm(), seen = true, speed = 0, turn = 0, tilt = 0, goal = null, near = null, far = null;
  const view = def.view?.alt ?? (Math.abs(near?.yaw ?? def.view?.yaw ?? 40) < 45 ? 90 : 10);
  function draw() {
    if (dead) return;
    const pose = clip.poseAt(t), k = Math.min(1, Math.abs(turn) / 50), u = k * k * (3 - 2 * k);
    clip.kit.update(fig.pose(pose), pose);
    stage.cam = { ...near, yaw: near.yaw + turn, pitch: Math.max(-4, Math.min(60, near.pitch + tilt)), dist: near.dist + (Math.max(far.dist, near.dist) - near.dist) * u };
    stage.render();
    const seg = clip.segs.find((g) => t >= g.t0 && t <= g.t1), text = seg?.label || '';
    if (phase.textContent !== text) phase.textContent = text;
    if (document.activeElement !== bar || on) bar.value = (t / clip.duration) * 1000;
  }
  function frame(now) {
    raf = 0;
    if (dead || !seen) return;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (on) t = (t + dt * SPEEDS[speed]) % clip.duration;
    if (goal !== null) { turn += (goal - turn) * Math.min(1, dt * 9); if (Math.abs(goal - turn) < 0.4) { turn = goal; goal = null; } }
    draw();
    if (on || goal !== null) kick();
  }
  const kick = () => { if (!raf && !dead) { if (!on && goal === null) last = performance.now(); raf = requestAnimationFrame(frame); } };
  const setPlay = (v) => { on = v; last = performance.now(); play.innerHTML = ic(on ? 'pause' : 'play'); play.setAttribute('aria-label', on ? 'Anhalten' : 'Abspielen'); kick(); };
  function size() {
    const w = root.clientWidth, h = root.clientHeight;
    if (!w || !h) return;
    stage.size(w, h); near = clip.camera(w / h); far = clip.camera(w / h, { spin: true }); draw();
  }

  // turn with one finger sideways, up and down still scrolls the page
  let drag = null;
  canvas.addEventListener('pointerdown', (ev) => { if (ev.isPrimary) drag = { x: ev.clientX, y: ev.clientY, turn, tilt, mouse: ev.pointerType === 'mouse' }; });
  canvas.addEventListener('pointermove', (ev) => {
    if (!drag || !ev.isPrimary) return;
    const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
    if (!drag.on) { if (Math.abs(dx) < 5) return; drag.on = true; goal = null; try { canvas.setPointerCapture(ev.pointerId); } catch { /* gone */ } }
    turn = drag.turn - dx * 0.6; if (drag.mouse) tilt = drag.tilt + dy * 0.3;
    if (!on) draw();
  });
  const drop = (ev) => { if (drag && !drag.on && ev.type === 'pointerup') setPlay(!on); drag = null; };
  canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
  // iOS may drop the 3D context of a page in the background
  let again = null;
  canvas.addEventListener('webglcontextlost', (ev) => {
    if (dead) return;
    ev.preventDefault(); stop(); delete root.dataset.ready;
    root.innerHTML = '<button type="button" class="wait">Die Animation wurde vom System angehalten. Tippe hier, um sie neu zu laden.</button>';
    $('button', root).addEventListener('click', () => { again = mountPlayer(root, e, lv); }, { once: true });
  });
  bar.addEventListener('input', () => { if (on) setPlay(false); t = (bar.value / 1000) * clip.duration * 0.9999; draw(); });

  const steps = () => { const a = near.yaw, l = [0, view - a, 180 - a]; return l.filter((v, i) => l.findIndex((w) => Math.abs(w - v) < 25) === i); };
  const off = actions(root, {
    play: () => setPlay(!on),
    speed: (el) => { speed = (speed + 1) % SPEEDS.length; el.textContent = ['1×', '½×', '¼×'][speed]; },
    view: () => { const s = steps(), now = goal ?? turn; let i = s.findIndex((v) => Math.abs(v - now) < 4); goal = s[(i + 1) % s.length]; if (calm()) { turn = goal; goal = null; draw(); } else { last = performance.now(); kick(); } },
  });
  const io = new IntersectionObserver(([x]) => { seen = x.isIntersecting; if (seen) { last = performance.now(); kick(); } }); io.observe(root);
  const ro = new ResizeObserver(size); ro.observe(root);
  const night = matchMedia('(prefers-color-scheme: dark)'), look = new MutationObserver(retheme);
  function retheme() {
    const v = isDark() ? 'dark' : 'light';
    if (v === theme) return;
    theme = v; root.classList.toggle('dark', v === 'dark'); stage.setTheme(v); clip.kit.setTheme(v); fig.setTheme(v); draw();
  }
  night.addEventListener('change', retheme); look.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  size(); setPlay(on);
  root.dataset.ready = '';
  // for tests and screenshots
  root.seek = (part) => { setPlay(false); t = part * clip.duration * 0.9999; draw(); };
  function stop() { if (stage.gone) return; stage.gone = dead = true; cancelAnimationFrame(raf); off(); io.disconnect(); ro.disconnect(); look.disconnect(); night.removeEventListener('change', retheme); clip.dispose(); fig.dispose(); stage.dispose(); }
  return () => { stop(); again?.then((f) => f()); };
}
