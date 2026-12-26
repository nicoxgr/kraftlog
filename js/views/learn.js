// Knowledge tab: articles with sources, split finder, plans.

import { S, exercise, saveFolder, saveTemplate, setSetting } from '../store.js';
import { ARTICLES } from '../../data/wissen/index.js';
import { PLANS, planDays } from '../../data/plans.js';
import { defaultsOf } from '../editor.js';
import { esc, uid, plural, num } from '../format.js';
import { go } from '../nav.js';
import { $, $$, segments, setSegment } from '../ui/dom.js';
import { ic } from '../ui/icons.js';
import { thumb } from '../ui/thumb.js';
import { bodyMap } from '../ui/body.js';
import { toast } from '../ui/sheet.js';
import { head, link, setsOf, muscleBars, zoneLegend, heat, planLine, planTime } from '../ui/parts.js';

// id, heading, short label for the filter
const GROUPS = [['training', 'Training planen', 'Planung'], ['intensitaet', 'Intensität', 'Intensität'], ['muskeln', 'Muskelgruppen', 'Muskeln'], ['ernaehrung', 'Ernährung', 'Ernährung'], ['regeneration', 'Erholung und Ausdauer', 'Erholung'], ['gesundheit', 'Gesundheit und Belastbarkeit', 'Gesundheit'], ['alltag', 'Alltag und Dranbleiben', 'Alltag']];
const PROOF = { stark: ['green', 'Gut belegt'], mittel: ['amber', 'Mittlere Belege'], gemischt: ['violet', 'Gemischte Belege'], schwach: ['red', 'Schwache Belege'] };
const proof = (a) => { const [c, l] = PROOF[a.evidence] || PROOF.mittel; return `<span class="badge ${c}">${l}</span>`; };
const MORE = { frequenz: ['/plaene', 'plan', 'Passenden Plan finden'], prioritaeten: ['/plaene', 'plan', 'Passenden Plan finden'], volumen: ['/fortschritt', 'chart', 'Deine Sätze pro Muskel ansehen'], uebungsauswahl: ['/uebungen', 'list', 'Übungen ansehen'], protein: ['/koerper', 'scale', 'Körpergewicht eintragen'], 'aufbau-diaet': ['/koerper', 'scale', 'Körpergewicht verfolgen'], 'fortschritt-messen': ['/fortschritt', 'chart', 'Deinen Fortschritt ansehen'], 'wenig-zeit': ['/plaene', 'plan', 'Plan mit wenigen Tagen finden'] };
const moreOf = (a) => MORE[a.id] || (a.group === 'muskeln' ? ['/uebungen', 'list', 'Übungen ansehen'] : null);

const words = (a) => JSON.stringify([a.summary, a.takeaways, a.sections, a.practice, a.optimize]).split(/\s+/).length;
const minutes = (a) => Math.max(2, Math.round(words(a) / 200));

let topic = ''; // selected filter, kept while reading an article
const feature = (a) => `<a class="card feature" href="#/wissen/${a.id}"><small>Hier anfangen</small><b>${esc(a.title)}</b><p>${esc(a.summary)}</p></a>`;
const rows = (l) => `<div class="card pad0 art-list">${l.map((a) => `<a class="art-row" href="#/wissen/${a.id}"><b>${esc(a.title)}</b><p>${esc(plain(a.takeaways[0]))}</p>${proof(a)}</a>`).join('')}</div>`;
/** About six tips per topic, spread evenly over its articles. */
const tipRows = (l) => { const n = Math.max(1, Math.round(6 / l.length)); return `<div class="card pad0 art-list">${l.flatMap((a) => a.practice.slice(0, n).map((t) => `<a class="art-row tip-row" href="#/wissen/${a.id}"><p>${esc(plain(t))}</p><small>${esc(a.title)}</small></a>`)).join('')}</div>`; };
const topicChips = () => [['', '', 'Alle'], ...GROUPS].map(([id, , label]) => `<button type="button" class="chip${topic === id ? ' on' : ''}" aria-pressed="${topic === id}" data-a="topic" data-v="${id}">${label}</button>`).join('');
function topicList() {
  const [first, ...rest] = ARTICLES, of = (id, l) => l.filter((a) => a.group === id);
  if (!topic) return feature(first) + GROUPS.map(([id, label]) => head(label) + rows(of(id, rest))).join('');
  const l = of(topic, ARTICLES);
  return `${head('Tipps auf einen Blick')}${tipRows(l)}${head(GROUPS.find((g) => g[0] === topic)[1])}${rows(l)}`;
}

