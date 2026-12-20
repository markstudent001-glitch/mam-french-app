// Режим «Контекст»: находим слово в примере и делаем из него пропуск.
// Пример: word.fr = "parler", example = "Je parle français." → "Je ____ français.", ответ "parle".
// Работает и для спряжённых форм (по общей основе), и для выражений целиком.
import { stripAccents } from './check.js';

const ARTICLES = /^(le|la|les|l'|un|une|des|du|de la|de l')\s*/i;
const PLACEHOLDERS = /\b(qqn\/qqch|qqch\/qqn|qqn|qqch|qch|qn|quelqu'un|quelque chose)\b/gi;
const fold = (s) => stripAccents(s.toLowerCase().replace(/[’‘]/g, "'"));

/** Основа слова для поиска форм: parler → parl, finir → fin, maison → maison. */
export function stemOf(lemma) {
  const w = fold(lemma);
  if (w.length >= 5 && /(er|ir|re)$/.test(w)) return w.slice(0, -2);
  if (w.length >= 6) return w.slice(0, -1);
  return w;
}

/** Первая подходящая форма из вариантов fr («a; b»), без скобок и пометок. */
function heads(fr) {
  const clean = (v) => v.replace(PLACEHOLDERS, ' ').replace(/\s+/g, ' ').trim();
  // Сначала полная форма (скобки раскрыты), затем без необязательной части.
  return fr.split(/[;|]/).flatMap((v) => [clean(v.replace(/[()]/g, '')), clean(v.replace(/\([^)]*\)/g, ' '))]).filter(Boolean);
}

/**
 * @returns {{before:string, answer:string, after:string} | null}
 */
export function makeCloze(fr, example) {
  if (!fr || !example) return null;
  const ex = example.split('\n')[0];
  const fex = fold(ex);
  for (const head of heads(fr)) {
    // 1) Выражение целиком (например «à côté de», «avoir besoin»).
    const phrase = fold(head.replace(ARTICLES, ''));
    if (phrase.includes(' ')) {
      const i = fex.indexOf(phrase);
      if (i >= 0) return { before: ex.slice(0, i), answer: ex.slice(i, i + phrase.length), after: ex.slice(i + phrase.length) };
    }
    // 2) Одно слово: ищем словоформу с той же основой.
    const core = head.replace(ARTICLES, '').split(' ').filter((t) => !/^(se|s'|me|te|nous|vous)$/i.test(t))[0] || head;
    const stem = stemOf(core.replace(/^s'|^se\s/i, ''));
    if (stem.length < 3) continue;
    const re = /[\p{L}]+(?:-[\p{L}]+)*/gu;
    let m, best = null;
    while ((m = re.exec(ex))) {
      const tok = fold(m[0]);
      if (tok.startsWith(stem) && tok.length <= stem.length + 6) {
        if (!best || Math.abs(tok.length - core.length) < Math.abs(best[0].length - core.length)) best = m;
      }
    }
    if (best) {
      const i = best.index, j = i + best[0].length;
      return { before: ex.slice(0, i), answer: ex.slice(i, j), after: ex.slice(j) };
    }
  }
  return null;
}
