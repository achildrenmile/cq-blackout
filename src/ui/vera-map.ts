// Vera's map for the driver: what one sees from the road, in the order of the way, and three bars for how well he is heard. Drawn with a felt pen on squared paper.
// Its style is made here and not in ui.css, so that a build without day two carries nothing of it.
import { h } from './dom.ts';
import { MAP, MAP_TEXT, type Mark } from '../story/day2-midday-content.ts';
import type { Bus } from '../core/bus.ts';
import type { Events } from '../core/events.ts';

const INK = '#22304a', BLUE = '#2f7fb5', PEN = `fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"`;
const onion = (x: number, y: number, r: number) => `<path ${PEN} d="M${x} ${y - r * 1.9}q${-r * 0.2} ${r * 0.7} ${-r * 0.9} ${r}q${-r * 0.5} ${r * 0.8} ${r * 0.3} ${r * 1.2}h${r * 1.2}q${r * 0.8} ${-r * 0.4} ${r * 0.3} ${-r * 1.2}q${-r * 0.7} ${-r * 0.3} ${-r * 0.9} ${-r}z"/>`;
const tower = (fill: string, onions: number) => `<path fill="${fill}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" d="M36 60V${onions > 2 ? 36 : 30}h24V60z"/><circle cx="48" cy="${onions > 2 ? 44 : 39}" r="4.5" ${PEN}/>${(onions > 2 ? [[48, 30, 7], [48, 18, 5], [48, 9, 3.4]] : [[48, 24, 8], [48, 10, 5]]).map(([x, y, r]) => onion(x, y, r)).join('')}`;
/** Each place in a picture of 96 by 64. The road comes from the left and goes on to the right. */
const pictures = (): Record<string, string> => ({
  fish: `<circle cx="48" cy="33" r="27" ${PEN}/><path ${PEN} d="M2 33h19M75 33h19"/><path fill="#f0a23a" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" d="M31 24l9 7q9-10 24 2q-15 12-24 2l-9 7z"/><circle cx="56" cy="31" r="1.8" fill="${INK}"/><path ${PEN} d="M86 27l7 6-7 6"/>`,
  bridge: `<path ${PEN} d="M6 22h84M6 30h84M20 30v30M72 30v30M27 60V44q19-12 38 0v16"/><circle cx="46" cy="16" r="11" fill="#fff" stroke="#c23b2e" stroke-width="3.4"/><text x="46" y="20" font-size="10" font-weight="700" text-anchor="middle" fill="${INK}">3 m</text><path fill="none" stroke="${BLUE}" stroke-width="3" stroke-linecap="round" d="M78 60q5-5 0-10t4-10t10-8"/>`,
  tower: `${tower('#fff', 2)}<path ${PEN} d="M30 60H8M14 54l-7 6 7 5"/>`,
  white: `${tower('#fff', 2)}<path ${PEN} d="M6 61h84M84 56l7 5-7 4"/>`,
  yellow: `${tower('#f3cf55', 3)}<path ${PEN} d="M30 60H8M14 54l-7 6 7 5"/>`,
  home: `<path fill="#e9a13b" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" d="M30 60V34l18-14 18 14v26z"/><path ${PEN} d="M43 60V46h10v14M72 20l8-5M72 28h10M24 20l-8-5M24 28H14"/>`,
});
const STYLE = `
.cq-ui .vera { position: absolute; z-index: 3; left: var(--l); top: var(--t); width: min(720px, calc(100% - var(--l) - var(--r) - 336px)); padding: 7px 10px 8px; color: #22304a; border-radius: 3px; box-shadow: 0 6px 20px #0007; pointer-events: none;
  background: linear-gradient(#cdd8e6 1px, transparent 1px) 0 0 / 14px 14px, linear-gradient(90deg, #cdd8e6 1px, transparent 1px) 0 0 / 14px 14px, #fbfaf3; }
.cq-ui .vera header { display: flex; align-items: center; gap: 10px; font-size: 14px; line-height: 1.3; background: #fbfaf3; } .cq-ui .vera header b { flex: 1; font-size: 15px; white-space: nowrap; } .cq-ui .vera header span { text-align: right; }
.cq-ui .vera .bars { display: flex; align-items: flex-end; gap: 3px; height: 20px; padding: 2px 3px; border-radius: 4px; } .cq-ui .vera .bars i { width: 7px; height: 6px; border: 1.5px solid #22304a; border-radius: 2px; } .cq-ui .vera .bars i:nth-child(2) { height: 11px; } .cq-ui .vera .bars i:nth-child(3) { height: 16px; }
.cq-ui .vera .bars i.on { background: #2c8a4b; } .cq-ui .vera .bars[data-n="1"] i.on { background: #c23b2e; }
.cq-ui .vera ol { display: flex; gap: 6px; margin: 4px 0 0; list-style: none; } .cq-ui .vera li { flex: 1; min-width: 0; padding: 2px 4px; border-radius: 8px; font-size: 13px; line-height: 1.25; text-align: center; background: #fbfaf3; }
.cq-ui .vera svg { display: block; width: 100%; max-width: 96px; margin: 0 auto 2px; } .cq-ui .vera li b { display: block; } .cq-ui .vera .glow { box-shadow: 0 0 0 3px #e9a13b; background: #fff1cf; }
.cq-ui:not(.blocked) .vera { top: calc(var(--t) + 118px); width: auto; } .cq-ui:not(.blocked) .vera :is(ol, header b) { display: none; } .cq-ui.guiding.blocked .objective { visibility: hidden; } .cq-ui.guiding .dialog { padding-top: calc(var(--t) + var(--vera, 0px) + 8px + clamp(0px, 3vh, 28px)); }
@media (max-width: 900px) { .cq-ui.blocked .vera { top: calc(var(--t) + 62px); width: calc(100% - var(--l) - var(--r)); } .cq-ui.guiding .dialog { padding-top: calc(var(--t) + var(--vera, 0px) + 70px + clamp(0px, 3vh, 28px)); } }
@media (max-width: 640px), (max-height: 480px) { .cq-ui .vera { padding: 5px 8px; } .cq-ui .vera ol { display: grid; gap: 0; margin-top: 2px; } .cq-ui .vera li { display: grid; grid-template-columns: 42px 1fr; column-gap: 8px; align-items: center; padding: 1px 4px; line-height: 1.2; text-align: left; } .cq-ui .vera li svg { grid-row: 1 / 3; margin: 0; } .cq-ui .vera li b { align-self: end; } .cq-ui .vera li span { align-self: start; } }
@media (max-height: 480px) { /* a phone held sideways: the map on the left, the words on the right */
  .cq-ui.blocked .vera { top: var(--t); width: calc(45% - var(--l)); } .cq-ui.blocked .vera header b { display: none; } .cq-ui.blocked .vera header span:not(.bars) { flex: 1; text-align: left; } .cq-ui.guiding .dialog { padding-top: var(--t); padding-left: calc(45% + 8px); } .cq-ui.guiding .dialog .choices { grid-template-columns: 1fr !important; } .cq-ui.guiding .dialog .line { font-size: 16px; margin: 4px 0 8px; }
  .cq-ui.guiding.blocked .status { visibility: hidden; } .cq-ui:not(.blocked) .vera { top: calc(var(--t) + 100px); } }`;

