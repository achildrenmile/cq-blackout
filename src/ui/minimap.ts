// The small map in the corner: a piece of the town map, folded so that the place where you stand is in view.
// The sheet is printed once into a canvas of its own; after that every picture is one copy of it and a few signs.
import type { Point } from '../core/events.ts';
import type { Pt } from '../world/city-data.ts';
import { h } from './dom.ts';
import { ahead, atRim, drawBeyond, drawGoal, drawMe, drawPlace, drawWay, frame, leaves, print, type Paper, type View } from './sheet.ts';

const SIDE = 960; // metres of town on the printed sheet: the whole mission fits
const EVERY = 33, ROUTE = 700; // ms between two pictures and between two looks at the way
export const TURNS = true; // true: ahead is up, the map turns under you. false: north is up

/** Metres across the window for a window of so many pixels: a small one shows less, so that streets stay streets. */
export const across = (px: number) => Math.min(330, Math.max(190, px * 1.55));

type Player = Point & { heading?: number };
type Goal = Point & { label: string };
/** The printed sheet round x, z with k pixels per metre. */
type Sheet = View & { canvas: HTMLCanvasElement };
/** A place in the window, or on its rim in that direction. */
type Held = { x: number; y: number; out: boolean; angle: number };
export function createMinimap({ open, path }: { open(): void; path?(): Point[] | null }) {
  const canvas = h('canvas', { 'aria-hidden': 'true' });
  const word = h('span', { class: 'open', 'aria-hidden': 'true' }, 'Karte ', h('kbd', {}, 'M'));
  const el = h('button', { type: 'button', class: 'minimap', 'aria-label': 'Karte öffnen', title: 'Karte öffnen (M)', onclick: (e) => { e.currentTarget.blur(); open(); } }, canvas, h('span', { class: 'fold', 'aria-hidden': 'true' }), word);
  let chip = 0, data: Paper | null = null, W = 0, H = 0, ratio = 1, sheet: Sheet | null = null, next: Sheet | null = null, work: ReturnType<typeof print> | null = null, drawn = 0, looked = -1e9, way: Point[] | null = null, goalKey = '', last = '';
  const watch = new ResizeObserver(([e]) => { const { width, height } = e.contentRect; if (width < 2) return; ratio = Math.min(2, devicePixelRatio || 1); W = width; H = height; chip = word.offsetWidth && word.offsetWidth + 16; canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio); last = ''; if (sheet && Math.abs(sheet.k - scale()) > 0.02) sheet = null; });
  watch.observe(canvas);
  const scale = () => (Math.max(W, H) / across(Math.max(W, H))) * ratio; // pixels of the device per metre

  /** Prints a little of the sheet per picture, so that nobody sees it happen. */
  function printing(p: Point) {
    if (!work) {
      const near = sheet && Math.max(Math.abs(p.x - sheet.x), Math.abs(p.z - sheet.z)) < SIDE / 2 - across(Math.max(W, H)) * 0.85; if (near) return;
      const home = frame((data!.places ?? []).filter((q) => q.id !== 'leitstelle'), 1, 1), c = !sheet && Math.max(Math.abs(p.x - home.x), Math.abs(p.z - home.z)) < SIDE / 2 - across(W) ? home : p, k = scale();
      next = { x: c.x, z: c.z, k, canvas: document.createElement('canvas') }; work = print(next.canvas, data!, [c.x - SIDE / 2, c.z - SIDE / 2, c.x + SIDE / 2, c.z + SIDE / 2], k);
    }
    const t = performance.now(); let done = false; while (!done && performance.now() - t < 2) done = !!work.next().done;
    if (done) { sheet = next; next = work = null; last = ''; }
  }
  function draw(p: Player, target: Goal | null, node: Point | null) {
    const g = canvas.getContext('2d')!, k = scale() / ratio, turn = TURNS ? -(p.heading ?? 0) : 0, c = Math.cos(turn), s = Math.sin(turn), mx = W / 2, my = TURNS ? H * 0.62 : H / 2; // more of what lies ahead
    const at = (q: Point): Pt => { const x = (q.x - p.x) * k, y = (q.z - p.z) * k; return [mx + x * c - y * s, my + x * s + y * c]; };
    g.setTransform(ratio, 0, 0, ratio, 0, 0); g.fillStyle = '#d9cfb7'; g.fillRect(0, 0, W, H);
    g.save(); g.translate(mx, my); g.rotate(turn); g.scale(1 / ratio, 1 / ratio); g.drawImage(sheet!.canvas, (sheet!.x - SIDE / 2 - p.x) * sheet!.k, (sheet!.z - SIDE / 2 - p.z) * sheet!.k); g.restore();
    const small = W < 140, rim = small ? 11 : 15, held = (q: Point): Held => { const [x, y] = at(q), r = atRim(x - W / 2, y - H / 2, W / 2 - rim, H / 2 - rim); return { x: r.x + W / 2, y: r.y + H / 2, out: r.out, angle: Math.atan2(y - my, x - mx) }; };
    const walk = ahead(way, p)?.map(at); drawWay(g, walk, small ? 2.6 : 3.2);
    const free = (r: Held) => { if (chip && r.y > H - 30 && r.x > W - chip) r.x = W - chip; return r; }; // the word "Karte" stands in that corner
    for (const q of [...(data!.places ?? []).filter((q) => q.id !== 'leitstelle' && q.name !== target?.label && !(node && q.id === 'kogel')), ...(node ? [{ ...node, id: 'node' }] : [])]) { const r = free(held(q)); drawPlace(g, q.id, r.x, r.y, (small ? 0.72 : 0.95) * (r.out ? 0.8 : 1), r.out ? 0.75 : 1); }
    drawMe(g, mx, my, (p.heading ?? 0) + turn, small ? 7 : 9);
    let r = target && held(target);
    if (r?.out) { const e = leaves(walk?.map(([x, y]) => [x - W / 2, y - H / 2]), W / 2 - rim, H / 2 - rim); if (e) r = { x: e.x + W / 2, y: e.y + H / 2, angle: e.angle, out: true }; free(r); drawBeyond(g, r.x, r.y, r.angle, small ? 7 : 9); } // the way counts, not the straight line
    else if (r) drawGoal(g, r.x, r.y, small ? 6 : 8);
    const n = atRim(s * 1e4, -c * 1e4, W / 2 - rim * 0.8, H / 2 - rim * 0.8), nx = n.x + W / 2, ny = n.y + H / 2; if (r && Math.hypot(r.x - nx, r.y - ny) < 24 || chip && ny > H - 30 && nx > W - chip) return;
    g.font = '700 12px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#f4ecd9'; g.lineWidth = 4; g.strokeText('N', nx, ny); g.fillStyle = '#2a251d'; g.fillText('N', nx, ny);
  }
  return {
    el,
    setData(d: Paper) { data = d; sheet = null; },
    /** Call once per picture. ready: the game runs, so the sheet may be printed; show: the map is wanted now. */
    update({ player: p, target, node, ready, show }: { player: Player | null; target: Goal | null; node: Point | null; ready: boolean; show: boolean }) {
      if (el.classList.contains('on') !== !!(show && sheet)) el.classList.toggle('on', !!(show && sheet));
      if (!ready || !data || !p || !W) return;
      printing(p); if (!show || !sheet) return;
      const now = performance.now(); if (now - drawn < EVERY) return;
      const goal = target ? `${target.x | 0},${target.z | 0}` : ''; if (goal !== goalKey || now - looked > ROUTE) { looked = now; goalKey = goal; way = target ? path?.() ?? null : null; }
      const key = `${(p.x * 3) | 0},${(p.z * 3) | 0},${((p.heading ?? 0) * 100) | 0},${goal},${way?.length},${node?.x}`; if (key === last) return;
      last = key; drawn = now; draw(p, target, node);
    },
    dispose() { watch.disconnect(); },
  };
}
