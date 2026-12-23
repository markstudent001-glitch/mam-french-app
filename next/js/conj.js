// Спряжение: каждая форма ВЫВОДИТСЯ из опорных, а вывод можно показать по шагам.
//   présent (nous) − ons            → imparfait
//   infinitif                       → futur simple → conditionnel (окончания imparfait)
//   avoir / être + participe passé  → passé composé, plus-que-parfait
//   présent (ils) − ent             → subjonctif
import { VERBS_SRC } from '../content/verbs.js';

export const TENSES = {
  pres: 'Présent', imp: 'Imparfait', fut: 'Futur simple', cond: 'Conditionnel présent',
  pc: 'Passé composé', pqp: 'Plus-que-parfait', fp: 'Futur proche', pr: 'Passé récent',
  subj: 'Subjonctif présent', impv: 'Impératif',
};
export const PERSONS = ['je', 'tu', 'il', 'nous', 'vous', 'ils'];
const E_IMP = ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'];
const E_FUT = ['ai', 'as', 'a', 'ons', 'ez', 'ont'];
const E_SUBJ = ['e', 'es', 'e', 'ions', 'iez', 'ent'];
const E_ER = ['e', 'es', 'e', 'ons', 'ez', 'ent'];
const E_IR = ['is', 'is', 'it', 'issons', 'issez', 'issent'];
const E_RE = ['s', 's', '', 'ons', 'ez', 'ent'];
const REFL = ['me', 'te', 'se', 'nous', 'vous', 'se'];
const VOWEL = /^[aeiouyhâàéèêîôûœ]/i;

/** Орфография: g → ge и c → ç перед a, o. */
const soften = (stem, end) => (/^[aoâ]/.test(end) ? (/g$/.test(stem) ? stem + 'e' : /c$/.test(stem) ? stem.slice(0, -1) + 'ç' : stem) : stem);
/** Основа -er глагола перед немым e: achèt-, appell-, préfèr-, pai-. */
function muteStem(stem, inf, fut) {
  if (/appel$/.test(stem)) return stem + 'l';
  if (/[oau]y$/.test(stem)) return stem.slice(0, -1) + 'i';
  if (/e[^aeiouy]$/.test(stem) && !/[^aeiouy][^aeiouy]$/.test(stem)) return stem.replace(/e([^e]*)$/, 'è$1');
  if (/é[^aeiouy]$/.test(stem) && !fut) return stem.replace(/é([^é]*)$/, 'è$1');
  return stem;
}

