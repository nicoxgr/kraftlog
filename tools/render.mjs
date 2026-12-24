// Renders contact sheets of movements for visual checks, and the preview images of the exercise list.
//   node tools/render.mjs ex <out.png> <exercise-id> [...]                key phases in 2 views per exercise
//   node tools/render.mjs sheet <out.png> <group> '["family",{...}]' [...]   same, for families that are not mapped yet
//   node tools/render.mjs over <out-prefix> <group>                            the whole group small, 18 exercises per picture: start, preview pose, the same from the other side
//   options: --yaw=120 fixed camera for all cells, --big two cells per row for a close look
//   node tools/render.mjs thumbs [id ...]                                        shots/thumbs/<id>.webp, input for tools/build.mjs sprites
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'node:fs';
import { serve, ROOT } from './serve.mjs';

const opts = process.argv.slice(2).filter((a) => a.startsWith('--'));
const [mode, ...rest] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const yawOpt = opts.find((o) => o.startsWith('--yaw='))?.slice(6), big = opts.includes('--big');
const s = await serve();
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage();
let failed = false;
p.on('console', (m) => { if (!/GPU stall|GL Driver/.test(m.text())) console.log(m.text()); });
p.on('pageerror', (e) => { failed = true; console.log('ERROR', e.message); });
await p.goto(s.url + 'tools/render.html');
const save = (file, url) => writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));

await p.evaluate(async () => {
  const [{ loadBody, Figure }, { Stage }, { Clip }, { loadMove }] = await Promise.all(['figure', 'stage', 'clip', 'moves/index'].map((m) => import(`/js/anim/${m}.js`)));
  window.loadMove = loadMove;
  const data = await loadBody();
  window.shooter = (w, h, opt = {}) => {
    const c = document.createElement('canvas'), st = new Stage(c, { theme: 'light', pixelRatio: 1, ...opt }); st.size(w, h);
    const f = new Figure(data); st.scene.add(f.group); let clip;
    return {
      canvas: c,
      load(def, levels = {}) { if (clip) { st.scene.remove(clip.kit.group); clip.dispose(); } clip = new Clip(def); st.scene.add(clip.kit.group); f.paint(levels); return clip; },
      shot(t, view) { const pose = clip.poseAt(t), rig = f.pose(pose); clip.kit.update(rig, pose); st.cam = { ...clip.camera(w / h), ...view }; st.render(); return c; },
    };
  };
});

