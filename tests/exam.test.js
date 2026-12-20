import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pick, aggregate } from '../js/exam.js';

const DAY = 86400000;
const now = 100 * DAY;
const rnd = () => 0;
const W = (id) => ({ id });

test('сначала слова, которых не было на экзаменах', () => {
  const info = new Map([['a', { lastExam: now - DAY, seen: true, stability: 20 }], ['b', {}], ['c', { lastExam: now - 2 * DAY, seen: true, stability: 20 }]]);
  assert.deepEqual(pick([W('a'), W('b'), W('c')], info, 1, now, rnd).map((w) => w.id), ['b']);
});
test('ротация: давно проверенные раньше недавних', () => {
  const info = new Map([['a', { lastExam: now - DAY, seen: true, stability: 20 }], ['c', { lastExam: now - 30 * DAY, seen: true, stability: 20 }]]);
  assert.equal(pick([W('a'), W('c')], info, 1, now, rnd)[0].id, 'c');
});
test('ошибки на прошлых экзаменах поднимают слово', () => {
  const info = new Map([['a', { lastExam: now - 5 * DAY, examWrong: 2, seen: true, stability: 20 }], ['c', { lastExam: now - 10 * DAY, seen: true, stability: 20 }]]);
  assert.equal(pick([W('a'), W('c')], info, 1, now, rnd)[0].id, 'a');
});
test('полный обход колоды за несколько экзаменов', () => {
  const words = Array.from({ length: 20 }, (_, i) => W('w' + i));
  const info = new Map();
  const seen = new Set();
  let t = now;
  for (let k = 0; k < 4; k++) {
    for (const w of pick(words, info, 5, t, Math.random)) { seen.add(w.id); info.set(w.id, { lastExam: t, seen: true, stability: 20 }); }
    t += DAY;
  }
  assert.equal(seen.size, 20);
});
test('агрегат: худшая колода первой', () => {
  const exams = [{ ts: 2, score: 50, items: [{ deckId: 'x', ok: false, errors: ['accent'] }, { deckId: 'y', ok: true }] }];
  const a = aggregate(exams);
  assert.equal(a.decks[0].deckId, 'x');
  assert.equal(a.errors.accent, 1);
  assert.deepEqual(a.trend, [50]);
});
