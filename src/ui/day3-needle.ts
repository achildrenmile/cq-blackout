// The needle of Frau Stromberger on the screen, and Vera's map in the corner while the request goes from box to box. Everything can be read without colours: a scale with words, the state of the needle as a word (read aloud when it changes), marks for the streets that have had their "jetzt", filled houses with a stroke.
// Its style is made here and not in ui.css, so that a build without day three carries nothing of it. The words stand in story/day3-afternoon-content.ts.
import { h } from './dom.ts';
import { keepUnder, UNDER } from './day3-under.ts';
import { NEEDLE } from '../story/day3-afternoon-content.ts';
import { RED, type Mood } from '../story/day3-afternoon-needle.ts';
import { STREET_ID, type NeedleView } from '../story/day3-afternoon.ts';
import type { Bus } from '../core/bus.ts';

/** The west as Vera has drawn it. at: 0..1, when the request reaches this house. */
export type Spread = { size: [number, number]; streets: [x: number, z: number][][]; houses: { x: number; z: number; at: number }[]; /** Niko runs past these, one after the other, and from when on. */ runs: { x: number; z: number }[]; from: number };
const WORDS: Record<Mood, string> = { high: NEEDLE.high, sinks: NEEDLE.sinks, still: NEEDLE.still };
const TURN = 128, CX = 80, CY = 74, R = 58; // degrees from end to end; the middle and the radius of the scale
const on = (k: number, r = R) => { const a = ((k - 0.5) * TURN * Math.PI) / 180; return `${(CX + r * Math.sin(a)).toFixed(1)} ${(CY - r * Math.cos(a)).toFixed(1)}`; };
const dial = () => `<svg viewBox="0 0 160 84" aria-hidden="true"><path class="scale" d="M${on(0)}A${R} ${R} 0 0 1 ${on(1)}"/><path class="red" d="M${on(RED)}A${R} ${R} 0 0 1 ${on(1)}"/>${[0, 0.2, 0.4, 0.6, 0.8, 1].map((k) => `<path class="tick" d="M${on(k, R - 7)}L${on(k, R + 3)}"/>`).join('')}<path class="pin" d="M${CX} ${CY}V${CY - R + 9}"/><circle cx="${CX}" cy="${CY}" r="5"/></svg>`;
const STYLE = `
.cq-ui .needle { position: absolute; z-index: 2; left: var(--l); top: ${UNDER}; width: min(228px, calc(100% - var(--l) - var(--r))); padding: 6px 10px 8px; border-radius: 6px; background: #14181ae0; pointer-events: none; } .cq-ui.blocked .needle { display: none; }
.cq-ui .needle svg { display: block; width: 100%; max-width: 190px; margin: 0 auto; } .cq-ui .needle .scale { fill: none; stroke: #e8e2d2; stroke-width: 3; } .cq-ui .needle .red { fill: none; stroke: #ff7a66; stroke-width: 10; } .cq-ui .needle .tick { stroke: #e8e2d2; stroke-width: 2; } .cq-ui .needle .pin { stroke: #fff; stroke-width: 3.4; stroke-linecap: round; } .cq-ui .needle circle { fill: #fff; }
.cq-ui .needle .ends { display: flex; justify-content: space-between; margin-top: -8px; font-size: 13px; color: var(--muted); } .cq-ui .needle .word { margin: 0; text-align: center; font-weight: 650; font-size: 16px; }
.cq-ui .needle .streets { display: grid; gap: 4px; margin-top: 6px; } .cq-ui .needle .streets button { min-height: 44px; padding: 4px 8px; font-size: 14px; line-height: 1.2; text-align: left; } .cq-ui .needle .streets button[aria-pressed="true"] { border: 2px solid var(--accent); } .cq-ui .needle .streets button.done { opacity: .75; } .cq-ui .needle .streets .next { display: none; }
.cq-ui .needle .west rect { fill: none; stroke: #b9b2a2; stroke-width: 1; stroke-dasharray: 2 1.6; } .cq-ui .needle .west rect.on { fill: #ffbe3d; stroke: #fff; stroke-dasharray: none; } .cq-ui .needle .west .line { fill: none; stroke: #5b6468; stroke-width: 9; stroke-linecap: round; } .cq-ui .needle .west .torch { fill: #fff; stroke: #14181a; stroke-width: 3; }
.cq-ui .needle .west { max-width: none; margin-top: 6px; }
/* Phones: the needle at the left, the streets or the map beside it. Held sideways the streets begin to the right of the walking stick, which needs the lower left corner. */
@media (max-width: 640px), (max-height: 480px) {
 .cq-ui .needle { display: grid; grid-template-columns: 132px minmax(0, 1fr); gap: 0 12px; align-items: start; width: auto; right: var(--r); padding: 0; background: none; } .cq-ui .needle .gauge, .cq-ui .needle :is(.streets, .map):not(:empty) { padding: 4px 8px 6px; border-radius: 6px; background: #14181ae0; }
 .cq-ui .needle .arc svg { max-width: 116px; } .cq-ui .needle .ends { font-size: 12px; } .cq-ui .needle .word { font-size: 15px; line-height: 1.2; } .cq-ui .needle .streets { grid-column: 2; gap: 3px; margin: 0; } .cq-ui .needle .map { grid-area: 1 / 2; } /* in the place of the streets */ .cq-ui .needle .west { margin: 0; } .cq-ui .needle .streets button { padding: 2px 5px; font-size: 13px; } .cq-ui .needle .streets button.done { display: none; }
}
/* Upright the last two streets stand in a row of their own below, so that a long line fits between them and the open radio. */
@media (max-width: 640px) and (min-height: 481px) { .cq-ui .needle { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 3px 6px; } .cq-ui .needle .gauge { grid-area: 1 / 1 / span 2; } .cq-ui .needle .map { grid-area: 1 / 2 / span 2; } .cq-ui .needle .streets { display: contents; } }
@media (min-width: 641px) and (max-height: 480px) { .cq-ui .needle { right: calc(var(--r) + 348px); } .cq-ui .needle .streets { grid-template-columns: repeat(auto-fit, minmax(98px, 1fr)); } .cq-ui .needle .west { max-width: 152px; } }
/* A small phone held sideways has room for one street beside the radio: the one that is next, and a button for another. */
@media (max-width: 720px) and (max-height: 480px) { .cq-ui .needle { right: calc(var(--r) + 348px); grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 6px; } .cq-ui .needle .streets { grid-template-columns: minmax(0, 1fr); } .cq-ui .needle .streets:not(:empty) { padding: 2px; } .cq-ui .needle .streets button[aria-pressed="false"] { display: none; } .cq-ui .needle .streets .next { display: block; } .cq-ui .needle .west { max-width: 100%; } }
@media (max-width: 639px) and (max-height: 480px) { .cq-ui .needle .streets button { font-size: 12px; padding: 2px 4px; } }`;