export function learnView() {
  return {
    title: 'Wissen',
    html: `<section class="card"><h3>Welcher Split passt zu dir?</h3><p class="muted" style="margin-bottom:12px">An wie vielen Tagen pro Woche trainierst du?</p><div class="grid-5">${[2, 3, 4, 5, 6].map((n) => `<button type="button" class="pick" data-a="days" data-v="${n}" aria-label="${n} Tage"><b class="big-n">${n}</b></button>`).join('')}</div></section>
      <div class="chips" role="group" aria-label="Thema">${topicChips()}</div>
      <div class="stack" data-topic>${topicList()}</div>
      <p class="hint">Alle Artikel stützen sich auf Studien, vor allem auf Meta-Analysen. Sie ersetzen keine ärztliche Beratung.</p>`,
    on: {
      days: (el) => { find.days = +el.dataset.v; go('/plaene'); },
      topic: (el) => {
        topic = el.dataset.v; $('[data-topic]').innerHTML = topicList();
        for (const c of $$('.chip', el.parentElement)) { const on = c === el; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); }
        el.scrollIntoView({ block: 'nearest', inline: 'center' });
      },
    },
  };
}

/** Teaser without sources and effect sizes. */
const plain = (t) => t.replace(/\s?\[[\d, ]+\]|\s\((Effektstärke )?0,\d+\)|\*\*/g, '');
/** Text with **bold** and source numbers [1], which stay on one line with the word before and the full stop. */
const rich = (t, n) => esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/([\p{L}\d]{0,20})((?:\s?\[\d+(?:\s*,\s*\d+)*\])+)([.,:;]?)/gu, (m, w, l, p) => `<span class="cite">${w}${l.match(/\d+/g).filter((x) => x <= n).map((x) => `<sup><button type="button" data-a="src" data-n="${x}" aria-label="Quelle ${x}">${x}</button></sup>`).join('')}${p}</span>`);

