// What day three shows beside the picture (the needle, Vera's plan) begins below the goal, however many lines the goal has, and on a phone the words that come up begin below that. The heights are measured: --goal is the lower edge of the goal, --low the one of the panel.
import { h } from './dom.ts';
const PHONE = '(max-width: 640px), (max-height: 480px)';
const STYLE = `
@media ${PHONE} { .cq-ui.beneath.touch:not(.radio-open) .toasts, .cq-ui.beneath.touch.radio-open .toasts { top: calc(var(--low) + 6px); } .cq-ui.beneath.touch.radio-open .toast.aside { padding: 5px 10px; font-size: 15px; line-height: 1.3; } .cq-ui.beneath.touch.radio-open .aside small { font-size: 13px; gap: 6px; margin-bottom: 0; } .cq-ui.beneath.touch .radio-text { font-size: 15px; line-height: 1.3; } }
@media (min-width: 641px) and (max-height: 480px) { .cq-ui.beneath.touch:not(.radio-open) .toasts:has(.aside:not([hidden])) { top: calc(var(--low) + 6px); } .cq-ui.beneath.touch.radio-open .toasts { left: calc(var(--l) + 144px); transform: none; width: calc(100% - var(--l) - var(--r) - 144px - 348px); } }
@media (max-height: 480px) { /* "Weitergehen" stands beside the talk key then, inside the radio: next to the radio it would lie under the words. */
 .cq-ui.beneath.touch .radio:has(> .ptt:not([hidden])) header { right: auto; left: 14px; } .cq-ui.beneath.touch .radio .onward { min-height: 50px; } .cq-ui.beneath.touch .radio .ptt { margin-left: 130px; padding: 4px 8px; gap: 6px; font-size: 15px; } }
/* A small phone held sideways: beside the radio there is room for the words or for the walking stick, and "Weitergehen" brings the stick back. */
@media (max-width: 720px) and (max-height: 480px) { .cq-ui.beneath.touch .toast.aside { padding: 5px 10px; font-size: 15px; line-height: 1.3; } .cq-ui.beneath.touch.radio-open .stick { display: none !important; } .cq-ui.beneath.touch.radio-open .toasts { top: auto; bottom: var(--b); left: var(--l); transform: none; width: calc(100% - var(--l) - var(--r) - 348px); } }`;
/** where: for `top` in the style of the panel. */
export const UNDER = 'max(calc(var(--t) + 56px), calc(var(--goal, 104px) + 8px))';
export function keepUnder(root: HTMLElement, el: HTMLElement) {
  root.append(h('style', {}, STYLE)); if (typeof ResizeObserver === 'undefined') return; const goal = root.querySelector('.objective'); let mine = false;
  const edge = (e: Element) => `${Math.round(e.getBoundingClientRect().bottom - root.getBoundingClientRect().top)}px`;
  const look = new ResizeObserver(() => {
    const on = el.getClientRects().length > 0; if (goal?.getClientRects().length) root.style.setProperty('--goal', edge(goal)); else root.style.removeProperty('--goal');
    if (on) root.style.setProperty('--low', edge(el)); if (on !== mine) { mine = on; root.classList.toggle('beneath', on); }
  });
  if (goal) look.observe(goal); look.observe(el);
}
