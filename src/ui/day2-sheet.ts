// The list of the fourteen in the window of a dialog, evening of day two: four houses, three columns, one tap moves a house. It draws what `sheet` says and decides nothing. The page at the end of the day lies on the same paper.
// Mouse and finger: tap a cell. Keyboard: arrow keys from cell to cell, Enter, Space or E writes, below the last row comes the button of the dialog.
import css from './day2-sheet.css?inline';
import type { Bus } from '../core/bus.ts';
import type { SheetView } from '../core/events.ts';
import { h } from './dom.ts';

const WRITE = ['Enter', 'Space', 'KeyE'], STEP: Record<string, [row: number, column: number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
type List = Extract<SheetView, { kind: 'list' }>;
/** ui: the element of the whole interface, the sheet lies above the words of its dialog. */
export function createSheet(bus: Bus, ui: HTMLElement) {
  document.head.append(h('style', {}, css));
  const line = ui.querySelector<HTMLElement>('.dialog .line')!, dialog = line.closest<HTMLElement>('.dialog')!, root = h('div', { class: 'paper', hidden: true });
  line.before(root);
  let view: SheetView | null = null, cells: HTMLButtonElement[][] = [], sums: HTMLElement[] = [], rows: HTMLElement[] = [], note: HTMLElement | null = null;
  function build(v: List) {
    rows = v.rows.map((r) => h('div', { class: 'house', role: 'row' }, h('span', { class: 'who', role: 'rowheader' }, h('b', {}, r.name), h('span', {}, r.who, ...(r.note ? [h('i', {}, `, ${r.note}`)] : []))),
      ...v.columns.map((c, i) => h('span', { class: 'entry', role: 'cell' }, h('button', { type: 'button', 'aria-label': r.labels[i], onclick: () => { if (view?.kind === 'list' && view.open) bus.emit('sheet:put', { house: r.id, column: c.id }); } })))));
    cells = rows.map((r) => [...r.querySelectorAll('button')]); sums = v.columns.map(() => h('b', { role: 'cell' })); note = h('p', { class: 'note', 'aria-live': 'polite' });
    root.replaceChildren(h('div', { class: 'table', role: 'table', 'aria-label': v.title }, h('div', { class: 'top', role: 'row' }, h('b', { role: 'columnheader' }, v.title), ...v.columns.map((c) => h('span', { role: 'columnheader' }, c.name))), ...rows, h('div', { class: 'sum', role: 'row' }, h('b', { role: 'rowheader' }, v.all), ...sums)), note);
  }
  /** Written in place: the focus stays where it is. */
  function fill(v: List) {
    root.classList.toggle('open', v.open); note!.textContent = v.note; note!.hidden = !v.note;
    v.rows.forEach((r, i) => { rows[i].classList.toggle('pointed', r.pointed); v.columns.forEach((c, k) => { const b = cells[i][k], on = r.at === c.id; b.setAttribute('aria-pressed', String(on)); b.textContent = on ? `✓ ${r.n}` : ''; b.disabled = !v.open; }); });
    v.columns.forEach((c, i) => { sums[i].textContent = String(c.sum); });
  }
  bus.on('sheet', (v) => {
    const same = v?.kind === 'list' && view?.kind === 'list'; view = v; root.hidden = !v; if (v) dialog.dataset.sheet = v.kind; else delete dialog.dataset.sheet;
    if (v?.kind === 'list') { if (!same) build(v); fill(v); } else root.replaceChildren(...(v ? [h('ul', {}, ...v.lines.map((l) => h('li', {}, l)))] : []));
  });
  /** A new message: the first house that is not here yet waits for the keys. The interface has put the focus on its button in the same frame, just before. */
  bus.on('dialog', () => requestAnimationFrame(() => { if (view?.kind !== 'list' || !view.open || dialog.hidden || dialog.inert) return; const v = view, i = Math.max(0, v.rows.findIndex((r) => r.at !== 'here')); cells[i][v.columns.findIndex((c) => c.id === v.rows[i].at)]?.focus({ preventScroll: true }); }));
  root.addEventListener('keydown', (e) => {
    const b = (e.target as HTMLElement).closest('button'), i = cells.findIndex((r) => r.includes(b!)); if (!b || i < 0) return; const at = cells[i].indexOf(b), to = STEP[e.code];
    if (to) { const [row, column] = [i + to[0], at + to[1]]; if (row >= cells.length) dialog.querySelector<HTMLElement>('.choices button')?.focus(); else cells[Math.max(0, row)][Math.max(0, Math.min(cells[i].length - 1, column))].focus(); } else if (WRITE.includes(e.code)) { if (!e.repeat) b.click(); } else return;
    e.preventDefault(); e.stopPropagation();
  });
}
