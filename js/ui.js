import { t } from './i18n.js';
// Мини-помощники для DOM: без фреймворков.

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export const icon = (path) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.innerHTML = path;
  return s;
};
export const ICONS = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
  chev: '<path d="m9 18 6-6-6-6"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  play: '<path d="M7 5v14l11-7z"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  upload: '<path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  download: '<path d="M12 4v12m0 0-4-4m4 4 4-4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  check: '<path d="M5 12.5 10 17 19 7"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  warn: '<path d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
  exam: '<path d="M9 5h6M9 3h6v4H9z"/><path d="M7 5H5.5A1.5 1.5 0 0 0 4 6.5v13A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5v-13A1.5 1.5 0 0 0 18.5 5H17"/><path d="m8.5 13 2.5 2.5 4.5-5"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/>',
  deck: '<rect x="4" y="6" width="13" height="14" rx="2"/><path d="M8 3h10a2 2 0 0 1 2 2v12"/>',
  word: '<path d="M5 18 9.5 6h1L15 18M6.8 14h6.4"/><path d="M17 18h3"/>',
  restore: '<path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
};

let toastTimer;
export function toast(msg, ms = 2400) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

/**
 * Модальное окно. buttons: [{label, kind, value, onClick}] — onClick может
 * вернуть false, чтобы окно не закрывалось. Возвращает Promise со значением.
 */
export function modal(title, body, buttons = []) {
  return new Promise((resolve) => {
    const close = (v) => {
      overlay.remove();
      document.removeEventListener('keydown', onKey);
      resolve(v);
    };
    const onKey = (e) => { if (e.key === 'Escape') close(null); };
    const box = h('div', { class: 'modal card', role: 'dialog', 'aria-modal': 'true' },
      h('h3', {}, title),
      body,
      h('div', { class: 'actions' }, buttons.map((b) => h('button', {
        class: 'btn ' + (b.kind || ''),
        type: b.submit ? 'submit' : 'button',
        onclick: async () => {
          if (b.onClick) {
            const r = await b.onClick();
            if (r === false) return;
            close(r === undefined ? b.value : r);
          } else close(b.value);
        },
      }, b.label))));
    const overlay = h('div', { class: 'overlay', onmousedown: (e) => { if (e.target === overlay) close(null); } }, box);
    document.body.append(overlay);
    document.addEventListener('keydown', onKey);
    const first = box.querySelector('input, textarea, select');
    if (first) setTimeout(() => first.focus(), 30);
  });
}

export async function confirmDialog(title, text, okLabel = 'OK', danger = false) {
  return modal(title, h('p', { class: 'muted' }, text), [
    { label: t('Отмена'), kind: 'ghost', value: false },
    { label: okLabel, kind: danger ? 'primary danger-bg' : 'primary', value: true },
  ]);
}

export async function promptDialog(title, value = '', placeholder = '') {
  const inp = h('input', { type: 'text', value, placeholder });
  const res = modal(title, h('label', { class: 'field' }, inp), [
    { label: t('Отмена'), kind: 'ghost', value: null },
    { label: t('Сохранить'), kind: 'primary', onClick: () => inp.value.trim() || false },
  ]);
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') inp.closest('.modal').querySelector('.btn.primary').click();
  });
  return res;
}

const FR_CHARS = ['é', 'è', 'ê', 'à', 'â', 'ç', 'ù', 'û', 'ô', 'î', 'ï', 'ë', 'œ', "'"];
/** Панель французских букв: вставляет символ в позицию курсора. */
export function accentBar(input) {
  return h('div', { class: 'accents' }, FR_CHARS.map((ch) => h('button', {
    type: 'button',
    tabindex: '-1',
    onmousedown: (e) => e.preventDefault(),
    onclick: () => {
      const s = input.selectionStart ?? input.value.length;
      const e = input.selectionEnd ?? s;
      input.value = input.value.slice(0, s) + ch + input.value.slice(e);
      input.setSelectionRange(s + ch.length, s + ch.length);
      input.focus();
      input.dispatchEvent(new Event('input'));
    },
  }, ch)));
}

export function download(name, text, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = h('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function pickFile(accept) {
  return new Promise((resolve) => {
    const inp = h('input', { type: 'file', accept, style: { display: 'none' } });
    inp.addEventListener('change', () => { resolve(inp.files[0] || null); inp.remove(); });
    document.body.append(inp);
    inp.click();
  });
}

/**
 * Поле ответа для тренировки. Это textarea в одну строку, а не input:
 * так Chrome на Android не показывает над клавиатурой полосу автозаполнения
 * (пароли, карты, адреса). Enter (и галочка на клавиатуре телефона) вызывает onEnter.
 */
export function answerInput({ lang, placeholder, onEnter }) {
  const el = h('textarea', {
    class: 'answer', rows: 1, lang, placeholder, wrap: 'off',
    autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false',
    enterkeyhint: 'done', 'data-form-type': 'other', 'data-lpignore': 'true', 'aria-label': placeholder,
  });
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); onEnter(); }
  });
  // Некоторые клавиатуры Android шлют перевод строки только через beforeinput.
  el.addEventListener('beforeinput', (e) => {
    if (e.inputType === 'insertLineBreak' || e.inputType === 'insertParagraph') { e.preventDefault(); onEnter(); }
  });
  el.addEventListener('input', () => { if (/[\r\n]/.test(el.value)) el.value = el.value.replace(/[\r\n]+/g, ' ').trim(); });
  // Поле не должно уезжать под клавиатуру.
  el.addEventListener('focus', () => setTimeout(() => el.scrollIntoView({ block: 'nearest' }), 250));
  return el;
}
