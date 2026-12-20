import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeCloze } from '../js/context.js';

test('спряжённый глагол', () => {
  assert.deepEqual(makeCloze('parler', 'Je parle français tous les jours.'), { before: 'Je ', answer: 'parle', after: ' français tous les jours.' });
  assert.equal(makeCloze('manger', 'Nous mangeons à midi.').answer, 'mangeons');
  assert.equal(makeCloze('finir', 'Je finis mon travail à six heures.').answer, 'finis');
});
test('элизия и акценты', () => {
  assert.equal(makeCloze('écouter', "J'écoute la radio.").answer, 'écoute');
});
test('существительное с артиклем', () => {
  assert.equal(makeCloze('la maison', "J'habite dans une petite maison.").answer, 'maison');
});
test('выражение целиком, скобки необязательны', () => {
  assert.equal(makeCloze('à côté (de)', 'La pharmacie est à côté de la gare.').answer, 'à côté de');
  assert.equal(makeCloze('penser à qqn/qqch', 'Je pense à toi.').answer, 'pense');
});
test('нет совпадения — null', () => {
  assert.equal(makeCloze('être', 'Je suis content.'), null);
  assert.equal(makeCloze('parler', ''), null);
});
test('составное существительное без артикля в примере', () => {
  assert.equal(makeCloze('la cuillère à café', 'Je mélange le café avec une cuillère à café.').answer, 'cuillère à café');
});
