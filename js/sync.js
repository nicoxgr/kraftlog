// Cloud copy in a private GitHub repository. One way: the phone writes, the cloud never changes the log by itself.
// A second file in there, coach.json, may hold tips. They are only shown, see views/coach.js.
// Address, key and state are kept in localStorage of this device and are not part of any backup.

import { S, on, emit, backup, readBackup, restore } from './store.js';
import { readPosts } from './coach.js';

const KEY = 'kraftlog-sync', BOX = 'kraftlog-coach', FILE = 'kraftlog.json', TIPS = 'coach.json', API = 'https://api.github.com/repos/';
const ERRORS = {
  offline: 'Keine Verbindung zu GitHub, wird nachgeholt', busy: 'GitHub antwortet gerade nicht, wird nachgeholt', key: 'Der Schlüssel ist ungültig oder abgelaufen',
  repo: 'Mit diesem Schlüssel ist das Repo nicht erreichbar', write: 'Der Schlüssel darf nicht in das Repo schreiben', public: 'Das Repo ist öffentlich, deshalb wird nichts hochgeladen',
};
const SOFT = ['offline', 'busy'];
class SyncError extends Error { constructor(kind) { super(ERRORS[kind]); this.kind = kind; } }

// ---------- State: { repo, token, sha, hash, count, at, pending, error, since, conflict } ----------
// sha: blob in the repository, hash: content it was made from, pending: ids of uploads that never got an answer
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const store = (st) => { localStorage.setItem(KEY, JSON.stringify(st)); emit('cloud'); return st; };
const patch = (p) => { const st = read(); return st && store({ ...st, ...p }); };
let running = 0;
/** What the pages may show, without the key. */
export function cloud() { const st = read(); if (!st) return null; const { token, ...rest } = st; return { ...rest, running: running > 0 }; }
export const disconnect = () => { clearTimeout(timer); timer = 0; localStorage.removeItem(KEY); localStorage.removeItem(BOX); looked = 0; emit('cloud'); };
export function statusText(c = cloud()) {
  if (!c) return 'Sichert automatisch in dein privates GitHub-Repo';
  if (c.conflict) return CONFLICT[c.conflict];
  if (c.error) return ERRORS[c.error];
  if (c.running) return 'Wird abgeglichen';
  return c.at ? `Aktuell, zuletzt hochgeladen ${new Date(c.at).toLocaleString('de-DE', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}` : 'Verbunden, noch nichts hochgeladen';
}
const CONFLICT = { other: 'In der Cloud liegt ein anderer Stand', shrunk: 'Auf dem Gerät fehlen viele Trainings' };
/** Something only the user can solve, or that has been failing for days. */
export function trouble() {
  const c = cloud();
  return c && (c.conflict || (c.error && (!SOFT.includes(c.error) || Date.now() - c.since > 3 * 864e5))) ? statusText(c) : '';
}

