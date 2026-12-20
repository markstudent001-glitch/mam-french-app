#!/usr/bin/env node
// mf — правка данных Mam French (data.json из репозитория mam-french-data) из командной строки.
// Используется Claude, чтобы добавлять/править/удалять колоды и слова прямо в данных пользователя.
// Правила те же, что в приложении: у каждой записи id + updatedAt; удаление — мягкое (deleted: true),
// чтобы синхронизация на устройствах увидела изменение. Приложение при следующей синхронизации
// сольёт эти изменения по записям (побеждает более свежий updatedAt).
//
// Использование:
//   node tools/mf.mjs <data.json> summary
//   node tools/mf.mjs <data.json> list "<колода>"
//   node tools/mf.mjs <data.json> import <файл.txt> [--deck "<имя>"] [--group "<группа>"]
//   node tools/mf.mjs <data.json> delete-deck "<колода>" [--forever ""]   (по умолчанию — в корзину)
//   node tools/mf.mjs <data.json> restore-deck "<колода>"
//   node tools/mf.mjs <data.json> rename-deck "<колода>" "<новое имя>"
//   node tools/mf.mjs <data.json> move-deck "<колода>" "<группа>|-"
//   node tools/mf.mjs <data.json> delete-word "<колода>" "<fr>" [--forever ""]
//   node tools/mf.mjs <data.json> set-word "<колода>" "<fr>" [--fr ..] [--ru ..] [--example ..] [--notes ..]
//   node tools/mf.mjs <data.json> add-word "<колода>" --fr .. --ru .. [--example ..] [--notes ..]
//   node tools/mf.mjs <data.json> rename-group "<группа>" "<новое имя>"
//   node tools/mf.mjs <data.json> delete-group "<группа>"
// Колоду можно указать по имени (без учёта регистра) или по началу id.
import { readFileSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { parseImport } from '../js/importer.js';
import { newCardState } from '../js/srs.js';

const [, , file, cmd, ...rest] = process.argv;
if (!file || !cmd) { console.error('см. комментарий в начале файла'); process.exit(2); }

// --- аргументы
const pos = [], opt = {};
for (let i = 0; i < rest.length; i++) {
  if (rest[i].startsWith('--')) opt[rest[i].slice(2)] = rest[++i];
  else pos.push(rest[i]);
}

const data = JSON.parse(readFileSync(file, 'utf8'));
for (const s of ['groups', 'decks', 'words', 'cards', 'reviews', 'exams']) data[s] ??= [];
const now = Date.now();
let tick = 0;
const stamp = () => now + tick++; // уникальные возрастающие метки в пределах одного запуска
const alive = (r) => !r.deleted;
const live = (r) => !r.deleted && !r.trashedAt; // не в корзине
const DIRS = ['ru2fr', 'fr2ru'];

function findDeck(q) {
  const ql = q.toLowerCase();
  const pool = opt.trash !== undefined ? data.decks.filter(alive) : data.decks.filter(live);
  const hits = pool.filter((d) => d.name.toLowerCase() === ql || d.id.startsWith(q));
  if (hits.length !== 1) throw new Error(hits.length ? `несколько колод «${q}»` : `колода «${q}» не найдена`);
  return hits[0];
}
function findGroup(name, create = false) {
  const g = data.groups.filter(alive).find((x) => x.name.toLowerCase() === name.toLowerCase());
  if (g || !create) return g;
  const ng = { id: randomUUID(), name, createdAt: now, updatedAt: stamp() };
  data.groups.push(ng);
  console.log(`+ группа «${name}»`);
  return ng;
}
const wordsOf = (deck) => data.words.filter(live).filter((w) => w.deckId === deck.id);
function findWord(deck, fr) {
  const w = wordsOf(deck).find((x) => x.fr.toLowerCase() === fr.toLowerCase());
  if (!w) throw new Error(`слово «${fr}» не найдено в «${deck.name}»`);
  return w;
}
function tomb(r) { r.deleted = true; r.updatedAt = stamp(); }
function addWord(deck, f) {
  // дубликат = то же французское слово в этой колоде (перевод мог быть уточнён)
  if (wordsOf(deck).some((w) => w.fr.trim().toLowerCase() === f.fr.trim().toLowerCase())) return false;
  const w = { id: randomUUID(), deckId: deck.id, createdAt: stamp(), fr: f.fr.trim(), ru: f.ru.trim(), example: (f.example || '').trim(), notes: (f.notes || '').trim() };
  w.updatedAt = w.createdAt;
  data.words.push(w);
  for (const dir of DIRS) data.cards.push({ id: randomUUID(), wordId: w.id, deckId: deck.id, mode: 'translate', dir, ...newCardState(), updatedAt: stamp() });
  // карточки «Контекст» приложение создаёт само при открытии
  return true;
}

const cmds = {
  summary() {
    const groups = data.groups.filter(alive);
    const decks = data.decks.filter(alive);
    const gname = (id) => groups.find((g) => g.id === id)?.name || '—';
    console.log(`групп: ${groups.length}, колод: ${decks.length}, слов: ${data.words.filter(alive).length}, ответов: ${data.reviews.length}, экзаменов: ${data.exams.filter(alive).length}`);
    for (const d of decks) {
      const ws = wordsOf(d);
      const started = new Set(data.cards.filter((c) => alive(c) && c.deckId === d.id && c.state !== 'new').map((c) => c.wordId)).size;
      console.log(`  [${gname(d.groupId)}] ${d.name} — ${ws.length} слов, начато ${started}${d.trashedAt ? '  [В КОРЗИНЕ]' : ''}  (id ${d.id.slice(0, 8)})`);
    }
    return false;
  },
  list() {
    const d = findDeck(pos[0]);
    for (const w of wordsOf(d)) console.log(`${w.fr}\t${w.ru}\t${w.example}\t${w.notes}`);
    return false;
  },
  import() {
    const r = parseImport(readFileSync(pos[0], 'utf8'), pos[0].split('/').pop());
    if (r.kind !== 'cards') throw new Error('для бэкапа используй merge в приложении');
    for (const pd of r.decks) {
      const name = opt.deck || pd.name;
      const gname = opt.group || pd.group;
      const g = gname ? findGroup(gname, true) : null;
      let deck = data.decks.filter(alive).find((x) => x.name.toLowerCase() === name.toLowerCase());
      if (!deck) {
        deck = { id: randomUUID(), name, createdAt: stamp(), groupId: g?.id || null };
        deck.updatedAt = deck.createdAt;
        data.decks.push(deck);
        console.log(`+ колода «${name}»${g ? ' в группе ' + g.name : ''}`);
      } else if (g && deck.groupId !== g.id) { deck.groupId = g.id; deck.updatedAt = stamp(); }
      let n = 0;
      for (const w of pd.words) if (addWord(deck, w)) n++;
      console.log(`  «${name}»: добавлено ${n} из ${pd.words.length} (дубликаты пропущены)`);
    }
    if (r.skipped) console.log(`пропущено строк: ${r.skipped}`);
  },
  // Удаление по умолчанию — в корзину (восстанавливается в приложении: Настройки → Корзина).
  // --forever "" — удалить окончательно.
  'delete-deck'() {
    const d = findDeck(pos[0]);
    if (opt.forever === undefined) { d.trashedAt = stamp(); d.updatedAt = stamp(); console.log(`→ корзина: колода «${d.name}»`); return; }
    const ws = data.words.filter(alive).filter((w) => w.deckId === d.id);
    data.cards.filter((c) => alive(c) && c.deckId === d.id).forEach(tomb);
    ws.forEach(tomb);
    tomb(d);
    console.log(`- навсегда: колода «${d.name}» и ${ws.length} слов`);
  },
  'restore-deck'() { opt.trash = ''; const d = findDeck(pos[0]); delete d.trashedAt; d.updatedAt = stamp(); console.log(`↺ «${d.name}»`); },
  'rename-deck'() { const d = findDeck(pos[0]); d.name = pos[1]; d.updatedAt = stamp(); console.log(`колода → «${pos[1]}»`); },
  'move-deck'() {
    const d = findDeck(pos[0]);
    d.groupId = pos[1] === '-' ? null : findGroup(pos[1], true).id;
    d.updatedAt = stamp();
    console.log(`«${d.name}» → ${pos[1] === '-' ? 'без группы' : pos[1]}`);
  },
  'delete-word'() {
    const d = findDeck(pos[0]);
    const w = findWord(d, pos[1]);
    if (opt.forever === undefined) { w.trashedAt = stamp(); w.updatedAt = stamp(); console.log(`→ корзина: «${w.fr}»`); return; }
    data.cards.filter((c) => alive(c) && c.wordId === w.id).forEach(tomb);
    tomb(w);
    console.log(`- навсегда: «${w.fr}»`);
  },
  'set-word'() {
    const d = findDeck(pos[0]);
    const w = findWord(d, pos[1]);
    for (const k of ['fr', 'ru', 'example', 'notes']) if (opt[k] !== undefined) w[k] = opt[k];
    w.updatedAt = stamp();
    console.log(`~ «${w.fr}» — ${w.ru}`);
  },
  'add-word'() {
    const d = findDeck(pos[0]);
    if (!opt.fr || !opt.ru) throw new Error('нужны --fr и --ru');
    console.log(addWord(d, opt) ? `+ «${opt.fr}»` : `уже есть «${opt.fr}»`);
  },
  'rename-group'() { const g = findGroup(pos[0]); if (!g) throw new Error('нет группы'); g.name = pos[1]; g.updatedAt = stamp(); },
  'delete-group'() {
    const g = findGroup(pos[0]); if (!g) throw new Error('нет группы');
    data.decks.filter((d) => alive(d) && d.groupId === g.id).forEach((d) => { d.groupId = null; d.updatedAt = stamp(); });
    tomb(g);
  },
};

if (!cmds[cmd]) { console.error('неизвестная команда: ' + cmd); process.exit(2); }
try {
  const changed = cmds[cmd]() !== false;
  if (changed) {
    data.exportedAt = new Date(now).toISOString();
    data.device = 'claude';
    writeFileSync(file, JSON.stringify(data));
  }
} catch (e) { console.error('ошибка: ' + e.message); process.exit(1); }
