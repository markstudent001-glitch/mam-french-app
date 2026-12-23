// Синхронизация через приватный GitHub-репозиторий.
// Схема: в репозитории лежит один файл data.json — полный дамп.
// Цикл: скачать → слить с локальными данными (по записям, побеждает свежее)
// → если у нас есть что-то новее — записать обратно, передав sha
//   (оптимистичная блокировка: если файл успел измениться, GitHub вернёт 409,
//   и цикл повторяется).
// Токен хранится только на устройстве (meta 'sync') и в бэкап не попадает.
import * as db from './db.js';

const API = 'https://api.github.com';
// Своя версия данных: файл основной ветки (data.json) эта ветка только читает.
const FILE = 'next.json';
export const MAIN_FILE = 'data.json';
const listeners = new Set();
let state = { status: 'off', message: '', lastSync: 0 };
let running = null;
let timer = null;
let initDone = false;

export function onStatus(fn) { listeners.add(fn); fn(state); return () => listeners.delete(fn); }
function setState(patch) { state = { ...state, ...patch }; listeners.forEach((f) => f(state)); }
export const getState = () => state;

export async function getConfig() {
  return db.getMeta('sync', null);
}
export async function setConfig(cfg) {
  await db.setMeta('sync', cfg);
  setState({ status: cfg ? 'idle' : 'off', message: '' });
}

async function deviceId() {
  let id = await db.getMeta('deviceId');
  if (!id) { id = db.uid(); await db.setMeta('deviceId', id); }
  return id;
}

function b64encode(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
function b64decode(b64) {
  const bin = atob(b64.replace(/\n/g, ''));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

async function gh(cfg, path, opts = {}) {
  const url = `${API}/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}` + (path ? '/' + path : '');
  let res;
  try {
    res = await fetch(url, {
    ...opts,
    cache: 'no-store',
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      Accept: opts.accept || 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
    },
  });
  } catch (e) {
    throw new Error('Нет связи с GitHub: проверь интернет. (' + e.message + ')');
  }
  return res;
}

async function explain(res) {
  let msg = '';
  try { msg = (await res.json()).message || ''; } catch { /* ignore */ }
  if (res.status === 401) return 'Токен недействителен или истёк';
  if (res.status === 403) return 'Нет прав: у токена должен быть доступ Contents: Read and write к этому репозиторию';
  if (res.status === 404) return 'Репозиторий не найден (проверь имя и доступ токена)';
  return `GitHub ${res.status}: ${msg}`;
}

/** Скачать удалённый файл. null — файла ещё нет. */
export async function pull(cfg, file = FILE) {
  const res = await gh(cfg, `contents/${file}`);
  if (res.status === 404) {
    // 404 бывает и при отсутствии файла, и при отсутствии доступа к репо — различаем.
    const repo = await gh(cfg, '');
    if (!repo.ok) throw new Error(await explain(repo));
    return { data: null, sha: null };
  }
  if (!res.ok) throw new Error(await explain(res));
  const meta = await res.json();
  let text;
  if (meta.content && meta.encoding === 'base64') text = b64decode(meta.content);
  else {
    // Файлы больше 1 МБ API отдаёт без содержимого — берём «сырой» вариант.
    const raw = await gh(cfg, `contents/${file}`, { accept: 'application/vnd.github.raw+json' });
    if (!raw.ok) throw new Error(await explain(raw));
    text = await raw.text();
  }
  return { data: JSON.parse(text), sha: meta.sha };
}

/** Есть ли у нас записи новее (или отсутствующие) по сравнению с удалённым дампом. */
function localIsAhead(local, remote) {
  if (!remote) return true;
  for (const s of db.DATA_STORES) {
    const r = new Map((remote[s] || []).map((x) => [x.id, x.updatedAt || 0]));
    for (const x of local[s] || []) {
      const ru = r.get(x.id);
      if (ru === undefined || (x.updatedAt || 0) > ru) return true;
    }
  }
  return false; // настройки у каждого устройства свои и сами по себе пуш не вызывают
}

/** Полный цикл синхронизации. Возвращает краткую сводку. */
export function syncNow({ quiet = false } = {}) {
  if (running) return running;
  running = (async () => {
    const cfg = await getConfig();
    if (!cfg) { setState({ status: 'off' }); return null; }
    if (!navigator.onLine) { setState({ status: 'offline', message: 'Нет сети — синхронизирую позже' }); return null; }
    setState({ status: 'syncing', message: '' });
    try {
      let summary = { pulled: 0, pushed: false };
      for (let attempt = 0; attempt < 4; attempt++) {
        const { data: remote, sha } = await pull(cfg);
        if (remote) {
          const st = await db.merge(remote);
          summary.pulled = Object.values(st).reduce((a, b) => a + b, 0);
        }
        const local = await db.dump();
        if (!localIsAhead(local, remote)) break;
        local.device = await deviceId();
        const body = JSON.stringify({
          message: `sync ${new Date().toISOString()} (${navigator.userAgent.includes('Mobile') ? 'phone' : 'desktop'})`,
          content: b64encode(JSON.stringify(local)),
          ...(sha ? { sha } : {}),
        });
        const res = await gh(cfg, `contents/${FILE}`, { method: 'PUT', body });
        if (res.ok) { summary.pushed = true; break; }
        if (res.status === 409 || res.status === 422) continue; // файл изменился — повторяем
        throw new Error(await explain(res));
      }
      const now = Date.now();
      await db.setMeta('dirty', false);
      await db.setMeta('lastSync', now);
      setState({ status: 'ok', lastSync: now, message: '', pulled: summary.pulled, pushed: summary.pushed });
      return summary;
    } catch (e) {
      setState({ status: 'error', message: e.message || String(e) });
      if (!quiet) throw e;
      return null;
    } finally {
      running = null;
    }
  })();
  return running;
}

/** Отметить локальные изменения и запланировать синхронизацию через несколько секунд. */
export function markDirty(delay = 15000) {
  db.setMeta('dirty', true);
  clearTimeout(timer);
  timer = setTimeout(() => syncNow({ quiet: true }), delay);
}

/** Проверить настройки (используется в форме подключения). */
export async function testConfig(cfg) {
  const res = await gh(cfg, '');
  if (!res.ok) throw new Error(await explain(res));
  const repo = await res.json();
  if (!repo.private) return 'warning-public';
  return 'ok';
}

export async function init() {
  const cfg = await getConfig();
  setState({ status: cfg ? 'idle' : 'off', lastSync: await db.getMeta('lastSync', 0) });
  if (!cfg) return;
  syncNow({ quiet: true });
  if (initDone) return;
  initDone = true;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') syncNow({ quiet: true });
    // Свернули приложение — сразу отправить несохранённое.
    else if (document.visibilityState === 'hidden') db.getMeta('dirty').then((d) => d && syncNow({ quiet: true }));
  });
  window.addEventListener('online', () => syncNow({ quiet: true }));
}