// ---------- File ----------
const bytes = (text) => new TextEncoder().encode(text);
const hex = async (data) => [...new Uint8Array(await crypto.subtle.digest('SHA-1', data))].map((b) => b.toString(16).padStart(2, '0')).join('');
/** The id git gives a file with this content. */
async function blobSha(text) { const body = bytes(text), head = bytes(`blob ${body.length}\0`), all = new Uint8Array(head.length + body.length); all.set(head); all.set(body, head.length); return hex(all); }
function base64(text) { const b = bytes(text); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); }
const byId = (a, b) => (a.id < b.id ? -1 : 1), ORDER = { workouts: (a, b) => b.start - a.start, templates: (a, b) => a.order - b.order, folders: (a, b) => a.order - b.order, measures: (a, b) => a.date - b.date };
/** One record per line in a fixed order, so equal data gives an equal file and git shows readable changes. */
export function pack(data) {
  const val = (k, v) => (Array.isArray(v) ? `[${[...v].sort((a, b) => ORDER[k]?.(a, b) || byId(a, b)).map((x) => `\n${JSON.stringify(x)}`).join(',')}\n]` : JSON.stringify(v));
  return `{\n${Object.entries(data).filter(([, v]) => v !== undefined).map(([k, v]) => `${JSON.stringify(k)}: ${val(k, v)}`).join(',\n')}\n}\n`;
}
const content = (data) => pack({ ...data, created: undefined });
const hashOf = (data) => hex(bytes(content(data)));
const message = () => { const w = S.workouts[0], d = new Date(w.start); return `Sync: ${S.workouts.length} workouts, last ${w.name} on ${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// ---------- GitHub ----------
async function call(st, path, { headers, ...opt } = {}) {
  let r;
  try { r = await fetch(`${API}${st.repo}${path}`, { cache: 'no-store', signal: AbortSignal.timeout?.(60000), ...opt, headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', Authorization: `Bearer ${st.token}`, ...headers } }); } catch { throw new SyncError('offline'); }
  if (r.ok || r.status === 409 || r.status === 422) return r;
  const limit = r.status === 429 || r.headers.get('x-ratelimit-remaining') === '0' || r.headers.has('retry-after');
  throw new SyncError(limit || r.status >= 500 ? 'busy' : { 401: 'key', 403: 'write', 404: 'repo' }[r.status] || 'busy');
}
async function checkRepo(st) { if (!(await (await call(st, '')).json()).private) throw new SyncError('public'); }
/** Id of the file in the repository, null when there is none. */
async function remoteSha(st, file = FILE) {
  let r; try { r = await call(st, '/contents/'); } catch (e) { if (e.kind === 'repo') return null; throw e; } // 404 is an empty repository here, checkRepo has passed
  const list = await r.json(); if (!Array.isArray(list)) throw new SyncError('busy');
  return list.find((f) => f.name === file)?.sha || null;
}
async function download(st) {
  const text = await (await call(st, `/contents/${FILE}`, { headers: { Accept: 'application/vnd.github.raw+json' } })).text();
  let data; try { data = JSON.parse(text); } catch { throw new Error('Die Datei in der Cloud ist beschädigt.'); }
  readBackup(data);
  return { data, sha: await blobSha(text) };
}

// ---------- Tips ----------
let looked = 0;
const box = () => { try { return JSON.parse(localStorage.getItem(BOX)); } catch { return null; } };
/** Last known posts, also offline. */
export const posts = () => { const data = box()?.data; try { return data ? readPosts(data) : []; } catch { return []; } };
/** Address of the alarm service, see alarm.js. It comes with the tips, so it is in no public file. */
export const alarmUrl = () => { const x = box()?.data?.alarm; return typeof x === 'string' && /^https:\/\/[a-z0-9.-]+\.ts\.net$/.test(x) ? x : ''; };
/** Gets the tips when they have changed, at most once a minute. */
async function look() {
  const st = read(); if (!st || Date.now() - looked < 60000 || document.visibilityState === 'hidden') return;
  looked = Date.now();
  try {
    const sha = await remoteSha(st, TIPS); if (sha === (box()?.sha || null)) return;
    let data = null;
    if (sha) { const text = await (await call(st, `/contents/${TIPS}`, { headers: { Accept: 'application/vnd.github.raw+json' } })).text(); try { data = JSON.parse(text); readPosts(data); } catch (e) { console.warn(e); data = null; } }
    if (!read()) return; // disconnected in the meantime
    localStorage.setItem(BOX, JSON.stringify({ sha, data })); emit('posts');
  } catch (e) { if (SOFT.includes(e.kind)) looked = 0; else throw e; }
}

// ---------- One job at a time ----------
let chain = Promise.resolve(), queued = null, timer = 0, checked = '';
const lock = (job) => { const p = chain.then(async () => { running++; emit('cloud'); try { return await job(); } finally { running--; emit('cloud'); } }); chain = p.catch(() => {}); return p; };

async function upload(force) {
  let st = read();
  if (!st || (st.conflict && !force) || !S.workouts.length && !st.count) return;
  if (!S.workouts.length && force) throw new Error('In der App sind keine Trainings.');
  // a sudden loss on the phone must not end up in the copy
  if (!force && S.workouts.length < (st.count || 0) / 2) { patch({ conflict: 'shrunk' }); return; }
  const data = backup(), hash = await hashOf(data), count = S.workouts.length, text = pack(data), msg = message();
  if (!force && hash === st.hash) { if (st.error) patch({ error: null, since: null }); return; }
  if (checked !== st.repo) { await checkRepo(st); checked = st.repo; }
  if (force) st = { ...st, sha: await remoteSha(st) };
  const next = { sha: await blobSha(text), hash, count };
  const done = (up) => patch({ ...up, at: Date.now(), pending: null, error: null, since: null, conflict: null });
  const lost = st.pending || []; patch({ pending: [...lost, next.sha].slice(-6) });
  for (let i = 0; i < 2; i++) {
    const r = await call(st, `/contents/${FILE}`, { method: 'PUT', body: JSON.stringify({ message: msg, content: base64(text), ...(st.sha ? { sha: st.sha } : {}) }) });
    if (r.ok) { done(next); return; }
    const sha = await remoteSha(st);
    if (sha === next.sha) { done(next); return; }
    // an earlier upload has arrived, only its answer got lost
    if (sha === st.sha || !sha || lost.includes(sha)) { st = { ...st, sha }; continue; }
    patch({ conflict: 'other', error: null, since: null }); return;
  }
  throw new SyncError('busy');
}
const fail = (e) => { if (!e.kind) console.error(e); const st = read(); if (st) store({ ...st, error: e.kind || 'busy', since: (st.error && st.since) || Date.now() }); };
/** Uploads when something has changed and looks for tips. Never throws, the state tells how it went. */
export function sync() {
  clearTimeout(timer); timer = 0;
  if (!read() || !S.ready) return Promise.resolve();
  return (queued ||= lock(async () => { queued = null; await upload(); await look(); }).catch(fail));
}
const soon = (ms) => { if (!read()) return; clearTimeout(timer); timer = setTimeout(sync, ms); };

// ---------- Actions of the user ----------
/** Accepts owner/name or the address of the repository. */
export const cleanRepo = (x) => /^(?:https?:\/\/)?(?:www\.)?(?:github\.com\/)?([\w-]+\/[\w.-]+?)(?:\.git)?\/?$/.exec(x.trim())?.[1] || '';
/** Checks address and key, then links them. Existing data in the cloud leaves a conflict for the user to decide. */
export const connect = (repo, token) => lock(async () => {
  looked = 0;
  const old = read(), st = { repo, token };
  await checkRepo(st); checked = repo;
  const sha = await remoteSha(st), same = old?.repo === repo && !old.conflict && sha && [old.sha, ...(old.pending || [])].includes(sha);
  if (same) { store({ ...old, token, error: null, since: null }); return; }
  if (!sha) { store(st); return; }
  const c = await download(st), hash = await hashOf(c.data), count = c.data.workouts.length;
  store(hash === await hashOf(backup()) ? { ...st, sha, hash, count, at: c.data.created } : { ...st, sha, count, conflict: 'other' });
}).then(sync);
/** The copy in the cloud: { data, sha } */
export const peek = () => lock(() => download(read()));
export const pushOver = () => lock(() => upload(true)).catch((e) => { if (e.kind) fail(e); throw e; });
export const pull = ({ data, sha }) => lock(async () => {
  await restore(data);
  // what the app made of it counts, it may have dropped unknown settings
  patch({ sha, hash: await hashOf(backup()), count: S.workouts.length, at: data.created || Date.now(), pending: null, error: null, since: null, conflict: null });
});

// ---------- When ----------
export function startSync() {
  on('data', () => soon(S.active ? 30000 : 8000)); on('settings', () => soon(30000));
  on('active', () => { if (!S.active) soon(1000); });
  addEventListener('online', () => sync());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' || timer) sync(); });
  sync();
}
