import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseImport } from '../js/importer.js';
test('Anki: FR спереди, RU + пример сзади', () => {
  const txt = '#separator:tab\n#html:true\n#deck:Французский::Глаголы 1 группы\nparler\tговорить<br><i>Je parle français tous les jours.</i>\n';
  const r = parseImport(txt);
  assert.equal(r.kind, 'cards');
  assert.equal(r.decks[0].name, 'Французский › Глаголы 1 группы');
  assert.deepEqual(r.decks[0].words[0], { fr: 'parler', ru: 'говорить', example: 'Je parle français tous les jours.', notes: '' });
});
test('Anki: RU спереди, FR сзади (управление)', () => {
  const r = parseImport('#deck:Управление\nдумать о (ком-то/чём-то)\tpenser à qqn/qqch\n');
  assert.equal(r.decks[0].words[0].fr, 'penser à qqn/qqch');
  assert.equal(r.decks[0].words[0].ru, 'думать о (ком-то/чём-то)');
});
test('Quizlet TSV без заголовков, имя колоды из файла', () => {
  const r = parseImport('finir\tзаканчивать — Je finis mon travail.\nchoisir\tвыбирать\n', 'quizlet_group2.txt');
  assert.equal(r.decks[0].name, 'quizlet group2');
  assert.equal(r.decks[0].words.length, 2);
});
test('JSON-бэкап', () => {
  assert.equal(parseImport('{"app":"mam-french-app","decks":[]}').kind, 'backup');
});
test('Quizlet: «перевод — пример» разделяется', () => {
  const r = parseImport('finir\tзаканчивать — Je finis mon travail.\n');
  assert.deepEqual(r.decks[0].words[0], { fr: 'finir', ru: 'заканчивать', example: 'Je finis mon travail.', notes: '' });
});
test('#group: задаёт группу колоды', () => {
  const r = parseImport('#deck:Кухня\n#group:A1\nla fourchette\tвилка\n');
  assert.equal(r.decks[0].group, 'A1');
});