export function articleView({ id }) {
  const i = ARTICLES.findIndex((a) => a.id === id), a = ARTICLES[i], n = a?.sources.length, next = ARTICLES[i + 1], T = (t) => rich(t, n);
  if (!a) return null;
  const dots = (l) => `<ul class="dots">${l.map((x) => `<li>${T(x)}</li>`).join('')}</ul>`;
  const block = (b) => (b.p ? `<p>${T(b.p)}</p>` : b.ul ? dots(b.ul) : b.tip || b.warn ? `<div class="tip${b.warn ? ' warn' : ''}">${ic(b.warn ? 'flame' : 'info')}<p>${T(b.tip || b.warn)}</p></div>` : b.table ? `<div class="tbl"><table><thead><tr>${b.table.head.map((h) => `<th>${T(h)}</th>`).join('')}</tr></thead><tbody>${b.table.rows.map((r) => `<tr>${r.map((c) => `<td>${T(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '');
  const card = (t, l) => (l?.length ? `<section class="card"><h3 class="flat">${t}</h3>${dots(l)}</section>` : '');
  return {
    title: 'Wissen', back: '/wissen', cls: 'reading',
    html: `<article class="article"><h2>${esc(a.title)}</h2><p class="lead">${T(a.summary)}</p><div class="badges">${proof(a)}<span class="badge">${minutes(a)} min</span><span class="badge">${plural(n, 'Quelle', 'Quellen')}</span></div>
      ${card('Das Wichtigste', a.takeaways)}
      ${a.sections.map((s) => `<h3>${esc(s.h)}</h3>${s.body.map(block).join('')}`).join('')}
      ${card('So setzt du es um', a.practice)}${card('Feinschliff für Fortgeschrittene', a.optimize)}
      <p class="hint">Wie sicher ist das? ${T(a.evidenceNote)}</p>
      <details class="fold card" data-sources><summary><span class="grow">Quellen</span><small>${n}</small></summary>${a.sources.map((s) => `<div class="src" data-src="${s.n}"><b>${s.n}</b><div><strong>${esc(s.title)}</strong><p>${esc(s.authors)} (${s.year}). ${esc(s.journal)}. ${esc(s.type)}.</p><p>${esc(s.finding)}</p>${s.doi ? `<a href="https://doi.org/${esc(s.doi)}" target="_blank" rel="noopener">doi.org/${esc(s.doi)}</a>` : s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.url.replace(/^https:\/\/|\/$/g, ''))}</a>` : ''}</div></div>`).join('')}</details></article>
      <div class="list">${moreOf(a) ? link(...moreOf(a)) : ''}${next ? link(`/wissen/${next.id}`, 'book', next.title, 'Als Nächstes lesen') : ''}</div>`,
    on: {
      src: (el, e) => { const d = $('[data-sources]'); d.open = true; const s = $(`[data-src="${el.dataset.n}"]`, d); s.scrollIntoView({ block: 'center' }); for (const x of $$('.src.hit', d)) x.classList.remove('hit'); s.classList.add('hit'); },
    },
  };
}

// ---------- Plans ----------
const find = { days: 4, level: 2 };
const LEVELS = [[1, 'Neu'], [2, 'Ab 1 Jahr'], [3, 'Profi']];
const time = (d) => planTime(d.items, (it) => it.rest ?? defaultsOf(it.ex)[2]);
function matches() {
  const l = PLANS.filter((p) => p.days === find.days), rank = (p) => { const i = p.level.indexOf(find.level); return i < 0 ? 9 + Math.min(...p.level.map((x) => Math.abs(x - find.level))) : i; };
  return l.sort((a, b) => rank(a) - rank(b)).map((p, i) => ({ p, top: !i && rank(p) < 9 }));
}
const cards = () => {
  const l = matches(), none = !l.some((x) => x.top), alt = find.level === 1 && find.days > 4;
  return `${none || alt ? `<div class="tip">${ic('info')}<p>Am Anfang bringen dich 2 bis 4 Tage genauso weit, weil du noch auf wenige Sätze stark reagierst. Mehr Tage lohnen sich, sobald du dein Volumen nicht mehr unterbekommst.</p></div>` : ''}${l.map(({ p, top }) => `<a class="card plan-card" href="#/plan/${p.id}"><div class="badges">${top ? '<span class="badge green">Passt am besten</span>' : ''}${p.badge ? `<span class="badge">${p.badge}</span>` : ''}</div><b>${esc(p.name)}</b><p>${esc(p.text)}</p></a>`).join('')}`;
};

export function plansView() {
  const draw = () => { $('[data-out]').innerHTML = cards(); };
  return {
    title: 'Trainingspläne', back: '/wissen',
    html: `<section class="card form"><div class="field"><span>Trainingstage pro Woche</span>${segments('days', [2, 3, 4, 5, 6].map((n) => [n, n]), find.days, 'Trainingstage')}</div><div class="field"><span>Trainingserfahrung</span>${segments('level', LEVELS, find.level, 'Erfahrung')}</div></section>
      <div class="stack" data-out>${cards()}</div>
      <div class="list">${link('/wissen/frequenz', 'book', 'Welcher Split ist der beste?', 'Was Studien zu Splits und Frequenz sagen')}${link('/vorlage/neu', 'plus', 'Eigene Vorlage bauen', 'Ganz nach deinen Vorstellungen')}</div>`,
    on: { days: (el) => { find.days = +el.dataset.v; setSegment(el); draw(); }, level: (el) => { find.level = +el.dataset.v; setSegment(el); draw(); } },
  };
}

export function planView({ id }) {
  const p = PLANS.find((x) => x.id === id);
  if (!p) return null;
  const days = planDays(p), sets = Object.fromEntries(Object.entries(setsOf(days)).map(([k, v]) => [k, v * (p.times || 1)])), avg = days.reduce((a, d) => a + time(d), 0) / days.length;
  return {
    title: p.name, back: '/plaene',
    html: `<section class="card plan-card"><div class="badges"><span class="badge">${p.days} Tage pro Woche</span><span class="badge">etwa ${Math.round(avg / 3e5) * 5} min</span>${p.times ? `<span class="badge">${days.length} Einheiten × ${p.times}</span>` : ''}</div><p>${esc(p.text)}</p><p>${esc(p.who)}</p><p>${esc(p.order)}</p></section>
      <button type="button" class="btn primary big" data-a="take">${ic('plus')}Plan übernehmen</button>
      ${days.map((d) => `<section class="card day"><header><b>${esc(d.name)}</b><small>${plural(d.items.length, 'Übung', 'Übungen')}, ${Math.round(time(d) / 3e5) * 5} min</small></header><div class="plan-list">${d.items.map((it) => { const e = exercise(it.ex); return `<button type="button" class="plan-row${it.ss ? ` ss ss-${it.ss}` : ''}" data-a="show" data-id="${it.ex}">${thumb(e, 'sm')}<span class="grow"><b>${esc(e.name)}</b><small>${esc(planLine(it))}${it.ss ? ', Supersatz' : ''}</small></span></button>`; }).join('')}</div></section>`).join('')}
      ${head('Volumen pro Woche')}<section class="card">${bodyMap(heat(sets, 14))}${muscleBars(sets, { zones: true })}${zoneLegend}</section>
      <div class="tip">${ic('info')}<p>Starte mit einem Gewicht, bei dem du die Zielwiederholungen mit 1 bis 2 Wiederholungen Reserve schaffst. Erreichst du in allen Sätzen das obere Ende, schlägt dir die App das nächste Gewicht vor. Tausch Übungen ruhig aus, die dir nicht liegen.</p></div>`,
    on: {
      show: async (el) => (await import('../ui/exdetail.js')).exerciseSheet(el.dataset.id),
      take: () => {
        const names = new Set(S.folders.map((f) => f.name)); let name = p.name, n = 2; while (names.has(name)) name = `${p.name} (${n++})`;
        const f = saveFolder({ id: uid('f-'), name });
        for (const d of days) saveTemplate({ id: uid('t-'), name: d.name, folder: f.id, items: d.items });
        setSetting({ goalPerWeek: p.days });
        go('/'); toast(`${num(days.length)} Vorlagen gespeichert, Wochenziel: ${p.days} Trainings`);
      },
    },
  };
}
