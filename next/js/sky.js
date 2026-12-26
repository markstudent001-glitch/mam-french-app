// Дерево прокачки: три созвездия на одном небе. Снизу вверх: что из чего следует.
import { h, icon, mixed } from './ui.js';
import * as E from './engine.js';
import { NODES, SECTIONS, node, children } from '../content/grammar.js';
import { SKY, GRID, place } from '../content/sky.js';
import { t } from './i18n.js';

const SECS = Object.keys(SECTIONS);
const deps = (n) => [n.up, ...(n.also || [])].filter(Boolean);
/** Точка на общем полотне, в процентах всей ширины. */
const at = (id) => { const [x, y] = place(id, node(id).sec); return [((SECS.indexOf(node(id).sec) + x / 100) * 100) / SECS.length, y]; };

/** Линия блок-схемы: только вверх и вбок. Общая магистраль между рядами, вход в звезду снизу или слева. */
function route(a, b, side) {
  const [x1, y1] = at(a), [x2, y2] = at(b), [c1] = SKY[a], [c2] = SKY[b], same = node(a).sec === node(b).sec;
  const lane = x2 - 3.8 / SECS.length, bus = y1 - (Math.sign(y1 - y2) || 1) * GRID[node(a).sec].step / 2;
  const comb = NODES.filter((n) => n.up === a && node(a).sec === n.sec && SKY[n.id][0] === c2).length > 1;
  let pts;
  if (same && c1 === c2) pts = side ? [[lane, y1], [lane, y2]] : [];
  else if (side || comb) pts = [[x1, bus], [lane, bus], [lane, y2]];
  else pts = [[x1, bus], [x2, bus]];
  return [[x1, y1], ...pts, [x2, y2]].map((p) => p.map((v) => v.toFixed(3)).join(',')).join(' ');
}

/** lit — выучено, on — в работе, open — можно брать, far — рано. */
export function starState(id) {
  const s = E.nodeState(id), p = E.nodeProgress(id);
  if (s.known || p >= 70) return { s: 'lit', p: 100 };
  if (s.started) return { s: 'on', p };
  return { s: deps(node(id)).every((d) => { const x = E.nodeState(d); return x.known || x.started; }) ? 'open' : 'far', p: 0 };
}
const stateName = (s) => ({ lit: t('выучено'), on: t('в работе'), open: t('можно учить'), far: t('пока рано') }[s]);
const walk = (id, next, acc = new Set()) => { for (const x of next(id)) if (!acc.has(x)) { acc.add(x); walk(x, next, acc); } return acc; };
/** Всё, из чего правило выведено, и всё, что из него следует. */
export const chain = (id) => ({ from: walk(id, (x) => deps(node(x))), to: walk(id, (x) => children(x).map((k) => k.id)) });

const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };

/** Мелкие звёзды фона: всегда одни и те же. */
function dust() {
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, out = [];
  const spots = NODES.map((n) => at(n.id));
  for (let i = 0; i < 260; i++) { const x = rnd() * 100, y = rnd() * 100, a = (0.15 + rnd() * 0.5).toFixed(2), r = rnd() < 0.12 ? 1 : 0.5; 
    if (spots.some(([sx, sy]) => x > sx - 2 && x < sx + 11.5 && Math.abs(y - sy) < 4.5)) continue; // точка у буквы читается как акцент
    out.push(`${x.toFixed(2)}% ${y.toFixed(2)}%/${r * 2 + 1}px ${r * 2 + 1}px no-repeat radial-gradient(circle,rgb(205 218 255/${a}) ${r}px,transparent ${r + 0.5}px)`); }
  return out.join(',');
}
const DUST = dust();

function remembered() { try { return JSON.parse(localStorage.getItem('next.sky') || 'null'); } catch { return null; } }

