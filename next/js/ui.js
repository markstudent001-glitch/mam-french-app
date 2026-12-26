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

export const icon = (name) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = ICONS[name];
  return s;
};
const ICONS = {
  today: '<path d="M7 5v14l11-7z"/>',
  map: '<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="12" r="2"/><path d="M6 7v10M6 12h10"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
  dict: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11"/>',
  chart: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
  gear: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', back: '<path d="m15 18-6-6 6-6"/>', chev: '<path d="m9 18 6-6-6-6"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>', check: '<path d="M5 12.5 10 17 19 7"/>',
  sound: '<path d="M4 10v4h4l5 4V6l-5 4zM17 9a4 4 0 0 1 0 6"/>',
  upload: '<path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v4h16v-4"/>', download: '<path d="M12 4v12m0 0-4-4m4 4 4-4M4 16v4h16v-4"/>',
  trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>', restore: '<path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',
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

/** *выделение* → <b class="hl">. Французский текст получает lang и свой шрифт. */
export function rich(s, lang = null) {
  const parts = s.split('*').map((x, i) => (i % 2 ? h('b', { class: 'hl' }, x) : x));
  return lang ? h('span', { lang }, parts) : parts;
}
/** Русское пояснение, внутри которого есть французские куски. */
export function mixed(s) {
  // Латиница внутри русского текста — французская: набираем её французским шрифтом.
  const out = [];
  for (const [i, part] of s.split('*').entries()) {
    const kids = part.split(/([A-Za-zÀ-ÿœŒ][A-Za-zÀ-ÿœŒ'’\- ]*[A-Za-zÀ-ÿœŒ'’]|[A-Za-zÀ-ÿœŒ]|-[a-zà-ÿœ]+(?:-)?)/).map((x, k) => (k % 2 ? h('span', { lang: 'fr' }, x) : x)).filter(Boolean);
    if (i % 2) out.push(h('b', { class: 'hl' }, kids)); else out.push(...kids);
  }
  return out;
}

/** Озвучка французского голосом устройства. */
export const canSpeak = () => 'speechSynthesis' in window;
export function speak(text) {
  if (!canSpeak()) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'fr-FR'; u.rate = 0.92;
  const v = speechSynthesis.getVoices().find((x) => x.lang.replace('_', '-').startsWith('fr'));
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}
