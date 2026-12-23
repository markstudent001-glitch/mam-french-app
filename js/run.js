// Экран тренировки и экзамена. Получает очередь упражнений, рисует, проверяет, записывает.
import { h, icon, answerInput, accentBar, confirmDialog, speak, canSpeak, mixed, toast } from './ui.js';
import * as E from './engine.js';
import * as db from './db.js';
import { t } from './i18n.js';

/** Форма с разметкой: вспомогательный, основа, окончание. */
export function segs(s, subj = '') {
  return h('span', { lang: 'fr' }, subj ? h('span', { class: 'muted' }, subj + (subj.endsWith("'") ? '' : ' ')) : null,
    s.aux ? h('span', { class: 'aux' }, s.aux + ' ') : null, s.stem, s.end ? h('span', { class: 'end' }, s.end) : null);
}
export function stepsView(steps, comp) {
  return h('div', { class: 'dsteps' + (comp ? ' comp' : '') }, steps.map((s) => h('div', { class: 'dstep' }, h('span', {}, mixed(s.l)), h('b', {}, s.r))));
}

function promptView(it, onHint) {
  const p = it.prompt, out = [];
  if (p.type === 'text') out.push(h('div', { class: 'ask', lang: p.lang }, p.text), p.sub ? h('div', { class: 'cue' }, p.sub) : null);
  else if (p.type === 'image') out.push(h('div', { class: 'ask img' }, p.text));
  else if (p.type === 'audio') out.push(h('div', { class: 'ask' }, h('button', { class: 'btn', onclick: () => speak(p.text) }, icon('sound'), t('Послушать'))));
  else if (p.type === 'form') {
    out.push(h('div', { class: 'ask', lang: 'fr' }, p.impv ? h('span', { class: 'subj' }, `(${p.subj}) `) : p.subj ? h('span', { class: 'subj' }, p.subj + (p.subj.endsWith("'") ? '' : ' ')) : null, h('span', { class: 'hole' })));
    out.push(h('div', { class: 'cue' }, h('b', { lang: 'fr' }, p.inf), ' ', p.ru));
  } else {
    out.push(h('div', { class: 'ask gap', lang: 'fr' }, p.before, h('span', { class: 'hole', style: { width: Math.min(12, Math.max(3, p.len)) * 0.55 + 'em' } }), p.after));
    if (it.ru) out.push(h('div', { class: 'cue' }, it.ru));
    if (it.cue) out.push(h('div', { class: 'cue' }, mixed(it.cue)));
  }
  if (it.hint) {
    const b = h('button', { class: 'hint', onclick: () => { onHint(); b.replaceWith(h('div', { class: 'cue' }, it.hint)); } }, t('Подсказка'));
    out.push(b);
  }
  return out;
}

function revealView(it, bad) {
  const r = it.reveal, out = [];
  if (r.segs) out.push(h('div', { class: 'full' }, segs(r.segs, r.subj)));
  else if (r.gap) out.push(h('div', { class: 'full', lang: 'fr' }, r.gap[0], h('b', { class: 'hl' }, r.gap[1]), r.gap[2]));
  else out.push(h('div', { class: 'full', lang: 'fr' }, r.fr));
  if (it.kind === 'word' && it.prompt.type === 'gap') out.push(h('div', { class: 'why' }, h('span', { lang: 'fr' }, r.fr), ' — ', r.ru));
  else if (r.ru) out.push(h('div', { class: 'why' }, r.ru));
  if (r.ex) out.push(h('div', { class: 'why muted', lang: 'fr' }, r.ex));
  if (r.note && bad && it.kind !== 'word') out.push(h('div', { class: 'why' }, mixed(r.note)));
  if (r.steps && bad) out.push(stepsView(r.steps, !!r.segs?.aux));
  return out;
}
function diffView(ops, typed) {
  // Совсем другое слово: разбирать по буквам нечего.
  if (ops.filter((o) => o.t === 'eq').length < ops.length * 0.6) return h('div', { class: 'diff' }, h('span', { class: 'x' }, typed));
  return h('div', { class: 'diff' }, ops.map((o) => (o.t === 'eq' ? o.a : o.t === 'miss' ? h('span', { class: 'm' }, '·') : h('span', { class: o.t === 'extra' ? 'x' : 'm' }, o.a))));
}

/**
 * @param {{queue:Array, back:string, exam?:object, onDone:Function}} o
 */
