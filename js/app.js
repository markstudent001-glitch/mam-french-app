// Точка входа: роутер по hash (#/...) и экраны приложения.
import { h, icon, ICONS, toast, modal, confirmDialog, promptDialog, accentBar, download, pickFile } from './ui.js';
import * as store from './store.js';
import * as db from './db.js';
import { check, gradeFor, ERROR_LABELS } from './check.js';
import { humanInterval } from './srs.js';
import { parseImport } from './importer.js';
import * as sync from './sync.js';

export const VERSION = '0.3.0';
const main = document.getElementById('main');

// ---------------- роутер ----------------
const routes = [
  [/^#?\/?$/, () => viewHome()],
  [/^#\/deck\/([^/]+)$/, (m) => viewDeck(m[1])],
  [/^#\/study\/([^/]+)$/, (m) => viewStudy(m[1] === 'all' ? null : m[1])],
  [/^#\/settings$/, () => viewSettings()],
  [/^#\/(expressions|verbs|tenses)$/, (m) => viewSoon(m[1])],
];

function section(hash) {
  if (hash.startsWith('#/settings')) return 'settings';
  const m = hash.match(/^#\/(expressions|verbs|tenses)/);
  return m ? m[1] : 'words';
}

async function render() {
  const hash = location.hash || '#/';
  document.body.classList.toggle('studying', hash.startsWith('#/study'));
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
        main.replaceChildren(h('div', { class: 'page' }, h('p', {}, 'Ошибка: ' + e.message)));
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

function plural(n, one, few, many) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}

// ---------------- индикатор синхронизации ----------------
function ago(ts) {
  if (!ts) return 'ещё не было';
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return 'только что';
  if (m < 60) return m + ' мин назад';
  const hh = Math.round(m / 60);
  if (hh < 24) return hh + ' ч назад';
  return new Date(ts).toLocaleDateString('ru-RU');
}
function syncBadge() {
  const el = h('a', { class: 'sync-badge', href: '#/settings', title: 'Синхронизация' });
  const off = sync.onStatus((st) => {
    if (!el.isConnected && el.dataset.mounted) { off(); return; }
    el.dataset.mounted = '1';
    const map = {
      off: ['', 'синхронизация выкл.'],
      idle: ['', 'синхронизация'],
      syncing: ['busy', 'синхронизирую…'],
      ok: ['ok', 'синхр. ' + ago(st.lastSync)],
      offline: ['warn', 'нет сети'],
      error: ['bad', 'ошибка синхронизации'],
    }[st.status] || ['', ''];
    el.className = 'sync-badge ' + map[0];
    el.replaceChildren(h('i'), map[1]);
  });
  return el;
}

// ---------------- Слова: колоды ----------------
async function viewHome() {
  const s = await store.settings();
  const decks = await store.decks();
  const total = await store.deckStats(null, s);
  const newLeft = Math.max(0, s.newPerDay - (await store.newIntroducedToday()));
  const todo = total.due + Math.min(total.fresh, newLeft);

  const page = h('div', { class: 'page' },
    h('div', { class: 'head' },
      h('div', { style: { flex: 1, minWidth: 0 } },
        h('h1', {}, 'Слова'),
        h('div', { class: 'muted small row', style: { gap: '10px', marginTop: '4px' } }, `${total.words} слов · ${decks.length} колод`, syncBadge())),
      h('button', { class: 'btn ghost icon-btn', title: 'Импорт', 'aria-label': 'Импорт', onclick: () => importFlow() }, icon(ICONS.upload)),
    ),
  );

  if (decks.length) {
    // Большая кнопка «Сегодня» — вся плашка кликабельна.
    page.append(h('button', { class: 'today', disabled: !todo, onclick: () => go('#/study/all') },
      h('span', { class: 'today-text' },
        h('span', { class: 'today-lbl' }, todo ? 'Сегодня' : 'На сегодня всё'),
        h('span', { class: 'today-num' }, todo ? `${todo} ${plural(todo, 'карточка', 'карточки', 'карточек')}` : 'Bravo !')),
      h('span', { class: 'today-play' }, icon(todo ? ICONS.play : ICONS.check))));

    const grid = h('div', { class: 'tiles' });
    for (const d of decks) {
      const st = await store.deckStats(d.id, s);
      const learned = st.cards ? Math.round((100 * (st.cards - st.fresh)) / st.cards) : 0;
      const status = st.due ? [st.due, 'к повтору', 'due'] : st.fresh ? [st.fresh, 'новых', 'new'] : [st.words, plural(st.words, 'слово', 'слова', 'слов'), ''];
      grid.append(h('button', { class: 'tile', onclick: () => go('#/deck/' + d.id) },
        h('span', { class: 'tile-name' }, d.name),
        h('span', { class: 'tile-bar' }, h('i', { style: { width: learned + '%' } })),
        h('span', { class: 'tile-meta ' + status[2] }, h('b', {}, status[0]), ' ', status[1])));
    }
    grid.append(h('button', { class: 'tile tile-add', onclick: newDeck }, icon(ICONS.plus), 'Колода'));
    page.append(grid);
  } else {
    page.append(h('div', { class: 'card empty' },
      h('div', { class: 'big' }, 'Bonjour !'),
      h('p', {}, 'Создай первую колоду или импортируй слова из Anki / Quizlet.'),
      h('div', { class: 'row', style: { justifyContent: 'center', marginTop: '14px' } },
        h('button', { class: 'btn primary', onclick: newDeck }, icon(ICONS.plus), 'Новая колода'),
        h('button', { class: 'btn', onclick: () => importFlow() }, icon(ICONS.upload), 'Импорт'))));
  }
  return page;
}

async function newDeck() {
  const name = await promptDialog('Новая колода', '', 'Например: Еда, Глаголы 1 группы…');
  if (!name) return;
  const d = await store.createDeck(name);
  go('#/deck/' + d.id);
}

// ---------------- Колода: список слов ----------------
async function viewDeck(id) {
  const deck = await db.get('decks', id);
  if (!deck) { go('#/'); return h('div'); }
  const s = await store.settings();
  const st = await store.deckStats(id, s);
  const words = await store.words(id);
  const cards = await db.byIndex('cards', 'deckId', id);
  const status = new Map();
  for (const c of cards) {
    const prev = status.get(c.wordId);
    const lvl = c.state === 'new' ? 0 : c.state === 'learning' ? 1 : c.stability >= 21 ? 3 : 2;
    status.set(c.wordId, prev == null ? lvl : Math.min(prev, lvl));
  }
  const DOT = ['', 'learning', 'review', 'mature'];

  const search = h('input', { type: 'search', placeholder: 'Поиск по колоде…' });
  const list = h('div', { class: 'card words' });
  const draw = () => {
    const q = search.value.trim().toLowerCase();
    const shown = words.filter((w) => !q || (w.fr + ' ' + w.ru).toLowerCase().includes(q));
    list.replaceChildren(...shown.map((w) => h('div', { class: 'word', onclick: () => editWord(id, w) },
      h('div', { class: 'fr' }, w.fr),
      h('div', { class: 'ru' }, w.ru),
      h('span', { class: 'dot ' + DOT[status.get(w.id) ?? 0], title: ['новое', 'учится', 'повторяется', 'выучено'][status.get(w.id) ?? 0] }),
      w.example ? h('div', { class: 'ex' }, w.example) : null)));
    if (!shown.length) list.append(h('div', { class: 'empty' }, words.length ? 'Ничего не найдено' : 'Пока пусто — добавь первое слово'));
  };
  search.addEventListener('input', draw);
  draw();

  const menu = async () => {
    const r = await modal(deck.name, h('div'), [
      { label: 'Переименовать', value: 'rename' },
      { label: 'Импорт в колоду', value: 'import' },
      { label: 'Удалить колоду', kind: 'danger', value: 'delete' },
    ]);
    if (r === 'rename') {
      const n = await promptDialog('Переименовать', deck.name);
      if (n) { await store.renameDeck(id, n); render(); }
    } else if (r === 'import') importFlow(id);
    else if (r === 'delete') {
      if (await confirmDialog('Удалить колоду?', `«${deck.name}» и ${words.length} слов вместе с прогрессом.`, 'Удалить', true)) {
        await store.deleteDeck(id);
        toast('Колода удалена');
        go('#/');
      }
    }
  };

  return h('div', { class: 'page' },
    h('div', { class: 'head' },
      h('div', { style: { flex: 1, minWidth: 0 } },
        h('a', { class: 'back', href: '#/' }, icon(ICONS.back), 'Колоды'),
        h('h1', {}, deck.name),
        h('div', { class: 'row', style: { marginTop: '10px', gap: '6px' } },
          h('span', { class: 'chip' }, h('b', {}, st.words), 'слов'),
          h('span', { class: 'chip due' }, h('b', {}, st.due), 'повторить'),
          h('span', { class: 'chip new' }, h('b', {}, st.fresh), 'новых'),
          h('span', { class: 'chip' }, h('b', {}, st.mature), 'выучено'))),
      h('button', { class: 'btn ghost icon-btn', onclick: menu, title: 'Ещё' }, icon(ICONS.more)),
    ),
    h('div', { class: 'row', style: { marginBottom: '16px' } },
      h('button', { class: 'btn primary', disabled: !st.cards, onclick: () => go('#/study/' + id) }, icon(ICONS.play), 'Учить'),
      h('button', { class: 'btn', onclick: () => editWord(id) }, icon(ICONS.plus), 'Слово'),
      h('div', { class: 'spacer' }),
      h('div', { style: { flex: '1 1 200px' } }, search)),
    list);
}

async function editWord(deckId, word = null) {
  const fr = h('input', { type: 'text', lang: 'fr', value: word?.fr || '', placeholder: 'la maison', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false' });
  const ru = h('input', { type: 'text', lang: 'ru', value: word?.ru || '', placeholder: 'дом', autocomplete: 'off' });
  const ex = h('textarea', { lang: 'fr', placeholder: 'Пример: J\'habite dans une petite maison.', rows: 2 }, word?.example || '');
  const notes = h('textarea', { placeholder: 'Заметки: род, исключения, ассоциации…', rows: 2 }, word?.notes || '');
  const body = h('div', {},
    h('label', { class: 'field' }, h('span', {}, 'Французский (с артиклем для существительных)'), fr, accentBar(fr)),
    h('label', { class: 'field' }, h('span', {}, 'Русский (варианты через запятую)'), ru),
    h('label', { class: 'field' }, h('span', {}, 'Пример'), ex),
    h('label', { class: 'field' }, h('span', {}, 'Заметки'), notes),
    h('p', { class: 'muted small' }, 'Подсказка: необязательную часть пиши в скобках — «à côté (de)», варианты во французском — через «;».'));
  const save = async () => {
    try {
      await store.saveWord(deckId, { fr: fr.value, ru: ru.value, example: ex.value, notes: notes.value }, word?.id);
      return true;
    } catch (e) { toast(e.message); return false; }
  };
  const buttons = [];
  if (word) buttons.push({ label: 'Удалить', kind: 'ghost danger', onClick: async () => { await store.deleteWord(word.id); toast('Удалено'); return 'deleted'; } });
  buttons.push({ label: 'Отмена', kind: 'ghost', value: null });
  if (!word) buttons.push({ label: 'Ещё одно', onClick: async () => {
    if (!(await save())) return false;
    toast('Добавлено: ' + fr.value);
    fr.value = ''; ru.value = ''; ex.value = ''; notes.value = '';
    fr.focus();
    render();
    return false;
  } });
  buttons.push({ label: 'Сохранить', kind: 'primary', onClick: async () => ((await save()) ? 'saved' : false) });
  [fr, ru].forEach((i) => i.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); body.closest('.modal').querySelector('.btn.primary').click(); }
  }));
  const r = await modal(word ? 'Редактировать' : 'Новое слово', body, buttons);
  if (r) render();
}

// ---------------- Тренировка (СУ, режим 1: перевод) ----------------
async function viewStudy(deckId, extraNew = 0) {
  const deck = deckId ? await db.get('decks', deckId) : null;
  const { queue, words, settings } = await store.buildQueue(deckId, { extraNew });
  const deckNames = new Map((await store.decks()).map((d) => [d.id, d.name]));
  const backHref = deckId ? '#/deck/' + deckId : '#/';
  const totalAtStart = queue.length;
  const session = { done: 0, correct: 0, errors: {}, again: 0 };

  const bar = h('i', { style: { width: '0%' } });
  const counter = h('span', { class: 'count' });
  const stage = h('div');
  const root = h('div', { class: 'study' },
    h('div', { class: 'study-top' },
      h('a', { class: 'btn ghost icon-btn', href: backHref, title: 'Выйти' }, icon(ICONS.close)),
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
      h('div', { class: 'big' }, session.done ? 'Сессия завершена' : 'Сейчас нечего повторять'),
      h('p', { class: 'muted' }, session.done ? (deck ? deck.name : 'Все колоды') : 'Новые карточки на сегодня закончились, а повторения ещё не подошли.'),
      session.done ? h('div', { class: 'stats-grid' },
        h('div', { class: 'card' }, h('div', { class: 'n' }, session.done), h('div', { class: 'muted small' }, 'ответов')),
        h('div', { class: 'card' }, h('div', { class: 'n' }, acc + '%'), h('div', { class: 'muted small' }, 'точность')),
        h('div', { class: 'card' }, h('div', { class: 'n' }, session.again), h('div', { class: 'muted small' }, 'ошибок'))) : null,
      errs.length ? h('div', { class: 'errs', style: { justifyContent: 'center' } },
        errs.map(([k, n]) => h('span', { class: 'chip' }, ERROR_LABELS[k] || k, h('b', {}, n)))) : null,
      h('div', { class: 'row', style: { justifyContent: 'center', marginTop: '24px' } },
        h('a', { class: 'btn', href: backHref }, 'Готово'),
        h('button', { class: 'btn primary', onclick: async () => main.replaceChildren(await viewStudy(deckId, 10)) }, '+10 новых'))));
  };

  const showCard = () => {
    updateBar();
    const card = queue[0];
    if (!card) return finish();
    const word = words.get(card.wordId);
    if (!word) { queue.shift(); return showCard(); }
    const dir = store.DIRECTIONS[card.dir];
    const expected = word[dir.answer];
    const isFr = dir.answer === 'fr';

    const input = h('input', {
      type: 'text', lang: dir.answer, autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off',
      spellcheck: 'false', enterkeyhint: 'done', placeholder: isFr ? 'Écris en français…' : 'Напиши по-русски…',
    });
    const result = h('div');
    const btnCheck = h('button', { class: 'btn primary big', onclick: () => doCheck() }, 'Проверить', h('span', { class: 'kbd' }, 'Enter'));
    const btnSkip = h('button', { class: 'btn ghost', onclick: () => doCheck(true) }, 'Не знаю');
    const actions = h('div', { class: 'actions' }, btnSkip, btnCheck);

    const q = h('div', { class: 'card q' },
      h('div', { class: 'dir' },
        h('span', { class: 'tag deck' }, deckNames.get(card.deckId) || ''),
        h('span', { class: 'tag' }, dir.label),
        card.state === 'new' ? h('span', { class: 'tag new' }, 'новое') : null),
      h('div', { class: 'prompt', lang: dir.ask }, word[dir.ask]),
      // Заметки показываем только при вопросе с русского (во FR→RU они бы выдали ответ).
      dir.ask === 'ru' && word.notes ? h('div', { class: 'prompt-notes' }, word.notes) : null,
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
      res = giveUp ? { verdict: 'wrong', target: expected, ops: [], errors: ['wrong'] } : check(input.value, expected, dir.answer);
      grade = gradeFor(res.verdict);
      input.readOnly = true;
      const cls = res.verdict === 'correct' ? 'ok' : res.verdict === 'accent' ? 'warn' : 'bad';
      input.classList.add(cls);
      const VERD = {
        correct: [ICONS.check, 'Верно'],
        accent: [ICONS.warn, 'Почти: ошибка в диакритике'],
        typo: [ICONS.x, 'Опечатка'],
        wrong: [ICONS.x, giveUp ? 'Правильный ответ' : 'Неверно'],
      }[res.verdict];
      if ((res.verdict === 'typo' || res.verdict === 'wrong') && res.errors.includes('article') && !res.errors.includes('wrong')) VERD[1] = 'Не тот артикль';
      if (res.verdict === 'typo' && res.errors.includes('article')) VERD[1] = 'Не тот артикль';
      const prev = store.preview(card, Date.now(), settings.retention);
      const nextIn = h('span', { class: 'next-in' }, 'снова через ' + humanInterval(prev[grade]));
      const box = h('div', { class: 'result ' + cls },
        h('div', { class: 'verdict' }, icon(VERD[0]), VERD[1], nextIn),
        res.verdict !== 'correct' && !giveUp && res.ops.length ? renderDiff(res.ops) : null,
        h('div', { class: 'full' },
          h('div', { lang: dir.answer }, h('b', {}, expected)),
          word.example ? h('div', { class: 'ex', lang: 'fr' }, word.example) : null,
          dir.ask === 'fr' && word.notes ? h('div', { class: 'ex' }, word.notes) : null),
        res.errors.filter((e) => e !== 'wrong').length ? h('div', { class: 'errs' },
          res.errors.filter((e) => e !== 'wrong').map((e) => h('span', { class: 'chip' }, ERROR_LABELS[e]))) : null);
      result.replaceChildren(box);

      const btnNext = h('button', { class: 'btn primary big', onclick: () => next() }, 'Дальше', h('span', { class: 'kbd' }, 'Enter'));
      const extra = [];
      if (res.verdict === 'correct') {
        extra.push(h('button', { class: 'btn ghost', onclick: () => { grade = 4; next(); } }, 'Легко · ' + humanInterval(prev[4])));
      } else if (!giveUp) {
        // Ручное исправление: «засчитать» (например, синоним, которого нет в карточке).
        extra.push(h('button', { class: 'btn ghost', onclick: () => { grade = 3; res.errors = []; res.verdict = 'override'; next(); } }, 'Засчитать'));
      }
      actions.replaceChildren(...extra, btnNext);
      // На телефоне клавиатура остаётся открытой — Enter в поле работает как «Дальше».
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
        // Вернуть карточку в эту же сессию через несколько шагов.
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
  // Строка «твой ответ»: лишнее/неверное красным, диакритика жёлтым.
  const mine = h('div', {}, h('span', { class: 'lab' }, 'Ты написал'));
  const right = h('div', {}, h('span', { class: 'lab' }, 'Правильно'));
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
  const fileLabel = h('span', { class: 'muted small' }, 'Файл не выбран');
  const body = h('div', {},
    h('p', { class: 'muted small', style: { marginTop: 0 } },
      'Поддерживается: экспорт Anki («Notes in Plain Text», .txt), Quizlet (термин TAB определение), CSV, и бэкап этого приложения (.json). Сторона FR/RU определяется автоматически.'),
    h('div', { class: 'row', style: { marginBottom: '12px' } },
      h('button', { class: 'btn', onclick: async () => {
        const f = await pickFile('.txt,.tsv,.csv,.json,text/plain,application/json');
        if (!f) return;
        fileText = await f.text(); fileName = f.name;
        fileLabel.textContent = f.name;
      } }, icon(ICONS.upload), 'Выбрать файл'), fileLabel),
    h('label', { class: 'field' }, h('span', {}, 'или вставь текст'), area));
  const r = await modal('Импорт', body, [
    { label: 'Отмена', kind: 'ghost', value: null },
    { label: 'Дальше', kind: 'primary', onClick: () => {
      const text = fileText ?? area.value;
      if (!text.trim()) { toast('Выбери файл или вставь текст'); return false; }
      try { return parseImport(text, fileName); } catch (e) { toast('Не удалось разобрать: ' + e.message); return false; }
    } },
  ]);
  if (!r) return;

  if (r.kind === 'backup') {
    const n = (r.data.words || []).filter((w) => !w.deleted).length;
    if (!(await confirmDialog('Восстановить из бэкапа?', `В файле ${n} слов. Данные объединятся с текущими: по каждой записи остаётся более свежая версия.`, 'Объединить'))) return;
    const st = await db.merge(r.data);
    toast(`Готово: обновлено ${st.words} слов, ${st.reviews} ответов`);
    return render();
  }

  const decks = await store.decks();
  const targetDeck = targetDeckId ? decks.find((d) => d.id === targetDeckId) : null;
  const total = r.decks.reduce((n, d) => n + d.words.length, 0);
  if (!total) { toast('Не нашёл ни одной пары слов'); return; }
  const preview = h('div', { class: 'card preview' }, h('table', { style: { width: '100%', borderCollapse: 'collapse' } },
    r.decks.flatMap((d) => d.words.slice(0, 6).map((w) => h('tr', {}, h('td', {}, h('b', {}, w.fr)), h('td', {}, w.ru), h('td', { class: 'muted' }, w.example))))));
  const plan = r.decks.map((d) => {
    const existing = targetDeck || decks.find((x) => x.name === d.name);
    return h('li', {}, h('span', { style: { flex: 1 } }, existing ? `→ «${existing.name}»` : `+ новая колода «${d.name}»`), h('span', { class: 'chip' }, h('b', {}, d.words.length), 'слов'));
  });
  const ok = await modal(`Найдено ${total} слов`, h('div', {},
    h('ul', { class: 'card list-plain', style: { marginBottom: '12px' } }, plan),
    h('p', { class: 'muted small' }, 'Первые строки:'), preview,
    r.skipped ? h('p', { class: 'muted small' }, `Пропущено строк: ${r.skipped}`) : null), [
    { label: 'Отмена', kind: 'ghost', value: false },
    { label: 'Импортировать', kind: 'primary', value: true },
  ]);
  if (!ok) return;
  let added = 0, lastDeck = null;
  for (const d of r.decks) {
    let deck = targetDeck || decks.find((x) => x.name === d.name);
    if (!deck) { deck = await store.createDeck(d.name); decks.push(deck); }
    added += await store.addWords(deck.id, d.words);
    lastDeck = deck;
  }
  toast(`Добавлено ${added} слов` + (added < total ? ` (дубликатов пропущено: ${total - added})` : ''));
  if (r.decks.length === 1 && lastDeck) go('#/deck/' + lastDeck.id); else render();
}

async function exportBackup() {
  const data = await db.dump();
  const d = new Date().toISOString().slice(0, 10);
  download(`mam-french-backup-${d}.json`, JSON.stringify(data));
  await db.setMeta('lastBackup', Date.now());
  toast('Бэкап сохранён');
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
    if (!directions.length) { toast('Нужно хотя бы одно направление'); return; }
    await store.saveSettings({ ...s, newPerDay: Math.max(0, parseInt(newPerDay.value, 10) || 0), directions });
    toast('Сохранено');
  };
  newPerDay.addEventListener('change', save);
  dirs.forEach((l) => l.querySelector('input').addEventListener('change', save));

  const byErr = Object.entries(stats.by).filter(([k]) => k !== 'wrong').sort((a, b) => b[1] - a[1]);

  return h('div', { class: 'page' },
    h('div', { class: 'head' }, h('h1', {}, 'Настройки')),
    h('h2', {}, 'Тренировка'),
    h('div', { class: 'card', style: { padding: '18px' } },
      h('div', { class: 'row', style: { marginBottom: '14px' } }, h('span', { style: { flex: 1 } }, 'Новых карточек в день'), newPerDay),
      h('div', { class: 'row', style: { gap: '18px' } }, h('span', { style: { flex: 1 } }, 'Направления'), dirs)),
    h('h2', {}, 'Статистика за 30 дней'),
    h('div', { class: 'card', style: { padding: '18px' } },
      h('div', { class: 'row' },
        h('span', { class: 'chip' }, h('b', {}, stats.total), 'ответов'),
        h('span', { class: 'chip' }, h('b', {}, stats.total ? Math.round((100 * stats.correct) / stats.total) + '%' : '—'), 'точность')),
      byErr.length ? h('div', { style: { marginTop: '12px' } }, h('div', { class: 'muted small' }, 'Мои слабые места:'),
        h('div', { class: 'errs' }, byErr.map(([k, n]) => h('span', { class: 'chip' }, ERROR_LABELS[k] || k, h('b', {}, n))))) : null),
    h('h2', {}, 'Синхронизация'),
    await syncSection(),
    h('h2', {}, 'Данные'),
    h('div', { class: 'card', style: { padding: '18px' } },
      h('div', { class: 'row' },
        h('button', { class: 'btn', onclick: exportBackup }, icon(ICONS.download), 'Экспорт бэкапа (.json)'),
        h('button', { class: 'btn', onclick: () => importFlow() }, icon(ICONS.upload), 'Импорт')),
      h('p', { class: 'muted small', style: { marginBottom: 0 } },
        'Данные хранятся на этом устройстве. Последний бэкап: ' + (lastBackup ? new Date(lastBackup).toLocaleString('ru-RU') : 'ещё не делался') + '.')),
    h('h2', {}, 'Опасная зона'),
    h('div', { class: 'card', style: { padding: '18px' } },
      h('button', { class: 'btn danger', onclick: async () => {
        if (await confirmDialog('Стереть все данные на этом устройстве?', 'Слова, колоды и прогресс будут удалены. Сначала сделай экспорт бэкапа.', 'Стереть', true)) {
          await db.wipe(); toast('Данные стёрты'); go('#/');
        }
      } }, 'Стереть всё')),
    h('p', { class: 'muted small', style: { textAlign: 'center', marginTop: '28px' } }, 'Mam French v' + VERSION));
}

async function syncSection() {
  const cfg = await sync.getConfig();
  const box = h('div', { class: 'card', style: { padding: '18px' } });
  if (cfg) {
    const status = h('div', { class: 'row' }, syncBadge());
    const err = h('div', { class: 'small', style: { color: 'var(--bad)' } });
    sync.onStatus((st) => { err.textContent = st.status === 'error' ? st.message : ''; });
    box.append(
      h('div', { class: 'small muted', style: { marginBottom: '8px' } }, `Репозиторий: ${cfg.owner}/${cfg.repo}`),
      status, err,
      h('div', { class: 'row', style: { marginTop: '12px' } },
        h('button', { class: 'btn primary', onclick: async () => {
          try {
            const r = await sync.syncNow();
            toast(r ? `Готово${r.pulled ? ': получено записей ' + r.pulled : ''}${r.pushed ? ', изменения отправлены' : ''}` : 'Синхронизация недоступна');
            if (r?.pulled) render();
          } catch (e) { toast(e.message, 5000); }
        } }, 'Синхронизировать сейчас'),
        h('button', { class: 'btn ghost danger', onclick: async () => {
          if (await confirmDialog('Отключить синхронизацию?', 'Данные на устройстве и в GitHub останутся. Токен будет удалён с этого устройства.', 'Отключить')) {
            await sync.setConfig(null); render();
          }
        } }, 'Отключить')));
    return box;
  }
  const owner = h('input', { type: 'text', placeholder: 'логин на GitHub', value: 'markstudent001-glitch', autocapitalize: 'off', spellcheck: 'false' });
  const repo = h('input', { type: 'text', placeholder: 'mam-french-data', value: 'mam-french-data', autocapitalize: 'off', spellcheck: 'false' });
  const token = h('input', { type: 'password', placeholder: 'github_pat_…', autocomplete: 'off', spellcheck: 'false' });
  box.append(
    h('p', { class: 'small muted', style: { marginTop: 0 } },
      'Данные хранятся в отдельном приватном репозитории (файл data.json). Токен остаётся только на этом устройстве. Как получить токен — в README репозитория приложения, раздел «Синхронизация».'),
    h('label', { class: 'field' }, h('span', {}, 'Владелец'), owner),
    h('label', { class: 'field' }, h('span', {}, 'Репозиторий с данными (приватный)'), repo),
    h('label', { class: 'field' }, h('span', {}, 'Fine-grained токен'), token),
    h('button', { class: 'btn primary', onclick: async (e) => {
      const c = { owner: owner.value.trim(), repo: repo.value.trim(), token: token.value.trim() };
      if (!c.owner || !c.repo || !c.token) { toast('Заполни все три поля'); return; }
      e.target.disabled = true;
      try {
        const r = await sync.testConfig(c);
        if (r === 'warning-public' && !(await confirmDialog('Репозиторий публичный', 'Твои слова и прогресс будут видны всем. Лучше сделать его приватным. Всё равно продолжить?', 'Продолжить'))) return;
        await sync.setConfig(c);
        const res = await sync.syncNow();
        toast(`Подключено${res?.pulled ? ': получено записей ' + res.pulled : ''}`);
        sync.init();
        render();
      } catch (err) { toast(err.message, 5000); } finally { e.target.disabled = false; }
    } }, 'Подключить'));
  return box;
}

// ---------------- Заглушки разделов ----------------
function viewSoon(sec) {
  const info = {
    expressions: ['Выражения', 'Устойчивые обороты по той же системе упражнений.'],
    verbs: ['Управление глаголов', 'Глагол + предлог: penser à, avoir besoin de, manquer à…'],
    tenses: ['Времена', 'Интерактивные схемы образования и употребления времён.'],
  }[sec];
  return h('div', { class: 'page' },
    h('div', { class: 'head' }, h('h1', {}, info[0])),
    h('div', { class: 'card soon' }, h('div', { class: 'big' }, 'Bientôt'), h('p', { class: 'muted' }, info[1]), h('p', { class: 'muted small' }, 'Раздел в разработке.')));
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
      h('span', {}, 'Доступна новая версия'),
      h('button', { class: 'btn primary', onclick: () => {
        bar.querySelector('button').disabled = true;
        worker.addEventListener('statechange', () => { if (worker.state === 'activated') reloadOnce(); });
        worker.postMessage('skipWaiting');
        setTimeout(reloadOnce, 3000); // страховка, если событие не пришло
      } }, 'Обновить'),
      h('button', { class: 'btn ghost icon-btn', title: 'Позже', onclick: () => bar.remove() }, icon(ICONS.close)));
    document.body.append(bar);
  };
  if (reg.waiting) offer(reg.waiting);
  reg.addEventListener('updatefound', () => {
    const w = reg.installing;
    w?.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); });
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) reloadOnce(); });
  // Проверять обновления при возврате в приложение и раз в час.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  setInterval(() => reg.update().catch(() => {}), 3600000);
}
