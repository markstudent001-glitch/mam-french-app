// Сетка созвездий: у каждого правила колонка, ряд (1 — корень, внизу) и подпись справа от звезды.
// '|' в подписи — перенос строки. x — три колонки в процентах созвездия, step — высота ряда.
export const GRID = {
  v: { x: [4.3, 38.6, 73], step: 10.8 },
  n: { x: [4.3, 42, 76], step: 17 },
  s: { x: [4.3, 38.6, 73], step: 17 },
};
export const SKY = {
  // Глагол
  base: [1, 1, 'être, avoir'], 'pres-er': [1, 2, 'présent|-er'],
  refl: [0, 3, 'возвратные'], 'pres-ir': [1, 3, 'présent|-ir, -re'], fut: [2, 3, 'futur simple'],
  pp: [0, 4, 'participe|passé'], 'pres-irr': [1, 4, 'présent|неправильные'], cond: [2, 4, 'conditionnel'],
  pc: [0, 5, 'passé composé|avoir'], 'pc-etre': [0, 6, 'passé composé|être'],
  imp: [1, 5, 'imparfait'], 'pc-imp': [1, 7, 'passé composé|или imparfait'], pqp: [1, 8, 'plus-que-|parfait'],
  fp: [2, 5, 'futur|proche'], impv: [2, 6, 'impératif'], pr: [2, 7, 'passé|récent'], gov: [2, 8, 'à, de|или ничего'], subj: [2, 9, 'subjonctif'],
  // Имя
  genre: [1, 1, 'род'], plur: [0, 2, 'множественное|число'], poss: [1, 2, 'mon, ce'], art: [2, 2, 'артикли'],
  adj: [0, 3, 'прилагательные'], comp: [0, 4, 'сравнение'], 'art-de': [1, 3, 'артикль → de'], contr: [2, 3, 'au, du'],
  // Фраза
  neg: [1, 1, 'отрицание'], quest: [1, 2, 'вопрос'], prep: [0, 3, 'где и куда'], cod: [1, 3, 'le, la, les'], time: [2, 3, 'depuis,|il y a'],
  coi: [0, 4, 'lui, leur'], rel: [1, 4, 'qui, que, où'], si: [2, 4, 'si: если'], yen: [0, 5, 'y, en'], link: [1, 5, 'связки'],
};
/** Место звезды внутри своего созвездия, в процентах. */
export const place = (id, sec) => [GRID[sec].x[SKY[id][0]], 94 - (SKY[id][1] - 1) * GRID[sec].step];
