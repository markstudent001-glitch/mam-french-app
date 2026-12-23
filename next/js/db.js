// Хранилище. Всё лежит в памяти (чтение мгновенное) и сразу пишется в IndexedDB.
// Если IndexedDB недоступна, приложение работает до закрытия вкладки.
// База отдельная от основной версии приложения.
const DB_NAME = 'mam-french-next';
export const DATA_STORES = ['decks', 'words', 'nodes', 'cards', 'reviews', 'exams'];
const STORES = [...DATA_STORES, 'meta'];
const mem = Object.fromEntries(STORES.map((s) => [s, new Map()]));
let idb = null;
let changeHook = null;
export let persistent = false;
export function onChange(fn) { changeHook = fn; }

export async function init() {
  try {
    idb = await new Promise((resolve, reject) => {
      const r = indexedDB.open(DB_NAME, 1);
      r.onupgradeneeded = () => STORES.forEach((s) => r.result.createObjectStore(s, { keyPath: 'id' }));
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    await Promise.all(STORES.map((s) => new Promise((resolve, reject) => {
      const r = idb.transaction(s).objectStore(s).getAll();
      r.onsuccess = () => { r.result.forEach((x) => mem[s].set(x.id, x)); resolve(); };
      r.onerror = () => reject(r.error);
    })));
    persistent = true;
    navigator.storage?.persist?.().catch(() => {});
  } catch { idb = null; }
}

function write(store, rows) {
  rows.forEach((r) => mem[store].set(r.id, r));
  if (!idb) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(store, 'readwrite');
    rows.forEach((r) => tx.objectStore(store).put(r));
    tx.oncomplete = () => resolve();
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
export const all = (store, withDeleted = false) => [...mem[store].values()].filter((r) => withDeleted || !r.deleted);
export const get = (store, id) => { const r = mem[store].get(id); return r && !r.deleted ? r : null; };
export const has = (store, id) => mem[store].has(id);

export async function put(store, rows, { stamp = true } = {}) {
  const list = Array.isArray(rows) ? rows : [rows];
  if (stamp) list.forEach((r) => { r.updatedAt = Date.now(); });
  await write(store, list);
  if (stamp) changeHook?.(store);
}
/** Мягкое удаление: запись остаётся с пометкой, чтобы синхронизация её увидела. */
export const remove = (store, ids) => put(store, [].concat(ids).map((id) => mem[store].get(id)).filter(Boolean).map((r) => ({ ...r, deleted: true })));

export const getMeta = (key, fallback = null) => mem.meta.get(key)?.value ?? fallback;
export const setMeta = (key, value) => write('meta', [{ id: key, value }]);

export function dump() {
  const out = { app: 'mam-french-app', variant: 'next', schema: 1, exportedAt: new Date().toISOString() };
  // Нетронутые встроенные записи (updatedAt = 1) есть в самом приложении, их не выгружаем.
  for (const s of DATA_STORES) out[s] = all(s, true).filter((r) => r.updatedAt !== 1);
  return out;
}
/** Слияние по записям: побеждает более свежая. */
export async function merge(data) {
  const stats = {};
  for (const s of DATA_STORES) {
    const fresh = (data[s] || []).filter((r) => r && r.id && (r.updatedAt || 0) > (mem[s].get(r.id)?.updatedAt || 0));
    if (fresh.length) await write(s, fresh);
    stats[s] = fresh.length;
  }
  return stats;
}
export async function wipe() {
  STORES.forEach((s) => mem[s].clear());
  if (idb) await new Promise((resolve) => { const tx = idb.transaction(STORES, 'readwrite'); STORES.forEach((s) => tx.objectStore(s).clear()); tx.oncomplete = resolve; });
}
