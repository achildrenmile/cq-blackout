// Vera's map in the window of a dialog, day two: three streets, their houses, the places for the nodes, and which houses hear one. It draws what `cover` says and decides nothing.
// A place can be taken with the button in the dialog (number, arrow keys, finger) or on the map; both send the same choice.
import css from './day2-cover.css?inline';
import type { Bus } from '../core/bus.ts';
import type { CoverView } from '../core/events.ts';
import { CHART } from '../story/day2-afternoon-content.ts';
import { h } from './dom.ts';

const NS = 'http://www.w3.org/2000/svg', LIT = 2600, FIRST = 350; // milliseconds: all houses, and before the first
type Props = Record<string, string | number>;
const el = (tag: string, props: Props = {}, ...kids: (Element | string)[]) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(props)) e.setAttribute(k, String(v)); e.append(...kids); return e; };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function createCover(bus: Bus) {
  document.head.append(h('style', {}, css));
  const svg = el('svg', { role: 'img', preserveAspectRatio: 'xMidYMid meet' }) as SVGSVGElement, legend = h('p', { class: 'legend' }), root = h('div', { class: 'cover-map' }); root.append(svg, legend);
  let timers: ReturnType<typeof setTimeout>[] = [];
  const stop = () => { timers.forEach(clearTimeout); timers = []; }, dialog = () => root.closest<HTMLElement>('.dialog');
  const aim = (n: number | null) => { for (const p of svg.querySelectorAll('.place')) p.classList.toggle('aim', n !== null && p.getAttribute('data-n') === String(n)); };
  const tree = (x: number, y: number) => el('path', { class: 'tree', d: `M${x} ${y}l4 -9l4 9zM${x + 4} ${y}v3` }), tower = (x: number, y: number) => el('path', { class: 'tower', d: `M${x} ${y}v-13l4 -7l4 7v13z` });
  function place(p: CoverView['places'][number]) {
    const g = el('g', { class: `place ${p.n ? 'open' : ''} ${p.chosen ? 'set' : 'idle'}`, transform: `translate(${p.x} ${p.z})`, 'data-n': p.n ?? '' });
    g.append(el('circle', { class: 'hit', r: 27 }), p.who === 'you' ? el('circle', { class: 'plate', r: 11 }) : el('path', { class: 'plate', d: 'M0 -14L14 0L0 14L-14 0z' })); // yours are round, Niko's are pointed
    if (p.chosen) g.append(el('path', { class: 'mast', d: 'M0 7V-2M-4 -6a5 5 0 0 0 0 7M4 -6a5 5 0 0 1 0 7' })); else if (p.n) g.append(el('text', { class: 'no', y: 4.6 }, String(p.n)));
    g.append(el('text', { y: 25, ...(p.x < 45 ? { style: 'text-anchor:start', x: -20 } : {}) }, p.name)); if (p.n) g.addEventListener('click', () => (dialog()?.querySelectorAll<HTMLElement>('.choices button')[p.n! - 1])?.click());
    return g;
  }
  function draw(v: CoverView) {
    const [w, d] = v.size, on = new Set(v.reached), slow = v.fill && !calm(), home = v.houses.find((e) => e.id === v.home); svg.setAttribute('viewBox', `0 0 ${w} ${d}`); svg.setAttribute('aria-label', [CHART.aria, ...v.counts].join('. '));
    const houses = v.houses.map((e) => el('g', { class: `house${on.has(e.id) && !slow ? ' on' : ''}`, 'data-id': e.id, transform: `translate(${e.x} ${e.z})` }, el('rect', { x: -4.5, y: -4.5, width: 9, height: 9 }), el('path', { d: 'M-2.4 0.2L-0.6 2.2L2.6 -2.2' })));
    svg.replaceChildren(el('path', { class: 'wood', d: 'M0 0H96C92 26 70 38 44 50C26 58 14 66 0 70z' }), ...[[62, 14], [76, 24], [8, 20], [50, 40], [8, 60], [24, 62]].map(([x, y]) => tree(x, y)), el('text', { x: 78, y: 11, 'font-size': 10 }, CHART.wood), el('path', { class: 'brook', d: `M0 246C60 256 150 240 210 250S330 262 ${w} 250` }), el('text', { x: 190, y: 264, 'font-size': 10 }, CHART.brook),
      ...[[232, 150], [262, 158], [292, 148]].map(([x, y]) => tower(x, y)), ...v.streets.map((s) => el('path', { class: 'street', d: `M${s.line.map((p) => p.join(' ')).join('L')}` })), ...houses,
      ...v.streets.map((s) => { const [a, b] = [s.line[0], s.line.at(-1)!], t = 0.27, turn = Math.atan2(a[1] - b[1], a[0] - b[0]) * 180 / Math.PI; return el('text', { transform: `translate(${a[0] + (b[0] - a[0]) * t} ${a[1] + (b[1] - a[1]) * t}) rotate(${turn}) translate(0 4)` }, s.name); }), ...v.places.map(place), ...(home ? [el('circle', { class: 'home', cx: home.x, cy: home.z, r: 11 })] : []), el('text', { class: 'corner', x: w - 6, y: d - 5 }, CHART.corner));
    const counts = () => legend.replaceChildren(...(home ? [h('b', {}, `◯ ${CHART.home}`)] : []), h('span', {}, `☑ ${CHART.on}`), h('span', {}, `☐ ${CHART.off}`), ...v.counts.map((c) => h('b', {}, c))); legend.hidden = !v.reached;
    if (!slow) { counts(); return; }
    legend.replaceChildren(h('span', {}, `☑ ${CHART.on}`), h('span', {}, `☐ ${CHART.off}`)); const list = houses.filter((e) => on.has(e.getAttribute('data-id')!)), each = LIT / list.length;
    list.forEach((e, i) => timers.push(setTimeout(() => { e.classList.add('on'); if (i % 3 === 0) bus.emit('cover:click', {}); }, FIRST + i * each))); timers.push(setTimeout(counts, FIRST + LIT)); // street by street, as the houses are listed
  }
  bus.on('cover', (v) => { stop(); const d = dialog(); if (d) { if (v) d.dataset.cover = v.fill ? 'fill' : 'map'; else delete d.dataset.cover; } if (v) draw(v); else svg.replaceChildren(); });
  /** The button under the pointer or in focus shows its place on the map. */
  function watch(choices: HTMLElement) { const at = (e: Event) => { const b = (e.target as HTMLElement).closest('button'); aim(b ? [...choices.children].indexOf(b) + 1 : null); }; choices.addEventListener('focusin', at); choices.addEventListener('pointerover', at); }
  return { el: root, watch, dispose: stop };
}