export function skyView({ mem, train, open, toList }) {
  const st = new Map(NODES.map((n) => [n.id, starState(n.id)]));
  const before = remembered(), lit = NODES.filter((n) => st.get(n.id).s === 'lit').map((n) => n.id);
  try { localStorage.setItem('next.sky', JSON.stringify(lit)); } catch { /* хранилище недоступно */ }
  const fresh = new Set(before ? lit.filter((id) => !before.includes(id)) : []);
  const nextId = E.nextNode()?.id;

  const lines = svg('svg', { class: 'links-svg', viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  // Боковую связь не рисуем, если она и так следует из других: меньше линий, схема та же.
  const shown = (n) => deps(n).filter((d) => d === n.up || !deps(n).some((x) => x !== d && chain(x).from.has(d)));
  const edges = NODES.flatMap((n) => shown(n).map((d) => {
    const side = d !== n.up, a = st.get(d).s, b = st.get(n.id).s;
    const el = svg('polyline', { points: route(d, n.id, side), class: (side ? 'side' : 'main') + (a === 'lit' && b === 'lit' ? ' lit' : '') });
    return { a: d, b: n.id, el };
  }));

  // Выученные линии рисуем поверх, чтобы общая магистраль горела целиком.
  edges.slice().sort((a, b) => a.el.classList.contains('lit') - b.el.classList.contains('lit')).forEach((e) => lines.append(e.el));

  const stars = new Map(NODES.map((n) => {
    const [x, y] = at(n.id), { s, p } = st.get(n.id);
    const label = stateName(s);
    return [n.id, h('button', { class: `star ${s}${n.id === nextId ? ' next' : ''}${fresh.has(n.id) ? ' fresh' : ''}`, style: `left:${x}%;top:${y}%;--p:${p}`, 'aria-label': `${n.t}, ${label}`, onclick: (e) => { e.stopPropagation(); pick(n.id === mem.star ? null : n.id); } },
      h('i'), h('span', {}, SKY[n.id][2].split('|').map((l) => h('em', { lang: /[а-яё]/i.test(l) ? null : 'fr' }, l))))];
  }));
  const panel = h('div', { class: 'perk', onclick: (e) => e.stopPropagation() });
  const track = h('div', { class: 'track', style: { background: DUST }, onclick: () => pick(null) }, SECS.map((k) => h('div', { class: 'zone' })), lines, [...stars.values()]);
  const scroller = h('div', { class: 'sky-scroll' }, track);
  const tabs = h('div', { class: 'seg', role: 'radiogroup' }, SECS.map((k) => {
    const ns = NODES.filter((n) => n.sec === k);
    return h('button', { role: 'radio', onclick: () => { pick(null); toSec(k); } }, t(SECTIONS[k]), h('small', { class: 'num' }, `${ns.filter((n) => st.get(n.id).s === 'lit').length}/${ns.length}`));
  }));
  const drawTabs = () => [...tabs.children].forEach((b, i) => { const on = SECS[i] === mem.sec; b.className = on ? 'on' : ''; b.setAttribute('aria-checked', String(on)); });
  const wide = () => scroller.scrollWidth <= scroller.clientWidth + 2;
  function toSec(k, smooth = true) {
    mem.sec = k; drawTabs();
    if (!wide()) scroller.scrollTo({ left: SECS.indexOf(k) * scroller.clientWidth, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' });
  }
  let tm;
  scroller.addEventListener('scroll', () => { clearTimeout(tm); tm = setTimeout(() => { if (wide() || !scroller.clientWidth) return; const k = SECS[Math.round(scroller.scrollLeft / scroller.clientWidth)]; if (k && k !== mem.sec) { mem.sec = k; if (mem.star && node(mem.star).sec !== k) pick(null); drawTabs(); } }, 90); });

  function pick(id) {
    mem.star = id;
    root.classList.toggle('picked', !!id);
    const c = id ? chain(id) : null, inFrom = (x) => c && (x === id || c.from.has(x)), inTo = (x) => c && (x === id || c.to.has(x));
    stars.forEach((el, k) => { el.classList.toggle('sel', k === id); el.classList.toggle('from', !!c && c.from.has(k)); el.classList.toggle('to', !!c && c.to.has(k)); });
    edges.forEach(({ a, b, el }) => { el.classList.toggle('from', !!(inFrom(a) && inFrom(b))); el.classList.toggle('to', !!(inTo(a) && inTo(b))); });
    if (!id) return panel.replaceChildren();
    const n = node(id), { s } = st.get(id);
    if (n.sec !== mem.sec) toSec(n.sec);
    panel.classList.toggle('top', at(id)[1] > 62);
    panel.classList.toggle('left', n.sec === 's');
    const other = (ids) => ids.filter((x) => node(x).sec !== n.sec); // внутри созвездия связи видно и так
    const row = (label, ids) => (ids.length ? h('div', { class: 'perk-row' }, h('span', {}, label), h('div', { class: 'chips' }, ids.map((x) => h('button', { class: 'chip ' + st.get(x).s, onclick: () => pick(x) }, h('span', {}, mixed(node(x).t)))))) : null);
    panel.replaceChildren(...[
      h('div', { class: 'row' }, h('h2', { class: 'grow' }, mixed(n.t)), h('span', { class: 'lv' }, n.lv, ', ', stateName(s)), h('button', { class: 'ib', 'aria-label': t('Закрыть'), onclick: () => pick(null) }, icon('close'))),
      h('p', { class: 'muted small' }, mixed(n.from)),
      row(t('Из чего'), other(deps(n))), row(t('Что дальше'), other(children(id).map((k) => k.id))),
      h('div', { class: 'row perk-go' }, h('button', { class: 'btn' + (s === 'open' ? ' primary' : ''), onclick: () => open(id) }, t('Правило')), h('button', { class: 'btn' + (s === 'open' ? '' : ' primary'), onclick: () => train('n:' + id) }, t('Тренировать'))),
    ].filter(Boolean));
  }

  const root = h('div', { class: 'skyview' },
    h('div', { class: 'sky-top' }, tabs, h('button', { class: 'ib', 'aria-label': t('Списком'), title: t('Списком'), onclick: toList }, icon('list'))),
    scroller, panel);
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape') pick(null); });
  mem.sec ||= nextId ? node(nextId).sec : 'v';
  drawTabs();
  requestAnimationFrame(() => { toSec(mem.sec, false); if (mem.star) pick(mem.star); });
  return root;
}
