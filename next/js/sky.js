// Дерево прокачки: три созвездия на одном небе. Снизу вверх: что из чего следует.
import { h, icon, mixed } from './ui.js';
import * as E from './engine.js';
import { NODES, SECTIONS, node } from '../content/grammar.js';
import { SKY, GRID, place } from '../content/sky.js';
import { t } from './i18n.js';

const SECS = Object.keys(SECTIONS);
const deps = (n) => [n.up, ...(n.also || [])].filter(Boolean);
/** Точка на общем полотне, в процентах всей ширины. */
const at = (id) => { const [x, y] = place(id, node(id).sec); return [((SECS.indexOf(node(id).sec) + x / 100) * 100) / SECS.length, y]; };

const R = 12; // радиус скругления, px
/** Связь блок-схемы в пикселях: вверх, вбок по общей линии между рядами, снова вверх. Углы скруглены. */
function route(a, b, w, h) {
  const px = ([x, y]) => [(x * w) / 100, (y * h) / 100], [x1, y1] = px(at(a)), [x2, y2] = px(at(b)), sec = node(a).sec;
  const lane = x2 - (w * 0.038) / SECS.length, bus = y1 - (h * GRID[sec].step) / 200;
  const comb = NODES.filter((n) => n.up === a && SKY[n.id][0] === SKY[b][0]).length > 1;
  const p = [[x1, y1], ...(SKY[a][0] === SKY[b][0] ? [] : comb ? [[x1, bus], [lane, bus], [lane, y2]] : [[x1, bus], [x2, bus]]), [x2, y2]];
  let d = `M${p[0]}`;
  for (let i = 1; i < p.length - 1; i++) {
    const [q, m, n] = [p[i - 1], p[i], p[i + 1]], len = (u, v) => Math.hypot(u[0] - v[0], u[1] - v[1]);
    const k = Math.min(R, len(q, m) / 2, i === p.length - 2 ? len(m, n) : len(m, n) / 2), to = (u) => [m[0] + ((u[0] - m[0]) * k) / len(u, m), m[1] + ((u[1] - m[1]) * k) / len(u, m)].map((v) => +v.toFixed(1));
    d += `L${to(q)}Q${m} ${to(n)}`;
  }
  return d + `L${p.at(-1)}`;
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
/** Цепочка по линиям дерева: от корня до правила и всё, что растёт из него. */
export const chain = (id) => ({ from: walk(id, (x) => [node(x).up].filter(Boolean)), to: walk(id, (x) => NODES.filter((n) => n.up === x).map((n) => n.id)) });
/** Связи вне линий: они не рисуются, а перечислены в карточке. Без тех, что и так следуют из других. */
const extra = (n) => (n.also || []).filter((d) => ![n.up, ...n.also].some((x) => x !== d && walk(x, (y) => deps(node(y))).has(d)));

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

  const lines = svg('svg', { class: 'links-svg', 'aria-hidden': 'true' });
  const holes = svg('mask', { id: 'sky-holes', x: 0, y: 0, maskUnits: 'userSpaceOnUse' }), wires = svg('g', { mask: 'url(#sky-holes)' });
  lines.append(holes, wires);
  const edges = NODES.filter((n) => n.up).map((n) => ({ a: n.up, b: n.id, el: svg('path', { class: st.get(n.up).s === 'lit' && st.get(n.id).s === 'lit' ? 'lit' : '' }) }));
  // Яркие линии лежат сверху, чтобы общая линия светилась целиком.
  const rank = ({ el }) => (el.classList.contains('from') ? 3 : el.classList.contains('to') ? 2 : el.classList.contains('lit') ? 1 : 0);
  const stack = () => wires.append(...edges.slice().sort((x, y) => rank(x) - rank(y)).map((x) => x.el));
  function draw() {
    const w = track.clientWidth, h = track.clientHeight;
    if (!w || !h) return;
    for (const el of [holes, lines]) { el.setAttribute('width', w); el.setAttribute('height', h); }
    // Внутри звезды линии нет.
    holes.replaceChildren(svg('rect', { width: w, height: h, fill: '#fff' }), ...NODES.map((n) => { const [x, y] = at(n.id); return svg('circle', { cx: (x * w) / 100, cy: (y * h) / 100, r: { lit: 5, on: 12, open: 9, far: 6 }[st.get(n.id).s], fill: '#000' }); }));
    edges.forEach(({ a, b, el }) => el.setAttribute('d', route(a, b, w, h)));
  }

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
    stack();
    if (!id) return panel.replaceChildren();
    const n = node(id), { s } = st.get(id);
    if (n.sec !== mem.sec) toSec(n.sec);
    panel.classList.toggle('top', at(id)[1] > 62);
    panel.classList.toggle('left', n.sec === 's');
    const row = (label, ids) => (ids.length ? h('div', { class: 'perk-row' }, h('span', {}, label), h('div', { class: 'chips' }, ids.map((x) => h('button', { class: 'chip ' + st.get(x).s, onclick: () => pick(x) }, h('span', {}, mixed(node(x).t)))))) : null);
    panel.replaceChildren(...[
      h('div', { class: 'row' }, h('h2', { class: 'grow' }, mixed(n.t)), h('span', { class: 'lv' }, n.lv, ', ', stateName(s)), h('button', { class: 'ib', 'aria-label': t('Закрыть'), onclick: () => pick(null) }, icon('close'))),
      h('p', { class: 'muted small' }, mixed(n.from)),
      row(t('Нужно ещё'), extra(n)), row(t('Пригодится в'), NODES.filter((k) => extra(k).includes(id)).map((k) => k.id)),
      h('div', { class: 'row perk-go' }, h('button', { class: 'btn' + (s === 'open' ? ' primary' : ''), onclick: () => open(id) }, t('Правило')), h('button', { class: 'btn' + (s === 'open' ? '' : ' primary'), onclick: () => train('n:' + id) }, t('Тренировать'))),
    ].filter(Boolean));
  }

  const root = h('div', { class: 'skyview' },
    h('div', { class: 'sky-top' }, tabs, h('button', { class: 'ib', 'aria-label': t('Списком'), title: t('Списком'), onclick: toList }, icon('list'))),
    scroller, panel);
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape') pick(null); });
  mem.sec ||= nextId ? node(nextId).sec : 'v';
  drawTabs();
  stack();
  new ResizeObserver(draw).observe(track);
  requestAnimationFrame(() => { draw(); toSec(mem.sec, false); if (mem.star) pick(mem.star); });
  return root;
}
