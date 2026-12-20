// Предметная логика поверх хранилища: колоды, слова, карточки, ответы.
import * as db from './db.js';
import { newCardState, schedule, dayStart } from './srs.js';
import { makeCloze } from './context.js';

export const DIRECTIONS = {
  ru2fr: { label: 'RU → FR', ask: 'ru', answer: 'fr' },
  fr2ru: { label: 'FR → RU', ask: 'fr', answer: 'ru' },
};

/** Режимы СУ (системы упражнений). image — в разработке. */
export const MODES = ['translate', 'context', 'image'];

export const DEFAULT_SETTINGS = { newPerDay: 20, directions: ['ru2fr', 'fr2ru'], retention: 0.9 };

export async function settings() {
  return { ...DEFAULT_SETTINGS, ...(await db.getMeta('settings', {})) };
}
export async function saveSettings(s) {
  await db.setMeta('settings', s);
}

// ---------- колоды ----------
export async function decks() {
  const list = (await db.all('decks')).filter((d) => !d.trashedAt);
  return list.sort((a, b) => (a.order ?? a.createdAt) - (b.order ?? b.createdAt));
}
export async function createDeck(name, groupId = null) {
  const d = { id: db.uid(), name: name.trim(), createdAt: Date.now(), groupId };
  await db.put('decks', d);
  return d;
}
export async function renameDeck(id, name) {
  const d = await db.get('decks', id);
  d.name = name.trim();
  await db.put('decks', d);
}
/** Удалить колоду навсегда (из корзины). */
export async function purgeDeck(id) {
  const words = await db.byIndex('words', 'deckId', id);
  const cards = await db.byIndex('cards', 'deckId', id);
  await db.remove('cards', cards.map((c) => c.id));
  await db.remove('words', words.map((w) => w.id));
  await db.remove('decks', id);
}

// ---------- слова ----------
export async function words(deckId) {
  const list = (await db.byIndex('words', 'deckId', deckId)).filter((w) => !w.trashedAt);
  return list.sort((a, b) => a.createdAt - b.createdAt);
}

export async function saveWord(deckId, fields, id = null) {
  const clean = {
    fr: (fields.fr || '').trim(),
    ru: (fields.ru || '').trim(),
    example: (fields.example || '').trim(),
    notes: (fields.notes || '').trim(),
  };
  if (!clean.fr || !clean.ru) throw new Error('Нужны и французский, и русский');
  if (id) {
    const w = await db.get('words', id);
    Object.assign(w, clean);
    await db.put('words', w);
    return w;
  }
  const w = { id: db.uid(), deckId, createdAt: Date.now(), ...clean };
  await db.put('words', w);
  await db.put('cards', Object.keys(DIRECTIONS).map((dir) => ({
    id: db.uid(), wordId: w.id, deckId, mode: 'translate', dir, ...newCardState(),
  })));
  return w;
}

/** Массовое добавление (импорт). Дубликаты по fr+ru внутри колоды пропускаются. */
export async function addWords(deckId, list) {
  const existing = new Set((await words(deckId)).map((w) => (w.fr + '|' + w.ru).toLowerCase()));
  const now = Date.now();
  const ws = [], cs = [];
  let i = 0;
  for (const f of list) {
    const key = (f.fr + '|' + f.ru).toLowerCase();
    if (existing.has(key)) continue;
    existing.add(key);
    const w = { id: db.uid(), deckId, createdAt: now + i++, fr: f.fr, ru: f.ru, example: f.example || '', notes: f.notes || '' };
    ws.push(w);
    for (const dir of Object.keys(DIRECTIONS)) cs.push({ id: db.uid(), wordId: w.id, deckId, mode: 'translate', dir, ...newCardState() });
  }
  if (ws.length) {
    await db.put('words', ws);
    await db.put('cards', cs);
  }
  return ws.length;
}

/** Удалить слово навсегда (из корзины). */
export async function purgeWord(id) {
  const cards = await db.byIndex('cards', 'wordId', id);
  await db.remove('cards', cards.map((c) => c.id));
  await db.remove('words', id);
}

