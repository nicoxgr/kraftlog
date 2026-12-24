// Renders icons/*.png from icons/icon.svg. Usage: node tools/icons.mjs
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { ROOT } from './serve.mjs';

const svg = readFileSync(`${ROOT}icons/icon.svg`, 'utf8'), square = svg.replace(' rx="114" fill="url(#b)"', ' fill="url(#b)"'), small = square.replace('<g transform="', '<g transform="translate(256 256) scale(.82) translate(-256 -256) ');
const b = await chromium.launch(), p = await b.newPage();
for (const [name, size, src] of [['icon-192', 192, svg], ['icon-512', 512, svg], ['icon-mask', 512, small], ['apple-touch-icon', 180, square]]) {
  await p.setViewportSize({ width: size, height: size });
  await p.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${src}`);
  await p.screenshot({ path: `${ROOT}icons/${name}.png`, omitBackground: true });
}
await b.close();
