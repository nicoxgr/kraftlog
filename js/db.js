// Small IndexedDB wrapper. Everything is kept in memory by the store, the database is the durable copy.

const NAME = 'kraftlog', VERSION = 1;
export const STORES = ['workouts', 'templates', 'folders', 'customs', 'prefs', 'measures', 'kv'];
let db = null;

const req = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });

export async function open() {
  if (db) return db;
  const r = indexedDB.open(NAME, VERSION);
  r.onupgradeneeded = () => { for (const s of STORES) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' }); };
  db = await req(r);
  // iOS closes the connection when the app was suspended for long, the next write opens it again
  db.onclose = () => { db = null; };
  db.onversionchange = () => { db?.close(); db = null; };
  return db;
}

export async function loadAll() {
  const d = await open(), tx = d.transaction(STORES), out = {};
  await Promise.all(STORES.map(async (s) => { out[s] = await req(tx.objectStore(s).getAll()); }));
  return out;
}

/** ops: [[store, 'put', record] | [store, 'delete', id] | [store, 'clear']] in one transaction. */
export async function write(ops, retry = true) {
  if (!ops.length) return;
  try {
    const d = await open(), tx = d.transaction([...new Set(ops.map((o) => o[0]))], 'readwrite');
    const done = new Promise((ok, no) => { tx.oncomplete = ok; tx.onerror = () => no(tx.error); tx.onabort = () => no(tx.error); });
    for (const [s, op, x] of ops) { const st = tx.objectStore(s); if (op === 'put') st.put(x); else if (op === 'delete') st.delete(x); else st.clear(); }
    await done;
  } catch (e) {
    if (!retry) throw e;
    db = null;
    await write(ops, false);
  }
}
