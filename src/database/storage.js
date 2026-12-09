// نگهداری فایل پایگاه SQLite داخل IndexedDB مرورگر (آفلاین و ماندگار).
const DB_NAME = 'solar_designer';
const STORE = 'files';
const KEY = 'main.sqlite';

function openIdb() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onerror = () => reject(r.error);
    r.onsuccess = () => resolve(r.result);
  });
}

export async function loadBytes() {
  const db = await openIdb();
  return new Promise((resolve, reject) => {
    const q = db.transaction(STORE).objectStore(STORE).get(KEY);
    q.onsuccess = () => { db.close(); resolve(q.result ?? null); };
    q.onerror = () => { db.close(); reject(q.error); };
  });
}

export async function saveBytes(bytes) {
  const db = await openIdb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(bytes, KEY);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error); };
    tx.onabort = () => { db.close(); reject(tx.error); };
  });
}
