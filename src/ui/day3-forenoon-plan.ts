// Vera's plan with the five fields: which quarter has said yes. Words, never colour alone. Its style is made here and not in ui.css, so that a build without day three carries nothing of it.
import { h } from './dom.ts';
import { keepUnder, UNDER } from './day3-under.ts';
import { PLAN5 } from '../story/day3-forenoon-content.ts';
import type { Field, FieldSays } from '../story/day3-forenoon.ts';

const FIELDS: readonly Field[] = ['spital', 'linden', 'sonnwend', 'west', 'mitte'];
const STYLE = `
.cq-ui .plan5 { position: absolute; z-index: 2; left: var(--l); top: ${UNDER}; padding: 6px 10px 7px; color: #22304a; font-size: 13px; line-height: 1.35; border-radius: 3px; box-shadow: 0 4px 14px #0006; pointer-events: none; background: linear-gradient(#cdd8e6 1px, transparent 1px) 0 0 / 14px 14px, #fbfaf3; }
.cq-ui .plan5 b { display: block; } .cq-ui .plan5 dl { display: grid; grid-template-columns: auto auto; gap: 0 10px; margin: 0; } .cq-ui .plan5 dt, .cq-ui .plan5 dd { margin: 0; background: #fbfaf3; } .cq-ui .plan5 dd { font-weight: 700; }
.cq-ui.blocked .plan5, .cq-ui.on-title .plan5 { visibility: hidden; } .cq-ui:not(.on-title):has(.dialog:not([hidden]) .say-row:not([hidden])) .plan5 { visibility: visible; } /* who speaks himself reads the names from it */
@media (max-width: 640px), (max-height: 480px) { .cq-ui .plan5 { padding: 4px 7px; font-size: 12px; line-height: 1.25; } .cq-ui .plan5 b { display: none; } }
@media (max-height: 480px) and (orientation: landscape) { .cq-ui:not(.on-title):has(.dialog:not([hidden]) .say-row:not([hidden])) .plan5 { left: auto; right: var(--r); top: calc(var(--t) + 52px); padding: 2px 7px; font-size: 12px; line-height: 1.1; } } /* beside the goal, not on the window */
@media (max-height: 340px) { .cq-ui:has(.plan5:not([hidden])) .dialog .box:has(.say-row:not([hidden])) .choices:has(button:nth-child(2)) { grid-template-columns: 1fr 1fr; gap: 6px; } }`;
export function createPlan(root: HTMLElement) {
  const list = h('dl'), el = h('section', { class: 'plan5', hidden: true, 'aria-label': PLAN5.title }, h('b', {}, PLAN5.title), list); root.append(h('style', {}, STYLE), el); keepUnder(root, el); let drawn = '';
  /** null: put away. May be asked in every frame. */
  return (view: Record<Field, FieldSays> | null) => { const key = view ? FIELDS.map((f) => view[f]).join() : ''; if (key === drawn) return; drawn = key; el.hidden = !view; if (view) list.replaceChildren(...FIELDS.flatMap((f) => [h('dt', {}, PLAN5.names[f]), h('dd', {}, PLAN5.says[view[f]])])); };
}
