// Точка входа: роутер по hash (#/...) и экраны приложения.
import { h, icon, ICONS, toast, modal, confirmDialog, promptDialog, accentBar, download, pickFile } from './ui.js';
import * as store from './store.js';
import * as db from './db.js';
import { check, gradeFor, ERROR_LABELS } from './check.js';
import { makeCloze } from './context.js';
import { parseImport } from './importer.js';
import * as sync from './sync.js';
import { t, count, getLang, setLang, LANGS } from './i18n.js';

export const VERSION = '0.4.0';
const main = document.getElementById('main');
const WORDS = [['слово', 'слова', 'слов'], ['mot', 'mots']];
const CARDS = [['карточка', 'карточки', 'карточек'], ['carte', 'cartes']];

// ---------------- роутер ----------------
const routes = [
  [/^#?\/?$/, () => viewHome()],
  [/^#\/deck\/([^/]+)$/, (m) => viewDeck(m[1])],
  [/^#\/deck\/([^/]+)\/words$/, (m) => viewWords(m[1])],
  [/^#\/study\/([^/]+)(?:\/(translate|context))?$/, (m) => viewStudy(m[1] === 'all' ? null : m[1], m[2] || null)],
  [/^#\/settings$/, () => viewSettings()],
  [/^#\/(expressions|verbs|tenses)$/, (m) => viewSoon(m[1])],
];

function section(hash) {
  if (hash.startsWith('#/settings')) return 'settings';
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
  document.body.classList.toggle('studying', hash.startsWith('#/study'));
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
async function viewHome() {
  const s = await store.settings();
  const decks = await store.decks();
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
        h('button', { class: 'btn primary', onclick: newDeck }, icon(ICONS.plus), t('Новая колода')),
        h('button', { class: 'btn', onclick: () => importFlow() }, icon(ICONS.upload), t('Импорт')))));
    return page;
  }

  page.append(h('button', { class: 'today', disabled: !todo, onclick: () => go('#/study/all') },
    h('span', { class: 'today-text' },
      h('span', { class: 'today-lbl' }, todo ? t('Сегодня') : t('На сегодня всё')),
      h('span', { class: 'today-num' }, todo ? cards(todo) : 'Bravo !')),
    h('span', { class: 'today-play' }, icon(todo ? ICONS.play : ICONS.check))));

  const grid = h('div', { class: 'tiles' });
  for (const d of decks) {
    const st = await store.deckStats(d.id, s);
    const learned = st.cards ? Math.round((100 * (st.cards - st.fresh)) / st.cards) : 0;
    const status = st.due ? [st.due, t('к повтору'), 'due'] : st.fresh ? [st.fresh, t('новых'), 'new'] : [st.words, words(st.words).replace(/^\d+ /, ''), ''];
    grid.append(h('button', { class: 'tile', onclick: () => go('#/deck/' + d.id) },
      h('span', { class: 'tile-name' }, d.name),
      h('span', { class: 'tile-bar' }, h('i', { style: { width: learned + '%' } })),
      h('span', { class: 'tile-meta ' + status[2] }, h('b', {}, status[0]), ' ', status[1])));
  }
  grid.append(h('button', { class: 'tile tile-add', onclick: newDeck }, icon(ICONS.plus), t('Колода')));
  page.append(grid);
  return page;
}

async function newDeck() {
  const name = await promptDialog(t('Новая колода'), '', t('Например: Еда, Глаголы 1 группы…'));
  if (!name) return;
  const d = await store.createDeck(name);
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
      { label: t('Импорт в колоду'), value: 'import' },
      { label: t('Удалить колоду'), kind: 'danger', value: 'delete' },
    ]);
    if (r === 'rename') {
      const n = await promptDialog(t('Переименовать'), deck.name);
      if (n) { await store.renameDeck(id, n); render(); }
    } else if (r === 'import') importFlow(id);
    else if (r === 'delete') {
      if (await confirmDialog(t('Удалить колоду?'), t('«{name}» и {n} слов вместе с прогрессом.', { name: deck.name, n: all.words }), t('Удалить'), true)) {
        await store.deleteDeck(id);
        toast(t('Колода удалена'));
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
  if (word) buttons.push({ label: t('Удалить'), kind: 'ghost danger', onClick: async () => { await store.deleteWord(word.id); toast(t('Удалено')); return 'deleted'; } });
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
  const stage = h('div');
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
    let askLang, ansLang, expected, dirLabel, promptEl, notesEl = null;
    if (card.mode === 'context') {
      askLang = 'fr'; ansLang = 'fr'; expected = cloze.answer; dirLabel = t('Контекст');
      promptEl = h('div', { class: 'prompt cloze', lang: 'fr' }, cloze.before, h('span', { class: 'gap' }, '\u2002'.repeat(Math.max(4, Math.min(12, cloze.answer.length)))), cloze.after);
      notesEl = h('div', { class: 'prompt-notes' }, h('span', { lang: 'fr' }, word.fr), ' — ', h('span', { lang: 'ru' }, word.ru));
    } else {
      const dir = store.DIRECTIONS[card.dir];
      askLang = dir.ask; ansLang = dir.answer; expected = word[dir.answer]; dirLabel = dir.label;
      promptEl = h('div', { class: 'prompt', lang: askLang }, word[askLang]);
      // Заметки — только при вопросе с русского (во FR→RU они бы выдали ответ).
      if (askLang === 'ru' && word.notes) notesEl = h('div', { class: 'prompt-notes' }, word.notes);
    }
    const isFr = ansLang === 'fr';

    const input = h('input', {
      type: 'text', lang: ansLang, autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off',
      spellcheck: 'false', enterkeyhint: 'done', placeholder: isFr ? t('Écris en français…') : t('Напиши по-русски…'),
    });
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

    let checked = false;
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); if (!checked) doCheck(); else next(); }
    });

    let grade = 1, res = null;
    function doCheck(giveUp = false) {
      if (checked) return;
      if (!giveUp && !input.value.trim()) { input.classList.add('shake'); setTimeout(() => input.classList.remove('shake'), 300); return; }
      checked = true;
      res = giveUp ? { verdict: 'wrong', target: expected, ops: [], errors: ['wrong'] } : check(input.value, expected, ansLang);
      grade = gradeFor(res.verdict);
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
          word.notes ? h('div', { class: 'ex' }, word.notes) : null)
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
      const updated = await store.recordReview(card, grade, { answer: input.value, verdict: res.verdict, errors: res.errors });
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
    return h('li', {}, h('span', { style: { flex: 1 } }, existing ? t('→ «{n}»', { n: existing.name }) : t('+ новая колода «{n}»', { n: d.name })), h('span', { class: 'chip' }, words(d.words.length)));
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
  for (const d of r.decks) {
    let deck = targetDeck || decks.find((x) => x.name === d.name);
    if (!deck) { deck = await store.createDeck(d.name); decks.push(deck); }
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