// ---------- статистика и очередь ----------
async function cardsFor(deckId) {
  return deckId ? db.byIndex('cards', 'deckId', deckId) : db.all('cards');
}

/** Какие карточки участвуют в учёбе: перевод — по выбранным направлениям, контекст — если есть пропуск. */
function activeCards(cards, s, mode, wordsById) {
  return cards.filter((c) => {
    if (mode && c.mode !== mode) return false;
    if (!wordsById.has(c.wordId)) return false;
    if (c.mode === 'translate') return s.directions.includes(c.dir);
    if (c.mode === 'context') {
      const w = wordsById.get(c.wordId);
      return !!(w && makeCloze(w.fr, w.example));
    }
    return false;
  });
}

/** Все «живые» слова: не в корзине и не в колоде из корзины. */
export async function liveWords() {
  const ok = new Set((await decks()).map((d) => d.id));
  return (await db.all('words')).filter((w) => !w.trashedAt && ok.has(w.deckId));
}

async function wordsMap(deckId) {
  return new Map((deckId ? await words(deckId) : await liveWords()).map((w) => [w.id, w]));
}

/** Создать недостающие карточки режима «Контекст» для слов с подходящим примером. */
export async function ensureContextCards(deckId) {
  const ws = deckId ? await words(deckId) : await liveWords();
  const has = new Set((await cardsFor(deckId)).filter((c) => c.mode === 'context').map((c) => c.wordId));
  const add = ws.filter((w) => !has.has(w.id) && makeCloze(w.fr, w.example))
    .map((w) => ({ id: db.uid(), wordId: w.id, deckId: w.deckId, mode: 'context', dir: 'cloze', ...newCardState() }));
  if (add.length) await db.put('cards', add);
  return add.length;
}

export async function newIntroducedToday() {
  const since = dayStart();
  const reviews = await db.all('reviews');
  return reviews.filter((r) => r.ts >= since && r.wasNew).length;
}

export async function deckStats(deckId, s = null, mode = null) {
  s = s || (await settings());
  const now = Date.now();
  const wm = await wordsMap(deckId);
  const cards = activeCards(await cardsFor(deckId), s, mode, wm);
  let fresh = 0, due = 0, learning = 0, mature = 0;
  for (const c of cards) {
    if (c.state === 'new') fresh++;
    else if (c.due <= now) due++;
    if (c.state === 'learning') learning++;
    if (c.state === 'review' && c.stability >= 21) mature++;
  }
  return { words: wm.size, cards: cards.length, fresh, due, learning, mature };
}

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Очередь сессии: сначала просроченные повторения, затем новые
 * (не больше дневного лимита). Две карточки одного слова не идут подряд.
 */
export async function buildQueue(deckId, { extraNew = 0, mode = null } = {}) {
  const s = await settings();
  const now = Date.now();
  if (!mode || mode === 'context') await ensureContextCards(deckId);
  const wordsById = await wordsMap(deckId);
  const cards = activeCards(await cardsFor(deckId), s, mode, wordsById).filter((c) => wordsById.has(c.wordId));
  const due = cards.filter((c) => c.state !== 'new' && c.due <= now).sort((a, b) => a.due - b.due);
  const left = Math.max(0, s.newPerDay - (await newIntroducedToday())) + extraNew;
  // Новые: в порядке добавления слов; сначала перевод, потом контекст того же слова.
  const order = { translate: 0, context: 1, image: 2 };
  const fresh = cards.filter((c) => c.state === 'new')
    .sort((a, b) => wordsById.get(a.wordId).createdAt - wordsById.get(b.wordId).createdAt || order[a.mode] - order[b.mode] || (a.dir < b.dir ? -1 : 1))
    .slice(0, left);
  const q = [...due, ...shuffle(fresh)];
  // Разнести соседние карточки одного слова.
  for (let i = 1; i < q.length; i++) {
    if (q[i].wordId === q[i - 1].wordId) {
      const j = q.findIndex((c, k) => k > i && c.wordId !== q[i - 1].wordId);
      if (j > 0) [q[i], q[j]] = [q[j], q[i]];
    }
  }
  return { queue: q, words: wordsById, settings: s };
}

