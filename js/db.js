// Хранилище: IndexedDB (встроенная база данных браузера).
// Каждая запись: { id, updatedAt, deleted, ... } — это нужно для будущей
// синхронизации: слияние идёт по записям, а не целым файлом.

const DB_NAME = 'mam-french';
const DB_VERSION = 2;
export const STORES = ['decks', 'words', 'cards', 'reviews', 'groups', 'exams', 'meta'];
/** Хранилища, которые попадают в бэкап и синхронизацию. */
export const DATA_STORES = ['groups', 'decks', 'words', 'cards', 'reviews', 'exams'];

let dbPromise = null;
let changeHook = null;
/** Вызывается после любых локальных изменений данных (для синхронизации). */
export function onChange(fn) { changeHook = fn; }

function open() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('decks')) db.createObjectStore('decks', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('words')) {
        const s = db.createObjectStore('words', { keyPath: 'id' });
        s.createIndex('deckId', 'deckId');
      }
      if (!db.objectStoreNames.contains('cards')) {
        const s = db.createObjectStore('cards', { keyPath: 'id' });
        s.createIndex('wordId', 'wordId');
        s.createIndex('deckId', 'deckId');
      }
      if (!db.objectStoreNames.contains('reviews')) {
        const s = db.createObjectStore('reviews', { keyPath: 'id' });
        s.createIndex('cardId', 'cardId');
      }
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'id' });
      // v2: группы колод и история экзаменов
      if (!db.objectStoreNames.contains('groups')) db.createObjectStore('groups', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('exams')) db.createObjectStore('exams', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  // Просим браузер не вычищать данные при нехватке места.
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  return dbPromise;
}

export function uid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

function wrap(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

/** Все записи хранилища (включая удалённые, если includeDeleted). */
export async function all(store, includeDeleted = false) {
  const db = await open();
  const rows = await wrap(db.transaction(store).objectStore(store).getAll());
  return includeDeleted ? rows : rows.filter((r) => !r.deleted);
}

export async function byIndex(store, index, value) {
  const db = await open();
  const rows = await wrap(db.transaction(store).objectStore(store).index(index).getAll(value));
  return rows.filter((r) => !r.deleted);
}

export async function get(store, id) {
  const db = await open();
  const row = await wrap(db.transaction(store).objectStore(store).get(id));
  return row && !row.deleted ? row : null;
}

/** Сохранить одну или несколько записей; updatedAt проставляется автоматически. */
export async function put(store, rows, { keepTimestamps = false } = {}) {
  const list = Array.isArray(rows) ? rows : [rows];
  const db = await open();
  const tx = db.transaction(store, 'readwrite');
  const os = tx.objectStore(store);
  const now = Date.now();
  for (const r of list) {
    if (!keepTimestamps || !r.updatedAt) r.updatedAt = now;
    os.put(r);
  }
  await txDone(tx);
  changeHook?.(store);
  return rows;
}

/** Мягкое удаление (tombstone): запись остаётся с deleted=true для синхронизации. */
export async function remove(store, ids) {
  const list = Array.isArray(ids) ? ids : [ids];
  const db = await open();
  const tx = db.transaction(store, 'readwrite');
  const os = tx.objectStore(store);
  const now = Date.now();
  for (const id of list) {
    const req = os.get(id);
    req.onsuccess = () => {
      if (req.result) os.put({ ...req.result, deleted: true, updatedAt: now });
    };
  }
  await txDone(tx);
  changeHook?.(store);
}

export async function getMeta(key, fallback = null) {
  const db = await open();
  const row = await wrap(db.transaction('meta').objectStore('meta').get(key));
  return row ? row.value : fallback;
}

export async function setMeta(key, value) {
  const db = await open();
  const tx = db.transaction('meta', 'readwrite');
  tx.objectStore('meta').put({ id: key, value, updatedAt: Date.now() });
  await txDone(tx);
}

/** Полный дамп для экспорта/бэкапа. */
export async function dump() {
  const out = { app: 'mam-french-app', schema: 1, exportedAt: new Date().toISOString() };
  for (const s of DATA_STORES) out[s] = await all(s, true);
  out.settings = await getMeta('settings', {});
  return out;
}

/**
 * Слияние дампа с локальными данными: по каждой записи побеждает
 * более свежий updatedAt. Журнал ответов (reviews) просто объединяется.
 * Эта же функция будет основой синхронизации.
 */
export async function merge(data) {
  const stats = {};
  const db = await open();
  for (const s of DATA_STORES) {
    const incoming = data[s] || [];
    const local = new Map((await all(s, true)).map((r) => [r.id, r]));
    const tx = db.transaction(s, 'readwrite');
    const os = tx.objectStore(s);
    let n = 0;
    for (const r of incoming) {
      const cur = local.get(r.id);
      if (!cur || (r.updatedAt || 0) > (cur.updatedAt || 0)) {
        os.put(r);
        n++;
      }
    }
    await txDone(tx);
    stats[s] = n;
  }
  if (data.settings && Object.keys(data.settings).length) {
    const cur = await getMeta('settings', {});
    await setMeta('settings', { ...data.settings, ...cur });
  }
  return stats;
}

export async function wipe() {
  const db = await open();
  const tx = db.transaction(STORES, 'readwrite');
  for (const s of STORES) tx.objectStore(s).clear();
  await txDone(tx);
}
