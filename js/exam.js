// Экзамен: срезовая проверка по выбранным колодам.
// Не влияет на интервальное повторение; результат сохраняется в истории (store 'exams').
import * as db from './db.js';
import { liveWords } from './store.js';

const DAY = 86400000;

/**
 * Приоритет слова для экзамена (чем больше — тем раньше попадёт).
 * Идея: за несколько экзаменов пройти всю колоду (ротация), но чаще спрашивать слабые слова.
 *  - ни разу не было на экзамене → самый высокий приоритет;
 *  - иначе растёт с давностью последней проверки;
 *  - + ошибки на прошлых экзаменах, провалы в тренировке, низкая стабильность памяти.
 * Чистая функция — тестируется отдельно.
 */
export function priority(info, now, rnd = Math.random) {
  const { lastExam = 0, examWrong = 0, lapses = 0, stability = 0, seen = false } = info;
  let p = lastExam ? Math.min(60, (now - lastExam) / DAY) : 100;
  p += examWrong * 12 + lapses * 6;
  if (!seen) p += 4; // ещё не учил — проверим, но не в первую очередь перед слабыми
  else if (stability < 3) p += 10;
  else if (stability < 10) p += 4;
  return p + rnd() * 8; // немного случайности, чтобы набор не повторялся
}

/** Выбрать n слов из списка по приоритету. */
export function pick(words, infoById, n, now = Date.now(), rnd = Math.random) {
  return words
    .map((w) => ({ w, p: priority(infoById.get(w.id) || {}, now, rnd) }))
    .sort((a, b) => b.p - a.p)
    .slice(0, n)
    .map((x) => x.w);
}

/** Сводка по словам из прошлых экзаменов и карточек перевода. */
async function wordInfo() {
  const info = new Map();
  const get = (id) => { if (!info.has(id)) info.set(id, {}); return info.get(id); };
  for (const ex of await db.all('exams')) {
    for (const it of ex.items || []) {
      const i = get(it.wordId);
      i.lastExam = Math.max(i.lastExam || 0, ex.ts);
      if (!it.ok) i.examWrong = (i.examWrong || 0) + 1;
    }
  }
  for (const c of await db.all('cards')) {
    if (c.mode !== 'translate') continue;
    const i = get(c.wordId);
    i.lapses = (i.lapses || 0) + (c.lapses || 0);
    if (c.state !== 'new') {
      i.seen = true;
      i.stability = i.stability == null ? c.stability : Math.min(i.stability, c.stability);
    }
  }
  return info;
}

/**
 * Собрать вопросы.
 * @param {string[]} deckIds
 * @param {number} perDeck  сколько слов из каждой колоды (0 = все)
 * @param {'ru2fr'|'fr2ru'|'mix'} dir
 */
export async function buildExam(deckIds, perDeck, dir) {
  const info = await wordInfo();
  const now = Date.now();
  const questions = [];
  for (const deckId of deckIds) {
    const ws = (await liveWords()).filter((w) => w.deckId === deckId);
    const chosen = perDeck ? pick(ws, info, perDeck, now) : ws;
    for (const w of chosen) {
      const d = dir === 'mix' ? (Math.random() < 0.5 ? 'ru2fr' : 'fr2ru') : dir;
      questions.push({ wordId: w.id, deckId, dir: d });
    }
  }
  // Перемешать, чтобы колоды шли вперемешку.
  for (let i = questions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [questions[i], questions[j]] = [questions[j], questions[i]];
  }
  return questions;
}

export async function saveExam(exam) {
  await db.put('exams', exam);
  return exam;
}

export async function history() {
  return (await db.all('exams')).sort((a, b) => b.ts - a.ts);
}

/** Отправить слова на повторение: карточки перевода становятся «к повтору» прямо сейчас. */
export async function sendToReview(wordIds) {
  const set = new Set(wordIds);
  const cards = (await db.all('cards')).filter((c) => set.has(c.wordId) && c.mode === 'translate' && c.state !== 'new');
  for (const c of cards) c.due = Date.now();
  if (cards.length) await db.put('cards', cards);
  return cards.length;
}

/**
 * Агрегаты по истории: точность по колодам и группам (с учётом только последних N экзаменов),
 * типы ошибок, динамика результата.
 */
export function aggregate(exams, { last = 10 } = {}) {
  const recent = exams.slice(0, last);
  const byDeck = new Map();
  const errors = {};
  for (const ex of recent) {
    for (const it of ex.items || []) {
      const d = byDeck.get(it.deckId) || { deckId: it.deckId, asked: 0, ok: 0 };
      d.asked++; if (it.ok) d.ok++;
      byDeck.set(it.deckId, d);
      for (const e of it.errors || []) if (e !== 'wrong') errors[e] = (errors[e] || 0) + 1;
    }
  }
  const decks = [...byDeck.values()].map((d) => ({ ...d, pct: d.asked ? Math.round((100 * d.ok) / d.asked) : 0 }))
    .sort((a, b) => a.pct - b.pct || b.asked - a.asked);
  const trend = exams.slice(0, 12).reverse().map((e) => e.score);
  return { decks, errors, trend };
}