/** Записать ответ: журнал + новое состояние карточки. */
export async function recordReview(card, grade, meta) {
  const s = await settings();
  const now = Date.now();
  const next = schedule(card, grade, now, s.retention);
  await db.put('cards', next);
  await db.put('reviews', {
    id: db.uid(), cardId: card.id, wordId: card.wordId, deckId: card.deckId,
    mode: card.mode, dir: card.dir, ts: now, grade, wasNew: card.state === 'new',
    answer: meta.answer, verdict: meta.verdict, errors: meta.errors || [], peeked: !!meta.peeked,
  });
  return next;
}

/** Предпросмотр: через сколько покажется карточка при каждой оценке. */
export function preview(card, now = Date.now(), retention = 0.9) {
  const out = {};
  for (const g of [1, 2, 3, 4]) out[g] = schedule(card, g, now, retention).due - now;
  return out;
}

export async function errorStats(days = 30) {
  const since = Date.now() - days * 86400000;
  const rs = (await db.all('reviews')).filter((r) => r.ts >= since);
  const by = {};
  for (const r of rs) for (const e of r.errors || []) by[e] = (by[e] || 0) + 1;
  return { total: rs.length, correct: rs.filter((r) => r.grade >= 3).length, by };
}

// ---------- группы колод (агрегатор: уровни A1/A2 или свои темы) ----------
export async function groups() {
  return (await db.all('groups')).sort((a, b) => (a.order ?? a.createdAt) - (b.order ?? b.createdAt));
}
export async function createGroup(name) {
  const g = { id: db.uid(), name: name.trim(), createdAt: Date.now() };
  await db.put('groups', g);
  return g;
}
export async function renameGroup(id, name) {
  const g = await db.get('groups', id);
  g.name = name.trim();
  await db.put('groups', g);
}
/** Удалить группу: колоды остаются, просто становятся «без группы». */
export async function deleteGroup(id) {
  const ds = (await decks()).filter((d) => d.groupId === id);
  for (const d of ds) d.groupId = null;
  if (ds.length) await db.put('decks', ds);
  await db.remove('groups', id);
}
export async function setDeckGroup(deckId, groupId) {
  const d = await db.get('decks', deckId);
  d.groupId = groupId || null;
  await db.put('decks', d);
}

// ---------- корзина ----------
// Удаление в интерфейсе = перенос в корзину (trashedAt). Восстановить можно из Настроек → Корзина.
// Только удаление из корзины необратимо (мягкое удаление deleted: true для синхронизации).
export async function trashDeck(id) {
  const d = await db.get('decks', id);
  d.trashedAt = Date.now();
  await db.put('decks', d);
}
export async function trashWord(id) {
  const w = await db.get('words', id);
  w.trashedAt = Date.now();
  await db.put('words', w);
}
export async function restore(kind, id) {
  const r = await db.get(kind === 'deck' ? 'decks' : 'words', id);
  if (!r) return;
  delete r.trashedAt;
  await db.put(kind === 'deck' ? 'decks' : 'words', r);
}
export async function purge(kind, id) {
  return kind === 'deck' ? purgeDeck(id) : purgeWord(id);
}
/** Содержимое корзины, свежее сверху. */
export async function trash() {
  const allDecks = await db.all('decks');
  const deckById = new Map(allDecks.map((d) => [d.id, d]));
  const allWords = await db.all('words');
  const items = [];
  for (const d of allDecks.filter((x) => x.trashedAt)) {
    items.push({ kind: 'deck', id: d.id, name: d.name, at: d.trashedAt, count: allWords.filter((w) => w.deckId === d.id && !w.trashedAt).length });
  }
  for (const w of allWords.filter((x) => x.trashedAt)) {
    const d = deckById.get(w.deckId);
    if (d?.trashedAt) continue; // слово лежит внутри колоды из корзины
    items.push({ kind: 'word', id: w.id, name: w.fr, sub: w.ru, deck: d?.name || '—', at: w.trashedAt });
  }
  return items.sort((a, b) => b.at - a.at);
}
export async function emptyTrash() {
  for (const it of await trash()) await purge(it.kind, it.id);
}
