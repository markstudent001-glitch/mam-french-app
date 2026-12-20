import { test } from 'node:test';
import assert from 'node:assert/strict';
import { schedule, newCardState, intervalDays } from '../js/srs.js';
const DAY = 86400000;
test('новая карточка: Good → дни, Again → минуты', () => {
  const now = Date.UTC(2026, 0, 1);
  const g = schedule(newCardState(), 3, now);
  assert.equal(g.state, 'review');
  assert.ok(g.due - now >= 3 * DAY);
  const a = schedule(newCardState(), 1, now);
  assert.equal(a.state, 'learning');
  assert.ok(a.due - now < 5 * 60000);
});
test('интервал растёт при успешных повторах', () => {
  let c = newCardState(), t = Date.UTC(2026, 0, 1), prev = 0;
  for (let i = 0; i < 5; i++) {
    c = schedule(c, 3, t);
    const iv = c.due - t;
    assert.ok(iv > prev, `step ${i}`);
    prev = iv; t = c.due;
  }
});
test('провал после повторения: lapse и короткий шаг', () => {
  let c = schedule(newCardState(), 3, 0);
  c = schedule(c, 1, c.due);
  assert.equal(c.lapses, 1);
  assert.equal(c.state, 'learning');
});
test('интервал при S=10 ≈ 10 дней (R=0.9)', () => assert.equal(intervalDays(10), 10));
