// Charts as plain SVG. <line-chart> shows the value of the point closest to the finger.

import { esc, date, num, DAY } from '../format.js';

const nice = (span, n) => { const raw = span / n, p = 10 ** Math.floor(Math.log10(raw)), m = raw / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; };

/** points: [[timestamp, value]] in chronological order */
class LineChart extends HTMLElement {
  connectedCallback() {
    if (this.pts) return;
    this.pts = JSON.parse(this.getAttribute('points') || '[]');
    this.unit = this.getAttribute('unit') || ''; this.digits = +(this.getAttribute('digits') || 1);
    this.fmt = (v) => (this.unit === 'time' ? `${Math.floor(v / 60)}:${String(Math.round(v % 60)).padStart(2, '0')}` : num(v, this.digits));
    this.paint();
    this.ro = new ResizeObserver(() => { if (Math.abs(this.clientWidth - this.w) > 1) this.paint(); }); this.ro.observe(this);
    const at = (e) => { const x = e.clientX - this.getBoundingClientRect().left; let b = 0; this.xs.forEach((q, i) => { if (Math.abs(q - x) < Math.abs(this.xs[b] - x)) b = i; }); this.pick(b); };
    this.addEventListener('pointerdown', at);
    this.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'mouse') at(e); });
  }
  disconnectedCallback() { this.ro?.disconnect(); }
  paint() {
    const P = this.pts, W = this.w = this.clientWidth || 320, H = +(this.getAttribute('height') || 190), l = 40, r = 14, t = 30, b = 24;
    if (!P.length) return;
    let lo = Math.min(...P.map((p) => p[1])), hi = Math.max(...P.map((p) => p[1]));
    if (hi - lo < (Math.abs(hi) || 1) * 0.04) { const m = (Math.abs(hi) || 1) * 0.04; lo -= m; hi += m; }
    const st = nice(hi - lo, 3); lo = Math.max(this.hasAttribute('zero') ? 0 : -Infinity, Math.floor(lo / st) * st); hi = Math.ceil(hi / st) * st;
    if (P.every((p) => p[1] >= 0)) lo = Math.max(0, lo);
    const t0 = P[0][0], t1 = P.at(-1)[0], X = (v) => (t1 > t0 ? l + ((v - t0) / (t1 - t0)) * (W - l - r) : (l + W - r) / 2), Y = (v) => t + (1 - (v - lo) / (hi - lo)) * (H - t - b);
    this.xs = P.map((p) => X(p[0])); this.ys = P.map((p) => Y(p[1]));
    const grid = []; for (let v = lo; v <= hi + st / 1000; v += st) grid.push(`<path class="g" d="M${l} ${Y(v).toFixed(1)}H${W - r}"/><text x="${l - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${this.fmt(v)}</text>`);
    const days = (t1 - t0) / DAY, f = days > 400 ? 'mon' : days > 45 ? 'mon' : 'short', lab = [];
    const n = Math.max(2, Math.min(5, Math.floor(W / 80)));
    if (t1 > t0) for (let i = 0; i < n; i++) { const q = t0 + ((t1 - t0) * i) / (n - 1), x = X(q); let s = date(q, f); if (days > 400) s += ` ${String(new Date(q).getFullYear()).slice(2)}`; if (!lab.length || lab.at(-1).s !== s) lab.push({ x, s, a: i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle' }); }
    else lab.push({ x: X(t0), s: date(t0, 'short'), a: 'middle' });
    const line = P.map((p, i) => `${i ? 'L' : 'M'}${this.xs[i].toFixed(1)} ${this.ys[i].toFixed(1)}`).join('');
    const dots = P.length <= 40 ? P.map((p, i) => `<circle class="dot" cx="${this.xs[i].toFixed(1)}" cy="${this.ys[i].toFixed(1)}" r="3"/>`).join('') : '';
    this.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(this.getAttribute('label') || 'Verlauf')}: von ${this.fmt(P[0][1])} auf ${this.fmt(P.at(-1)[1])}">${grid.join('')}${lab.map((q) => `<text x="${q.x.toFixed(1)}" y="${H - 6}" text-anchor="${q.a}">${q.s}</text>`).join('')}<path class="area" d="${line}L${this.xs.at(-1).toFixed(1)} ${H - b}L${this.xs[0].toFixed(1)} ${H - b}Z"/><path class="line" d="${line}"/>${dots}<g class="mark"><path/><circle r="5.5"/></g><text class="tip" y="16"></text></svg>`;
    this.pick(P.length - 1);
  }
  pick(i) {
    const p = this.pts[i], x = this.xs[i], y = this.ys[i], m = this.querySelector('.mark'), tip = this.querySelector('.tip');
    m.querySelector('path').setAttribute('d', `M${x} ${y}V${+(this.getAttribute('height') || 190) - 24}`); m.querySelector('circle').setAttribute('cx', x); m.querySelector('circle').setAttribute('cy', y);
    tip.textContent = `${this.fmt(p[1])}${this.unit && this.unit !== 'time' ? ` ${this.unit}` : ''} · ${date(p[0], 'dayY')}`;
    const half = tip.getComputedTextLength() / 2; tip.setAttribute('text-anchor', 'middle'); tip.setAttribute('x', Math.max(half + 2, Math.min(this.w - half - 2, x)));
  }
}
customElements.define('line-chart', LineChart);
export const lineChart = (points, { unit = '', digits = 1, label = '', height = 190 } = {}) => `<line-chart points='${JSON.stringify(points.map(([t, v]) => [t, Math.round(v * 100) / 100]))}' unit="${unit}" digits="${digits}" label="${esc(label)}" height="${height}" style="height:${height}px"></line-chart>`;

/** Tiny trend line without axes. */
export function spark(values, w = 72, h = 26) {
  if (values.length < 2) return `<svg class="spark" width="${w}" height="${h}" aria-hidden="true"></svg>`;
  const lo = Math.min(...values), hi = Math.max(...values), X = (i) => 3 + (i / (values.length - 1)) * (w - 6), Y = (v) => (hi > lo ? 4 + (1 - (v - lo) / (hi - lo)) * (h - 8) : h / 2);
  return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${values.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('')}"/><circle cx="${X(values.length - 1).toFixed(1)}" cy="${Y(values.at(-1)).toFixed(1)}" r="2.6"/></svg>`;
}

/** Vertical bars. rows: [{ label, value, on, title }], goal draws a dashed line. */
export function bars(rows, { goal = 0, unit = '', height = 120 } = {}) {
  const max = Math.max(goal, 1, ...rows.map((r) => r.value));
  return `<div class="bars" style="height:${height}px" role="img" aria-label="${esc(rows.map((r) => `${r.title || r.label}: ${num(r.value, 1)}${unit}`).join(', '))}">${goal ? `<i class="goal" style="bottom:calc(20px + (100% - 38px) * ${goal / max})"></i>` : ''}${rows.map((r) => `<div class="bar${r.on ? ' on' : ''}"><span>${r.value ? num(r.value, 1) : ''}</span><i style="height:calc((100% - 38px) * ${r.value / max})"></i><em>${esc(r.label)}</em></div>`).join('')}</div>`;
}
