// Numbers, times and dates in German notation.

const NF = [0, 1, 2].map((d) => new Intl.NumberFormat('de-DE', { maximumFractionDigits: d }));

/** 62.5 -> "62,5" */
export const num = (x, digits = 2) => (x === null || x === undefined || Number.isNaN(x) ? '' : NF[digits].format(x));
/** "62,5" -> 62.5, empty -> null */
export function parseNum(s) {
  const x = parseFloat(String(s ?? '').trim().replace(',', '.'));
  return Number.isFinite(x) ? x : null;
}
/** Seconds as clock: 90 -> "1:30", 3700 -> "1:01:40" */
export function clock(sec) {
  const s = Math.max(0, Math.round(sec)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`;
}
/** Digits typed from the right: "130" -> 90 seconds */
export function digitsToSec(d) {
  const p = String(d).replace(/\D/g, '').slice(-6).padStart(6, '0');
  return Number(p.slice(0, 2)) * 3600 + Number(p.slice(2, 4)) * 60 + Number(p.slice(4));
}
export function secToDigits(sec) {
  return clock(sec).replace(/:/g, '').replace(/^0+/, '');
}
/** Milliseconds as "1 h 20 min" */
export function dur(ms) {
  const m = Math.max(0, Math.round(ms / 60000)), h = Math.floor(m / 60);
  return h ? `${h} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`;
}
/** Weight totals: 12450 -> "12,5 t", 980 -> "980 kg" */
export const mass = (kg) => (kg >= 10000 ? `${num(kg / 1000, 1)} t` : `${num(Math.round(kg), 0)} kg`);
export const dist = (m) => (m >= 1000 ? `${num(m / 1000, 2)} km` : `${num(m, 0)} m`);

export const DAY = 86400000;
export const dayStart = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
/** Monday 00:00 of the week of t. Goes through the calendar, so daylight saving shifts do no harm. */
export const weekStart = (t) => { const d = new Date(dayStart(t)); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
export const addDays = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
const DF = (o) => new Intl.DateTimeFormat('de-DE', o);
const F = { day: DF({ weekday: 'short', day: 'numeric', month: 'short' }), dayY: DF({ day: 'numeric', month: 'short', year: 'numeric' }), long: DF({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), time: DF({ hour: '2-digit', minute: '2-digit' }), month: DF({ month: 'long', year: 'numeric' }), short: DF({ day: 'numeric', month: 'numeric' }), mon: DF({ month: 'short' }) };
export const date = (t, f = 'day') => F[f].format(t);
/** "heute", "gestern", "vor 3 Tagen", older ones as a date */
export function ago(t, now = Date.now()) {
  const d = Math.round((dayStart(now) - dayStart(t)) / DAY);
  if (d === 0) return 'heute';
  if (d === 1) return 'gestern';
  if (d > 1 && d < 14) return `vor ${d} Tagen`;
  return new Date(t).getFullYear() === new Date(now).getFullYear() ? date(t) : date(t, 'dayY');
}
export const plural = (n, one, many) => `${num(n, 1)} ${n === 1 ? one : many}`;
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/** Lower case without accents, for searching. */
export const fold = (s) => String(s ?? '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[̀-ͯ]/g, '');
export const uid = (p = '') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
