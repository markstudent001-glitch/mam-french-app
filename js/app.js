// Точка входа: роутер по hash (#/...) и экраны приложения.
import { h, icon, ICONS, toast, modal, confirmDialog, promptDialog, accentBar, download, pickFile, answerInput } from './ui.js';
import * as store from './store.js';
import * as db from './db.js';
import { check, gradeFor, ERROR_LABELS } from './check.js';
import { makeCloze } from './context.js';
import { parseImport } from './importer.js';
import * as sync from './sync.js';
import * as exam from './exam.js';
import { t, count, getLang, setLang, LANGS } from './i18n.js';

export const VERSION = '0.6.3';
const main = document.getElementById('main');
const WORDS = [['слово', 'слова', 'слов'], ['mot', 'mots']];
const CARDS = [['карточка', 'карточки', 'карточек'], ['carte', 'cartes']];

// ---------------- роутер ----------------
const routes = [
  [/^#?\/?$/, () => viewHome()],
  [/^#\/deck\/([^/]+)$/, (m) => viewDeck(m[1])],
  [/^#\/deck\/([^/]+)\/words$/, (m) => viewWords(m[1])],
  [/^#\/study\/([^/]+)(?:\/(translate|context))?$/, (m) => viewStudy(m[1] === 'all' ? null : m[1], m[2] || null)],
  [/^#\/exam$/, () => viewExamSetup()],
  [/^#\/exam\/run$/, () => viewExamRun()],
  [/^#\/history$/, () => viewHistory()],
  [/^#\/history\/([^/]+)$/, (m) => viewExamDetail(m[1])],
  [/^#\/settings$/, () => viewSettings()],
  [/^#\/trash$/, () => viewTrash()],
  [/^#\/(expressions|verbs|tenses)$/, (m) => viewSoon(m[1])],
];

function section(hash) {
  if (hash.startsWith('#/settings') || hash.startsWith('#/trash')) return 'settings';
  const m = hash.match(/^#\/(expressions|verbs|tenses)/);
  return m ? m[1] : 'words';
}

function translateNav() {
  document.querySelectorAll('.nav a[data-sec] span').forEach((sp) => {
    sp.dataset.ru = sp.dataset.ru || sp.textContent;
    sp.textContent = t(sp.dataset.ru);
  });
}

async function render() {
  const hash = location.hash || '#/';
  document.body.classList.toggle('studying', hash.startsWith('#/study') || hash.startsWith('#/exam/run'));
  translateNav();
  const sec = section(hash);
  document.querySelectorAll('.nav a[data-sec]').forEach((a) => a.classList.toggle('active', a.dataset.sec === sec));
  for (const [re, fn] of routes) {
    const m = hash.match(re);
    if (m) {
      try {
        const view = await fn(m);
        main.replaceChildren(view);
      } catch (e) {
        console.error(e);
        main.replaceChildren(h('div', { class: 'page' }, h('p', {}, t('Ошибка: {e}', { e: e.message }))));
      }
      main.focus({ preventScroll: true });
      window.scrollTo(0, 0);
      return;
    }
  }
  location.hash = '#/';
}
window.addEventListener('hashchange', render);
const go = (hash) => { if (location.hash === hash) render(); else location.hash = hash; };

// ---------------- форматирование ----------------
function fmtInterval(ms) {
  const MIN = 60000, DAY = 86400000;
  if (ms < 60 * MIN) return Math.max(1, Math.round(ms / MIN)) + ' ' + t('мин');
  if (ms < DAY) return Math.round(ms / (60 * MIN)) + ' ' + t('ч');
  const d = Math.round(ms / DAY);
  if (d < 31) return d + ' ' + t('дн');
  if (d < 365) return Math.round(d / 30) + ' ' + t('мес');
  return (d / 365).toFixed(1) + ' ' + t('г');
}
function ago(ts) {
  if (!ts) return t('ещё не было');
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return t('только что');
  if (m < 60) return t('{n} мин назад', { n: m });
  const hh = Math.round(m / 60);
  if (hh < 24) return t('{n} ч назад', { n: hh });
  return new Date(ts).toLocaleDateString(getLang());
}
const words = (n) => count(n, WORDS[0], WORDS[1]);
const cards = (n) => count(n, CARDS[0], CARDS[1]);

// ---------------- индикатор синхронизации ----------------
function syncBadge() {
  const el = h('a', { class: 'sync-badge', href: '#/settings', title: t('Синхронизация') });
  const off = sync.onStatus((st) => {
    if (!el.isConnected && el.dataset.mounted) { off(); return; }
    el.dataset.mounted = '1';
    const map = {
      off: ['', t('синхронизация выкл.')],
      idle: ['', t('синхронизация')],
      syncing: ['busy', t('синхронизирую…')],
      ok: ['ok', t('синхр. {t}', { t: ago(st.lastSync) })],
      offline: ['warn', t('нет сети')],
      error: ['bad', t('ошибка синхронизации')],
    }[st.status] || ['', ''];
    el.className = 'sync-badge ' + map[0];
    el.replaceChildren(h('i'), map[1]);
  });
  return el;
}

// ---------------- Слова: плитки колод ----------------
const ALL = '__all', NONE = '__none';
function currentGroup() { try { return localStorage.getItem('group') || ALL; } catch { return ALL; } }
function setCurrentGroup(g) { try { localStorage.setItem('group', g); } catch { /* ignore */ } }

async function viewHome() {
  const s = await store.settings();
  const decks = await store.decks();
  const groups = await store.groups();
  await store.ensureContextCards(null);
  const total = await store.deckStats(null, s);
  const newLeft = Math.max(0, s.newPerDay - (await store.newIntroducedToday()));
  const todo = total.due + Math.min(total.fresh, newLeft);
  const page = h('div', { class: 'page' },
    h('div', { class: 'head' },
      h('div', { style: { flex: 1, minWidth: 0 } },
        h('h1', {}, t('Слова')),
        h('div', { class: 'muted small row', style: { gap: '10px', marginTop: '4px' } },
          `${words(total.words)} · ${count(decks.length, ['колода', 'колоды', 'колод'], ['paquet', 'paquets'])}`, syncBadge())),
      h('button', { class: 'btn ghost icon-btn', title: t('Импорт'), 'aria-label': t('Импорт'), onclick: () => importFlow() }, icon(ICONS.upload)),
    ),
  );

  if (!decks.length) {
    page.append(h('div', { class: 'card empty' },
      h('div', { class: 'big' }, 'Bonjour !'),
      h('p', {}, t('Создай первую колоду или импортируй слова из Anki / Quizlet.')),
      h('div', { class: 'row', style: { justifyContent: 'center', marginTop: '14px' } },
        h('button', { class: 'btn primary', onclick: () => newDeck() }, icon(ICONS.plus), t('Новая колода')),
        h('button', { class: 'btn', onclick: () => importFlow() }, icon(ICONS.upload), t('Импорт')))));
    return page;
  }

  // Три главные кнопки: Сегодня / Экзамен / История.
  page.append(h('div', { class: 'actions-top' },
    h('button', { class: 'today', disabled: !todo, onclick: () => go('#/study/all') },
      h('span', { class: 'today-title' }, t('Сегодня')),
      todo ? h('span', { class: 'today-count' }, todo) : null,
      h('span', { class: 'today-play' }, icon(todo ? ICONS.play : ICONS.check))),
    h('button', { class: 'today alt', onclick: () => go('#/exam') },
      h('span', { class: 'today-title' }, t('Экзамен')),
      h('span', { class: 'today-play' }, icon(ICONS.exam))),
    h('button', { class: 'today alt', onclick: () => go('#/history') },
      h('span', { class: 'today-title' }, t('История')),
      h('span', { class: 'today-play' }, icon(ICONS.chart)))));

  // Полоса групп (агрегатор колод).
  let cur = currentGroup();
  if (cur !== ALL && cur !== NONE && !groups.some((g) => g.id === cur)) cur = ALL;
  const ungrouped = decks.filter((d) => !d.groupId || !groups.some((g) => g.id === d.groupId));
  const chip = (id, label, n) => h('button', {
    class: 'gchip' + (cur === id ? ' on' : ''),
    onclick: async () => {
      if (cur === id && id !== ALL && id !== NONE) return manageGroup(groups.find((g) => g.id === id));
      setCurrentGroup(id); render();
    },
  }, label, h('span', { class: 'gcount' }, n));
  page.append(h('div', { class: 'gstrip', role: 'tablist', 'aria-label': t('Группы') },
    chip(ALL, t('Все'), decks.length),
    groups.map((g) => chip(g.id, g.name, decks.filter((d) => d.groupId === g.id).length)),
    groups.length && ungrouped.length ? chip(NONE, t('Без группы'), ungrouped.length) : null,
    h('button', { class: 'gchip add', 'aria-label': t('Новая группа'), title: t('Новая группа'), onclick: newGroup }, icon(ICONS.plus), groups.length ? null : t('Группа'))));

  const shown = cur === ALL ? decks : cur === NONE ? ungrouped : decks.filter((d) => d.groupId === cur);
  const grid = h('div', { class: 'tiles' });
  for (const d of shown) {
    const st = await store.deckStats(d.id, s);
    const learned = st.cards ? Math.round((100 * (st.cards - st.fresh)) / st.cards) : 0;
    const status = st.due ? [st.due, t('к повтору'), 'due'] : st.fresh ? [st.fresh, t('новых'), 'new'] : [st.words, words(st.words).replace(/^\d+ /, ''), ''];
    grid.append(h('button', { class: 'tile', onclick: () => go('#/deck/' + d.id) },
      h('span', { class: 'tile-name' }, d.name),
      h('span', { class: 'tile-bar' }, h('i', { style: { width: learned + '%' } })),
      h('span', { class: 'tile-meta ' + status[2] }, h('b', {}, status[0]), ' ', status[1])));
  }
  grid.append(h('button', { class: 'tile tile-add', onclick: () => newDeck(cur !== ALL && cur !== NONE ? cur : null) }, icon(ICONS.plus), t('Колода')));
  page.append(grid);
  return page;
}

async function newGroup() {
  const name = await promptDialog(t('Новая группа'), '', t('Например: A1, A2, Еда, Работа…'));
  if (!name) return;
  const g = await store.createGroup(name);
  setCurrentGroup(g.id);
  toast(t('Группа создана. Колоду в неё можно перенести через меню ⋯ колоды.'), 4000);
  render();
}

async function manageGroup(g) {
  const r = await modal(g.name, h('p', { class: 'muted small', style: { marginTop: 0 } }, t('Колоды при удалении группы не удаляются.')), [
    { label: t('Удалить'), kind: 'ghost danger', value: 'delete' },
    { label: t('Переименовать'), kind: 'primary', value: 'rename' },
  ]);
  if (r === 'rename') {
    const n = await promptDialog(t('Переименовать'), g.name);
    if (n) { await store.renameGroup(g.id, n); render(); }
  } else if (r === 'delete') {
    await store.deleteGroup(g.id);
    setCurrentGroup(ALL);
    render();
  }
}

async function chooseGroup(deck) {
  const groups = await store.groups();
  const nameInp = h('input', { type: 'text', placeholder: t('или новая: A1, A2…') });
  const opts = [{ id: '', name: t('Без группы') }, ...groups].map((g) => h('label', { class: 'row radio' },
    h('input', { type: 'radio', name: 'grp', value: g.id, checked: (deck.groupId || '') === g.id }), g.name));
  const r = await modal(t('Группа колоды'), h('div', {}, h('div', { class: 'radios' }, opts), h('label', { class: 'field', style: { marginTop: '12px' } }, nameInp)), [
    { label: t('Отмена'), kind: 'ghost', value: null },
    { label: t('Сохранить'), kind: 'primary', onClick: async () => {
      if (nameInp.value.trim()) return (await store.createGroup(nameInp.value)).id;
      return opts.map((l) => l.querySelector('input')).find((i) => i.checked)?.value ?? '';
    } },
  ]);
  if (r === null || r === undefined) return;
  await store.setDeckGroup(deck.id, r);
  render();
}

async function newDeck(groupId = null) {
  const name = await promptDialog(t('Новая колода'), '', t('Например: Еда, Глаголы 1 группы…'));
  if (!name) return;
  const d = await store.createDeck(name, groupId);
  go('#/deck/' + d.id);
}

// ---------------- Колода: 4 режима ----------------
const MODE_ICONS = {
  words: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  translate: '<path d="M4 7h9M8.5 4v3M6 7c.5 3 3 6 6 7M11 7c-.6 3.4-3 6-6 7"/><path d="m13 20 4-9 4 9M14.5 17h5"/>',
  context: '<path d="M3 12h4M17 12h4"/><rect x="9" y="9" width="6" height="6" rx="1.5"/><path d="M3 7h18M3 17h18" opacity=".35"/>',
  image: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5"/>',
};

async function viewDeck(id) {
  const deck = await db.get('decks', id);
  if (!deck) { go('#/'); return h('div'); }
  await store.ensureContextCards(id);
  const s = await store.settings();
  const all = await store.deckStats(id, s);
  const tr = await store.deckStats(id, s, 'translate');
  const cx = await store.deckStats(id, s, 'context');

  const modeMeta = (st, emptyLabel) => {
    if (!st.cards) return h('span', { class: 'tile-meta' }, emptyLabel);
    if (st.due) return h('span', { class: 'tile-meta due' }, h('b', {}, st.due), ' ', t('к повтору'));
    if (st.fresh) return h('span', { class: 'tile-meta new' }, h('b', {}, st.fresh), ' ', t('новых'));
    return h('span', { class: 'tile-meta' }, t('всё повторено'));
  };
  const tile = (key, title, sub, meta, onclick, disabled = false) => h('button', { class: 'tile mode' + (disabled ? ' off' : ''), onclick },
    h('span', { class: 'mode-ic' }, icon(MODE_ICONS[key])),
    h('span', { class: 'tile-name' }, title),
    h('span', { class: 'mode-sub' }, sub),
    meta);

  const menu = async () => {
    const r = await modal(deck.name, h('div'), [
      { label: t('Переименовать'), value: 'rename' },
      { label: t('Группа'), value: 'group' },
      { label: t('Импорт в колоду'), value: 'import' },
      { label: t('Удалить колоду'), kind: 'danger', value: 'delete' },
    ]);
    if (r === 'rename') {
      const n = await promptDialog(t('Переименовать'), deck.name);
      if (n) { await store.renameDeck(id, n); render(); }
    } else if (r === 'group') chooseGroup(deck);
    else if (r === 'import') importFlow(id);
    else if (r === 'delete') {
      if (await confirmDialog(t('Удалить колоду?'), t('«{name}» ({n}) переместится в корзину. Восстановить можно в Настройки → Корзина.', { name: deck.name, n: words(all.words) }), t('В корзину'), true)) {
        await store.trashDeck(id);
        toast(t('Колода в корзине'));
        go('#/');
      }
    }
  };

  return h('div', { class: 'page' },
    h('div', { class: 'head' },
      h('div', { style: { flex: 1, minWidth: 0 } },
        h('a', { class: 'back', href: '#/' }, icon(ICONS.back), t('Колоды')),
        h('h1', {}, deck.name),
        h('div', { class: 'muted small', style: { marginTop: '6px' } }, `${words(all.words)} · ${all.mature} ${t('выучено')}`)),
      h('button', { class: 'btn ghost icon-btn', onclick: menu, title: t('Ещё'), 'aria-label': t('Ещё') }, icon(ICONS.more))),
    h('div', { class: 'tiles modes' },
      tile('words', t('Словарь'), t('все слова, правка и добавление'),
        h('span', { class: 'tile-meta' }, h('b', {}, all.words), ' ', words(all.words).replace(/^\d+ /, '')),
        () => go(`#/deck/${id}/words`)),
      tile('translate', t('Перевод'), t('пишешь слово целиком'), modeMeta(tr, '—'),
        () => (tr.cards ? go(`#/study/${id}/translate`) : go(`#/deck/${id}/words`))),
      tile('context', t('Контекст'), t('вставь слово в предложение'), modeMeta(cx, t('нет примеров')),
        () => (cx.cards ? go(`#/study/${id}/context`) : toast(t('Контекст строится из примеров: слово в примере заменяется пропуском. Добавь пример к слову в «Словаре».'), 5000))),
      tile('image', t('Образы'), t('угадай по картинке'), h('span', { class: 'tile-meta' }, t('скоро')),
        () => toast(t('Режим «Образы» появится, когда у слов будут картинки. Сейчас в разработке.'), 4000), true)));
}

// ---------------- Словарь колоды ----------------
async function viewWords(id) {
  const deck = await db.get('decks', id);
  if (!deck) { go('#/'); return h('div'); }
  const list0 = await store.words(id);
  const cardsAll = await db.byIndex('cards', 'deckId', id);
  const status = new Map();
  for (const c of cardsAll) {
    if (c.mode !== 'translate') continue;
    const prev = status.get(c.wordId);
    const lvl = c.state === 'new' ? 0 : c.state === 'learning' ? 1 : c.stability >= 21 ? 3 : 2;
    status.set(c.wordId, prev == null ? lvl : Math.min(prev, lvl));
  }
  const DOT = ['', 'learning', 'review', 'mature'];
  const DOT_T = [t('новое'), t('учится'), t('повторяется'), t('выучено')];

  const search = h('input', { type: 'search', placeholder: t('Поиск по колоде…') });
  const list = h('div', { class: 'card words' });
  const draw = () => {
    const q = search.value.trim().toLowerCase();
    const shown = list0.filter((w) => !q || (w.fr + ' ' + w.ru).toLowerCase().includes(q));
    list.replaceChildren(...shown.map((w) => h('div', { class: 'word', onclick: () => editWord(id, w) },
      h('div', { class: 'fr', lang: 'fr' }, w.fr),
      h('div', { class: 'ru', lang: 'ru' }, w.ru),
      h('span', { class: 'dot ' + DOT[status.get(w.id) ?? 0], title: DOT_T[status.get(w.id) ?? 0] }),
      w.example ? h('div', { class: 'ex', lang: 'fr' }, w.example) : null)));
    if (!shown.length) list.append(h('div', { class: 'empty' }, list0.length ? t('Ничего не найдено') : t('Пока пусто — добавь первое слово')));
  };
  search.addEventListener('input', draw);
  draw();

  return h('div', { class: 'page' },
    h('div', { class: 'head' },
      h('div', { style: { flex: 1, minWidth: 0 } },
        h('a', { class: 'back', href: '#/deck/' + id }, icon(ICONS.back), deck.name),
        h('h1', {}, t('Словарь')),
        h('div', { class: 'muted small', style: { marginTop: '6px' } }, words(list0.length)))),
    h('div', { class: 'row', style: { marginBottom: '16px' } },
      h('button', { class: 'btn primary', onclick: () => editWord(id) }, icon(ICONS.plus), t('Новое слово')),
      h('div', { style: { flex: '1 1 200px' } }, search)),
    list);
}

async function editWord(deckId, word = null) {
  const fr = h('input', { type: 'text', lang: 'fr', value: word?.fr || '', placeholder: 'la maison', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false' });
  const ru = h('input', { type: 'text', lang: 'ru', value: word?.ru || '', placeholder: 'дом', autocomplete: 'off' });
  const ex = h('textarea', { lang: 'fr', placeholder: t('Пример: J\'habite dans une petite maison.'), rows: 2 }, word?.example || '');
  const notes = h('textarea', { placeholder: t('Заметки: род, исключения, ассоциации…'), rows: 2 }, word?.notes || '');
  const body = h('div', {},
    h('label', { class: 'field' }, h('span', {}, t('Французский (с артиклем для существительных)')), fr, accentBar(fr)),
    h('label', { class: 'field' }, h('span', {}, t('Русский (варианты через запятую)')), ru),
    h('label', { class: 'field' }, h('span', {}, t('Пример')), ex),
    h('label', { class: 'field' }, h('span', {}, t('Заметки')), notes),
    h('p', { class: 'muted small' }, t('Подсказка: необязательную часть пиши в скобках — «à côté (de)», варианты во французском — через «;».'), ' ', t('Пример со словом даёт карточку «Контекст».')));
  const save = async () => {
    try {
      if (!fr.value.trim() || !ru.value.trim()) throw new Error(t('Нужны и французский, и русский'));
      await store.saveWord(deckId, { fr: fr.value, ru: ru.value, example: ex.value, notes: notes.value }, word?.id);
      return true;
    } catch (e) { toast(e.message); return false; }
  };
  const buttons = [];
  if (word) buttons.push({ label: t('Удалить'), kind: 'ghost danger', onClick: async () => { await store.trashWord(word.id); toast(t('Слово в корзине')); return 'deleted'; } });
  buttons.push({ label: t('Отмена'), kind: 'ghost', value: null });
  if (!word) buttons.push({ label: t('Ещё одно'), onClick: async () => {
    if (!(await save())) return false;
    toast(t('Добавлено: {w}', { w: fr.value }));
    fr.value = ''; ru.value = ''; ex.value = ''; notes.value = '';
    fr.focus();
    render();
    return false;
  } });
  buttons.push({ label: t('Сохранить'), kind: 'primary', onClick: async () => ((await save()) ? 'saved' : false) });
  [fr, ru].forEach((i) => i.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); body.closest('.modal').querySelector('.btn.primary').click(); }
  }));
  const r = await modal(word ? t('Редактировать') : t('Новое слово'), body, buttons);
  if (r) render();
}

// ---------------- Тренировка (СУ: перевод и контекст) ----------------
async function viewStudy(deckId, mode = null, extraNew = 0) {
  const deck = deckId ? await db.get('decks', deckId) : null;
  const { queue, words: wordMap, settings } = await store.buildQueue(deckId, { extraNew, mode });
  const deckNames = new Map((await store.decks()).map((d) => [d.id, d.name]));
  const backHref = deckId ? '#/deck/' + deckId : '#/';
  const totalAtStart = queue.length;
  const session = { done: 0, correct: 0, errors: {}, again: 0 };

  const bar = h('i', { style: { width: '0%' } });
  const counter = h('span', { class: 'count' });
  const stage = h('div', { class: 'stage' });
  const root = h('div', { class: 'study' },
    h('div', { class: 'study-top' },
      h('a', { class: 'btn ghost icon-btn', href: backHref, title: t('Выйти'), 'aria-label': t('Выйти') }, icon(ICONS.close)),
      h('div', { class: 'progress' }, bar),
      counter),
    stage);

  const updateBar = () => {
    const left = queue.length;
    bar.style.width = (totalAtStart ? (100 * session.done) / (session.done + left) : 100) + '%';
    counter.textContent = `${session.done} / ${session.done + left}`;
  };

  const finish = () => {
    updateBar();
    const acc = session.done ? Math.round((100 * session.correct) / session.done) : 0;
    const errs = Object.entries(session.errors).sort((a, b) => b[1] - a[1]);
    stage.replaceChildren(h('div', { class: 'done' },
      h('div', { style: { fontSize: '44px' } }, session.done ? '✨' : '☕'),
      h('div', { class: 'big' }, session.done ? t('Сессия завершена') : t('Сейчас нечего повторять')),
      h('p', { class: 'muted' }, session.done ? (deck ? deck.name : t('Все колоды')) : t('Новые карточки на сегодня закончились, а повторения ещё не подошли.')),
      session.done ? h('div', { class: 'stats-grid' },
        h('div', { class: 'card' }, h('div', { class: 'n' }, session.done), h('div', { class: 'muted small' }, t('ответов'))),
        h('div', { class: 'card' }, h('div', { class: 'n' }, acc + '%'), h('div', { class: 'muted small' }, t('точность'))),
        h('div', { class: 'card' }, h('div', { class: 'n' }, session.again), h('div', { class: 'muted small' }, t('ошибок')))) : null,
      errs.length ? h('div', { class: 'errs', style: { justifyContent: 'center' } },
        errs.map(([k, n]) => h('span', { class: 'chip' }, t(ERROR_LABELS[k] || k), h('b', {}, n)))) : null,
      h('div', { class: 'row', style: { justifyContent: 'center', marginTop: '24px' } },
        h('a', { class: 'btn', href: backHref }, t('Готово')),
        h('button', { class: 'btn primary', onclick: async () => main.replaceChildren(await viewStudy(deckId, mode, 10)) }, t('+10 новых')))));
  };

  const showCard = () => {
    updateBar();
    const card = queue[0];
    if (!card) return finish();
    const word = wordMap.get(card.wordId);
    const cloze = card.mode === 'context' && word ? makeCloze(word.fr, word.example) : null;
    if (!word || (card.mode === 'context' && !cloze)) { queue.shift(); return showCard(); }

    // Что спрашиваем и что ждём в ответ.
    let peeked = false;
    let askLang, ansLang, expected, dirLabel, promptEl, notesEl = null;
    if (card.mode === 'context') {
      askLang = 'fr'; ansLang = 'fr'; expected = cloze.answer; dirLabel = t('Контекст');
      promptEl = h('div', { class: 'prompt cloze', lang: 'fr' }, cloze.before, h('span', { class: 'gap' }, '\u2002'.repeat(Math.max(4, Math.min(12, cloze.answer.length)))), cloze.after);
      // Без подсказки: французское слово не показываем. По кнопке — только русский перевод (оценка снижается).
      const hintBtn = h('button', { class: 'hint-btn', type: 'button', onclick: () => {
        peeked = true;
        hintBtn.replaceWith(h('div', { class: 'prompt-notes hint-shown', lang: 'ru' }, word.ru));
        input.focus();
      } }, icon(ICONS.eye), t('Подсказка'));
      notesEl = hintBtn;
    } else {
      const dir = store.DIRECTIONS[card.dir];
      askLang = dir.ask; ansLang = dir.answer; expected = word[dir.answer]; dirLabel = dir.label;
      promptEl = h('div', { class: 'prompt', lang: askLang }, word[askLang]);
      // Заметки — только при вопросе с русского (во FR→RU они бы выдали ответ).
      if (askLang === 'ru' && word.notes) notesEl = h('div', { class: 'prompt-notes' }, word.notes);
    }
    const isFr = ansLang === 'fr';

    let checked = false;
    const input = answerInput({ lang: ansLang, placeholder: isFr ? t('Écris en français…') : t('Напиши по-русски…'), onEnter: () => (checked ? next() : doCheck()) });
    const result = h('div');
    const btnCheck = h('button', { class: 'btn primary big', onclick: () => doCheck() }, t('Проверить'), h('span', { class: 'kbd' }, 'Enter'));
    const btnSkip = h('button', { class: 'btn ghost', onclick: () => doCheck(true) }, t('Не знаю'));
    const actions = h('div', { class: 'actions' }, btnSkip, btnCheck);

    const q = h('div', { class: 'card q' },
      h('div', { class: 'dir' },
        h('span', { class: 'tag deck' }, deckNames.get(card.deckId) || ''),
        h('span', { class: 'tag' }, dirLabel),
        card.state === 'new' ? h('span', { class: 'tag new' }, t('новое')) : null),
      promptEl, notesEl,
      h('div', { class: 'answer-row' }, input, isFr ? accentBar(input) : null),
      result,
      actions);
    stage.replaceChildren(q);
    setTimeout(() => input.focus(), 40);


    let grade = 1, res = null;
    function doCheck(giveUp = false) {
      if (checked) return;
      if (!giveUp && !input.value.trim()) { input.classList.add('shake'); setTimeout(() => input.classList.remove('shake'), 300); return; }
      checked = true;
      q.querySelector('.hint-btn')?.remove();
      res = giveUp ? { verdict: 'wrong', target: expected, ops: [], errors: ['wrong'] } : check(input.value, expected, ansLang);
      grade = gradeFor(res.verdict, { peeked });
      input.readOnly = true;
      const cls = res.verdict === 'correct' ? 'ok' : res.verdict === 'accent' ? 'warn' : 'bad';
      input.classList.add(cls);
      const VERD = {
        correct: [ICONS.check, t('Верно')],
        accent: [ICONS.warn, t('Почти: ошибка в диакритике')],
        typo: [ICONS.x, t('Опечатка')],
        wrong: [ICONS.x, giveUp ? t('Правильный ответ') : t('Неверно')],
      }[res.verdict];
      if (res.verdict === 'typo' && res.errors.includes('article')) VERD[1] = t('Не тот артикль');
      const prev = store.preview(card, Date.now(), settings.retention);
      const nextIn = h('span', { class: 'next-in' }, t('снова через {t}', { t: fmtInterval(prev[grade]) }));
      const full = card.mode === 'context'
        ? h('div', { class: 'full' },
          h('div', { lang: 'fr' }, cloze.before, h('b', { class: 'filled' }, cloze.answer), cloze.after),
          h('div', { class: 'ex' }, h('span', { lang: 'fr' }, word.fr), ' — ', h('span', { lang: 'ru' }, word.ru), word.notes ? ' · ' + word.notes : ''))
        : h('div', { class: 'full' },
          h('div', { lang: ansLang }, h('b', {}, expected)),
          word.example ? h('div', { class: 'ex', lang: 'fr' }, word.example) : null,
          askLang === 'fr' && word.notes ? h('div', { class: 'ex' }, word.notes) : null);
      const errs = res.errors.filter((e) => e !== 'wrong');
      result.replaceChildren(h('div', { class: 'result ' + cls },
        h('div', { class: 'verdict' }, icon(VERD[0]), VERD[1], nextIn),
        res.verdict !== 'correct' && !giveUp && res.ops.length ? renderDiff(res.ops) : null,
        full,
        errs.length ? h('div', { class: 'errs' }, errs.map((e) => h('span', { class: 'chip' }, t(ERROR_LABELS[e])))) : null));

      const btnNext = h('button', { class: 'btn primary big', onclick: () => next() }, t('Дальше'), h('span', { class: 'kbd' }, 'Enter'));
      const extra = [];
      if (res.verdict === 'correct') {
        extra.push(h('button', { class: 'btn ghost', onclick: () => { grade = 4; next(); } }, t('Легко · {t}', { t: fmtInterval(prev[4]) })));
      } else if (!giveUp) {
        // Ручное исправление (например, синоним, которого нет в карточке).
        extra.push(h('button', { class: 'btn ghost', onclick: () => { grade = 3; res.errors = []; res.verdict = 'override'; next(); } }, t('Засчитать')));
      }
      actions.replaceChildren(...extra, btnNext);
      input.focus();
    }

    let moving = false;
    async function next() {
      if (moving) return;
      moving = true;
      const updated = await store.recordReview(card, grade, { answer: input.value, verdict: res.verdict, errors: res.errors, peeked });
      session.done++;
      if (grade >= 2) session.correct++;
      else session.again++;
      for (const e of res.errors || []) session.errors[e] = (session.errors[e] || 0) + 1;
      queue.shift();
      if (updated.state === 'learning') {
        const pos = Math.min(queue.length, grade === 1 ? 3 : 6);
        queue.splice(pos, 0, updated);
      }
      showCard();
    }
  };

  showCard();
  return root;
}

function renderDiff(ops) {
  const mine = h('div', {}, h('span', { class: 'lab' }, t('Ты написал')));
  const right = h('div', {}, h('span', { class: 'lab' }, t('Правильно')));
  for (const o of ops) {
    if (o.t === 'eq') { mine.append(o.a); right.append(o.b); }
    else if (o.t === 'acc') { mine.append(h('mark', { class: 'm-acc' }, o.a)); right.append(h('mark', { class: 'm-acc' }, o.b)); }
    else if (o.t === 'sub') { mine.append(h('mark', { class: 'm-sub' }, o.a)); right.append(h('mark', { class: 'm-miss' }, o.b)); }
    else if (o.t === 'extra') { mine.append(h('mark', { class: 'm-extra' }, o.a)); }
    else if (o.t === 'miss') { mine.append(h('span', { class: 'm-gap' }, '·')); right.append(h('mark', { class: 'm-miss' }, o.b)); }
  }
  return h('div', { class: 'diff' }, mine, right);
}

// ---------------- Экзамен ----------------
let currentExam = null;

function seg(options, value, onChange) {
  const el = h('div', { class: 'seg', role: 'radiogroup' });
  const draw = () => el.replaceChildren(...options.map(([v, label]) => h('button', {
    class: value === v ? 'on' : '', role: 'radio', 'aria-checked': String(value === v),
    onclick: () => { value = v; draw(); onChange(v); },
  }, label)));
  draw();
  return el;
}

async function viewExamSetup() {
  const decks = await store.decks();
  const groups = await store.groups();
  const allWords = await store.liveWords();
  const wc = new Map();
  for (const w of allWords) wc.set(w.deckId, (wc.get(w.deckId) || 0) + 1);
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('examSetup') || '{}'); } catch { /* ignore */ }
  let perDeck = saved.perDeck ?? 5;
  let dir = saved.dir ?? 'ru2fr';
  const cur = currentGroup();
  const preselect = (d) => (saved.decks ? saved.decks.includes(d.id) : cur === ALL || (cur === NONE ? !d.groupId : d.groupId === cur));

  const boxes = new Map();
  const summary = h('div', { class: 'muted small' });
  const startBtn = h('button', { class: 'btn primary big', onclick: start }, icon(ICONS.play), t('Начать'));
  const update = () => {
    const ids = [...boxes].filter(([, cb]) => cb.checked).map(([id]) => id);
    const n = ids.reduce((acc, id) => acc + (perDeck ? Math.min(perDeck, wc.get(id) || 0) : wc.get(id) || 0), 0);
    summary.textContent = t('{q} из {d}', { q: count(n, ['вопрос', 'вопроса', 'вопросов'], ['question', 'questions']), d: count(ids.length, ['колоды', 'колод', 'колод'], ['paquet', 'paquets']) });
    startBtn.disabled = !n;
  };

  const section = (title, list) => {
    if (!list.length) return null;
    const all = h('input', { type: 'checkbox' });
    const items = list.map((d) => {
      const cb = h('input', { type: 'checkbox', checked: preselect(d) && (wc.get(d.id) || 0) > 0, disabled: !(wc.get(d.id) || 0) });
      boxes.set(d.id, cb);
      cb.addEventListener('change', () => { syncAll(); update(); });
      return h('label', { class: 'check-row' }, cb, h('span', { style: { flex: 1 } }, d.name), h('span', { class: 'muted small' }, wc.get(d.id) || 0));
    });
    const syncAll = () => { all.checked = items.every((l) => l.querySelector('input').checked || l.querySelector('input').disabled); };
    all.addEventListener('change', () => { items.forEach((l) => { const c = l.querySelector('input'); if (!c.disabled) c.checked = all.checked; }); update(); });
    syncAll();
    return h('div', { class: 'card', style: { marginBottom: '12px' } },
      h('label', { class: 'check-row head-row' }, all, h('b', {}, title)), items);
  };
  const grouped = groups.map((g) => section(g.name, decks.filter((d) => d.groupId === g.id)));
  const rest = decks.filter((d) => !d.groupId || !groups.some((g) => g.id === d.groupId));

  async function start() {
    const ids = [...boxes].filter(([, cb]) => cb.checked).map(([id]) => id);
    try { localStorage.setItem('examSetup', JSON.stringify({ perDeck, dir, decks: ids })); } catch { /* ignore */ }
    const questions = await exam.buildExam(ids, perDeck, dir);
    if (!questions.length) return;
    currentExam = { id: db.uid(), ts: Date.now(), deckIds: ids, perDeck, dir, questions, items: [] };
    go('#/exam/run');
  }

  const page = h('div', { class: 'page' },
    h('div', { class: 'head' },
      h('div', { style: { flex: 1 } },
        h('a', { class: 'back', href: '#/' }, icon(ICONS.back), t('Слова')),
        h('h1', {}, t('Экзамен')),
        h('p', { class: 'muted small', style: { margin: '6px 0 0' } }, t('Срез по выбранным колодам. Приложение берёт из каждой колоды несколько слов: сначала те, что давно не проверялись и где были ошибки, так что за несколько экзаменов пройдёшь всё. На интервальное повторение не влияет.')))),
    h('div', { class: 'card', style: { padding: '14px 18px', marginBottom: '16px' } },
      h('div', { class: 'row', style: { marginBottom: '12px' } }, h('span', { style: { flex: 1 } }, t('Слов из каждой колоды')),
        seg([[5, '5'], [10, '10'], [20, '20'], [0, t('все')]], perDeck, (v) => { perDeck = v; update(); })),
      h('div', { class: 'row' }, h('span', { style: { flex: 1 } }, t('Направление')),
        seg([['ru2fr', 'RU→FR'], ['fr2ru', 'FR→RU'], ['mix', t('микс')]], dir, (v) => { dir = v; }))),
    grouped,
    section(groups.length ? t('Без группы') : t('Колоды'), rest),
    h('div', { class: 'sticky-start' }, summary, startBtn));
  update();
  return page;
}

async function viewExamRun() {
  const ex = currentExam;
  if (!ex) { setTimeout(() => go('#/exam'), 0); return h('div'); }
  const wordMap = new Map((await store.liveWords()).map((w) => [w.id, w]));
  const deckNames = new Map((await store.decks()).map((d) => [d.id, d.name]));
  const total = ex.questions.length;
  const bar = h('i', { style: { width: '0%' } });
  const counter = h('span', { class: 'count' });
  const stage = h('div', { class: 'stage' });
  const root = h('div', { class: 'study' },
    h('div', { class: 'study-top' },
      h('button', { class: 'btn ghost icon-btn', title: t('Выйти'), 'aria-label': t('Выйти'), onclick: async () => {
        if (await confirmDialog(t('Прервать экзамен?'), t('Результат не сохранится.'), t('Прервать'))) { currentExam = null; go('#/'); }
      } }, icon(ICONS.close)),
      h('div', { class: 'progress' }, bar),
      counter),
    stage);

  const show = () => {
    const i = ex.items.length;
    bar.style.width = (100 * i) / total + '%';
    counter.textContent = `${i} / ${total}`;
    if (i >= total) return finishExam();
    const qd = ex.questions[i];
    const word = wordMap.get(qd.wordId);
    if (!word) { ex.questions.splice(i, 1); return show(); }
    const d = store.DIRECTIONS[qd.dir];
    const expected = word[d.answer];
    const isFr = d.answer === 'fr';
    let res = null, done = false, ok = false;
    const input = answerInput({ lang: d.answer, placeholder: isFr ? t('Écris en français…') : t('Напиши по-русски…'), onEnter: () => (done ? next() : doCheck()) });
    const result = h('div');
    const actions = h('div', { class: 'actions' },
      h('button', { class: 'btn ghost', onclick: () => doCheck(true) }, t('Не знаю')),
      h('button', { class: 'btn primary big', onclick: () => doCheck() }, t('Проверить'), h('span', { class: 'kbd' }, 'Enter')));
    stage.replaceChildren(h('div', { class: 'card q' },
      h('div', { class: 'dir' }, h('span', { class: 'tag deck' }, deckNames.get(qd.deckId) || ''), h('span', { class: 'tag' }, d.label), h('span', { class: 'tag exam' }, t('Экзамен'))),
      h('div', { class: 'prompt', lang: d.ask }, word[d.ask]),
      h('div', { class: 'answer-row' }, input, isFr ? accentBar(input) : null),
      result, actions));
    setTimeout(() => input.focus(), 40);
    function doCheck(giveUp = false) {
      if (done) return;
      if (!giveUp && !input.value.trim()) return;
      done = true;
      res = giveUp ? { verdict: 'wrong', ops: [], errors: ['wrong'] } : check(input.value, expected, d.answer);
      ok = res.verdict === 'correct';
      input.readOnly = true;
      const cls = ok ? 'ok' : res.verdict === 'accent' ? 'warn' : 'bad';
      input.classList.add(cls);
      const label = ok ? t('Верно') : res.verdict === 'accent' ? t('Почти: ошибка в диакритике') : res.errors.includes('article') && res.verdict === 'typo' ? t('Не тот артикль') : giveUp ? t('Правильный ответ') : t('Неверно');
      result.replaceChildren(h('div', { class: 'result ' + cls },
        h('div', { class: 'verdict' }, icon(ok ? ICONS.check : ICONS.x), label),
        !ok && !giveUp && res.ops.length ? renderDiff(res.ops) : null,
        h('div', { class: 'full' }, h('div', { lang: d.answer }, h('b', {}, expected)))));
      actions.replaceChildren(...[
        ok ? null : h('button', { class: 'btn ghost', onclick: () => { ok = true; res.errors = []; next(); } }, t('Засчитать')),
        h('button', { class: 'btn primary big', onclick: () => next() }, t('Дальше'), h('span', { class: 'kbd' }, 'Enter'))].filter(Boolean));
      input.focus();
    }
    function next() {
      ex.items.push({ wordId: qd.wordId, deckId: qd.deckId, dir: qd.dir, prompt: word[d.ask], expected, answer: input.value, ok, verdict: res.verdict, errors: res.errors || [] });
      show();
    }
  };

  async function finishExam() {
    const okN = ex.items.filter((i) => i.ok).length;
    ex.score = total ? Math.round((100 * okN) / total) : 0;
    ex.total = total;
    ex.correct = okN;
    const toSave = { ...ex };
    delete toSave.questions;
    await exam.saveExam(toSave);
    currentExam = null;
    location.hash = '#/history/' + ex.id;
  }

  show();
  return root;
}

function pctClass(p) { return p >= 85 ? 'good' : p >= 60 ? 'mid' : 'low'; }

async function viewHistory() {
  const list = await exam.history();
  const decks = await store.decks();
  const groups = await store.groups();
  const deckName = new Map(decks.map((d) => [d.id, d.name]));
  const deckGroup = new Map(decks.map((d) => [d.id, d.groupId]));
  const page = h('div', { class: 'page' },
    h('div', { class: 'head' }, h('div', { style: { flex: 1 } },
      h('a', { class: 'back', href: '#/' }, icon(ICONS.back), t('Слова')),
      h('h1', {}, t('История')))),
  );
  if (!list.length) {
    page.append(h('div', { class: 'card empty' }, h('div', { class: 'big' }, t('Пока нет экзаменов')),
      h('p', {}, t('Пройди первый срез — здесь появятся результаты и слабые темы.')),
      h('a', { class: 'btn primary', href: '#/exam', style: { marginTop: '12px' } }, t('Экзамен'))));
    return page;
  }
  const agg = exam.aggregate(list, { last: 10 });
  // Динамика
  const max = 100;
  page.append(h('h2', {}, t('Динамика')),
    h('div', { class: 'card spark' }, agg.trend.map((v) => h('div', { class: 'spark-col', title: v + '%' },
      h('span', { class: 'spark-v' }, v), h('i', { class: pctClass(v), style: { height: Math.max(4, (v / max) * 100) + '%' } })))));
  // Слабые колоды
  page.append(h('h2', {}, t('Что повторять: колоды (последние 10 экзаменов)')),
    h('div', { class: 'card bars' }, agg.decks.slice(0, 8).map((d) => h('a', { class: 'bar-row', href: '#/deck/' + d.deckId },
      h('span', { class: 'bar-name' }, deckName.get(d.deckId) || '—'),
      h('span', { class: 'bar-track' }, h('i', { class: pctClass(d.pct), style: { width: d.pct + '%' } })),
      h('span', { class: 'bar-pct' }, d.pct + '%')))));
  // Группы
  if (groups.length) {
    const byG = new Map();
    for (const d of agg.decks) {
      const g = deckGroup.get(d.deckId) || NONE;
      const x = byG.get(g) || { asked: 0, ok: 0 };
      x.asked += d.asked; x.ok += d.ok; byG.set(g, x);
    }
    const rows = [...byG].map(([g, x]) => ({ name: g === NONE ? t('Без группы') : groups.find((y) => y.id === g)?.name || '—', pct: Math.round((100 * x.ok) / x.asked) })).sort((a, b) => a.pct - b.pct);
    page.append(h('h2', {}, t('По группам')), h('div', { class: 'card bars' }, rows.map((r) => h('div', { class: 'bar-row' },
      h('span', { class: 'bar-name' }, r.name), h('span', { class: 'bar-track' }, h('i', { class: pctClass(r.pct), style: { width: r.pct + '%' } })), h('span', { class: 'bar-pct' }, r.pct + '%')))));
  }
  const errs = Object.entries(agg.errors).sort((a, b) => b[1] - a[1]);
  if (errs.length) page.append(h('h2', {}, t('Типы ошибок')), h('div', { class: 'errs' }, errs.map(([k, n]) => h('span', { class: 'chip' }, t(ERROR_LABELS[k] || k), h('b', {}, n)))));
  // Список экзаменов
  page.append(h('h2', {}, t('Все экзамены')),
    h('div', { class: 'card words' }, list.map((e) => h('a', { class: 'exam-row', href: '#/history/' + e.id },
      h('span', { class: 'score ' + pctClass(e.score) }, e.score + '%'),
      h('span', { style: { flex: 1, minWidth: 0 } },
        h('div', {}, new Date(e.ts).toLocaleString(getLang(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })),
        h('div', { class: 'muted small ellipsis' }, `${e.correct}/${e.total} · ` + (e.deckIds || []).map((id) => deckName.get(id) || '—').join(', '))),
      icon(ICONS.chev)))));
  return page;
}

async function viewExamDetail(id) {
  const e = (await exam.history()).find((x) => x.id === id);
  if (!e) { setTimeout(() => go('#/history'), 0); return h('div'); }
  const deckName = new Map((await store.decks()).map((d) => [d.id, d.name]));
  const per = exam.aggregate([e]).decks;
  const wrong = e.items.filter((i) => !i.ok);
  return h('div', { class: 'page' },
    h('div', { class: 'head' }, h('div', { style: { flex: 1 } },
      h('a', { class: 'back', href: '#/history' }, icon(ICONS.back), t('История')),
      h('h1', {}, t('Экзамен')),
      h('div', { class: 'muted small', style: { marginTop: '6px' } }, new Date(e.ts).toLocaleString(getLang())))),
    h('div', { class: 'card exam-score' },
      h('div', { class: 'big-score ' + pctClass(e.score) }, e.score + '%'),
      h('div', { class: 'muted' }, t('{c} из {n} верно', { c: e.correct, n: e.total }))),
    h('h2', {}, t('По колодам')),
    h('div', { class: 'card bars' }, per.map((d) => h('a', { class: 'bar-row', href: '#/deck/' + d.deckId },
      h('span', { class: 'bar-name' }, deckName.get(d.deckId) || '—'),
      h('span', { class: 'bar-track' }, h('i', { class: pctClass(d.pct), style: { width: d.pct + '%' } })),
      h('span', { class: 'bar-pct' }, `${d.ok}/${d.asked}`)))),
    wrong.length ? h('div', {},
      h('div', { class: 'row', style: { margin: '28px 0 10px' } },
        h('h2', { style: { margin: 0, flex: 1 } }, t('Ошибки')),
        h('button', { class: 'btn', onclick: async () => {
          const n = await exam.sendToReview(wrong.map((i) => i.wordId));
          toast(n ? t('Отправлено на повторение: {n}', { n }) : t('Эти слова ещё не начаты — они и так в новых'));
        } }, t('На повторение'))),
      h('div', { class: 'card words' }, wrong.map((i) => h('div', { class: 'word static' },
        h('div', {}, h('div', { class: 'muted small' }, i.prompt), h('div', { class: 'fr' }, i.expected)),
        h('div', { class: 'wrong-ans' }, i.answer || '—'))))) : h('p', { class: 'muted', style: { textAlign: 'center', marginTop: '24px' } }, t('Без ошибок. Bravo !')),
    h('div', { class: 'row', style: { justifyContent: 'center', marginTop: '24px' } },
      h('a', { class: 'btn', href: '#/' }, t('Готово')),
      h('a', { class: 'btn primary', href: '#/exam' }, t('Ещё экзамен'))));
}

// ---------------- Импорт / экспорт ----------------
async function importFlow(targetDeckId = null) {
  const area = h('textarea', { rows: 5, placeholder: 'parler\tговорить\nfinir\tзаканчивать' });
  let fileText = null, fileName = '';
  const fileLabel = h('span', { class: 'muted small' }, t('Файл не выбран'));
  const body = h('div', {},
    h('p', { class: 'muted small', style: { marginTop: 0 } },
      t('Поддерживается: экспорт Anki («Notes in Plain Text», .txt), Quizlet (термин TAB определение), CSV, и бэкап этого приложения (.json). Сторона FR/RU определяется автоматически.')),
    h('div', { class: 'row', style: { marginBottom: '12px' } },
      h('button', { class: 'btn', onclick: async () => {
        const f = await pickFile('.txt,.tsv,.csv,.json,text/plain,application/json');
        if (!f) return;
        fileText = await f.text(); fileName = f.name;
        fileLabel.textContent = f.name;
      } }, icon(ICONS.upload), t('Выбрать файл')), fileLabel),
    h('label', { class: 'field' }, h('span', {}, t('или вставь текст')), area));
  const r = await modal(t('Импорт'), body, [
    { label: t('Отмена'), kind: 'ghost', value: null },
    { label: t('Дальше'), kind: 'primary', onClick: () => {
      const text = fileText ?? area.value;
      if (!text.trim()) { toast(t('Выбери файл или вставь текст')); return false; }
      try { return parseImport(text, fileName); } catch (e) { toast(t('Не удалось разобрать: {e}', { e: e.message })); return false; }
    } },
  ]);
  if (!r) return;

  if (r.kind === 'backup') {
    const n = (r.data.words || []).filter((w) => !w.deleted).length;
    if (!(await confirmDialog(t('Восстановить из бэкапа?'), t('В файле {n} слов. Данные объединятся с текущими: по каждой записи остаётся более свежая версия.', { n }), t('Объединить')))) return;
    const st = await db.merge(r.data);
    toast(t('Готово: обновлено {w} слов, {r} ответов', { w: st.words, r: st.reviews }));
    return render();
  }

  const decks = await store.decks();
  const targetDeck = targetDeckId ? decks.find((d) => d.id === targetDeckId) : null;
  const total = r.decks.reduce((n, d) => n + d.words.length, 0);
  if (!total) { toast(t('Не нашёл ни одной пары слов')); return; }
  const preview = h('div', { class: 'card preview' }, h('table', { style: { width: '100%', borderCollapse: 'collapse' } },
    r.decks.flatMap((d) => d.words.slice(0, 6).map((w) => h('tr', {}, h('td', {}, h('b', {}, w.fr)), h('td', {}, w.ru), h('td', { class: 'muted' }, w.example))))));
  const plan = r.decks.map((d) => {
    const existing = targetDeck || decks.find((x) => x.name === d.name);
    return h('li', {}, h('span', { style: { flex: 1 } }, existing ? t('→ «{n}»', { n: existing.name }) : t('+ новая колода «{n}»', { n: d.name }), d.group ? h('span', { class: 'chip', style: { marginLeft: '8px' } }, d.group) : null), h('span', { class: 'chip' }, words(d.words.length)));
  });
  const ok = await modal(t('Найдено {n} слов', { n: total }), h('div', {},
    h('ul', { class: 'card list-plain', style: { marginBottom: '12px' } }, plan),
    h('p', { class: 'muted small' }, t('Первые строки:')), preview,
    r.skipped ? h('p', { class: 'muted small' }, t('Пропущено строк: {n}', { n: r.skipped })) : null), [
    { label: t('Отмена'), kind: 'ghost', value: false },
    { label: t('Импортировать'), kind: 'primary', value: true },
  ]);
  if (!ok) return;
  let added = 0, lastDeck = null;
  const groups = await store.groups();
  for (const d of r.decks) {
    // «#group:A1» в файле: найти или создать группу.
    let groupId = null;
    if (d.group) {
      let g = groups.find((x) => x.name.toLowerCase() === d.group.toLowerCase());
      if (!g) { g = await store.createGroup(d.group); groups.push(g); }
      groupId = g.id;
    }
    let deck = targetDeck || decks.find((x) => x.name === d.name);
    if (!deck) { deck = await store.createDeck(d.name, groupId); decks.push(deck); }
    else if (groupId && !deck.groupId) await store.setDeckGroup(deck.id, groupId);
    added += await store.addWords(deck.id, d.words);
    lastDeck = deck;
  }
  toast(t('Добавлено {n} слов', { n: added }) + (added < total ? t(' (дубликатов пропущено: {n})', { n: total - added }) : ''));
  if (r.decks.length === 1 && lastDeck) go('#/deck/' + lastDeck.id); else render();
}

async function exportBackup() {
  const data = await db.dump();
  const d = new Date().toISOString().slice(0, 10);
  download(`mam-french-backup-${d}.json`, JSON.stringify(data));
  await db.setMeta('lastBackup', Date.now());
  toast(t('Бэкап сохранён'));
}

// ---------------- Настройки ----------------
async function viewSettings() {
  const s = await store.settings();
  const stats = await store.errorStats(30);
  const lastBackup = await db.getMeta('lastBackup', 0);
  const trashCount = (await store.trash()).length;
  const newPerDay = h('input', { type: 'number', min: 0, max: 500, value: s.newPerDay, style: { width: '110px' } });
  const dirs = Object.entries(store.DIRECTIONS).map(([k, v]) => {
    const cb = h('input', { type: 'checkbox', checked: s.directions.includes(k) });
    cb.dataset.dir = k;
    return h('label', { class: 'row', style: { gap: '8px', cursor: 'pointer' } }, cb, v.label);
  });
  const save = async () => {
    const directions = dirs.map((l) => l.querySelector('input')).filter((c) => c.checked).map((c) => c.dataset.dir);
    if (!directions.length) { toast(t('Нужно хотя бы одно направление')); return; }
    await store.saveSettings({ ...s, newPerDay: Math.max(0, parseInt(newPerDay.value, 10) || 0), directions });
    toast(t('Сохранено'));
  };
  newPerDay.addEventListener('change', save);
  dirs.forEach((l) => l.querySelector('input').addEventListener('change', save));

  const langSeg = h('div', { class: 'seg', role: 'radiogroup', 'aria-label': t('Язык интерфейса') },
    Object.entries(LANGS).map(([k, label]) => h('button', {
      class: getLang() === k ? 'on' : '', role: 'radio', 'aria-checked': String(getLang() === k),
      onclick: () => { if (getLang() !== k) { setLang(k); render(); } },
    }, label)));

  const byErr = Object.entries(stats.by).filter(([k]) => k !== 'wrong').sort((a, b) => b[1] - a[1]);

  return h('div', { class: 'page' },
    h('div', { class: 'head' }, h('h1', {}, t('Настройки'))),
    h('div', { class: 'card', style: { padding: '14px 18px' } },
      h('div', { class: 'row' }, h('span', { style: { flex: 1 } }, t('Язык интерфейса')), langSeg)),
    h('h2', {}, t('Тренировка')),
    h('div', { class: 'card', style: { padding: '18px' } },
      h('div', { class: 'row', style: { marginBottom: '14px' } }, h('span', { style: { flex: 1 } }, t('Новых карточек в день')), newPerDay),
      h('div', { class: 'row', style: { gap: '18px' } }, h('span', { style: { flex: 1 } }, t('Направления перевода')), dirs)),
    h('h2', {}, t('Статистика за 30 дней')),
    h('div', { class: 'card', style: { padding: '18px' } },
      h('div', { class: 'row' },
        h('span', { class: 'chip' }, h('b', {}, stats.total), t('ответов')),
        h('span', { class: 'chip' }, h('b', {}, stats.total ? Math.round((100 * stats.correct) / stats.total) + '%' : '—'), t('точность'))),
      byErr.length ? h('div', { style: { marginTop: '12px' } }, h('div', { class: 'muted small' }, t('Мои слабые места:')),
        h('div', { class: 'errs' }, byErr.map(([k, n]) => h('span', { class: 'chip' }, t(ERROR_LABELS[k] || k), h('b', {}, n))))) : null),
    h('h2', {}, t('Синхронизация')),
    await syncSection(),
    h('h2', {}, t('Данные')),
    h('div', { class: 'card', style: { padding: '18px' } },
      h('div', { class: 'row' },
        h('button', { class: 'btn', onclick: exportBackup }, icon(ICONS.download), t('Экспорт бэкапа (.json)')),
        h('button', { class: 'btn', onclick: () => importFlow() }, icon(ICONS.upload), t('Импорт'))),
      h('p', { class: 'muted small', style: { marginBottom: 0 } },
        t('Данные хранятся на этом устройстве. Последний бэкап: {t}.', { t: lastBackup ? new Date(lastBackup).toLocaleString(getLang()) : t('ещё не делался') }))),
    h('a', { class: 'card link-row', href: '#/trash', style: { marginTop: '12px' } },
      icon(ICONS.trash), h('span', { style: { flex: 1 } }, t('Корзина')),
      trashCount ? h('span', { class: 'chip' }, trashCount) : null, icon(ICONS.chev)),
    h('h2', {}, t('Опасная зона')),
    h('div', { class: 'card', style: { padding: '18px' } },
      h('button', { class: 'btn danger', onclick: async () => {
        if (await confirmDialog(t('Стереть все данные на этом устройстве?'), t('Слова, колоды и прогресс будут удалены. Сначала сделай экспорт бэкапа.'), t('Стереть'), true)) {
          await db.wipe(); toast(t('Данные стёрты')); go('#/');
        }
      } }, t('Стереть всё'))),
    h('p', { class: 'muted small', style: { textAlign: 'center', marginTop: '28px' } }, 'Mam French v' + VERSION));
}

async function syncSection() {
  const cfg = await sync.getConfig();
  const box = h('div', { class: 'card', style: { padding: '18px' } });
  if (cfg) {
    const err = h('div', { class: 'small', style: { color: 'var(--bad)' } });
    sync.onStatus((st) => { err.textContent = st.status === 'error' ? st.message : ''; });
    box.append(
      h('div', { class: 'small muted', style: { marginBottom: '8px' } }, t('Репозиторий: {r}', { r: `${cfg.owner}/${cfg.repo}` })),
      h('div', { class: 'row' }, syncBadge()), err,
      h('div', { class: 'row', style: { marginTop: '12px' } },
        h('button', { class: 'btn primary', onclick: async () => {
          try {
            const r = await sync.syncNow();
            toast(r ? t('Готово') + (r.pulled ? t(': получено записей {n}', { n: r.pulled }) : '') + (r.pushed ? t(', изменения отправлены') : '') : t('Синхронизация недоступна'));
            if (r?.pulled) render();
          } catch (e) { toast(e.message, 5000); }
        } }, t('Синхронизировать сейчас')),
        h('button', { class: 'btn ghost danger', onclick: async () => {
          if (await confirmDialog(t('Отключить синхронизацию?'), t('Данные на устройстве и в GitHub останутся. Токен будет удалён с этого устройства.'), t('Отключить'))) {
            await sync.setConfig(null); render();
          }
        } }, t('Отключить'))));
    return box;
  }
  const owner = h('input', { type: 'text', placeholder: t('логин на GitHub'), value: 'markstudent001-glitch', autocapitalize: 'off', spellcheck: 'false' });
  const repo = h('input', { type: 'text', placeholder: 'mam-french-data', value: 'mam-french-data', autocapitalize: 'off', spellcheck: 'false' });
  const token = h('input', { type: 'password', placeholder: 'github_pat_…', autocomplete: 'off', spellcheck: 'false' });
  box.append(
    h('p', { class: 'small muted', style: { marginTop: 0 } },
      t('Данные хранятся в отдельном приватном репозитории (файл data.json). Токен остаётся только на этом устройстве. Как получить токен — в README репозитория приложения, раздел «Синхронизация».')),
    h('label', { class: 'field' }, h('span', {}, t('Владелец')), owner),
    h('label', { class: 'field' }, h('span', {}, t('Репозиторий с данными (приватный)')), repo),
    h('label', { class: 'field' }, h('span', {}, t('Fine-grained токен')), token),
    h('button', { class: 'btn primary', onclick: async (e) => {
      const c = { owner: owner.value.trim(), repo: repo.value.trim(), token: token.value.trim() };
      if (!c.owner || !c.repo || !c.token) { toast(t('Заполни все три поля')); return; }
      e.target.disabled = true;
      try {
        const r = await sync.testConfig(c);
        if (r === 'warning-public' && !(await confirmDialog(t('Репозиторий публичный'), t('Твои слова и прогресс будут видны всем. Лучше сделать его приватным. Всё равно продолжить?'), t('Продолжить')))) return;
        await sync.setConfig(c);
        const res = await sync.syncNow();
        toast(t('Подключено') + (res?.pulled ? t(': получено записей {n}', { n: res.pulled }) : ''));
        sync.init();
        render();
      } catch (err) { toast(err.message, 5000); } finally { e.target.disabled = false; }
    } }, t('Подключить')));
  return box;
}

// ---------------- Корзина ----------------
async function viewTrash() {
  const items = await store.trash();
  const fmt = (ts) => new Date(ts).toLocaleString(getLang(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const page = h('div', { class: 'page' },
    h('div', { class: 'head' }, h('div', { style: { flex: 1 } },
      h('a', { class: 'back', href: '#/settings' }, icon(ICONS.back), t('Настройки')),
      h('h1', {}, t('Корзина')),
      h('p', { class: 'muted small', style: { margin: '6px 0 0' } }, t('Удалённые колоды и слова лежат здесь вместе с прогрессом. Восстановить можно в любой момент; удаление из корзины — окончательное.')))));
  if (!items.length) {
    page.append(h('div', { class: 'card empty' }, h('div', { class: 'big' }, t('Корзина пуста'))));
    return page;
  }
  page.append(h('div', { class: 'card words' }, items.map((it) => h('div', { class: 'trash-row' },
    h('span', { class: 'trash-kind' }, icon(it.kind === 'deck' ? ICONS.deck : ICONS.word)),
    h('div', { style: { flex: 1, minWidth: 0 } },
      h('div', { class: 'ellipsis' }, h('b', {}, it.name), it.sub ? h('span', { class: 'muted' }, ' — ' + it.sub) : null),
      h('div', { class: 'muted small ellipsis' }, (it.kind === 'deck' ? words(it.count) : t('из «{d}»', { d: it.deck })) + ' · ' + fmt(it.at))),
    h('button', { class: 'btn restore-btn', title: t('Восстановить'), 'aria-label': t('Восстановить'), onclick: async () => { await store.restore(it.kind, it.id); toast(t('Восстановлено')); render(); } }, icon(ICONS.restore), h('span', { class: 'lbl' }, t('Восстановить'))),
    h('button', { class: 'btn ghost icon-btn danger', title: t('Удалить навсегда'), 'aria-label': t('Удалить навсегда'), onclick: async () => {
      if (await confirmDialog(t('Удалить навсегда?'), t('«{n}» будет удалено без возможности восстановления.', { n: it.name }), t('Удалить'), true)) {
        await store.purge(it.kind, it.id); render();
      }
    } }, icon(ICONS.x))))),
  h('div', { class: 'row', style: { justifyContent: 'flex-end', marginTop: '16px' } },
    h('button', { class: 'btn danger', onclick: async () => {
      if (await confirmDialog(t('Очистить корзину?'), t('Всё содержимое корзины ({n}) будет удалено без возможности восстановления.', { n: items.length }), t('Очистить'), true)) {
        await store.emptyTrash(); toast(t('Корзина очищена')); render();
      }
    } }, t('Очистить корзину'))));
  return page;
}

// ---------------- Заглушки разделов ----------------
function viewSoon(sec) {
  const info = {
    expressions: [t('Выражения'), t('Устойчивые обороты по той же системе упражнений.')],
    verbs: [t('Управление глаголов'), t('Глагол + предлог: penser à, avoir besoin de, manquer à…')],
    tenses: [t('Времена'), t('Интерактивные схемы образования и употребления времён.')],
  }[sec];
  return h('div', { class: 'page' },
    h('div', { class: 'head' }, h('h1', {}, info[0])),
    h('div', { class: 'card soon' }, h('div', { class: 'big' }, 'Bientôt'), h('p', { class: 'muted' }, info[1]), h('p', { class: 'muted small' }, t('Раздел в разработке.'))));
}

// ---------------- запуск ----------------
db.onChange(() => sync.markDirty());
sync.onStatus((st) => {
  // Пришли изменения с другого устройства — перерисовать экран (но не во время тренировки).
  if (st.status === 'ok' && st.pulled && !document.body.classList.contains('studying') && !document.querySelector('.overlay')) {
    st.pulled = 0;
    render();
  }
});
render();
sync.init();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  registerSW();
}

// Плашка «Доступна новая версия»: новая версия скачивается в фоне
// и включается по нажатию, без переоткрытия приложения.
let reloading = false;
function reloadOnce() {
  if (reloading) return;
  reloading = true;
  location.reload();
}

async function registerSW() {
  let reg;
  try { reg = await navigator.serviceWorker.register('sw.js'); } catch { return; }
  const hadController = !!navigator.serviceWorker.controller;
  const offer = (worker) => {
    if (!worker || !hadController || document.querySelector('.update-bar')) return;
    const bar = h('div', { class: 'update-bar card' },
      h('span', {}, t('Доступна новая версия')),
      h('button', { class: 'btn primary', onclick: () => {
        bar.querySelector('button').disabled = true;
        worker.addEventListener('statechange', () => { if (worker.state === 'activated') reloadOnce(); });
        worker.postMessage('skipWaiting');
        setTimeout(reloadOnce, 3000); // страховка, если событие не пришло
      } }, t('Обновить')),
      h('button', { class: 'btn ghost icon-btn', title: t('Позже'), 'aria-label': t('Позже'), onclick: () => bar.remove() }, icon(ICONS.close)));
    document.body.append(bar);
  };
  if (reg.waiting) offer(reg.waiting);
  reg.addEventListener('updatefound', () => {
    const w = reg.installing;
    w?.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); });
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) reloadOnce(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  setInterval(() => reg.update().catch(() => {}), 3600000);
}