export function createVeraMap(bus: Bus, root: HTMLElement) {
  const bars = h('span', { class: 'bars', role: 'img' }, h('i'), h('i'), h('i')), state = h('span'), list = h('ol'), drawings = pictures(), el = h('section', { class: 'vera', hidden: true, 'aria-label': MAP_TEXT.title }, h('header', {}, h('b', {}, MAP_TEXT.title), state, bars), list);
  root.append(h('style', {}, STYLE), el); let drawn = '';
  const place = (m: Mark) => { const li = h('li', { 'data-id': m.id }); li.innerHTML = `<svg viewBox="0 0 96 64" aria-hidden="true">${drawings[m.id]}</svg>`; li.append(h('b', {}, `${m.no}. ${m.name}`), h('span', {}, m.does)); return li; };
  const measure = () => root.style.setProperty('--vera', `${el.offsetHeight}px`); new ResizeObserver(measure).observe(el);
  bus.on('guide', (g: Events['guide']) => {
    el.hidden = !g; root.classList.toggle('guiding', !!g); if (!g) return;
    if (drawn !== g.map) { drawn = g.map; list.replaceChildren(...MAP[g.map].map(place)); }
    bars.hidden = g.bars === null; const n = g.bars ?? 0; [...bars.children].forEach((b, i) => b.classList.toggle('on', i < n)); bars.dataset.n = String(n); bars.setAttribute('aria-label', `${MAP_TEXT.name}: ${MAP_TEXT.bars[n]}`); state.textContent = g.text;
    bars.classList.toggle('glow', g.glow === 'bars'); for (const li of list.children) li.classList.toggle('glow', (li as HTMLElement).dataset.id === g.glow); measure();
  });
}
