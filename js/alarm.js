// Alarm for the locked phone. The app tells a small service at home how long the rest still takes, and that
// sends the message (server/alarm.mjs). Its address comes with the tips, see alarmUrl() in sync.js.
// Switched on per device, so it is in localStorage and not part of any backup.

import { S, on } from './store.js';
import { alarmUrl } from './sync.js';
import { toast } from './ui/sheet.js';

const KEY = 'kraftlog-alarm'; // { id, on }
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });

/** The service is known on this device. */
export const alarmKnown = () => !!alarmUrl();
export const alarmOn = () => alarmKnown() && !!read()?.on;
/** Asks the service whether it is there. Resolves with its topic, throws when it cannot be reached. */
export async function reach() {
  const r = await fetch(`${alarmUrl()}/alarm`, { cache: 'no-store', signal: AbortSignal.timeout?.(10000) }), x = r.ok && await r.json();
  if (x?.app !== 'kraftlog-alarm') throw new Error('unknown service');
  return x.topic;
}
export function switchAlarm(state) {
  if (!state && armed) tell(0);
  localStorage.setItem(KEY, JSON.stringify({ id: read()?.id || crypto.randomUUID(), on: state }));
  if (state) follow();
}

/** Resolves true when the service has taken it, false when Tailscale is off or there is no network. */
async function send(body) {
  // a plain body needs no preflight, so the request is out before iOS freezes the app
  try { return (await fetch(`${alarmUrl()}/alarm`, { method: 'POST', keepalive: true, signal: AbortSignal.timeout?.(5000), body: JSON.stringify(body) })).ok; } catch { return false; }
}
/** Trial in some seconds, apart from the rest that may be running. */
export const trial = (sec) => send({ id: `${read().id}-t`, n: Date.now(), left: sec * 1000 });

// number of the newest request, end the service may know of (0: none), whether it has confirmed that, workout with a warning
let last = 0, armed = 0, sure = false, warned = 0;
/** Tells the service when to ring, 0 calls it off. Resolves true when it has arrived, null when a newer request took over. */
async function tell(until) {
  const st = read(), n = last = Math.max(Date.now(), last + 1);
  if (!alarmOn()) return false;
  sure = false; armed = until || armed;
  for (const pause of [0, 1000, 3000, 6000]) {
    if (pause) await wait(pause);
    if (n !== last) return null;
    if (until && until <= Date.now()) return false;
    const ok = await send({ id: st.id, n, left: until ? until - Date.now() : null });
    if (n !== last) return null;
    if (ok) { sure = true; armed = until; return true; }
  }
  return false;
}
/** Brings the service in line with the timer of the app. */
async function follow() {
  const r = S.active?.rest, until = r?.kind === 'set' ? r.until : 0, w = S.active?.start;
  if (!alarmOn() || (until === armed && (sure || !until))) return;
  if ((await tell(until)) !== false || !until || warned === w || document.visibilityState !== 'visible') return;
  warned = w; toast('Der Alarm erreicht deinen Server nicht. Ist Tailscale an?', null, 6000);
}
export function startAlarm() {
  on('rest', ({ detail: d }) => {
    // over while nobody looks: that is what the alarm is for
    if (d?.over && document.visibilityState !== 'visible') { armed = 0; return; }
    follow();
  });
  on('active', () => { if (!S.active) follow(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') follow(); });
  if (S.active?.rest) follow();
}
