// Alarm at the end of a rest for a locked iPhone. Runs on your own computer, behind Tailscale Serve.
// The app says how long the rest still takes, this service waits and then sends "Pause vorbei" through ntfy.
// Nothing about the workout leaves the app. No dependencies, no files, one timer per device in memory.
//
// GET  /alarm   { app: 'kraftlog-alarm', topic }              the topic is only told inside the tailnet
// POST /alarm   { id, n, left }     id: device, n: rising number, left: ms until the end, null calls it off
//
// Environment: KRAFTLOG_TOPIC (required), PORT, KRAFTLOG_ORIGIN, NTFY_URL. Setup: server/README.md

import { createServer } from 'node:http';

const { KRAFTLOG_TOPIC: TOPIC = '', PORT = '8790', KRAFTLOG_ORIGIN: ORIGIN = 'https://nicoxgr.github.io', NTFY_URL = 'https://ntfy.sh/' } = process.env;
if (!/^[\w-]{20,64}$/.test(TOPIC)) { console.error('KRAFTLOG_TOPIC needs 20 to 64 letters, digits, - or _. The topic works like a password.'); process.exit(2); }

const GRACE = 1500; // the app calls off when it is on screen at the end, that takes a moment
const LONGEST = 3600e3, DEVICES = 8, PER_DAY = 150; // ntfy.sh allows 250 messages a day and address
const alarms = new Map(); // id: { n, timer }
let day = '', sent = 0;

async function ring() {
  const today = new Date().toISOString().slice(0, 10);
  if (day !== today) { day = today; sent = 0; }
  if (sent >= PER_DAY) { console.error('daily limit reached, no alarm'); return; }
  sent++;
  const body = JSON.stringify({ topic: TOPIC, title: 'Kraftlog', message: 'Pause vorbei', priority: 5 });
  for (const pause of [0, 1000, 3000]) {
    await new Promise((r) => { setTimeout(r, pause); });
    try {
      const r = await fetch(NTFY_URL, { method: 'POST', body, signal: AbortSignal.timeout(5000) });
      if (r.ok) { console.log('alarm sent'); return; }
      console.error(`ntfy answered ${r.status}`);
      if (r.status < 500) return;
    } catch (e) { console.error(`ntfy not reached: ${e.name}`); }
  }
}

/** Sets, moves or removes the alarm of a device. A request that was overtaken by a newer one changes nothing. */
function set({ id, n, left }) {
  const old = alarms.get(id);
  if (old && n <= old.n) return;
  clearTimeout(old?.timer); alarms.delete(id);
  alarms.set(id, { n, timer: left === null ? null : setTimeout(ring, left + GRACE) });
  if (alarms.size > DEVICES) { const [first, a] = alarms.entries().next().value; clearTimeout(a.timer); alarms.delete(first); }
}
const valid = (x) => x !== null && typeof x === 'object' && /^[\w-]{8,40}$/.test(x.id) && Number.isSafeInteger(x.n) && (x.left === null || (Number.isFinite(x.left) && x.left >= 0 && x.left <= LONGEST));

async function read(req) {
  let text = '';
  for await (const part of req) { text += part; if (text.length > 500) return null; }
  try { return JSON.parse(text); } catch { return null; }
}

const server = createServer(async (req, res) => {
  const send = (status, body) => { res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin', ...(req.headers.origin === ORIGIN ? { 'Access-Control-Allow-Origin': ORIGIN } : {}) }); res.end(body && JSON.stringify(body)); };
  try {
    // Serve sets the login of the caller and removes a forged one, requests from the open internet have none
    if (req.headers.origin !== ORIGIN || !req.headers['tailscale-user-login']) return send(403, { error: 'forbidden' });
    if (req.url !== '/alarm') return send(404, { error: 'not found' });
    if (req.method === 'GET') return send(200, { app: 'kraftlog-alarm', topic: TOPIC });
    if (req.method !== 'POST') return send(405, { error: 'method' });
    const x = await read(req);
    if (!valid(x)) return send(400, { error: 'invalid' });
    set(x); return send(200, { ok: true });
  } catch (e) { console.error(e.message); if (!res.headersSent) send(500, { error: 'failed' }); }
});
server.requestTimeout = 10000;
server.listen(Number(PORT), '127.0.0.1', () => console.log(`listening on 127.0.0.1:${server.address().port}`));
