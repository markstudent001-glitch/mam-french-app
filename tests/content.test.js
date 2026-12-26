import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NODES, GOV, node } from '../content/grammar.js';
import { DECKS } from '../content/decks.js';
import { makeCloze } from '../js/context.js';
import { nodeItems, evaluate, formItem, wordItem, genreItem, seed, allWords, stages, isNoun, nextNode, setNode, plan, record, todayQueue, buildExam } from '../js/engine.js';
import * as db from '../js/db.js';
import { conj, lookup, derive, verb, TENSES } from '../js/conj.js';

test('узлы: ссылки существуют, порядок без циклов', () => {
  const seen = new Set();
  assert.equal(new Set(NODES.map((n) => n.id)).size, NODES.length);
  const visit = (id, path = []) => { assert.ok(!path.includes(id), path.join('>') + '>' + id); if (seen.has(id)) return; const n = node(id); assert.ok(n, id); [n.up, ...(n.also || [])].filter(Boolean).forEach((x) => visit(x, [...path, id])); seen.add(id); };
  NODES.forEach((n) => visit(n.id));
});
test('у каждого узла есть зачем, как, примеры и упражнения', async () => {
  await seed();
  for (const n of NODES) {
    assert.ok(n.why && n.say.includes('|') && n.how.length && n.ex.length, n.id);
    n.ex.forEach((e) => assert.equal(e.split('|').length, 2, e));
    assert.equal((JSON.stringify([n.say, n.how, n.ex, n.not, n.table]).match(/\*/g) || []).length % 2, 0, 'звёздочки ' + n.id);
    (n.gaps || []).forEach((g) => assert.match(g, /^[^|]*\[[^\]]+\][^|]*\|[^|]+\|[^|]+$/, g));
    assert.ok(nodeItems(n.id).length >= 4, n.id + ' ' + nodeItems(n.id).length);
  }
});
test('правильный ответ любого упражнения засчитывается', () => {
  for (const n of NODES) for (const x of nodeItems(n.id)) for (let k = 0; k < 6; k++) { const it = x.make(); for (const a of it.answers) assert.equal(evaluate(it, a).verdict, 'ok', it.id + ' ' + a); }
  for (const w of allWords()) for (const s of stages(w)) { const it = wordItem(w, s); it.answers.flatMap((a) => (s === 'fr2ru' ? [a] : a.split(';'))).forEach((a) => assert.equal(evaluate(it, a).verdict, 'ok', it.id + ' ' + a)); }
});
test('у каждого слова есть пропуск, у l\' известен род', () => {
  for (const d of DECKS) for (const w of d.words) assert.ok(makeCloze(w.fr, w.example), w.fr);
  for (const w of allWords()) if (/^l'/.test(w.fr)) assert.ok(isNoun(w), w.fr);
});
test('управление: пример содержит пропуск', () => GOV.forEach((g) => assert.match(g.ex, /\[[^\]]+\]/, g.id)));
test('разбор ошибок формы', () => {
  const d = (t, v, p, x, g = 'm') => evaluate(formItem(t, v, 'imp', p, g), x).errors[0];
  assert.equal(d('imp', 'finir', 0, 'finissait'), 'person');
  assert.equal(d('imp', 'finir', 0, 'finirais'), 'tense');
  assert.equal(d('imp', 'finir', 0, 'finiais'), 'stem');
  assert.equal(d('imp', 'finir', 0, 'finissas'), 'ending');
  assert.equal(d('pc', 'aller', 0, 'ai allé'), 'aux');
  assert.equal(d('pc', 'prendre', 0, "j'ai prendu"), 'participle');
  assert.equal(d('pc', 'aller', 2, 'est allé', 'f'), 'ending');
  assert.equal(evaluate(formItem('imp', 'finir', 'imp', 0), 'je finissais').verdict, 'ok');
  assert.equal(evaluate(formItem('pres', 'se lever', 'refl', 3), 'nous levons').verdict, 'ok');
  assert.equal(evaluate(formItem('pres', 'se lever', 'refl', 3), 'nous nous levons').verdict, 'ok');
});
test('род: l\' просит переспросить', () => {
  const w = allWords().find((x) => x.fr === "l'assiette");
  assert.ok(evaluate(genreItem(w), "l'").again);
  assert.equal(evaluate(genreItem(w), 'une').verdict, 'ok');
  assert.equal(evaluate(genreItem(w), 'un').errors[0], 'article');
});
test('вывод и обратный поиск', () => {
  assert.equal(derive('finir', 'imp', 0)[0].r, 'finiss-');
  assert.ok(lookup('finissais').some((x) => x.inf === 'finir' && x.tense === 'imp'));
  assert.equal(conj('appeler', 'fut', 0).text, 'appellerai');
  for (const t of Object.keys(TENSES)) for (const v of ['être', 'manger', 'se lever', 'venir']) for (let p = 0; p < 6; p++) if (conj(v, t, p)) assert.ok(derive(v, t, p).length);
  assert.ok(verb('être'));
});
test('план: новое по лимиту, ступени по очереди, следующее правило по зависимостям', async () => {
  assert.equal(nextNode().id, 'base');
  await setNode('base', { started: true });
  await db.put('decks', { ...db.get('decks', 'b-kitchen'), active: true });
  let p = plan();
  assert.equal(p.fresh.length, 12);
  assert.ok(p.fresh.filter((x) => x.w).every((x) => x.st === 'fr2ru'));
  const x = p.fresh.find((y) => y.w);
  await record(x.make(), 3, { answer: '', verdict: 'ok' });
  p = plan();
  assert.equal(p.fresh.length, 11);
  assert.ok(p.fresh.some((y) => y.w?.id === x.w.id && y.st === 'ru2fr'));
  assert.ok(todayQueue().length <= 20);
  assert.equal(buildExam(['n:base', 'd:b-kitchen'], 5).length, 10);
});

test('небо: у каждого правила своё место, корень ниже потомков, звёзды не слипаются', async () => {
  const { SKY } = await import('../content/sky.js');
  assert.deepEqual(Object.keys(SKY).sort(), NODES.map((n) => n.id).sort());
  for (const n of NODES) {
    if (n.up) assert.ok(SKY[n.up][1] > SKY[n.id][1], n.id + ' должен быть выше ' + n.up);
    for (const m of NODES) if (m.id < n.id && m.sec === n.sec) assert.ok(Math.hypot((SKY[n.id][0] - SKY[m.id][0]) * 3.9, (SKY[n.id][1] - SKY[m.id][1]) * 6) > 50, n.id + ' ' + m.id);
  }
});