export const VERBS = VERBS_SRC.trim().split('\n').map((line) => {
  const [inf, ru0, type, pp, fut, subj] = line.split('|');
  const etre = ru0.startsWith('ê');
  const refl = /^(se |s')/.test(inf);
  const base = inf.replace(/^(se |s')/, '');
  return { inf, base, refl, aux: etre || refl ? 'être' : 'avoir', ru: etre ? ru0.slice(1) : ru0, type, pp, fut, subj };
});
const BY = new Map(VERBS.map((v) => [v.inf, v]));
export const verb = (inf) => BY.get(inf);

const seg = (stem, end) => ({ stem, end });
const text = (s) => (s.aux ? s.aux + ' ' : '') + s.stem + s.end;

function splitIrr(form, p) {
  const m = form.match([/(e|s|x|ai)$/, /(es|s|x)$/, /(e|t)$/, /ons$/, /ez$/, /(ent|ont)$/][p]);
  if (!m || form.length - m[0].length < 2) return seg(form, '');
  return seg(form.slice(0, -m[0].length), m[0]);
}

function present(v, p) {
  const b = v.base;
  if (v.type === 'er') {
    const st = b.slice(0, -2), end = E_ER[p];
    return seg(p === 3 || p === 4 ? soften(st, end) : muteStem(st, b), end);
  }
  if (v.type === 'ir') return seg(b.slice(0, -2), E_IR[p]);
  if (v.type === 're') return seg(b.slice(0, -2), E_RE[p]);
  return splitIrr(v.type.split(' ')[p], p);
}
const presText = (v, p) => text(present(v, p));

export function participle(v) {
  if (v.pp) return v.pp;
  const st = v.base.slice(0, -2);
  return st + { er: 'é', ir: 'i', re: 'u' }[v.type];
}
export function futureStem(v) {
  if (v.fut) return v.fut;
  if (v.type === 'er') return muteStem(v.base.slice(0, -2), v.base, true) + 'er';
  return v.base.replace(/e$/, '');
}
const nousStem = (v) => (v.inf === 'être' ? 'ét' : presText(v, 3).replace(/ons$/, ''));

function imparfait(v, p) {
  let st = nousStem(v);
  if (p === 3 || p === 4) st = st.replace(/ge$/, 'g').replace(/ç$/, 'c');
  return seg(st, E_IMP[p]);
}
function subj(v, p) {
  if (v.subj) {
    const parts = v.subj.split(' ');
    if (parts.length === 6) return splitIrr(parts[p], p);
    if (v.subj.endsWith('!')) return seg(v.subj.slice(0, -1), E_SUBJ[p]);
    return p === 3 || p === 4 ? imparfait(v, p) : seg(v.subj, E_SUBJ[p]);
  }
  if (p === 3 || p === 4) return imparfait(v, p);
  return seg(presText(v, 5).replace(/ent$/, ''), E_SUBJ[p]);
}

/** Согласование причастия с être: что показать и что принять. g: 'm' | 'f' */
function agree(pp, p, g) {
  const f = g === 'f' ? 'e' : '';
  return pp + f + (p >= 3 ? (/s$/.test(pp) && !f ? '' : 's') : '');
}

/**
 * Форма глагола.
 * @returns {{text, segs:{aux?,stem,end}, accept:string[]} | null}
 */
export function conj(inf, tense, p, g = 'm') {
  const v = typeof inf === 'string' ? verb(inf) : inf;
  let s, accept = null;
  if (tense === 'pres') s = present(v, p);
  else if (tense === 'imp') s = imparfait(v, p);
  else if (tense === 'fut') s = seg(futureStem(v), E_FUT[p]);
  else if (tense === 'cond') s = seg(futureStem(v), E_IMP[p]);
  else if (tense === 'subj') s = subj(v, p);
  else if (tense === 'fp') s = { aux: presText(verb('aller'), p), stem: v.base, end: '' };
  else if (tense === 'pr') s = { aux: presText(verb('venir'), p), stem: (VOWEL.test(v.base) ? "d'" : 'de ') + v.base, end: '' };
  else if (tense === 'impv') {
    if (![1, 3, 4].includes(p) || ['pouvoir', 'devoir', 'vouloir'].includes(v.inf)) return null;
    if (['être', 'avoir', 'savoir'].includes(v.inf)) {
      const f = { être: ['sois', 'soyons', 'soyez'], avoir: ['aie', 'ayons', 'ayez'], savoir: ['sache', 'sachons', 'sachez'] }[v.inf][[1, 3, 4].indexOf(p)];
      s = seg(f, '');
    } else {
      s = { ...present(v, p) };
      if (p === 1 && (/es$/.test(s.end) || v.inf === 'aller')) { s = v.inf === 'aller' ? seg('va', '') : seg(s.stem, s.end.replace(/s$/, '')); }
    }
    if (v.refl) s = seg(s.stem, s.end + ['', '-toi', '', '-nous', '-vous'][p]);
  } else if (tense === 'pc' || tense === 'pqp') {
    const a = verb(v.aux);
    const aux = text(tense === 'pc' ? present(a, p) : imparfait(a, p));
    const pp = participle(v);
    if (v.aux === 'être') {
      const shown = agree(pp, p, g);
      s = { aux, stem: pp, end: shown.slice(pp.length) };
      const any = p === 2 || p === 5 ? [shown]
        : p === 4 ? [pp, pp + 'e', agree(pp, 4, 'm'), pp + 'es']
          : p === 3 ? [agree(pp, 3, 'm'), pp + 'es'] : [pp, pp + 'e'];
      accept = any.map((x) => aux + ' ' + x);
    } else s = { aux, stem: pp, end: '' };
  } else return null;

  if (v.refl && tense !== 'impv') {
    const r = REFL[p];
    if (tense === 'fp' || tense === 'pr') {
      const el = VOWEL.test(v.base) && r.length === 2 ? r[0] + "'" : r + ' ';
      s.stem = (tense === 'pr' ? 'de ' : '') + el + v.base;
    } else {
      const head = s.aux || s.stem;
      const el = VOWEL.test(head) && r.length === 2 ? r[0] + "'" : r + ' ';
      if (s.aux) { s.aux = el + s.aux; accept = accept.map((x) => el + x); } else s.stem = el + s.stem;
    }
  }
  // payer, essayer: обе формы верны (paie / paye)
  const t = text(s);
  const list = accept || [t];
  if (/[ae]yer$/.test(v.base) && v.inf !== 'envoyer') for (const x of [...list]) if (/[ae]i(e|es|ent|er\w*)$/.test(x)) list.push(x.replace(/i(e|es|ent|er\w*)$/, 'y$1'));
  return { text: t, segs: s, accept: [...new Set([t, ...list])] };
}

/** Подлежащее перед формой: je / j', que je для subjonctif. */
export function subject(p, form, tense, g = 'm') {
  if (tense === 'impv') return ['', 'tu', '', 'nous', 'vous', ''][p];
  let s = PERSONS[p];
  if (g === 'f' && p === 2) s = 'elle';
  if (g === 'f' && p === 5) s = 'elles';
  if (p === 0 && VOWEL.test(form)) s = "j'";
  if (tense === 'subj') s = (p === 2 || p === 5 ? "qu'" : 'que ') + s;
  return s;
}
export const withSubject = (p, form, tense, g) => {
  const s = subject(p, form, tense, g);
  return s + (s.endsWith("'") ? '' : ' ') + form;
};

/** Как форма выведена: список шагов {l: откуда, r: что получили}. */
export function derive(inf, tense, p, g = 'm') {
  const v = verb(inf), f = conj(v, tense, p, g), s = f.segs;
  const sub = (x) => ({ ...x });
  if (tense === 'imp') {
    if (v.inf === 'être') return [{ l: 'исключение', r: 'ét-' }, { l: 'окончание ' + PERSONS[p], r: '-' + s.end }];
    return [{ l: 'présent: nous ' + presText(v, 3), r: nousStem(v) + '-' }, { l: 'окончание ' + PERSONS[p], r: '-' + E_IMP[p] }].map(sub);
  }
  if (tense === 'fut' || tense === 'cond') {
    return [
      { l: v.fut ? 'особая основа' : 'infinitif: ' + v.base, r: futureStem(v) + '-' },
      { l: (tense === 'fut' ? 'окончание ' : 'окончание imparfait, ') + PERSONS[p], r: '-' + s.end }];
  }
  if (tense === 'pc' || tense === 'pqp') {
    return [
      { l: v.aux + (tense === 'pc' ? ' в présent' : ' в imparfait'), r: s.aux },
      { l: 'participe passé: ' + v.inf, r: participle(v) },
      ...(v.aux === 'être' ? [{ l: 'согласование с подлежащим', r: s.end ? '-' + s.end : 'без окончания' }] : [])];
  }
  if (tense === 'subj') {
    if (v.subj && (v.subj.includes(' ') || v.subj.endsWith('!') || (p !== 3 && p !== 4))) return [{ l: 'особая основа', r: s.stem + '-' }, { l: 'окончание', r: s.end ? '-' + s.end : '—' }];
    return p === 3 || p === 4
      ? [{ l: 'как imparfait: nous / vous', r: f.text }]
      : [{ l: 'présent: ils ' + presText(v, 5), r: s.stem + '-' }, { l: 'окончание ' + PERSONS[p], r: '-' + s.end }];
  }
  if (tense === 'fp') return [{ l: 'aller в présent', r: s.aux }, { l: 'infinitif', r: s.stem }];
  if (tense === 'pr') return [{ l: 'venir в présent', r: s.aux }, { l: 'de + infinitif', r: s.stem }];
  if (tense === 'impv') return [{ l: 'présent без подлежащего', r: presText(v, p) }, { l: 'форма', r: f.text }];
  if (['er', 'ir', 're'].includes(v.type)) return [{ l: 'infinitif: ' + v.base + ' − ' + v.type, r: v.base.slice(0, -2) + '-' }, { l: 'окончание ' + PERSONS[p], r: s.end ? '-' + s.end : 'без окончания' }];
  return [{ l: 'неправильный глагол', r: f.text }];
}

/**
 * Что именно не так в форме. Возвращает {type, msg}.
 * type: tense | person | ending | stem | aux | participle | form
 */
export function diagnose(inf, tense, p, g, input) {
  const v = verb(inf), right = conj(v, tense, p, g);
  const inp = input.toLowerCase().trim();
  for (const t of Object.keys(TENSES)) {
    for (let q = 0; q < 6; q++) {
      for (const gg of ['m', 'f']) {
        const f = conj(v, t, q, gg);
        if (f && f.accept.includes(inp)) {
          if (t === tense && q === p) return { type: 'ending', msg: 'Проверь согласование с подлежащим' };
          if (t === tense) return { type: 'person', msg: `Это форма для «${PERSONS[q]}»` };
          if (q === p) return { type: 'tense', msg: `Это ${TENSES[t].toLowerCase()}` };
        }
      }
    }
  }
  const s = right.segs;
  if (s.aux) {
    const words = inp.split(' ');
    const auxOk = inp.startsWith(s.aux + ' ');
    const rest = auxOk ? inp.slice(s.aux.length + 1) : words.slice(1).join(' ');
    if (auxOk) return rest.startsWith(s.stem) || s.stem.startsWith(rest) ? { type: 'ending', msg: 'Причастие верное, проверь согласование' } : { type: 'participle', msg: 'Вспомогательный глагол верный, ошибка во второй части' };
    if (rest && right.accept.some((a) => a.endsWith(' ' + rest))) return { type: 'aux', msg: 'Вторая часть верная, ошибка во вспомогательном глаголе' };
    return { type: 'form', msg: '' };
  }
  if (s.end && inp.startsWith(s.stem)) return { type: 'ending', msg: `Основа верная, окончание: -${s.end}` };
  if (s.end && inp.endsWith(s.end)) return { type: 'stem', msg: `Окончание верное, основа: ${s.stem}-` };
  return { type: 'form', msg: '' };
}

/** Обратный поиск: finissais → finir, imparfait, je / tu. */
let index = null;
export function lookup(form) {
  if (!index) {
    index = new Map();
    for (const v of VERBS) for (const t of ['pres', 'imp', 'fut', 'cond', 'subj', 'pc']) for (let p = 0; p < 6; p++) {
      const k = conj(v, t, p).text;
      if (!index.has(k)) index.set(k, []);
      const l = index.get(k), same = l.find((x) => x.inf === v.inf && x.tense === t);
      if (same) same.persons.push(PERSONS[p]); else l.push({ inf: v.inf, tense: t, persons: [PERSONS[p]] });
    }
  }
  return index.get(form.toLowerCase().trim()) || [];
}
