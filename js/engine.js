// Ядро: из конспекта и словаря собирает упражнения, ведёт повторение и статистику.
// Упражнение (item) — обычный объект, экран тренировки не знает, откуда он взялся.
import * as db from './db.js';
import { newCardState, schedule, dayStart } from './srs.js';
import { check } from './check.js';
import { makeCloze } from './context.js';
import { conj, verb, subject, withSubject, derive, diagnose, participle, TENSES, PERSONS } from './conj.js';
import { NODES, node, GOV } from '../content/grammar.js';
import { DECKS, GENDER } from '../content/decks.js';

export const DEFAULTS = { newPerDay: 12, batch: 20 };
export const settings = () => ({ ...DEFAULTS, ...db.getMeta('settings', {}) });

// ───────── данные ─────────
/** Встроенные колоды. updatedAt = 1: любая правка пользователя новее. */
export async function seed() {
  const ds = [], ws = [];
  DECKS.forEach((d, i) => {
    if (!db.has('decks', d.id)) ds.push({ id: d.id, name: d.name, level: d.level, kind: d.kind, order: i, updatedAt: 1 });
    d.words.forEach((w, k) => {
      const id = d.id + '-' + hash(w.fr);
      if (!db.has('words', id)) ws.push({ id, deckId: d.id, order: k, ...w, g: GENDER[w.fr] || '', updatedAt: 1 });
    });
  });
  if (ds.length) await db.put('decks', ds, { stamp: false });
  if (ws.length) await db.put('words', ws, { stamp: false });
}
export function hash(s) {
  let h = 5381;
  for (const c of s) h = ((h * 33) ^ c.codePointAt(0)) >>> 0;
  return h.toString(36);
}
const byOrder = (a, b) => (a.order ?? 1e6) - (b.order ?? 1e6) || (a.createdAt || 0) - (b.createdAt || 0);
export const decks = () => db.all('decks').filter((d) => !d.trashedAt).sort(byOrder);
export const words = (deckId) => db.all('words').filter((w) => w.deckId === deckId && !w.trashedAt).sort(byOrder);
export function allWords() {
  const ok = new Set(decks().map((d) => d.id));
  return db.all('words').filter((w) => !w.trashedAt && ok.has(w.deckId));
}
export const nodeState = (id) => db.get('nodes', id) || { id };
export const setNode = (id, patch) => db.put('nodes', { ...nodeState(id), ...patch });

