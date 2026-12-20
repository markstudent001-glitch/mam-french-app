// Разбор файлов импорта: Anki (.txt «Notes in Plain Text»), Quizlet (TSV),
// CSV и JSON-бэкап самого приложения. Модуль «чистый», без DOM.

const ENTITIES = { '&nbsp;': ' ', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&apos;': "'" };

export function cleanHtml(s) {
  return (s || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(div|p|li)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z#0-9]+;/gi, (e) => ENTITIES[e.toLowerCase()] ?? e)
    .replace(/[ \t]+/g, ' ')
    .split('\n').map((l) => l.trim()).filter(Boolean).join('\n');
}

const cyr = (s) => (s.match(/[а-яё]/gi) || []).length;
const lat = (s) => (s.match(/[a-zà-ÿœæ]/gi) || []).length;
export const isRussian = (s) => cyr(s) > lat(s);

function splitLine(line, sep) {
  // Поддержка полей в кавычках (Anki экспортирует их так при необходимости).
  if (!line.includes('"')) return line.split(sep);
  const out = [];
  let cur = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"' && cur === '') q = true;
    else if (ch === sep) { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

/**
 * Превратить пару «лицо/оборот» в слово { fr, ru, example }.
 * Сторону определяем по алфавиту, а не по позиции: в одних колодах
 * спереди французский, в других — русский.
 */
export function toWord(fields) {
  const parts = fields.map(cleanHtml).filter(Boolean);
  if (parts.length < 2) return null;
  let fr = [], ru = [], ex = [];
  const [f0, f1, ...rest] = parts;
  for (const [i, f] of [f0, f1].entries()) {
    const lines = f.split(/\n|\s+[—–]\s+/);
    // Первая строка поля — основное значение, остальные — пример/пояснение.
    const head = lines[0];
    (isRussian(head) ? ru : fr).push(head);
    for (const l of lines.slice(1)) (isRussian(l) ? ru : ex).push(l);
    void i;
  }
  for (const r of rest) (isRussian(r) ? ru : ex).push(r);
  // Если оба поля на одном языке — оставляем как есть: первое считаем FR.
  if (!fr.length && ru.length >= 2) fr = [ru.shift()];
  if (!ru.length && fr.length >= 2) ru = [fr.pop()];
  if (!fr.length || !ru.length) return null;
  return {
    fr: fr[0],
    ru: ru[0],
    example: ex.join('\n'),
    notes: [...fr.slice(1), ...ru.slice(1)].join('\n'),
  };
}

/**
 * @returns {{kind:'backup', data:object} | {kind:'cards', decks:Array<{name:string, words:Array}>, skipped:number}}
 */
export function parseImport(text, fileName = '') {
  const t = (text || '').replace(/^\uFEFF/, '');
  const trimmed = t.trim();
  if (trimmed.startsWith('{')) {
    const data = JSON.parse(trimmed);
    if (data.app === 'mam-french-app') return { kind: 'backup', data };
    throw new Error('JSON не похож на бэкап этого приложения');
  }
  let sep = null;
  let deck = fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Импорт';
  let deckColumn = null;
  let group = null;
  let html = true;
  const rows = [];
  for (const raw of t.split(/\r?\n/)) {
    if (!raw.trim()) continue;
    if (raw.startsWith('#')) {
      const m = raw.match(/^#([a-z ]+):(.*)$/i);
      if (m) {
        const k = m[1].trim().toLowerCase(), v = m[2].trim();
        if (k === 'separator') sep = { tab: '\t', semicolon: ';', comma: ',', pipe: '|', space: ' ', colon: ':' }[v.toLowerCase()] ?? v;
        else if (k === 'deck') deck = v;
        else if (k === 'group') group = v;
        else if (k === 'deck column') deckColumn = parseInt(v, 10) - 1;
        else if (k === 'html') html = v !== 'false';
      }
      continue;
    }
    rows.push(raw);
  }
  if (!sep) {
    const s = rows.slice(0, 20).join('\n');
    sep = s.includes('\t') ? '\t' : (s.match(/;/g) || []).length >= rows.length * 0.8 ? ';' : ',';
  }
  void html;
  const decks = new Map();
  let skipped = 0;
  for (const r of rows) {
    let fields = splitLine(r, sep);
    let name = deck;
    if (deckColumn != null && fields[deckColumn] != null) {
      name = fields[deckColumn].trim() || deck;
      fields = fields.filter((_, i) => i !== deckColumn);
    }
    // Anki вкладывает подколоды через «::» — берём полное имя, но читаемо.
    name = name.split('::').map((s) => s.trim()).join(' › ');
    const w = toWord(fields);
    if (!w) { skipped++; continue; }
    if (!decks.has(name)) decks.set(name, []);
    decks.get(name).push(w);
  }
  return { kind: 'cards', decks: [...decks].map(([name, words]) => ({ name, words, group })), skipped };
}
