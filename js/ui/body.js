// <body-map levels='{"chest":1,"triceps":0.45}'>: the figure from the front and the back with coloured muscles.

import { VIEW, PARTS } from '../../data/muscle-map.js';
import { MUSCLES } from '../../data/exercises.js';

let sheet = null;
const load = () => (sheet ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { sheet = null; no(new Error('muscles')); }; i.src = 'img/muscles.webp'; }));
export const isDark = () => document.documentElement.dataset.theme === 'dark' || (document.documentElement.dataset.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);

class BodyMap extends HTMLElement {
  static observedAttributes = ['levels'];
  connectedCallback() { if (!this.firstChild) { this.canvas = document.createElement('canvas'); this.append(this.canvas); } this.setAttribute('role', 'img'); this.draw(); }
  attributeChangedCallback() { if (this.canvas) this.draw(); }
  async draw() {
    const lv = JSON.parse(this.getAttribute('levels') || '{}'), views = (this.getAttribute('views') || 'f b').split(' ');
    const hit = Object.entries(lv).filter(([, x]) => x > 0.6).map(([m]) => MUSCLES[m] || m);
    this.setAttribute('aria-label', hit.length ? `Körperkarte, markiert: ${hit.join(', ')}` : 'Körperkarte');
    let img;
    try { img = await load(); } catch { return; }
    const [W, H] = VIEW, c = this.canvas, gap = 24, x = c.getContext('2d');
    c.width = views.length * W + (views.length - 1) * gap; c.height = H;
    views.forEach((v, i) => {
      const put = (id, a) => { const p = PARTS[id]; if (!p) return; x.globalAlpha = a; x.drawImage(img, p[0], p[1], p[2], p[3], i * (W + gap) + p[4], p[5], p[2], p[3]); };
      put(`${isDark() ? 'dark' : 'light'}-${v}`, 1);
      for (const [m, l] of Object.entries(lv)) if (l > 0.02) put(`${m}-${v}`, Math.min(1, l));
    });
  }
}
customElements.define('body-map', BodyMap);
export const redrawMaps = () => document.querySelectorAll('body-map').forEach((b) => b.draw());
export const bodyMap = (levels, cls = '', views = 'f b') => `<body-map class="${cls}" views="${views}" levels='${JSON.stringify(levels)}'></body-map>`;
