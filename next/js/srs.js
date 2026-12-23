// Интервальное повторение по FSRS-4.5 (Free Spaced Repetition Scheduler).
// Состояние карточки: { state, stability, difficulty, due, reps, lapses, lastReview }
//   state: 'new' | 'learning' | 'review'
// Оценки: 1 Again (не вспомнил), 2 Hard (с трудом), 3 Good, 4 Easy.

const W = [0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474,
  0.1367, 1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755];
const DECAY = -0.5;
const FACTOR = 19 / 81; // при таком множителе R(t=S) = 0.9
const DAY = 86400000;
const MIN = 60000;

export const DEFAULT_RETENTION = 0.9;
export const MAX_INTERVAL_DAYS = 365;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/** Вероятность вспомнить через t дней при стабильности S. */
export function retrievability(tDays, S) {
  return Math.pow(1 + FACTOR * tDays / S, DECAY);
}

export function intervalDays(S, retention = DEFAULT_RETENTION) {
  const i = (S / FACTOR) * (Math.pow(retention, 1 / DECAY) - 1);
  return clamp(Math.round(i), 1, MAX_INTERVAL_DAYS);
}

const initS = (g) => W[g - 1];
const initD = (g) => clamp(W[4] - (g - 3) * W[5], 1, 10);

function nextD(D, g) {
  const d = D - W[6] * (g - 3);
  return clamp(W[7] * initD(3) + (1 - W[7]) * d, 1, 10); // возврат к среднему
}

function recallS(D, S, R, g) {
  const hard = g === 2 ? W[15] : 1;
  const easy = g === 4 ? W[16] : 1;
  return S * (Math.exp(W[8]) * (11 - D) * Math.pow(S, -W[9]) * (Math.exp(W[10] * (1 - R)) - 1) * hard * easy + 1);
}

function forgetS(D, S, R) {
  return Math.min(S, W[11] * Math.pow(D, -W[12]) * (Math.pow(S + 1, W[13]) - 1) * Math.exp(W[14] * (1 - R)));
}

export function newCardState() {
  return { state: 'new', stability: 0, difficulty: 0, due: 0, reps: 0, lapses: 0, lastReview: 0 };
}

/**
 * Применить оценку к состоянию карточки.
 * Короткие шаги внутри дня (learning): Again → 1 мин, Hard → 5 мин,
 * дальше карточка уходит в режим «review» с интервалом в днях.
 */
export function schedule(card, grade, now = Date.now(), retention = DEFAULT_RETENTION) {
  const c = { ...card };
  const elapsed = c.lastReview ? (now - c.lastReview) / DAY : 0;
  if (c.state === 'new') {
    c.stability = initS(grade);
    c.difficulty = initD(grade);
  } else {
    const R = retrievability(Math.max(elapsed, 0), c.stability);
    c.difficulty = nextD(c.difficulty, grade);
    if (c.state === 'learning' && elapsed < 1) {
      // повтор в тот же день: стабильность меняется мягко
      c.stability = grade === 1 ? Math.max(0.1, c.stability * 0.5) : c.stability * Math.exp(0.6 * (grade - 3 + 0.3));
    } else {
      c.stability = grade === 1 ? forgetS(c.difficulty, c.stability, R) : recallS(c.difficulty, c.stability, R, grade);
    }
  }
  c.reps += 1;
  c.lastReview = now;
  if (grade === 1) {
    if (c.state === 'review') c.lapses += 1;
    c.state = 'learning';
    c.due = now + 1 * MIN;
  } else if (grade === 2 && c.state !== 'review') {
    c.state = 'learning';
    c.due = now + 5 * MIN;
  } else {
    c.state = 'review';
    c.due = now + intervalDays(c.stability, retention) * DAY;
  }
  return c;
}

/** Человекочитаемый интервал до следующего показа. */
export function humanInterval(ms) {
  if (ms < 60 * MIN) return Math.max(1, Math.round(ms / MIN)) + ' мин';
  if (ms < DAY) return Math.round(ms / (60 * MIN)) + ' ч';
  const d = Math.round(ms / DAY);
  if (d < 31) return d + ' дн';
  if (d < 365) return Math.round(d / 30) + ' мес';
  return (d / 365).toFixed(1) + ' г';
}

/** Начало «учебного дня» (сброс в 4:00 ночи, как в Anki). */
export function dayStart(now = Date.now()) {
  const d = new Date(now);
  if (d.getHours() < 4) d.setDate(d.getDate() - 1);
  d.setHours(4, 0, 0, 0);
  return d.getTime();
}
