// The running workout: start and end, rest timer, sound, screen lock. All times are timestamps,
// so the timer is right again after iOS has frozen the app.

import { S, setActive, saveActive, saveWorkout, emit, on } from './store.js';
import { finished, byTime } from './session.js';
import { haptic } from './ui/dom.js';

export const elapsed = (w = S.active) => (w ? Date.now() - w.start : 0);

export function start(w) { setActive(w); awake(); unlockAudio(); }
/** Saves the finished workout and returns it. When it was forgotten, it ends shortly after the last set. tidied: see byTime */
export function finish(tidied) {
  const last = Math.max(0, ...S.active.items.flatMap((it) => it.sets.map((s) => s.done || 0))), now = Date.now();
  const w = byTime(finished(S.active, last && now - last > 45 * 60000 ? last + 60000 : now), tidied);
  saveWorkout(w);
  setActive(null); release();
  return w;
}
export function discard() { setActive(null); release(); }

// ---------- Rest ----------
/** kind: 'set' between sets, 'mini' inside rest-pause sets, 'count' for a running stopwatch */
export function startRest(sec, at, kind = 'set') {
  if (!S.active || !(sec > 0)) return;
  const now = Date.now();
  S.active.rest = { ...at, kind, start: now, until: now + sec * 1000 };
  saveActive(); emit('rest'); schedule();
}
export function shiftRest(sec) {
  const r = S.active?.rest;
  if (!r) return;
  r.until = Math.max(Date.now(), r.until + sec * 1000);
  saveActive(); emit('rest');
}
export function stopRest() { if (!S.active?.rest) return; delete S.active.rest; saveActive(); emit('rest'); }
/** { left, total, part } or null */
export function restNow() {
  const r = S.active?.rest;
  if (!r) return null;
  const total = r.until - r.start, left = r.until - Date.now();
  return { ...r, left: Math.max(0, left / 1000), total: total / 1000, part: Math.max(0, Math.min(1, left / total)) };
}

let ticker = null, lastBeep = 0;
function schedule() {
  if (ticker || !S.active) return;
  ticker = setInterval(tick, 250);
}
function tick() {
  if (!S.active) { clearInterval(ticker); ticker = null; return; }
  const r = S.active.rest;
  if (r) {
    const left = r.until - Date.now();
    if (left <= 0) {
      // finished while the app was in the background: no late beep, the page tells how long ago it was
      if (left > -2500) { beep(r.kind === 'mini' ? [880] : [880, 880, 1320]); buzz(); }
      delete S.active.rest; saveActive(); emit('rest', { over: true, kind: r.kind, late: -left / 1000 });
    } else if (left <= 3100 && r.kind !== 'mini') {
      const s = Math.ceil(left / 1000);
      if (s !== lastBeep && s > 0) { lastBeep = s; beep([520], 0.06); }
    } else lastBeep = 0;
  }
  emit('tick');
}
on('active', schedule);
export const resume = () => { if (S.active) { schedule(); awake(); } };

// ---------- Sound ----------
// Web Audio mixes with music from other apps. After a stay in the background iOS often leaves the context
// silent, even when it claims to run. Then the next tap builds a new one, and until then an <audio> element steps in.
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
let ctx = null, born = 0, stale = false, player = null;
/** Must run inside a tap, before that iOS keeps every sound silent. */
export function unlockAudio() {
  if (!S.settings.sound) return;
  try {
    if (navigator.audioSession) {
      navigator.audioSession.type = 'ambient'; // keeps music playing
      if (!player) { player = new Audio(clip([880], 0.1)); player.load(); }
    }
    if (ctx && (stale || (ctx.state !== 'running' && Date.now() - born > 2000))) { ctx.close().catch(() => {}); ctx = null; }
    if (!ctx) { ctx = new (globalThis.AudioContext || globalThis.webkitAudioContext)(); born = Date.now(); stale = false; }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  } catch { ctx = null; }
}
async function alive(c) {
  if (!c) return false;
  if (c.state !== 'running') await Promise.race([c.resume().catch(() => {}), wait(300)]);
  if (c.state !== 'running') return false;
  if (!stale) return true;
  const t = c.currentTime;
  await wait(80);
  return c.currentTime > t;
}
export async function beep(notes = [880], len = 0.16) {
  if (!S.settings.sound) return;
  const c = ctx;
  if (!(await alive(c))) {
    if (player) { player.src = clip(notes, len); player.play().catch(() => {}); }
    return;
  }
  notes.forEach((f, i) => {
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * (len + 0.06);
    o.frequency.value = f; o.type = 'triangle';
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + len + 0.02);
  });
}
const clips = new Map();
/** The same notes as a WAV file, 8 bit mono. */
function clip(notes, len) {
  const key = `${notes}/${len}`, RATE = 22050, one = Math.round((len + 0.06) * RATE), n = one * notes.length;
  if (clips.has(key)) return clips.get(key);
  const v = new DataView(new ArrayBuffer(44 + n)), text = (at, t) => [...t].forEach((ch, i) => v.setUint8(at + i, ch.charCodeAt(0)));
  text(0, 'RIFF'); v.setUint32(4, 36 + n, true); text(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, RATE, true); v.setUint32(28, RATE, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); text(36, 'data'); v.setUint32(40, n, true);
  for (let i = 0; i < n; i++) {
    const t = (i % one) / RATE, loud = t < len ? Math.min(1, t / 0.012) * Math.exp((-7 * t) / len) : 0;
    v.setUint8(44 + i, 128 + Math.round(63 * loud * (2 / Math.PI) * Math.asin(Math.sin(2 * Math.PI * notes[Math.floor(i / one)] * t))));
  }
  clips.set(key, URL.createObjectURL(new Blob([v], { type: 'audio/wav' })));
  return clips.get(key);
}
function buzz() { if (navigator.vibrate) navigator.vibrate([180, 90, 180]); else for (const ms of [0, 120, 240]) setTimeout(haptic, ms); }

// ---------- Screen ----------
let lock = null;
export async function awake() {
  if (!S.settings.awake || !S.active || lock || document.visibilityState !== 'visible') return;
  try { lock = await navigator.wakeLock?.request('screen'); lock?.addEventListener('release', () => { lock = null; }); } catch { lock = null; }
}
export function release() { lock?.release().catch(() => {}); lock = null; }
/** Back from the background or left for it. */
function turned() {
  if (document.visibilityState !== 'visible') { stale = true; return; }
  awake(); if (S.active) tick();
}
if (globalThis.document) document.addEventListener('visibilitychange', turned);
