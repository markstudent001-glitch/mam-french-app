// Созвездия: место каждого правила на небе и короткая подпись.
// x, y — проценты внутри своего созвездия, корень внизу. '|' в подписи — перенос строки.
export const SKY = {
  // Глагол
  base: [50, 93, 'être, avoir'], 'pres-er': [50, 81, 'présent|-er'], refl: [84, 78, 'возвратные'],
  fut: [18, 79, 'futur simple'], cond: [13, 64, 'conditionnel'], 'pres-ir': [46, 70, 'présent|-ir, -re'],
  'pres-irr': [63, 60, 'présent|неправильные'], pp: [33, 56, 'participe|passé'],
  fp: [89, 53, 'futur|proche'], pr: [90, 37, 'passé|récent'], subj: [87, 24, 'subjonctif'], impv: [74, 46, 'impératif'], gov: [70, 14, 'à, de|или ничего'],
  imp: [53, 40, 'imparfait'], pc: [26, 43, 'passé composé|avoir'], 'pc-etre': [15, 31, 'passé composé|être'],
  'pc-imp': [44, 22, 'passé composé|или imparfait'], pqp: [44, 8, 'plus-que-|parfait'],
  // Имя
  genre: [50, 93, 'род'], art: [27, 74, 'артикли'], poss: [83, 76, 'mon, ce'], plur: [56, 72, 'множественное|число'],
  'art-de': [15, 50, 'артикль → de'], contr: [40, 52, 'au, du'], adj: [68, 50, 'прилагательные'], comp: [68, 27, 'сравнение'],
  // Фраза
  neg: [50, 93, 'отрицание'], quest: [50, 78, 'вопрос'], prep: [85, 68, 'где и куда'], time: [68, 57, 'depuis,|il y a'],
  cod: [30, 61, 'le, la, les'], coi: [15, 43, 'lui, leur'], rel: [43, 43, 'qui, que, où'], yen: [15, 23, 'y, en'], link: [43, 23, 'связки'], si: [74, 35, 'si: если'],
};
