import { test } from 'node:test';
import assert from 'node:assert/strict';
import { check, variants, gradeFor } from '../js/check.js';

test('точное совпадение, регистр и точка не важны', () => {
  assert.equal(check('Le chat.', 'le chat', 'fr').verdict, 'correct');
  assert.equal(check('  aujourd’hui ', "aujourd'hui", 'fr').verdict, 'correct');
});
test('ошибка диакритики отдельно', () => {
  const r = check('eleve', 'élève', 'fr');
  assert.equal(r.verdict, 'accent');
  assert.ok(r.errors.includes('accent'));
  assert.equal(gradeFor(r.verdict), 2);
});
test('опечатка и неверно', () => {
  assert.equal(check('maisom', 'maison', 'fr').verdict, 'typo');
  assert.equal(check('voiture', 'maison', 'fr').verdict, 'wrong');
});
test('артикль/род', () => {
  const r = check('le maison', 'la maison', 'fr');
  assert.ok(r.errors.includes('article'));
});
test('варианты: скобки и qqn/qqch необязательны', () => {
  assert.equal(check('à côté', 'à côté (de)', 'fr').verdict, 'correct');
  assert.equal(check('à côté de', 'à côté (de)', 'fr').verdict, 'correct');
  assert.equal(check('penser à', 'penser à qqn/qqch', 'fr').verdict, 'correct');
  assert.equal(check('penser à qqn/qqch', 'penser à qqn/qqch', 'fr').verdict, 'correct');
});
test('русские варианты через запятую, ё=е', () => {
  assert.equal(check('кончать', 'заканчивать, кончать', 'ru').verdict, 'correct');
  assert.equal(check('ещё', 'еще', 'ru').verdict, 'correct');
  assert.ok(variants('недалеко, поблизости (не обязательно вплотную)', 'ru').includes('поблизости'));
});
test('подсказка понижает оценку', () => {
  assert.equal(gradeFor('correct', { peeked: true }), 2);
});