if (mode === 'sheet' || mode === 'ex') {
  const [out, ...list] = rest;
  const url = await p.evaluate(async ({ list, mode, yawOpt, big }) => {
    const { EXERCISES, levels } = await import('/data/exercises.js');
    const cell = big ? 640 : 330, cols = big ? 3 : 6, S = window.shooter(cell, cell);
    const group = mode === 'sheet' ? list.shift() : null, items = [];
    for (const q of list) {
      const e = mode === 'ex' ? EXERCISES.find((x) => x.id === q) : null;
      if (mode === 'ex' && !e) throw new Error('no exercise ' + q);
      items.push({ name: q, def: await window.loadMove(group || e.group, e ? q : JSON.parse(q)), lv: e ? levels(e) : {} });
    }
    const cv = document.createElement('canvas'); cv.width = cell * cols; cv.height = (cell + 20) * items.length; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.font = '13px sans-serif';
    items.forEach((it, r) => {
      const clip = S.load(it.def, it.lv), y = r * (cell + 20);
      // two poses: start, midway, end. More poses: the arrival at every new pose
      const first = clip.segs[0], seen = new Set([clip.first]), keys = [0];
      if (Object.keys(it.def.poses).length < 3) keys.push((first.t0 + first.t1) / 2, first.t1);
      else for (const g of clip.segs) if (!seen.has(g.to) && keys.length < 5) { seen.add(g.to); keys.push(g.t1); }
      const main = yawOpt ? +yawOpt : clip.camera(1).yaw, alt = clip.def.view?.alt ?? (Math.abs(main) < 45 ? 90 : 10);
      const cells = keys.map((t) => [t, main]);
      for (let i = 0; cells.length < cols; i++) cells.push([keys.length > 3 ? keys[(i + 1) % keys.length] : keys[i % keys.length], alt]);
      cells.slice(0, cols).forEach(([t, yaw], i) => { S.shot(t, yaw === main ? { yaw } : { ...clip.camera(1, { spin: true }), yaw }); x.drawImage(S.canvas, i * cell, y + 20); });
      x.fillStyle = clip.miss > 0.006 || clip.low < -0.03 ? '#c00' : '#111';
      const info = `${it.name}   IK miss ${(clip.miss * 1000).toFixed(0)} mm, lowest joint ${(clip.low * 1000).toFixed(0)} mm`;
      x.fillText(info.slice(0, 300), 6, y + 14);
      console.log(info);
    });
    return cv.toDataURL('image/png');
  }, { list, mode, yawOpt, big });
  save(out, url);
} else if (mode === 'over') {
  const [out, group] = rest, C = 215, PER = 18;
  const n = await p.evaluate(async (group) => {
    const m = await import('/data/exercises.js'); window.LV = m.levels; window.S = window.shooter(430, 430);
    window.LIST = []; for (const e of m.EXERCISES.filter((x) => x.group === group)) window.LIST.push([e, await window.loadMove(group, e.id).catch(() => null)]);
    return window.LIST.length;
  }, group);
  for (let i = 0; i * PER < n; i++) save(`${out}-${i + 1}.png`, await p.evaluate(({ from, C, PER }) => {
    const part = window.LIST.slice(from, from + PER), cv = document.createElement('canvas'); cv.width = 9 * C + 20; cv.height = Math.ceil(part.length / 3) * (C + 18);
    const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.font = '13px sans-serif'; x.fillStyle = '#111'; x.imageSmoothingQuality = 'high';
    part.forEach(([e, def], i) => {
      const X = (i % 3) * (3 * C + 10), Y = Math.floor(i / 3) * (C + 18); x.fillText(e.id, X + 4, Y + 13); if (!def) return;
      const clip = window.S.load(def, window.LV(e)), end = def.thumb ?? clip.segs[0].t1, main = clip.camera(1).yaw, alt = { ...clip.camera(1, { spin: true }), yaw: def.view?.alt ?? (Math.abs(main) < 45 ? 90 : 10) };
      [[0], [end], [end, alt]].forEach(([t, v], k) => { window.S.shot(t, v); x.drawImage(window.S.canvas, X + k * C, Y + 18, C, C); });
    });
    return cv.toDataURL('image/png');
  }, { from: i * PER, C, PER }));
} else if (mode === 'thumbs') {
  mkdirSync(ROOT + 'shots/thumbs', { recursive: true });
  const ids = await p.evaluate(async (want) => { const m = await import('/data/exercises.js'); window.EX = m; return m.EXERCISES.map((e) => e.id).filter((i) => !want.length || want.includes(i)); }, rest);
  await p.evaluate(() => { window.S = window.shooter(336, 336); });
  for (const id of ids) {
    const url = await p.evaluate(async (id) => {
      const e = window.EX.EXERCISES.find((x) => x.id === id), clip = window.S.load(await window.loadMove(e.group, id), window.EX.levels(e));
      window.S.shot(clip.def.thumb ?? clip.segs[0].t1 * 0.94);
      const c = document.createElement('canvas'); c.width = c.height = 168; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(window.S.canvas, 0, 0, 168, 168);
      return c.toDataURL('image/webp', 0.8);
    }, id);
    save(`${ROOT}shots/thumbs/${id}.webp`, url);
  }
  console.log(ids.length + ' previews');
}
await b.close(); s.close();
process.exit(failed ? 1 : 0);