export function createNeedle(bus: Bus, root: HTMLElement) {
  const face = h('div', { class: 'arc' }), word = h('p', { class: 'word', role: 'status' }), streets = h('div', { class: 'streets' }), map = h('div', { class: 'map', role: 'img', 'aria-label': NEEDLE.map, hidden: true }), el = h('section', { class: 'needle', hidden: true }, h('div', { class: 'gauge' }, face, h('div', { class: 'ends' }, h('span', {}, NEEDLE.low), h('span', {}, NEEDLE.much)), word), streets, map);
  face.innerHTML = dial(); const pin = face.querySelector('.pin')!; root.append(h('style', {}, STYLE), el); keepUnder(root, el); let was = '', said = '', drawn: Spread | null = null;
  function draw(s: Spread) {
    drawn = s; map.innerHTML = `<svg class="west" viewBox="0 0 ${s.size.join(' ')}" aria-hidden="true">${s.streets.map((l) => `<path class="line" d="M${l.map((p) => p.join(' ')).join('L')}"/>`).join('')}${s.houses.map((e) => `<rect x="${e.x - 4}" y="${e.z - 4}" width="8" height="8"/>`).join('')}<circle class="torch" r="6"/></svg>`;
  }
  return {
    /** Every frame. t: seconds, for the trembling. spread(): the map, asked for only when it is needed. */
    show(v: NeedleView | null, t: number, spread: () => Spread) {
      if (el.hidden !== !v) el.hidden = !v; if (!v) return; const { at, mood, shake } = v.reading;
      pin.setAttribute('transform', `rotate(${((at - 0.5) * TURN + shake * 2.4 * Math.sin(t * 31)).toFixed(1)} ${CX} ${CY})`); if (said !== mood) { said = mood; word.textContent = WORDS[mood]; }
      const now = JSON.stringify(v.steps); if (now !== was) { was = now; const focus = document.activeElement?.getAttribute('data-id'); streets.replaceChildren(...v.steps.map((s) => h('button', { type: 'button', 'data-id': s.id, class: s.done ? 'done' : '', 'aria-pressed': String(s.picked), disabled: s.done, onclick: () => bus.emit('player:interact', { id: `${STREET_ID}:${s.id}` }) }, `${s.done ? '✓ ' : ''}${s.label}`)), ...(v.steps.filter((s) => !s.done).length > 1 ? [h('button', { type: 'button', class: 'next', onclick: () => bus.emit('player:interact', { id: STREET_ID }) }, NEEDLE.next)] : [])); if (focus) streets.querySelector<HTMLElement>(`[data-id="${focus}"]`)?.focus(); }
      map.hidden = v.spread === null; if (v.spread === null) return; const s = spread(); if (drawn !== s) draw(s); const k = v.spread;
      map.querySelectorAll('rect').forEach((r, i) => r.classList.toggle('on', k >= s.houses[i].at)); const torch = map.querySelector<SVGElement>('.torch')!, q = (k - s.from) / (1 - s.from), run = s.runs.length > 1 && q >= 0 && q < 1; torch.style.display = run ? '' : 'none';
      if (run) { const f = q * (s.runs.length - 1), i = Math.floor(f), a = s.runs[i], b = s.runs[i + 1] ?? a; torch.setAttribute('cx', String(a.x + (b.x - a.x) * (f - i))); torch.setAttribute('cy', String(a.z + (b.z - a.z) * (f - i))); }
    },
  };
}