export function genderOf(w) {
  if (w.g) return w.g;
  const m = w.fr.match(/^(le|la|un|une) /i);
  return m ? (/^(le|un)$/i.test(m[1]) ? 'm' : 'f') : '';
}
const bare = (fr) => fr.split(';')[0].replace(/^(le |la |les |l'|l’|un |une )/i, '').trim();
export const isNoun = (w) => /^(le |la |l'|l’|un |une )/i.test(w.fr) && !!genderOf(w);

const F_END = ['tion', 'sion', 'té', 'ette', 'ure', 'ie', 'ée', 'ence', 'ance', 'elle', 'ille', 'ière', 'eur', 'ade'];
const M_END = ['age', 'ment', 'eau', 'isme', 'oir', 'et', 'er', 'on', 'al'];
export function genderRule(w) {
  const n = bare(w.fr).split(' ')[0], g = genderOf(w);
  const f = F_END.filter((e) => n.endsWith(e)).sort((a, b) => b.length - a.length)[0];
  const m = M_END.filter((e) => n.endsWith(e)).sort((a, b) => b.length - a.length)[0];
  if (g === 'f' && f && !(m && m.length > f.length)) return `-${f} обычно женского рода`;
  if (g === 'm' && m && !(f && f.length > m.length)) return `-${m} обычно мужского рода`;
  return g === 'f' ? 'женский род, запомнить' : 'мужской род, запомнить';
}

// ───────── упражнения ─────────
/** Лестница слова: узнать → написать → вставить в предложение. Ступень открывает следующую. */
export function stages(w) {
  const phrase = db.get('decks', w.deckId)?.kind === 'phrases';
  return [phrase ? null : 'fr2ru', 'ru2fr', makeCloze(w.fr, w.example) ? 'ctx' : null].filter(Boolean);
}
export const STAGE = { fr2ru: 'FR → RU', ru2fr: 'RU → FR', ctx: 'Контекст', image: 'Образы', audio: 'На слух' };

export function wordItem(w, stage) {
  const deck = db.get('decks', w.deckId);
  const base = { id: `w:${w.id}:${stage}`, kind: 'word', deckId: w.deckId, wordId: w.id, tags: [deck?.name || '', STAGE[stage]], lang: 'fr', say: w.fr.split(';')[0], reveal: { fr: w.fr, ru: w.ru, ex: w.example, note: w.notes } };
  if (stage === 'fr2ru') return { ...base, prompt: { type: 'text', text: w.fr, lang: 'fr' }, lang: 'ru', answers: [w.ru] };
  if (stage === 'ru2fr') return { ...base, prompt: { type: 'text', text: w.ru, lang: 'ru', sub: w.notes }, answers: [w.fr] };
  if (stage === 'image') return { ...base, prompt: { type: 'image', text: w.img }, answers: [w.fr], hint: w.ru };
  if (stage === 'audio') return { ...base, prompt: { type: 'audio', text: base.say }, answers: [w.fr], hint: w.ru };
  const c = makeCloze(w.fr, w.example);
  return c && { ...base, prompt: { type: 'gap', before: c.before, after: c.after, len: c.answer.length }, answers: [c.answer], hint: w.ru, say: w.example, reveal: { ...base.reveal, gap: [c.before, c.answer, c.after], ex: '' } };
}

export function genreItem(w) {
  const g = genderOf(w), noun = bare(w.fr), el = /^(l'|l’)/i.test(w.fr);
  const right = g === 'm' ? 'un' : 'une';
  return {
    id: 'g:' + w.id, kind: 'genre', node: 'genre', wordId: w.id, tags: ['Род'], lang: 'fr', say: w.fr.split(';')[0],
    prompt: { type: 'gap', before: '', after: ' ' + noun, len: 4 }, cue: w.ru,
    answers: el ? [right] : g === 'm' ? ['le', 'un'] : ['la', 'une'],
    placeholder: el ? 'un / une' : 'le / la',
    retry: el ? (x) => (/^l['’]?$/.test(x) ? "l' не показывает род. Напиши un или une" : null) : null,
    diag: () => ({ type: 'article', msg: genderRule(w) }),
    reveal: { gap: ['', el ? right : g === 'm' ? 'le' : 'la', ' ' + noun], ru: w.ru, note: genderRule(w) },
  };
}

const PICK = { impv: [1, 3, 4] };
export function formItem(tense, inf, nodeId, p = null, g = null) {
  const v = verb(inf), ps = PICK[tense] || [0, 1, 2, 3, 4, 5];
  p ??= ps[Math.floor(Math.random() * ps.length)];
  g ??= v.aux === 'être' && (tense === 'pc' || tense === 'pqp') && Math.random() < 0.5 ? 'f' : 'm';
  if (p !== 2 && p !== 5) g = 'm';
  const f = conj(inf, tense, p, g);
  if (!f) return null;
  return {
    id: `f:${tense}:${inf}`, kind: 'form', node: nodeId, tags: [TENSES[tense]], lang: 'fr', say: withSubject(p, f.text, tense, g),
    prompt: { type: 'form', subj: subject(p, f.text, tense, g), inf, ru: v.ru, impv: tense === 'impv' },
    answers: [...f.accept, ...f.accept.map((a) => withSubject(p, a, tense, g)), ...(tense === 'subj' ? f.accept.map((a) => withSubject(p, a, 'pres', g)) : [])],
    diag: (x) => diagnose(inf, tense, p, g, x.replace(/^(que |qu')?(j'|(je|tu|il|elle|nous|vous|ils|elles) (?=\S+))/i, (m, q, s) => (v.refl && /^(nous|vous) /i.test(s) && x.split(' ').length < 3 ? m : ''))),
    reveal: { subj: subject(p, f.text, tense, g), segs: f.segs, steps: derive(inf, tense, p, g) },
    form: { tense, inf, p, g },
  };
}
export function ppItem(inf) {
  const v = verb(inf);
  return {
    id: 'pp:' + inf, kind: 'form', node: 'pp', tags: ['Participe passé'], lang: 'fr', say: participle(v),
    prompt: { type: 'form', subj: '', inf, ru: v.ru }, answers: [participle(v)],
    diag: () => ({ type: 'participle', msg: '' }), reveal: { fr: participle(v), ru: `${inf}: ${v.ru}` },
  };
}
export function parseGap(src) {
  const [fr, ru, cue] = src.split('|');
  const m = fr.match(/^(.*?)\[([^\]]+)\](.*)$/);
  return { before: m[1], answers: m[2].split('/'), after: m[3], ru, cue };
}
export function gapItem(nodeId, src) {
  const g = parseGap(src);
  return {
    id: `x:${nodeId}:${hash(src.split('|')[0])}`, kind: 'gap', node: nodeId, tags: [node(nodeId).t], lang: 'fr', say: g.before + g.answers[0] + g.after,
    prompt: { type: 'gap', before: g.before, after: g.after, len: g.answers[0].length }, ru: g.ru, cue: g.cue, answers: g.answers,
    diag: () => ({ type: 'rule', msg: '' }), reveal: { gap: [g.before, g.answers[0], g.after], ru: g.ru },
  };
}
export function govItem(x) {
  const g = parseGap(x.ex + '|' + x.exRu + '|' + x.v), zero = g.answers[0] === '0';
  return {
    id: 'p:' + x.id, kind: 'gov', node: 'gov', tags: ['Управление'], lang: 'fr', say: (g.before + (zero ? '' : g.answers[0]) + g.after).replace(/ {2}/g, ' '),
    prompt: { type: 'gap', before: g.before, after: g.after, len: 3 }, ru: g.ru, cue: x.v,
    answers: zero ? ['0', '-', '∅', 'нет'] : g.answers, placeholder: 'предлог или 0, если его нет',
    diag: () => ({ type: 'preposition', msg: zero ? `${x.v}: предлога нет` : `${x.v} → ${x.prep}` }),
    reveal: { gap: zero ? [g.before.trimEnd(), '', g.after] : [g.before, g.answers[0], g.after], ru: g.ru, note: `${x.v} ${x.prep || '∅'} — ${x.ru}` },
  };
}

/** Слова для тренировки рода: из активных колод, сначала те, где путал артикль. */
function genreWords() {
  const act = new Set(decks().filter((d) => d.active).map((d) => d.id));
  const bad = new Map();
  for (const r of db.all('reviews')) if (r.wordId && r.errors?.includes('article')) bad.set(r.wordId, (bad.get(r.wordId) || 0) + 1);
  const pool = allWords().filter((w) => isNoun(w) && (act.size ? act.has(w.deckId) || bad.has(w.id) : w.deckId === 'b-kitchen'));
  return pool.sort((a, b) => (bad.get(b.id) || 0) - (bad.get(a.id) || 0));
}
/** Все упражнения узла: формы и предложения вперемешку. */
export function nodeItems(id) {
  const n = node(id), forms = [], gaps = (n.gaps || []).map((g) => () => gapItem(id, g));
  const ids = (n.gaps || []).map((g) => `x:${id}:${hash(g.split('|')[0])}`);
  if (n.tense) for (const v of n.verbs) forms.push({ id: `f:${n.tense}:${v}`, make: () => formItem(n.tense, v, id) });
  if (n.pp) for (const v of n.pp) forms.push({ id: 'pp:' + v, make: () => ppItem(v) });
  if (n.gov) for (const x of GOV) forms.push({ id: 'p:' + x.id, make: () => govItem(x) });
  if (n.genre) for (const w of genreWords()) forms.push({ id: 'g:' + w.id, make: () => genreItem(w) });
  const out = [], gg = gaps.map((make, i) => ({ id: ids[i], make }));
  for (let i = 0; i < Math.max(forms.length, gg.length); i++) { if (forms[i]) out.push(forms[i]); if (gg[i]) out.push(gg[i]); }
  return out;
}
export function deckItems(deckId, mode = null) {
  const out = [];
  for (const w of words(deckId)) {
    for (const st of mode === 'image' ? (w.img ? ['image'] : []) : mode === 'audio' ? ['audio'] : mode === 'word' ? stages(w).filter((s) => s !== 'ctx') : mode === 'ctx' ? stages(w).filter((s) => s === 'ctx') : stages(w)) out.push({ id: `w:${w.id}:${st}`, w, st, make: () => wordItem(w, st) });
  }
  return out;
}

// ───────── повторение ─────────
export const card = (id) => db.get('cards', id);
const isDue = (c, now) => c && c.due <= now;
export function newToday() {
  const since = dayStart();
  return db.all('reviews').filter((r) => r.ts >= since && r.wasNew).length;
}
/** Открыта ли ступень слова: предыдущая уже ушла в долгий интервал. */
function unlocked(w, st) {
  const list = stages(w), i = list.indexOf(st);
  return i === 0 || card(`w:${w.id}:${list[i - 1]}`)?.state === 'review';
}
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const srcKey = (x) => (x.w ? x.w.id : x.id);
/** Одно и то же слово не идёт подряд. */
function spread(q) {
  for (let i = 1; i < q.length; i++) if (srcKey(q[i]) === srcKey(q[i - 1])) { const j = q.findIndex((x, k) => k > i && srcKey(x) !== srcKey(q[i - 1])); if (j > 0) [q[i], q[j]] = [q[j], q[i]]; }
  return q;
}

/** План на сегодня: что повторить и что нового. */
export function plan() {
  const now = Date.now(), s = settings();
  const ruleItems = NODES.filter((n) => nodeState(n.id).started).flatMap((n) => nodeItems(n.id));
  const deckIt = decks().filter((d) => d.active).flatMap((d) => deckItems(d.id));
  const everything = [...new Map([...ruleItems, ...deckIt].map((x) => [x.id, x])).values()];
  const due = everything.filter((x) => isDue(card(x.id), now)).sort((a, b) => card(a.id).due - card(b.id).due);
  const left = Math.max(0, s.newPerDay - newToday());
  const nr = ruleItems.filter((x) => !card(x.id));
  const nw = deckIt.filter((x) => !card(x.id) && unlocked(x.w, x.st)).sort((a, b) => stages(b.w).indexOf(b.st) - stages(a.w).indexOf(a.st));
  const fresh = [];
  for (let i = 0; fresh.length < left && (i < nr.length || i < nw.length); i++) { if (nw[i]) fresh.push(nw[i]); if (nr[i] && fresh.length < left) fresh.push(nr[i]); }
  return { due, fresh };
}
export function todayQueue() {
  const { due, fresh } = plan(), n = settings().batch;
  const take = due.slice(0, Math.max(n - fresh.length, Math.ceil(n * 0.6)));
  return spread(shuffle([...take, ...fresh.slice(0, n - take.length)]));
}
/** Тренировка одного узла или колоды: сначала пора, потом новое, потом самое слабое. */
export function focusQueue(items, n = 12) {
  const now = Date.now();
  const due = items.filter((x) => isDue(card(x.id), now)), fresh = items.filter((x) => !card(x.id));
  const rest = items.filter((x) => card(x.id) && !isDue(card(x.id), now)).sort((a, b) => card(a.id).stability - card(b.id).stability);
  return spread(shuffle([...due, ...fresh, ...rest].slice(0, n)));
}

/** Проверка ответа. verdict: ok | accent | typo | wrong */
export function evaluate(item, input) {
  const again = item.retry?.(input.trim().toLowerCase());
  if (again) return { again };
  const r = check(input, item.answers.join(';'), item.lang);
  let verdict = r.verdict === 'correct' ? 'ok' : r.verdict;
  if (verdict === 'ok') return { verdict, ops: [], errors: [], msg: '' };
  const errors = r.errors.filter((e) => e !== 'wrong');
  if (item.kind === 'word') return { verdict, ops: r.ops, errors, msg: verdict === 'typo' && errors.includes('article') ? 'Не тот артикль' : '' };
  if (verdict === 'accent') return { verdict, ops: r.ops, errors: ['accent'], msg: '' };
  const d = item.diag?.(input) || { type: 'rule', msg: '' };
  return { verdict: 'wrong', ops: item.kind === 'form' ? r.ops : [], errors: [d.type], msg: d.msg };
}
export const gradeOf = (verdict, peeked) => (verdict === 'ok' ? (peeked ? 2 : 3) : verdict === 'accent' ? 2 : 1);

/** Свободные режимы (образы, на слух) расписание не меняют, только пишутся в журнал. */
const FREE = /:(image|audio)$/;
export async function record(item, grade, meta) {
  const now = Date.now(), old = card(item.id) || { id: item.id, ...newCardState() };
  const free = FREE.test(item.id);
  const next = schedule(old, grade, now);
  if (!free) await db.put('cards', next);
  await db.put('reviews', {
    id: db.uid(), cardId: item.id, ts: now, grade, wasNew: !free && old.state === 'new',
    node: item.node, deckId: item.deckId, wordId: item.wordId, answer: meta.answer, verdict: meta.verdict, errors: meta.errors || [], peeked: !!meta.peeked,
  });
  return next;
}

// ───────── прогресс ─────────
const weight = (c) => (!c ? 0 : c.state !== 'review' ? 0.3 : c.stability >= 10 ? 1 : 0.7);
export function progress(items) {
  if (!items.length) return 0;
  return Math.round((100 * items.reduce((s, x) => s + weight(card(x.id)), 0)) / items.length);
}
export const nodeProgress = (id) => (nodeState(id).known ? 100 : progress(nodeItems(id)));
export const deckProgress = (id) => progress(deckItems(id));
/** Ступень слова 0…3 для точек в списке. */
export const wordLevel = (w) => stages(w).filter((st) => card(`w:${w.id}:${st}`)?.state === 'review').length;

/** Следующее правило: всё, на что оно опирается, уже начато или известно. */
export function nextNode(also = new Set()) {
  const ok = (id) => { if (also.has(id)) return true; const s = nodeState(id); return s.known || s.started; };
  const free = NODES.filter((n) => !ok(n.id) && [n.up, ...(n.also || [])].filter(Boolean).every(ok));
  return free.sort((a, b) => a.lv.localeCompare(b.lv) || NODES.indexOf(a) - NODES.indexOf(b))[0] || null;
}
/** Точность по узлам и колодам за период; слабые сверху. */
export function weak(days = 30, min = 4) {
  const since = Date.now() - days * 86400000, m = new Map();
  for (const r of db.all('reviews')) {
    if (r.ts < since) continue;
    const add = (key, bad) => { const x = m.get(key) || { key, n: 0, bad: 0 }; x.n++; if (bad) x.bad++; m.set(key, x); };
    if (r.node) add('n:' + r.node, r.grade === 1);
    else if (r.deckId) add('d:' + r.deckId, r.grade === 1);
    if (r.errors?.includes('article') && r.node !== 'genre') { const x = m.get('n:genre') || { key: 'n:genre', n: 0, bad: 0 }; x.n++; x.bad++; m.set('n:genre', x); }
  }
  return [...m.values()].filter((x) => x.n >= min && (x.key[0] === 'n' ? node(x.key.slice(2)) : db.get('decks', x.key.slice(2)))).map((x) => ({ ...x, pct: Math.round((100 * (x.n - x.bad)) / x.n) })).sort((a, b) => a.pct - b.pct);
}
export const ERRORS = {
  accent: 'диакритика', spelling: 'написание', article: 'артикль, род', ending: 'окончание', stem: 'основа', tense: 'не то время',
  person: 'не то лицо', aux: 'avoir / être', participle: 'причастие', preposition: 'предлог', rule: 'правило', form: 'форма целиком',
};
export function errorCounts(days = 30) {
  const since = Date.now() - days * 86400000, by = {};
  for (const r of db.all('reviews')) if (r.ts >= since) for (const e of r.errors || []) by[e] = (by[e] || 0) + 1;
  return Object.entries(by).sort((a, b) => b[1] - a[1]);
}

// ───────── экзамен ─────────
/** n заданий из каждого раздела: сначала не проверявшиеся, затем давние и слабые. */
export function buildExam(keys, n) {
  const seen = new Map(), now = Date.now();
  for (const e of db.all('exams')) for (const it of e.items) { const x = seen.get(it.id) || { last: 0, bad: 0 }; x.last = Math.max(x.last, e.ts); if (!it.ok) x.bad++; seen.set(it.id, x); }
  const pr = (id) => { const x = seen.get(id), c = card(id); return (x ? Math.min(60, (now - x.last) / 86400000) + x.bad * 12 : 100) + (c?.lapses || 0) * 6 + (c && c.stability < 5 ? 8 : 0) + Math.random() * 8; };
  return shuffle(keys.flatMap((k) => {
    const id = k.slice(2);
    const items = k[0] === 'n' ? nodeItems(id) : words(id).map((w) => ({ id: `w:${w.id}:ru2fr`, make: () => wordItem(w, 'ru2fr') }));
    return items.map((x) => ({ x, p: pr(x.id) })).sort((a, b) => b.p - a.p).slice(0, n).map(({ x }) => ({ ...x, key: k }));
  }));
}
export const exams = () => db.all('exams').sort((a, b) => b.ts - a.ts);
/** Ошибки экзамена → в план на сегодня. */
export async function toReview(ids) {
  const rows = ids.map((id) => ({ ...(card(id) || { id, ...newCardState(), state: 'learning', stability: 0.5, difficulty: 6, lastReview: Date.now() }), due: Date.now() }));
  await db.put('cards', rows);
  for (const id of new Set(ids.map((x) => x.split(':')))) if (id[0] === 'x') await setNode(id[1], { started: true });
}
export { TENSES, PERSONS };
