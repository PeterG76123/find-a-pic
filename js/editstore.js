// The level editor's storage on this device (works offline): edited layouts that are not
// published yet, and requests for new models to send when back online.
const DB = 'fap-editor', VER = 1;
let dbp = null;
function db() {
  if (!dbp) dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB, VER);
    r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('layouts')) d.createObjectStore('layouts'); if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => { dbp = null; rej(r.error); };
    r.onblocked = () => { dbp = null; rej(new Error('storage is busy in another window')); };
  });
  return dbp;
}
async function tx(store, mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode), s = t.objectStore(store);
    const r = fn(s);
    t.oncomplete = () => res(r && 'result' in r ? r.result : undefined);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error || new Error('storage request cancelled'));
  });
}
export const getEdited = (id) => tx('layouts', 'readonly', (s) => s.get(id));
export const putEdited = (id, layout) => tx('layouts', 'readwrite', (s) => s.put(layout, id));
export const delEdited = (id) => tx('layouts', 'readwrite', (s) => s.delete(id));
export const listEdited = () => tx('layouts', 'readonly', (s) => s.getAllKeys());
export const kvGet = (k) => tx('kv', 'readonly', (s) => s.get(k));
export const kvSet = (k, v) => tx('kv', 'readwrite', (s) => s.put(v, k));
