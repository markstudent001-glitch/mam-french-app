// Экраны и навигация. Четыре раздела: Сегодня, Схема, Словарь, Прогресс.
import { h, icon, toast, modal, confirmDialog, accentBar, download, pickFile, rich, mixed, speak, canSpeak } from './ui.js';
import * as db from './db.js';
import * as E from './engine.js';
import * as sync from './sync.js';
import { runner, segs, stepsView, saveExam } from './run.js';
import { NODES, SECTIONS, GOV, node, children } from '../content/grammar.js';
import { VERBS, verb, conj, subject, derive, participle, lookup, TENSES, PERSONS } from './conj.js';
import { skyView } from './sky.js';
import { parseImport } from './importer.js';
import { t, getLang, setLang } from './i18n.js';

export const VERSION = 'next 1.2.1';
const main = document.getElementById('main'), nav = document.getElementById('nav');
const mem = {}; // выбранные вкладки и фильтры живут до закрытия
let job = null; // текущая тренировка
let lastHash = '#/';
let path = '#/'; // в превью адресная строка не меняется, путь живёт здесь
const here = () => (globalThis.PREVIEW ? path : decodeURIComponent(location.hash || '#/'));

// ───────── навигация ─────────
const TABS = [['#/', 'today', 'Сегодня'], ['#/map', 'map', 'Схема'], ['#/dict', 'dict', 'Словарь'], ['#/progress', 'chart', 'Прогресс']];
const ROUTES = [
  [/^#\/$/, home, 0], [/^#\/map$/, map, 1], [/^#\/rule\/(.+)$/, rule, 1], [/^#\/dict$/, dict, 2], [/^#\/deck\/(.+)$/, deck, 2], [/^#\/verb\/(.+)$/, verbView, 2],
  [/^#\/progress$/, progress, 3], [/^#\/exam$/, examSetup, 3], [/^#\/exam\/(.+)$/, examView, 3], [/^#\/settings$/, settingsView, 3], [/^#\/trash$/, trash, 3], [/^#\/run$/, run, -1],
];
function render(keep = false) {
  const hash = here();
  for (const [re, fn, tab] of ROUTES) {
    const m = hash.match(re);
    if (!m) continue;
    document.body.classList.toggle('busy', tab === -1);
    document.body.classList.remove('sky'); barColor();
    nav.replaceChildren(h('div', { class: 'brand' }, 'Mam French'), ...TABS.map(([href, ic, label], i) => h('a', { href, onclick: () => { job = null; }, class: i === tab ? 'on' : '', 'aria-current': i === tab ? 'page' : null }, icon(ic), t(label))));
    const y = window.scrollY;
    main.replaceChildren(...[fn(m[1])].flat().filter(Boolean));
    window.scrollTo(0, keep === true ? y : 0);
    if (tab !== -1 && !job) lastHash = hash;
    if (tab === -1) main.querySelector('.answer')?.focus();
    return;
  }
  go('#/');
}
const go = (hash) => { if (globalThis.PREVIEW) { path = decodeURIComponent(hash); render(); } else if (decodeURIComponent(location.hash) === hash) render(); else location.hash = hash; };
if (globalThis.PREVIEW) document.addEventListener('click', (e) => { const a = e.target.closest?.('a[href^="#/"]'); if (a) { e.preventDefault(); go(a.getAttribute('href')); } });
const backLink = (href, label) => h('a', { class: 'back', href }, icon('back'), label);
const li = (attrs, ...kids) => h(attrs.href ? 'a' : 'button', { ...attrs, class: 'li ' + (attrs.class || '') }, ...kids);
const bar = (p) => h('div', { class: 'bar' }, h('i', { style: { width: p + '%' } }));
function seg(options, value, onPick) {
  return h('div', { class: 'seg', role: 'radiogroup' }, options.map(([v, label]) => h('button', { class: v === value ? 'on' : '', role: 'radio', 'aria-checked': String(v === value), onclick: () => onPick(v) }, label)));
}
const nameOf = (key) => (key[0] === 'n' ? node(key.slice(2))?.t : db.get('decks', key.slice(2))?.name) || '';
const frIf = (key) => (key[0] === 'n' && /^[A-Za-zÀ-ÿ]/.test(nameOf(key)) ? 'fr' : null);
const title = (n) => h('span', {}, mixed(n.t));

function start(queue, opts = {}) {
  if (!queue.length) return toast(t('Для этого режима нет подходящих слов'));
  job = { queue, from: lastHash, ...opts };
  go('#/run');
}
function run() {
  if (!job) { setTimeout(() => go('#/')); return null; }
  const j = job;
  return runner({
    queue: j.queue, exam: j.exam, exit: () => { job = null; go(j.from); },
    onDone: async (log) => {
      if (j.exam) { job = null; const e = await saveExam(log, j.exam); return go('#/exam/' + e.id); }
      finish(log, j);
    },
  });
}
function finish(log, j) {
  job = null;
  const first = [...new Map([...log].reverse().map((x) => [x.id, x])).values()];
  const ok = first.filter((x) => x.ok).length, bad = first.filter((x) => !x.ok);
  main.replaceChildren(h('div', { class: 'run' },
    h('div', { class: 'run-mid', style: { paddingTop: '12vh' } },
      h('div', { class: 'end-n num' }, `${ok} / ${first.length}`), h('p', { class: 'muted' }, t('верно')),
      bad.length ? [h('h2', {}, t('Ошибки')), h('div', { class: 'list' }, bad.map((x) => h('div', { class: 'li' }, h('div', { class: 'grow' }, h('div', { lang: 'fr' }, x.expected), h('div', { class: 'small muted' }, x.answer || '—')))))] : h('p', { style: { marginTop: '16px' } }, t('Без ошибок'))),
    h('div', { class: 'run-bot' },
      h('button', { class: 'btn ghost', onclick: () => { job = null; go(j.from); } }, t('Готово')),
      j.again ? h('button', { class: 'btn primary', onclick: () => { job = null; const q = j.again(); if (q.length) { job = { ...j, queue: q }; render(); } else go(j.from); } }, t('Продолжить')) : null)));
}

// ───────── Сегодня ─────────
function home() {
  const begun = db.all('nodes').some((n) => n.started || n.known) || db.all('reviews').length;
  if (!begun) return onboarding();
  const { due, fresh } = E.plan(), n = due.length + fresh.length, next = E.nextNode(), w = E.weak().find((x) => x.pct < 80);
  return h('div', {},
    n ? [
      h('div', { class: 'today-n' }, n),
      h('div', { class: 'today-split' }, h('span', {}, t('Повторить'), ' ', h('b', {}, due.length)), h('span', {}, t('Новое'), ' ', h('b', {}, fresh.length))),
      h('button', { class: 'btn primary wide', onclick: () => start(E.todayQueue(), { again: E.todayQueue }) }, t('Начать')),
    ] : h('h1', {}, t('На сегодня всё')),
    next ? h('section', { class: 'next' }, h('h2', {}, t('Следующее правило')), h('div', { class: 'list' }, li({ href: '#/rule/' + next.id }, h('div', { class: 'grow' }, title(next), h('div', { class: 'small muted' }, mixed(next.from))), h('span', { class: 'lv' }, next.lv), icon('chev')))) : null,
    w ? h('section', {}, h('h2', {}, t('Слабое место')), h('div', { class: 'list' }, li({ onclick: () => trainKey(w.key) }, h('div', { class: 'grow' }, h('span', { lang: frIf(w.key) }, nameOf(w.key)), h('div', { class: 'small muted' }, t('верно {n} %', { n: w.pct }))), icon('chev')))) : null);
}
function onboarding() {
  const pick = async (lv) => {
    // Одной записью: закрыл приложение сразу после выбора — уровень всё равно сохранён.
    const known = NODES.filter((n) => n.lv <= lv).map((n) => ({ id: n.id, known: true }));
    const ids = new Set(known.map((n) => n.id));
    const first = E.nextNode(ids);
    await Promise.all([db.put('nodes', [...known, ...(first ? [{ id: first.id, started: true }] : [])]), db.put('decks', { ...db.get('decks', 'b-kitchen'), active: true })]);
    render();
  };
  return h('div', {}, h('h1', {}, t('Что ты уже знаешь?')), h('p', { class: 'muted', style: { margin: '8px 0 20px' } }, t('Отмечу это на схеме, чтобы не начинать с нуля.')),
    h('div', { class: 'list' }, [['', 'Начинаю с нуля'], ['A1', 'Знаю A1'], ['A2', 'Знаю A1 и A2']].map(([lv, label]) => li({ onclick: () => pick(lv) }, h('span', { class: 'grow' }, t(label)), icon('chev')))));
}
async function trainKey(key) {
  const id = key.slice(2);
  if (key[0] === 'n') { await E.setNode(id, { started: true }); const q = () => E.focusQueue(E.nodeItems(id)); start(q(), { again: q }); } else trainDeck(id);
}

// ───────── Схема ─────────
/** Цвет полосы состояния телефона под цвет экрана. */
function barColor(c) { document.querySelectorAll('meta[name=theme-color]').forEach((m) => { m.dataset.own ||= m.content; m.content = c || m.dataset.own; }); }
const mapMode = () => { try { return localStorage.getItem('next.map') || 'sky'; } catch { return mem.map || 'sky'; } };
function setMap(m) { mem.map = m; try { localStorage.setItem('next.map', m); } catch { /* */ } render(); }
function map() {
  if (mapMode() === 'sky') {
    document.body.classList.add('sky'); barColor('#0b1022');
    return skyView({ mem, train: trainKey, open: (id) => go('#/rule/' + id), toList: () => setMap('list') });
  }
  const sec = mem.sec || 'v', rows = [];
  const kids = (id) => NODES.filter((n) => n.sec === sec && (n.up || null) === id);
  const walk = (n, rails, last, depth) => {
    rows.push({ n, rails: depth ? [...rails, last ? 'l' : 't'] : [] });
    const ks = kids(n.id);
    ks.forEach((k, i) => walk(k, depth ? [...rails, last ? '' : 'v'] : [], i === ks.length - 1, depth + 1));
  };
  kids(null).forEach((n) => walk(n, [], true, 0));
  return h('div', {}, h('div', { class: 'head' }, h('div', { class: 'grow' }, h('h1', {}, t('Схема')), h('p', { class: 'muted', style: { marginTop: '4px' } }, t('Каждое правило выведено из того, что над ним.'))), h('button', { class: 'ib', 'aria-label': t('Деревом'), title: t('Деревом'), onclick: () => setMap('sky') }, icon('map'))),
    seg(Object.entries(SECTIONS).map(([k, v]) => [k, t(v)]), sec, (v) => { mem.sec = v; render(); }),
    h('div', { class: 'list map', style: { marginTop: '12px' } }, rows.map(({ n, rails }) => {
      const p = E.nodeProgress(n.id);
      return li({ href: '#/rule/' + n.id }, h('span', { class: 'rails' }, rails.map((r) => h('span', { class: 'rail ' + r }))),
        h('span', { class: 'knot' + (kids(n.id).length ? ' par' : '') }, h('span', { class: 'dot' + (p >= 100 ? ' full' : ''), style: `--p:${p}`, role: 'img', 'aria-label': p + '%' })),
        h('div', { class: 'grow' }, title(n), h('div', { class: 'small muted' }, mixed(n.from))), h('span', { class: 'lv' }, n.lv));
    })));
}

// ───────── Правило: зачем → как → примеры → тренировка ─────────
function rule(id) {
  const n = node(id);
  if (!n) return go('#/map');
  mem.sec = n.sec; mem.star = id;
  const st = E.nodeState(id), ups = [n.up, ...(n.also || [])].filter(Boolean), kids = children(id);
  const [sayRu, sayFr] = n.say.split('|');
  const link = (x) => li({ href: '#/rule/' + x }, h('span', { class: 'grow' }, title(node(x))), icon('chev'));
  const train = () => trainKey('n:' + id);
  const isFr = (s) => /^[*\-]*[A-Za-zÀ-ÿœ]/.test(s);
  const cell = (tag, c) => h(tag, { lang: isFr(c) ? 'fr' : null }, isFr(c) ? rich(c) : mixed(c));
  return h('article', {},
    job ? h('button', { class: 'btn primary wide', style: { marginBottom: '20px' }, onclick: () => go('#/run') }, t('Вернуться к тренировке')) : null,
    h('div', { class: 'head' }, h('div', { class: 'grow' }, backLink('#/map', t('Схема')), h('h1', {}, mixed(n.t)), h('div', { class: 'muted' }, n.lv))),
    h('p', { class: 'lead' }, mixed(n.why)),
    h('div', { class: 'say' }, rich(sayFr, 'fr'), h('span', { class: 'muted' }, sayRu)),
    h('h2', {}, t('Как образуется')),
    h('ol', { class: 'steps' + (n.how.length === 1 ? ' one' : '') }, n.how.map((s) => h('li', {}, h('span', {}, mixed(s))))),
    n.table ? h('div', { class: 'tw' }, h('table', {}, h('tr', {}, n.table[0].map((c) => cell('th', c))), n.table.slice(1).map((r) => h('tr', {}, r.map((c) => cell('td', c)))))) : null,
    n.tense ? deriver(n.tense, n.verbs) : null,
    n.gov ? h('p', { style: { marginTop: '12px' } }, h('a', { class: 'btn', href: '#/dict', onclick: () => { mem.dict = 'gov'; } }, t('Управление'))) : null,
    h('h2', {}, t('Примеры')), n.ex.map((e) => { const [f, r] = e.split('|'); return exView(f, r); }),
    n.not ? [h('h2', {}, t('Где ошибаются')), h('ul', { class: 'notes' }, n.not.map((s) => h('li', {}, mixed(s))))] : null,
    h('div', { class: 'row wrap', style: { margin: '28px 0 0' } }, h('button', { class: 'btn primary', style: { flex: '1 1 220px', minHeight: '52px' }, onclick: train }, t('Тренировать')),
      h('button', { class: 'btn ghost', 'aria-pressed': String(!!st.known), onclick: async () => { await E.setNode(id, { known: !st.known }); render(true); } }, st.known ? [icon('check'), t('Отмечено как известное')] : t('Уже знаю'))),
    h('div', { class: 'links' },
      ups.length ? h('section', {}, h('h2', {}, t('Опирается на')), h('div', { class: 'list' }, ups.map(link))) : null,
      kids.length ? h('section', {}, h('h2', {}, t('Открывает')), h('div', { class: 'list' }, kids.map((k) => link(k.id)))) : null));
}
const exView = (fr, ru) => h('div', { class: 'ex' }, h('div', { class: 'grow' }, rich(fr, 'fr'), h('span', { class: 'small muted' }, ru)), canSpeak() ? h('button', { class: 'ib', 'aria-label': t('Послушать'), onclick: () => speak(fr.replaceAll('*', '')) }, icon('sound')) : null);

/** Интерактивный вывод: глагол × лицо → откуда взялась форма. */
function deriver(tense, verbs) {
  const ps = tense === 'impv' ? [1, 3, 4] : [0, 1, 2, 3, 4, 5];
  let v = verbs.includes('finir') ? 'finir' : verbs[0], p = ps[0];
  const box = h('div', { class: 'derive' });
  const draw = () => {
    const x = box.querySelector('.chips')?.scrollLeft || 0, f = conj(v, tense, p);
    box.replaceChildren(
      h('div', { class: 'chips' }, verbs.map((y) => h('button', { class: 'chip' + (y === v ? ' on' : ''), lang: 'fr', onclick: () => { v = y; draw(); } }, y))),
      h('div', { class: 'persons', style: { gridTemplateColumns: `repeat(${ps.length}, 1fr)` } }, ps.map((q) => h('button', { class: q === p ? 'on' : '', onclick: () => { p = q; draw(); } }, PERSONS[q]))),
      stepsView(derive(v, tense, p), !!f.segs.aux),
      h('div', { class: 'form' }, segs(f.segs, tense === 'impv' ? '' : subject(p, f.text, tense))));
    box.querySelector('.chips').scrollLeft = x;
  };
  draw();
  return h('section', {}, h('h2', {}, t('Вывести форму')), box);
}

// ───────── Словарь ─────────
function dict() {
  const tab = mem.dict || 'decks', body = h('div');
  const q = h('input', { type: 'search', value: mem.q || '', placeholder: t('Слово, перевод или форма глагола'), 'aria-label': t('Слово, перевод или форма глагола') });
  const draw = () => { mem.q = q.value.trim(); body.replaceChildren(...[mem.q ? search(mem.q) : [seg([['decks', t('Колоды')], ['verbs', t('Глаголы')], ['gov', t('Управление')]], tab, (v) => { mem.dict = v; render(); }), { decks: deckTiles, verbs: verbList, gov: govList }[tab]()]].flat(3).filter(Boolean)); };
  q.addEventListener('input', draw);
  draw();
  return h('div', {}, h('div', { class: 'head' }, h('h1', { class: 'grow' }, t('Словарь'))), h('div', { class: 'search' }, icon('search'), q), body);
}
const plainTxt = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/’/g, "'");
function search(q) {
  const k = plainTxt(q);
  const forms = lookup(q.replace(/^(je |j'|tu |il |elle |on |nous |vous |ils |elles )/i, ''));
  const vs = VERBS.filter((v) => plainTxt(v.inf).includes(k) || plainTxt(v.ru).includes(k)).slice(0, 8);
  const ws = E.allWords().filter((w) => plainTxt(w.fr).includes(k) || plainTxt(w.ru).includes(k)).slice(0, 40);
  const rs = NODES.filter((n) => plainTxt(n.t).includes(k)).slice(0, 6);
  if (!forms.length && !vs.length && !ws.length && !rs.length) return h('p', { class: 'muted' }, t('Ничего не найдено'));
  return h('div', { class: 'list' },
    forms.map((f) => li({ href: '#/verb/' + f.inf }, h('div', { class: 'grow' }, h('span', { lang: 'fr' }, q), h('div', { class: 'small muted' }, mixed(`${f.inf}: ${TENSES[f.tense].toLowerCase()}, ${f.persons.join(' / ')}`))), icon('chev'))),
    rs.map((n) => li({ href: '#/rule/' + n.id }, h('span', { class: 'grow' }, title(n)), h('span', { class: 'small muted' }, t('Правило')), icon('chev'))),
    vs.map((v) => li({ href: '#/verb/' + v.inf }, h('div', { class: 'grow' }, h('span', { lang: 'fr' }, v.inf), h('div', { class: 'small muted' }, v.ru)), icon('chev'))),
    ws.map((w) => li({ onclick: () => editWord(w.deckId, w) }, h('div', { class: 'grow' }, h('span', { lang: 'fr' }, w.fr), h('div', { class: 'small muted' }, w.ru)), h('span', { class: 'small muted' }, db.get('decks', w.deckId).name))));
}
function deckTiles() {
  const ds = E.decks(), levels = [...new Set(ds.map((d) => d.level).filter(Boolean))].sort();
  if (!levels.includes(mem.level)) mem.level = '';
  return [levels.length > 1 ? h('div', { class: 'chips', style: { marginTop: '14px' } }, ['', ...levels].map((l) => h('button', { class: 'chip' + (mem.level === l ? ' on' : ''), onclick: () => { mem.level = l; render(true); } }, l || t('Все')))) : null,
    h('div', { class: 'tiles' }, ds.filter((d) => !mem.level || d.level === mem.level).map((d) => h('button', { class: 'tile', onclick: () => go('#/deck/' + d.id) }, h('b', {}, d.name), bar(E.deckProgress(d.id)), h('span', { class: 'small muted' }, E.words(d.id).length, d.active ? h('span', { style: { color: 'var(--blue)', float: 'right' } }, t('Сегодня')) : null))),
      h('button', { class: 'tile add', onclick: () => editDeck() }, icon('plus'), t('Колода')))];
}
const verbList = () => h('div', { class: 'list', style: { marginTop: '14px' } }, VERBS.map((v) => li({ href: '#/verb/' + v.inf }, h('div', { class: 'grow' }, h('span', { lang: 'fr' }, v.inf), h('span', { class: 'muted' }, '  ' + v.ru)), h('span', { class: 'small muted', lang: 'fr' }, participle(v)))));
function govList() {
  const f = mem.gov ?? 'à';
  return [h('div', { class: 'chips', style: { marginTop: '14px' } }, [['à', 'à'], ['de', 'de'], ['', t('без предлога')]].map(([v, l]) => h('button', { class: 'chip' + (f === v ? ' on' : ''), onclick: () => { mem.gov = v; render(true); } }, l)), h('span', { class: 'grow' }), h('button', { class: 'chip', onclick: () => trainKey('n:gov') }, t('Тренировать'))),
    h('div', { class: 'list', style: { marginTop: '14px' } }, GOV.filter((g) => g.prep === f).map((g) => h('div', { class: 'li' }, h('div', { class: 'grow' }, h('span', { lang: 'fr' }, g.v, ' ', h('b', { class: 'hl' }, g.prep)), h('span', { class: 'muted' }, '  ' + g.ru), h('div', { class: 'small muted', lang: 'fr' }, g.ex.replace(/\[0\] /, '').replace(/[[\]]/g, ''))))))];
}

function verbView(inf) {
  const v = verb(inf);
  if (!v) return go('#/dict');
  const rules = { pres: v.refl ? 'refl' : v.type === 'er' ? 'pres-er' : v.type.length === 2 ? 'pres-ir' : 'pres-irr', imp: 'imp', pc: v.aux === 'être' ? 'pc-etre' : 'pc', fut: 'fut', cond: 'cond', subj: 'subj' };
  const gov = GOV.filter((g) => g.v.replace(/ (qqn|qqch|à qqn)$/, '').replace(/ \(.*\)$/, '') === inf);
  const items = Object.entries(rules).map(([tense, nd]) => ({ id: `f:${tense}:${inf}`, make: () => E.formItem(tense, inf, nd) }));
  return h('div', {},
    h('div', { class: 'head' }, h('div', { class: 'grow' }, backLink('#/dict', t('Словарь')), h('h1', { lang: 'fr' }, inf), h('div', { class: 'muted' }, v.ru)), canSpeak() ? h('button', { class: 'ib', 'aria-label': t('Послушать'), onclick: () => speak(inf) }, icon('sound')) : null),
    h('div', { class: 'legend' }, h('span', {}, mixed('participe passé '), h('b', { lang: 'fr' }, participle(v))), h('span', {}, h('span', { class: 'aux', lang: 'fr' }, v.aux)), gov.map((g) => h('span', { lang: 'fr' }, g.v, ' ', h('b', { class: 'hl' }, g.prep || '∅')))),
    h('button', { class: 'btn primary', onclick: () => { const q = () => E.focusQueue(items, 6); start(q(), { again: q }); } }, t('Тренировать')),
    h('div', { class: 'tenses' }, Object.entries(rules).map(([tense, nd]) => h('section', {}, h('h3', {}, h('a', { href: '#/rule/' + nd }, TENSES[tense], icon('chev'))), PERSONS.map((_, p) => { const f = conj(inf, tense, p); return h('p', {}, segs(f.segs, subject(p, f.text, tense))); })))));
}

function deck(id) {
  const d = db.get('decks', id);
  if (!d || d.trashedAt) return go('#/dict');
  const ws = E.words(id), pics = ws.some((w) => w.img), list = h('div', { class: 'list' });
  const q = h('input', { type: 'search', placeholder: t('Найти в колоде'), 'aria-label': t('Найти в колоде') });
  const draw = () => {
    const k = plainTxt(q.value.trim()), show = ws.filter((w) => plainTxt(w.fr + ' ' + w.ru).includes(k));
    list.replaceChildren(...show.map((w) => li({ onclick: () => editWord(id, w) }, pics ? h('span', { class: 'pic' }, w.img) : null, h('div', { class: 'grow' }, h('div', { lang: 'fr' }, w.fr), h('div', { class: 'small muted' }, w.ru)), h('span', { class: 'lvl', role: 'img', 'aria-label': `${E.wordLevel(w)} / ${E.stages(w).length}` }, E.stages(w).map((_, i) => h('i', { class: i < E.wordLevel(w) ? 'on' : '' }))))));
    if (!show.length) list.append(h('p', { class: 'muted', style: { padding: '16px 0' } }, ws.length ? t('Ничего не найдено') : t('Пока пусто. Добавь первое слово.')));
  };
  q.addEventListener('input', draw);
  draw();
  const mode = (m, label) => h('button', { class: 'btn', disabled: !E.deckItems(id, m).length, onclick: () => trainDeck(id, m) }, t(label));
  return h('div', {},
    h('div', { class: 'head' }, h('div', { class: 'grow' }, backLink('#/dict', t('Словарь')), h('h1', {}, d.name), h('div', { class: 'muted' }, d.level)), h('button', { class: 'ib', style: { marginTop: '24px' }, 'aria-label': t('Ещё'), onclick: () => deckMenu(d) }, icon('more'))),
    h('label', { class: 'switch' }, h('span', { class: 'grow' }, t('Учить каждый день')), h('input', { type: 'checkbox', checked: !!d.active, onchange: (e) => db.put('decks', { ...d, active: e.target.checked }) })),
    h('div', { class: 'modes' }, mode('word', 'Перевод'), mode('ctx', 'Контекст'), mode('image', 'Образы'), canSpeak() ? mode('audio', 'На слух') : null),
    h('div', { class: 'row', style: { marginBottom: '12px' } }, h('div', { class: 'grow' }, q), h('button', { class: 'btn', onclick: () => editWord(id) }, icon('plus'), t('Слово'))), list);
}
function trainDeck(id, mode = null) {
  const q = () => E.focusQueue(E.deckItems(id, mode).filter((x) => mode || E.stages(x.w).indexOf(x.st) <= E.wordLevel(x.w)));
  start(q(), { again: q });
}
async function deckMenu(d) {
  const r = await modal(d.name, h('div'), [{ label: t('Удалить'), kind: 'ghost danger', value: 'del' }, { label: t('Импорт'), value: 'imp' }, { label: t('Изменить'), kind: 'primary', value: 'edit' }]);
  if (r === 'edit') editDeck(d);
  if (r === 'imp') importFlow(d.id);
  if (r === 'del') { await db.put('decks', { ...d, trashedAt: Date.now() }); toast(t('В корзине')); go('#/dict'); }
}
async function editDeck(d = null) {
  const name = h('input', { type: 'text', value: d?.name || '' }), level = h('input', { type: 'text', value: d?.level ?? mem.level ?? '' });
  const id = await modal(d ? t('Изменить') : t('Новая колода'), h('div', {}, h('label', { class: 'field' }, h('span', {}, t('Название')), name), h('label', { class: 'field' }, h('span', {}, t('Группа (A1, A2, работа…)')), level)), [
    { label: t('Отмена'), kind: 'ghost', value: null },
    { label: t('Сохранить'), kind: 'primary', onClick: async () => { if (!name.value.trim()) return false; const x = { ...(d || { id: db.uid(), createdAt: Date.now(), kind: 'words', active: true }), name: name.value.trim(), level: level.value.trim() }; await db.put('decks', x); return x.id; } }]);
  if (id) go('#/deck/' + id);
}
async function editWord(deckId, w = null) {
  const inp = (v, lang) => h('input', { type: 'text', value: v || '', lang, autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false' });
  const fr = inp(w?.fr, 'fr'), ru = inp(w?.ru, 'ru'), ex = inp(w?.example, 'fr'), note = inp(w?.notes), img = inp(w?.img);
  let g = w?.g || '';
  const gBox = h('div');
  const drawG = () => gBox.replaceChildren(...(/^l['’]/i.test(fr.value.trim()) ? [h('div', { class: 'field' }, h('span', {}, t('Род')), seg([['m', t('мужской')], ['f', t('женский')]], g, (v) => { g = v; drawG(); }))] : []));
  fr.addEventListener('input', drawG); drawG();
  const f = (label, el, extra) => h('label', { class: 'field' }, h('span', {}, t(label)), el, extra);
  const save = async () => {
    if (!fr.value.trim() || !ru.value.trim()) { toast(t('Нужны французский и русский')); return false; }
    await db.put('words', { ...(w || { id: db.uid(), deckId, createdAt: Date.now() }), fr: fr.value.trim(), ru: ru.value.trim(), example: ex.value.trim(), notes: note.value.trim(), img: img.value.trim(), g });
    return true;
  };
  const r = await modal(w ? t('Изменить') : t('Новое слово'), h('div', {}, f('Французский, существительные с артиклем', fr, accentBar(fr)), gBox, f('Русский, варианты через запятую', ru), f('Пример, в котором есть это слово', ex), f('Заметка', note), f('Картинка (эмодзи)', img)), [
    w ? { label: t('Удалить'), kind: 'ghost danger', onClick: async () => { await db.put('words', { ...w, trashedAt: Date.now() }); toast(t('В корзине')); return 'x'; } } : { label: t('Сохранить и ещё'), onClick: async () => ((await save()) ? 'more' : false) },
    { label: t('Сохранить'), kind: 'primary', onClick: save }]);
  if (r) render(true);
  if (r === 'more') editWord(deckId);
}

// ───────── Прогресс и экзамен ─────────
function progress() {
  const w = E.weak().slice(0, 6), errs = E.errorCounts(), ex = E.exams();
  return h('div', {},
    h('div', { class: 'head' }, h('h1', { class: 'grow' }, t('Прогресс')), h('a', { class: 'ib', href: '#/settings', 'aria-label': t('Настройки') }, icon('gear'))),
    h('a', { class: 'btn primary wide', href: '#/exam' }, t('Экзамен')),
    ex.length ? [h('h2', {}, t('История')), h('div', { class: 'trend' }, ex.slice(0, 12).reverse().map((e) => h('a', { href: '#/exam/' + e.id, 'aria-label': new Date(e.ts).toLocaleDateString(getLang()) + ' ' + e.score + '%' }, e.score, h('i', { style: { height: e.score * 0.75 + '%' } }))))] : null,
    h('h2', {}, t('Слабые места')),
    w.length ? w.map((x) => h('a', { class: 'br', href: x.key[0] === 'n' ? '#/rule/' + x.key.slice(2) : '#/deck/' + x.key.slice(2) }, h('span', { class: 'ell', lang: frIf(x.key) }, nameOf(x.key)), bar(x.pct), h('span', { class: 'num small' }, x.pct + '%'))) : h('p', { class: 'muted' }, t('Появятся после первых тренировок.')),
    errs.length ? [h('h2', {}, t('Типы ошибок за 30 дней')), errs.slice(0, 6).map(([k, n]) => h('div', { class: 'br' }, h('span', {}, E.ERRORS[k] || k), bar((100 * n) / errs[0][1]), h('span', { class: 'num small' }, n)))] : null);
}
function examSetup() {
  const started = NODES.filter((n) => { const s = E.nodeState(n.id); return s.started || s.known; }), rules = started.length ? started : NODES.filter((n) => n.lv === 'A1');
  const ds = E.decks().filter((d) => E.words(d.id).length);
  const sel = mem.exam ||= new Set(ds.filter((d) => d.active).map((d) => 'd:' + d.id)), n = mem.examN || 3;
  const btn = h('button', { class: 'btn primary', onclick: () => start(E.buildExam([...sel], n), { exam: [...sel] }) });
  const upd = () => { const c = E.buildExam([...sel], n).length; btn.textContent = c ? t('Начать: {n}', { n: c }) : t('Выбери хотя бы один раздел'); btn.disabled = !c; };
  const group = (name, rows) => {
    const boxes = rows.map(([key, label]) => { const c = h('input', { type: 'checkbox', checked: sel.has(key), onchange: () => { c.checked ? sel.add(key) : sel.delete(key); sync2(); upd(); } }); return [key, c, h('label', { class: 'li' }, c, h('span', { class: 'grow', lang: frIf(key) }, label))]; });
    const all = h('input', { type: 'checkbox', onchange: () => { boxes.forEach(([k, c]) => { c.checked = all.checked; all.checked ? sel.add(k) : sel.delete(k); }); upd(); } });
    const sync2 = () => { all.checked = boxes.every(([, c]) => c.checked); };
    sync2();
    return rows.length ? h('section', {}, h('h2', {}, h('label', { class: 'row' }, all, name)), h('div', { class: 'list' }, boxes.map((b) => b[2]))) : null;
  };
  const levels = [...new Set(ds.map((d) => d.level || ''))].sort();
  const el = h('div', {},
    h('div', { class: 'head' }, h('div', { class: 'grow' }, backLink('#/progress', t('Прогресс')), h('h1', {}, t('Экзамен')))),
    h('div', { class: 'small muted', style: { marginBottom: '6px' } }, t('Заданий из каждого раздела')), seg([[2, '2'], [3, '3'], [5, '5'], [10, '10']], n, (v) => { mem.examN = v; render(true); }),
    levels.map((l) => group([t('Колоды'), l].filter(Boolean).join(' '), ds.filter((d) => (d.level || '') === l).map((d) => ['d:' + d.id, d.name]))),
    Object.entries(SECTIONS).map(([k, name]) => group(t(name), rules.filter((x) => x.sec === k).map((x) => ['n:' + x.id, x.t]))),
    h('div', { style: { position: 'sticky', bottom: 'calc(var(--nav) + env(safe-area-inset-bottom))', background: 'var(--bg)', padding: '12px 0' } }, (btn.classList.add('wide'), btn)));
  upd();
  return el;
}
function examView(id) {
  const e = db.get('exams', id);
  if (!e) return go('#/progress');
  const by = new Map();
  for (const x of e.items) { const y = by.get(x.key) || { n: 0, ok: 0 }; y.n++; if (x.ok) y.ok++; by.set(x.key, y); }
  const bad = e.items.filter((x) => !x.ok);
  return h('div', {},
    h('div', { class: 'head' }, h('div', { class: 'grow' }, backLink('#/progress', t('Прогресс')), h('div', { class: 'end-n num' }, e.score + '%'), h('div', { class: 'muted' }, `${e.correct} / ${e.total}, ${new Date(e.ts).toLocaleString(getLang(), { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}`))),
    h('h2', { style: { marginTop: 0 } }, t('По разделам')), [...by].sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n).map(([k, y]) => h('a', { class: 'br', href: k[0] === 'n' ? '#/rule/' + k.slice(2) : '#/deck/' + k.slice(2) }, h('span', { class: 'ell', lang: frIf(k) }, nameOf(k)), bar((100 * y.ok) / y.n), h('span', { class: 'num small' }, `${y.ok}/${y.n}`))),
    bad.length ? [h('h2', {}, t('Ошибки')), h('div', { class: 'list' }, bad.map((x) => h('div', { class: 'li' }, h('div', { class: 'grow' }, h('div', { class: 'small muted', lang: /[а-я]/i.test(x.prompt) ? null : 'fr' }, x.prompt), h('div', { lang: 'fr' }, x.expected)), h('span', { style: { color: 'var(--bad)' }, lang: 'fr' }, x.answer || '—')))),
      h('button', { class: 'btn primary wide', style: { marginTop: '20px' }, onclick: async (ev) => { ev.target.disabled = true; await E.toReview(bad.map((x) => x.id)); for (const x of bad) if (x.key[0] === 'n') await E.setNode(x.key.slice(2), { started: true }); else await db.put('decks', { ...db.get('decks', x.key.slice(2)), active: true }); toast(t('Добавлено в план')); } }, t('Ошибки в план на сегодня'))] : h('p', { style: { marginTop: '20px' } }, t('Без ошибок')));
}

// ───────── Настройки ─────────
function settingsView() {
  const s = E.settings(), set = (patch) => { db.setMeta('settings', { ...s, ...patch }); render(true); };
  const line = (label, el) => h('div', { class: 'li' }, h('span', { class: 'grow' }, label), h('div', {}, el));
  const n = db.all('decks').filter((d) => d.trashedAt).length + db.all('words').filter((w) => w.trashedAt).length;
  return h('div', {},
    h('div', { class: 'head' }, h('div', { class: 'grow' }, backLink('#/progress', t('Прогресс')), h('h1', {}, t('Настройки')))),
    h('div', { class: 'list' },
      line(t('Язык интерфейса'), seg([['ru', 'RU'], ['fr', 'FR']], getLang(), (v) => { setLang(v); render(true); })),
      line(t('Нового в день'), seg([[6, '6'], [12, '12'], [20, '20'], [40, '40']], s.newPerDay, (v) => set({ newPerDay: v }))),
      line(t('Заданий за раз'), seg([[10, '10'], [20, '20'], [40, '40']], s.batch, (v) => set({ batch: v }))),
      li({ href: '#/trash' }, h('span', { class: 'grow' }, t('Корзина')), h('span', { class: 'muted' }, n || ''), icon('chev'))),
    globalThis.PREVIEW ? null : [h('h2', {}, t('Синхронизация')), syncBox()],
    h('h2', {}, t('Данные')),
    h('div', { class: 'row wrap' }, globalThis.PREVIEW ? null : h('button', { class: 'btn', onclick: () => download(`mam-french-next-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(db.dump())) }, icon('download'), t('Экспорт')), h('button', { class: 'btn', onclick: () => importFlow() }, icon('upload'), t('Импорт')),
      h('button', { class: 'btn ghost danger', onclick: async () => { if (await confirmDialog(t('Стереть все данные на этом устройстве?'), t('Восстановить будет нельзя.'), t('Стереть всё'), true)) { await db.wipe(); await E.seed(); go('#/'); } } }, t('Стереть всё'))),
    h('p', { class: 'small muted', style: { marginTop: '28px' } }, VERSION));
}
function syncBox() {
  const cfg = db.getMeta('sync');
  const st = h('span', { class: 'muted small' });
  sync.onStatus((x) => { st.textContent = { off: t('выключена'), idle: '', syncing: t('синхронизирую…'), ok: t('синхронизировано'), offline: t('нет сети'), error: t('ошибка') + ': ' + x.message }[x.status] || ''; });
  if (cfg) return h('div', { class: 'row wrap' }, h('button', { class: 'btn', onclick: async () => { const r = await sync.syncNow({ quiet: true }); if (r?.pulled) render(true); } }, t('Синхронизировать')), h('button', { class: 'btn ghost', onclick: async () => { await sync.setConfig(null); render(true); } }, t('Отключить')), st);
  const owner = h('input', { type: 'text', value: 'markstudent001-glitch', autocapitalize: 'off' }), repo = h('input', { type: 'text', value: 'mam-french-data', autocapitalize: 'off' }), token = h('input', { type: 'password', placeholder: 'github_pat_…', autocomplete: 'off' });
  return h('div', {}, [['Владелец', owner], ['Репозиторий с данными', repo], ['Токен', token]].map(([l, el]) => h('label', { class: 'field' }, h('span', {}, t(l)), el)),
    h('button', { class: 'btn', onclick: async (e) => {
      const c = { owner: owner.value.trim(), repo: repo.value.trim(), token: token.value.trim() };
      if (!c.token) return token.focus();
      e.target.disabled = true;
      try {
        await sync.testConfig(c); await sync.setConfig(c); await sync.syncNow();
        const { data } = await sync.pull(c, sync.MAIN_FILE).catch(() => ({ data: null }));
        const n = data ? await fromMain(data) : 0;
        toast(t('Подключено') + (n ? '. ' + t('Добавлено слов: {n}', { n }) : ''));
        sync.init(); render(true);
      } catch (err) { toast(err.message, 5000); e.target.disabled = false; }
    } }, t('Подключить')));
}
/** Колоды и слова из основной версии: только чтение, прогресс там остаётся своим. */
async function fromMain(data) {
  const live = (r) => !r.deleted && !r.trashedAt, groups = new Map((data.groups || []).filter(live).map((g) => [g.id, g.name]));
  const have = new Set(E.decks().map((d) => d.name.toLowerCase()));
  const ds = (data.decks || []).filter((d) => live(d) && !db.has('decks', d.id) && !have.has(d.name.toLowerCase()));
  const ids = new Set(ds.map((d) => d.id)), ws = (data.words || []).filter((w) => live(w) && ids.has(w.deckId));
  if (ds.length) await db.put('decks', ds.map((d) => ({ id: d.id, name: d.name, level: groups.get(d.groupId) || '', kind: 'words', createdAt: d.createdAt, active: false })));
  if (ws.length) await db.put('words', ws.map((w) => ({ id: w.id, deckId: w.deckId, createdAt: w.createdAt, fr: w.fr, ru: w.ru, example: w.example || '', notes: w.notes || '' })));
  return ws.length;
}
async function importFlow(deckId = null) {
  const area = h('textarea', { rows: 5, placeholder: 'le pain\tхлеб' });
  let file = null;
  const label = h('span', { class: 'small muted' });
  const r = await modal(t('Импорт'), h('div', {}, h('p', { class: 'small muted', style: { marginBottom: '10px' } }, t('Файл или текст: Anki, Quizlet, CSV, бэкап приложения')), h('div', { class: 'row', style: { marginBottom: '10px' } }, h('button', { class: 'btn', onclick: async () => { const f = await pickFile('.txt,.tsv,.csv,.json'); if (f) { file = { text: await f.text(), name: f.name }; label.textContent = f.name; } } }, t('Файл')), label), area), [
    { label: t('Отмена'), kind: 'ghost', value: null }, { label: t('Импорт'), kind: 'primary', onClick: () => { try { return parseImport(file?.text ?? area.value, file?.name || ''); } catch { toast(t('Не удалось прочитать файл')); return false; } } }]);
  if (!r) return;
  let n = 0;
  if (r.kind === 'backup') { if (r.data.variant === 'next') n = (await db.merge(r.data)).words; else n = await fromMain(r.data); } else for (const d of r.decks) {
    let dk = deckId ? db.get('decks', deckId) : E.decks().find((x) => x.name === d.name);
    if (!dk) { dk = { id: db.uid(), name: d.name, level: d.group || '', kind: 'words', createdAt: Date.now(), active: false }; await db.put('decks', dk); }
    const have = new Set(E.words(dk.id).map((w) => w.fr.toLowerCase()));
    const add = d.words.filter((w) => !have.has(w.fr.toLowerCase())).map((w, i) => ({ id: db.uid(), deckId: dk.id, createdAt: Date.now() + i, ...w }));
    if (add.length) await db.put('words', add);
    n += add.length;
  }
  toast(t('Добавлено слов: {n}', { n }));
  render(true);
}
function trash() {
  const items = [...db.all('decks').filter((d) => d.trashedAt).map((r) => ['decks', r, r.name, '']), ...db.all('words').filter((w) => w.trashedAt).map((r) => ['words', r, r.fr, r.ru])].sort((a, b) => b[1].trashedAt - a[1].trashedAt);
  return h('div', {}, h('div', { class: 'head' }, h('div', { class: 'grow' }, backLink('#/settings', t('Настройки')), h('h1', {}, t('Корзина')))),
    items.length ? h('div', { class: 'list' }, items.map(([store, r, a, b]) => h('div', { class: 'li' }, h('div', { class: 'grow' }, h('div', { lang: store === 'words' ? 'fr' : null }, a), b ? h('div', { class: 'small muted' }, b) : null),
      h('button', { class: 'ib', 'aria-label': t('Восстановить'), onclick: async () => { const x = { ...r }; delete x.trashedAt; await db.put(store, x); render(true); } }, icon('restore')),
      h('button', { class: 'ib', 'aria-label': t('Удалить'), onclick: async () => { if (!(await confirmDialog(t('Удалить навсегда?'), t('Восстановить будет нельзя.'), t('Удалить'), true))) return; if (store === 'decks') await db.remove('words', db.all('words').filter((w) => w.deckId === r.id).map((w) => w.id)); await db.remove(store, r.id); render(true); } }, icon('trash'))))) : h('p', { class: 'muted' }, t('Корзина пуста')));
}

// ───────── запуск ─────────
window.addEventListener('hashchange', () => render());
(async () => {
  await db.init();
  await E.seed();
  if (canSpeak()) speechSynthesis.getVoices();
  render();
  db.onChange(() => { if (db.getMeta('sync')) sync.markDirty(); });
  sync.onStatus((s) => { if (s.status === 'ok' && s.pulled && !document.body.classList.contains('busy') && !document.querySelector('.overlay')) { s.pulled = 0; render(true); } });
  sync.init();
  if ('serviceWorker' in navigator && !globalThis.PREVIEW && location.protocol.startsWith('http')) registerSW();
})();

async function registerSW() {
  let reg;
  try { reg = await navigator.serviceWorker.register('sw.js'); } catch { return; }
  const had = !!navigator.serviceWorker.controller;
  let once = false;
  const reload = () => { if (!once) { once = true; location.reload(); } };
  const offer = (w) => {
    if (!w || !had || document.querySelector('.update')) return;
    const b = h('div', { class: 'update' }, t('Доступна новая версия'), h('button', { class: 'btn primary', onclick: () => { w.postMessage('skipWaiting'); setTimeout(reload, 3000); } }, t('Обновить')));
    document.body.append(b);
  };
  if (!reg) return;
  offer(reg.waiting);
  reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); }); });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) reload(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
}