export function runner({ queue, exit, exam = null, onDone }) {
  const total0 = queue.length;
  const log = [];
  let done = 0;
  const bar = h('i', { style: { width: 0 } }), cnt = h('span', { class: 'muted small num' });
  const mid = h('div', { class: 'run-mid' }), bot = h('div', { class: 'run-bot' });
  const root = h('div', { class: 'run' },
    h('div', { class: 'run-top' },
      h('button', { class: 'ib', 'aria-label': t('Выйти'), onclick: async () => { if (!exam || !log.length || await confirmDialog(t('Прервать экзамен?'), t('Результат не сохранится.'), t('Прервать'))) exit(); } }, icon('close')),
      h('div', { class: 'bar' }, bar), cnt),
    mid, bot);

  function show() {
    const all = done + queue.length;
    bar.style.width = (all ? (100 * done) / all : 100) + '%';
    cnt.textContent = `${done} / ${exam ? total0 : all}`;
    if (!queue.length) return onDone(log);
    const x = queue[0], it = x.item || x.make();
    if (!it) { queue.shift(); return show(); }
    let peeked = false, res = null, grade = 0, busy = false;
    const input = answerInput({ lang: it.lang, placeholder: it.placeholder || (it.lang === 'ru' ? 'по-русски' : 'en français'), onEnter: () => (res ? next() : submit()) });
    const accents = it.lang === 'fr' ? accentBar(input) : null, out = h('div');
    mid.replaceChildren(h('div', { class: 'tag' + (it.kind === 'form' ? ' main' : '') }, it.tags.filter(Boolean).map((y) => h('span', {}, y))), ...promptView(it, () => { peeked = true; input.focus(); }).filter(Boolean), input, ...[accents].filter(Boolean), out);
    mid.scrollTop = 0;
    bot.replaceChildren(h('button', { class: 'btn ghost', onclick: () => submit(true) }, t('Не знаю')), h('button', { class: 'btn primary', onclick: () => submit() }, t('Проверить')));
    input.focus();
    if (it.prompt.type === 'audio') speak(it.prompt.text);

    function submit(giveUp = false) {
      if (res) return;
      if (!giveUp && !input.value.trim()) return input.focus();
      const r = giveUp ? { verdict: 'wrong', ops: [], errors: [], msg: '', gaveUp: true } : E.evaluate(it, input.value);
      if (r.again) { toast(r.again, 3200); input.value = ''; return input.focus(); }
      res = r; grade = E.gradeOf(r.verdict, peeked);
      input.readOnly = true; input.classList.add(r.verdict);
      mid.querySelector('.hint')?.remove(); accents?.remove();
      const bad = r.verdict !== 'ok';
      const title = r.gaveUp ? t('Правильный ответ') : { ok: t('Верно'), accent: t('Ошибка в диакритике'), typo: r.msg || t('Опечатка'), wrong: t('Неверно') }[r.verdict];
      const rule = it.node || (r.errors.includes('article') ? 'genre' : null);
      out.replaceChildren(h('div', { class: 'res ' + r.verdict, 'aria-live': 'polite' },
        h('div', { class: 'v' }, title, canSpeak() ? h('button', { class: 'ib', 'aria-label': t('Послушать'), onclick: () => { speak(it.say); input.focus(); } }, icon('sound')) : null),
        r.msg && r.verdict !== 'typo' ? h('div', { class: 'why' }, mixed(r.msg)) : null,
        bad && r.ops?.length ? diffView(r.ops, input.value) : null,
        revealView(it, bad),
        bad && rule && !exam ? h('a', { class: 'rule', href: '#/rule/' + rule, target: '_self' }, t('Правило')) : null));
      bot.replaceChildren(...[bad && !r.gaveUp ? h('button', { class: 'btn ghost', onclick: () => { grade = 3; res = { ...res, verdict: 'override', errors: [] }; next(); } }, t('Засчитать')) : null,
        h('button', { class: 'btn primary', onclick: next }, t('Дальше'))].filter(Boolean));
      input.focus({ preventScroll: true });
      out.scrollIntoView({ block: 'nearest' });
    }
    async function next() {
      if (busy) return;
      busy = true;
      const entry = { id: it.id, key: x.key, x, ok: grade >= 2, prompt: plain(it), expected: it.reveal.segs ? it.say : it.reveal.gap ? it.reveal.gap.join('') : it.answers[0], answer: input.value, errors: res.errors };
      log.push(entry);
      queue.shift(); done++;
      if (!exam) {
        const c = await E.record(it, grade, { answer: input.value, verdict: res.verdict, errors: res.errors, peeked });
        // Не вышло: то же упражнение ещё раз через несколько шагов, форма — в другом лице.
        if (grade === 1 && c && log.filter((y) => y.id === it.id).length < 4) queue.splice(Math.min(queue.length, 3), 0, { ...x, item: null, make: x.make || (() => it) });
      }
      show();
    }
  }
  show();
  return root;
}
const plain = (it) => { const p = it.prompt; return p.type === 'gap' ? `${p.before}…${p.after}` : p.type === 'form' ? `${p.subj} (${p.inf})` : p.text; };
export const saveExam = async (log, keys) => {
  const ok = log.filter((x) => x.ok).length;
  const e = { id: db.uid(), ts: Date.now(), keys, total: log.length, correct: ok, score: Math.round((100 * ok) / log.length), items: log.map(({ id, key, ok: o, prompt, expected, answer, errors }) => ({ id, key, ok: o, prompt, expected, answer, errors })) };
  await db.put('exams', e);
  return e;
};
