// Проверка ответа: нормализация, варианты ответа, посимвольный дифф
// и классификация ошибки. Модуль «чистый» — без DOM, тестируется в Node.

export function stripAccents(s) {
  return s
    .replace(/œ/g, 'oe').replace(/Œ/g, 'OE')
    .replace(/æ/g, 'ae').replace(/Æ/g, 'AE')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
}

/** Нормализация для сравнения: регистр, апострофы, пробелы, конечная пунктуация, ё→е. */
export function norm(s) {
  return (s || '')
    .normalize('NFC')
    .replace(/[’‘ʼ`´]/g, "'")
    .replace(/[«»"“”]/g, '')
    .replace(/\s*'\s*/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/ё/g, 'е').replace(/Ё/g, 'Е')
    .trim()
    .replace(/[.!?;:,…]+$/g, '')
    .trim()
    .toLowerCase();
}

// Служебные пометки в управлении глаголов, которые можно не писать.
const PLACEHOLDERS = /\b(qqn\/qqch|qqch\/qqn|qqn|qqch|qch|qn|quelqu'un|quelque chose|inf\.?|\+\s*inf(?:initif)?\.?)(?=\s|$|[,;)])/gi;

/**
 * Все допустимые варианты ожидаемого ответа.
 * fr: варианты через «;» или «|». Часть в скобках необязательна.
 * ru: варианты ещё и через «,» и «/».
 */
export function variants(expected, lang) {
  // запятая внутри скобок — часть пояснения, а не разделитель
  const sep = lang === 'ru' ? /[;|,/](?![^(]*\))/ : /[;|]/;
  const out = new Set();
  const parts = (expected || '').split(sep).map((p) => p.trim()).filter(Boolean);
  for (const p of parts) {
    const withParens = p.replace(/[()]/g, '');
    const noParens = p.replace(/\([^)]*\)/g, ' ');
    for (const v of [p, withParens, noParens]) {
      const n = norm(v);
      if (n) out.add(n);
      if (lang !== 'ru') {
        const np = norm(v.replace(PLACEHOLDERS, ' '));
        if (np) out.add(np);
      }
    }
  }
  if (lang === 'ru') { out.add(norm(expected)); out.add(norm((expected || '').replace(/\([^)]*\)/g, ' '))); } // перечислил все варианты сразу
  return [...out];
}

/** Расстояние Левенштейна + выравнивание (список операций для подсветки). */
export function align(a, b) {
  const A = [...a], B = [...b];
  const n = A.length, m = B.length;
  const d = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 0; i <= n; i++) d[i][0] = i;
  for (let j = 0; j <= m; j++) d[0][j] = j;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const cost = A[i - 1] === B[j - 1] ? 0 : stripAccents(A[i - 1]) === stripAccents(B[j - 1]) ? 0.5 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
    }
  }
  // Обратный проход: a — ввод пользователя, b — правильный ответ.
  const ops = [];
  let i = n, j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0) {
      const same = A[i - 1] === B[j - 1];
      const acc = !same && stripAccents(A[i - 1]) === stripAccents(B[j - 1]);
      const cost = same ? 0 : acc ? 0.5 : 1;
      if (d[i][j] === d[i - 1][j - 1] + cost) {
        ops.push({ t: same ? 'eq' : acc ? 'acc' : 'sub', a: A[i - 1], b: B[j - 1] });
        i--; j--; continue;
      }
    }
    if (i > 0 && d[i][j] === d[i - 1][j] + 1) { ops.push({ t: 'extra', a: A[i - 1] }); i--; continue; }
    ops.push({ t: 'miss', b: B[j - 1] }); j--;
  }
  ops.reverse();
  return { dist: d[n][m], ops };
}

const RANK = { correct: 0, accent: 1, typo: 2, wrong: 3 };

/**
 * Проверить ответ.
 * @returns {{verdict:'correct'|'accent'|'typo'|'wrong'|'empty', target:string, ops:Array, errors:string[]}}
 *  verdict:
 *   correct — совпало (без учёта регистра, пробелов, конечной точки)
 *   accent  — верно, но ошибка в диакритике (é/è/ê, ç…)
 *   typo    — 1–2 символа расхождения (опечатка), считается ошибкой
 *   wrong   — неверно
 */
export function check(input, expected, lang = 'fr') {
  const inp = norm(input);
  const vs = variants(expected, lang);
  if (!inp) return { verdict: 'empty', target: vs[0] || '', ops: [], errors: [] };
  let best = null;
  for (const v of vs) {
    let verdict;
    const r = align(inp, v);
    if (inp === v) verdict = 'correct';
    else if (stripAccents(inp) === stripAccents(v)) verdict = 'accent';
    else {
      const plain = align(stripAccents(inp), stripAccents(v)).dist;
      const allow = v.length >= 8 ? 2 : v.length >= 4 ? 1 : 0;
      verdict = plain <= allow ? 'typo' : 'wrong';
    }
    const cand = { verdict, target: v, ops: r.ops, dist: r.dist };
    if (!best || RANK[verdict] < RANK[best.verdict] || (RANK[verdict] === RANK[best.verdict] && r.dist < best.dist)) best = cand;
  }
  best.errors = classify(best, lang);
  return best;
}

/** Типы ошибок для статистики. */
export function classify(res, lang) {
  if (res.verdict === 'correct') return [];
  const errs = new Set();
  for (const op of res.ops) {
    if (op.t === 'acc') errs.add('accent');
    else if (op.t === 'sub' || op.t === 'extra' || op.t === 'miss') errs.add('spelling');
  }
  if (lang === 'fr') {
    const art = /^(le|la|les|l'|un|une|des)\b/;
    const a = res.ops.filter((o) => o.t !== 'miss').map((o) => o.a).join('');
    const ma = a.match(art), mb = res.target.match(art);
    if (mb && (!ma || ma[0] !== mb[0])) errs.add('article');
  }
  if (res.verdict === 'wrong') errs.add('wrong');
  return [...errs];
}

/** Оценка для интервального повторения: 1 Again, 2 Hard, 3 Good. */
export function gradeFor(verdict, { peeked = false } = {}) {
  if (verdict === 'correct') return peeked ? 2 : 3;
  if (verdict === 'accent') return 2;
  return 1;
}

export const ERROR_LABELS = {
  accent: 'диакритика',
  spelling: 'написание',
  article: 'артикль/род',
  wrong: 'не то слово',
};
