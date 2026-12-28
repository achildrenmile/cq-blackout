// What the radio desk shows above the words of a contact: the tuned receiver (receiver.ts), or a screen on which Morse, text, pictures and positions arrive
// as they sound. Opened with `desk`; `station:signal` brings something new for the screen, `desk:sent` what the player has sent.
import './desk.css';
import type { Bus } from '../core/bus.ts';
import type { Point } from '../core/events.ts';
import type { Pt } from '../world/city-data.ts';
import { h } from './dom.ts';
import { DESK } from '../story/desk-text.ts';
import { CALLS } from '../radio/callsigns.ts';
import { PICTURE, js8, morseTimes, rtty, sstv, upTo } from '../radio/modes.ts';
import { createReceiver } from './receiver.ts';
import { drawMe, drawPlace, print, type Paper } from './sheet.ts';
import { drawPicture, type Picture } from './desk-pictures.ts';

/** Something that comes on the screen: seconds it takes, a picture of it after so many of them, and how it looks when it is over. */
type Show = { seconds: number; stays?: boolean; draw(t: number): void; end(): void };
/** Letters of Morse code and the cells they stand in. open: the player has read them, nothing is hidden any more. */
type Codes = [cell: HTMLElement, char: string][] & { open?: boolean };
/** supply: the way of the car. */
export type DeskData = Paper & { supply?(): Point[] };
const PICTURES: Record<string, Picture> = DESK.pictures, SCREENS: Record<string, string> = DESK.screens;
export function createDesk(bus: Bus) {
  const receiver = createReceiver(bus), title = h('p', { class: 'screen-title' }), tape = h('div', { class: 'tape', role: 'log' }), picture = h('canvas', { class: 'picture', role: 'img' }), screen = h('div', { class: 'screen', hidden: true }, title, picture, tape);
  const el = h('div', { class: 'desk' }, receiver.el, screen);
  let mode: string | null = null, now: Show & { t: number } | null = null, raf = 0, last = 0, data: DeskData = {}, road: Point[] | null = null, open: string | null = null, codes: Codes = [];
  const place = (kind: string | null) => { const d = el.closest<HTMLElement>('.dialog'); if (d) { if (kind) d.dataset.desk = kind; else delete d.dataset.desk; } };

  // ---- letters ----
  const row = (own?: boolean) => { const p = h('p', { class: own ? 'own' : undefined }); if (own) p.append(h('small', {}, DESK.sent)); tape.append(p); while (tape.children.length > 12) tape.firstElementChild!.remove(); return p; };
  const down = () => { tape.scrollTop = tape.scrollHeight; };
  function type({ items, seconds }: { items: { char: string; to: number }[]; seconds: number }): Show { const p = row(), span = h('span'); p.append(span, h('i', { class: 'cursor' })); return { seconds, draw(t: number) { const s = items.slice(0, upTo(items, t)).map((i) => i.char).join(''); if (s !== span.textContent) { span.textContent = s; down(); } }, end() { span.textContent = items.map((i) => i.char).join(''); p.lastElementChild!.remove(); down(); } }; }
  function morse(text: string, veiled: boolean | undefined): Show { // every letter gets its cell while it is being keyed; the marks come one by one
    const { items, seconds } = morseTimes(text), p = row(); p.className = 'keyed'; let word: HTMLElement | null = null; const cells = items.map((i) => { if (i.char === ' ' || !word) p.append(word = h('span', { class: 'word' })); if (i.char === ' ') return null; const c = h('span', { class: 'cell-of' }, h('i', {}, ''), h('b', {}, '')); return c; }), words: Element[] = [];
    let w = p.firstElementChild; items.forEach((i, n) => { if (i.char === ' ') w = w!.nextElementSibling; else words[n] = w!; }); const dit = 0.07, dashes = codes; dashes.push(...items.map((i, n) => [cells[n], i.char] as [HTMLElement, string]).filter(([c]) => c));
    const draw = (t: number) => { items.forEach((i, n) => { const c = cells[n]; if (!c || i.from > t) return; if (!c.parentNode) { words[n].append(c); down(); } let a = i.from, s = ''; for (const m of i.code) { a += (m === '·' ? 1 : 3) * dit; if (a - dit * 0.6 > t) break; s += m; a += dit; } if (c.firstChild!.textContent !== s) c.firstChild!.textContent = s; const letter = i.to <= t ? (veiled && !dashes.open ? '?' : i.char) : ''; if (c.lastChild!.textContent !== letter && !(letter === '?' && c.lastChild!.textContent)) c.lastChild!.textContent = letter; }); };
    return { seconds, draw, end() { draw(seconds + 1); } };
  }
  const unveil = () => { for (const [c, char] of codes) if (c.lastChild!.textContent === '?') c.lastChild!.textContent = char; codes.open = true; };

  // ---- pictures ----
  function paint(name: string): Show {
    const W = 320, H = 256, whole = document.createElement('canvas'); whole.width = W; whole.height = H; const from = whole.getContext('2d', { willReadFrequently: true })!; drawPicture(from, W, H, name, PICTURES[name], CALLS); const px = from.getImageData(0, 0, W, H).data, { lines, dots } = PICTURE;
    const { tones, seconds } = sstv((x, y) => { const i = (Math.floor((x + 0.5) * W / dots) + Math.floor((y + 0.5) * H / lines) * W) * 4; return (px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11) / 255; });
    picture.width = W; picture.height = H; picture.hidden = false; picture.setAttribute('aria-label', [PICTURES[name].title, ...(PICTURES[name].names ?? PICTURES[name].words!)].join(', ')); const to = picture.getContext('2d')!; to.fillStyle = '#071016'; to.fillRect(0, 0, W, H); bus.emit('desk:sound', { signal: 'sstv', tones });
    if (name !== 'out') for (let i = 0; i < px.length; i += 4) { const n = (Math.random() - 0.5) * 34; px[i] += n; px[i + 1] += n; px[i + 2] += n; } // received ones carry the noise of the way
    const got = new ImageData(new Uint8ClampedArray(px), W, H); let done = 0; const upTo = (y: number) => { if (y > done) { to.putImageData(got, 0, 0, 0, done, W, y - done); done = y; } if (y < H) { to.fillStyle = '#ffb44a'; to.fillRect(0, y, W, 2); } };
    return { seconds, draw: (t: number) => upTo(Math.min(H, Math.floor(t / seconds * lines) * (H / lines))), end: () => upTo(H) };
  }

  // ---- the car on the map ----
  function drive(): Show | null {
    road ??= data.supply?.() ?? []; const box = picture.parentElement!.getBoundingClientRect(); picture.hidden = false; if (road.length < 2) return null;
    const legs = road.slice(1).map((p, i) => Math.hypot(p.x - road![i].x, p.z - road![i].z)), whole = legs.reduce((a, b) => a + b, 0), where = (d: number) => { let i = 0; while (i < legs.length - 1 && d > legs[i]) d -= legs[i++]; const k = Math.min(1, d / (legs[i] || 1)); return { x: road![i].x + (road![i + 1].x - road![i].x) * k, z: road![i].z + (road![i + 1].z - road![i].z) * k }; };
    const EVERY = 2.6, HOPS = 11, goal = road.at(-1)!, points = Array.from({ length: HOPS }, (_, i) => where(whole * 0.93 * i / (HOPS - 1))); let sheet: HTMLCanvasElement | null = null, printing: ReturnType<typeof print> | null = null, size = '', sounded = -1, seen = 0;
    const draw = (t: number) => {
      const r = picture.getBoundingClientRect(), W = r.width || box.width, H = r.height; if (W < 40 || H < 30) return; const ratio = Math.min(2, devicePixelRatio || 1), key = `${Math.round(W)}x${Math.round(H)}`; seen = t;
      const xs = road!.map((p) => p.x), zs = road!.map((p) => p.z), k = Math.min((W - 90) / Math.max(60, Math.max(...xs) - Math.min(...xs)), (H - 50) / Math.max(60, Math.max(...zs) - Math.min(...zs)), 1.6), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cz = (Math.max(...zs) + Math.min(...zs)) / 2;
      if (key !== size) { size = key; picture.width = Math.round(W * ratio); picture.height = Math.round(H * ratio); sheet = document.createElement('canvas'); printing = print(sheet, data, [cx - W / 2 / k, cz - H / 2 / k, cx + W / 2 / k, cz + H / 2 / k], k * ratio); }
      if (printing) { const until = performance.now() + 5; while (performance.now() < until) if (printing.next().done) { printing = null; break; } } // the paper is printed a little per picture, so nothing stutters
      const g = picture.getContext('2d')!, at = (p: Point): Pt => [W / 2 + (p.x - cx) * k, H / 2 + (p.z - cz) * k]; g.setTransform(1, 0, 0, 1, 0, 0); if (sheet!.width) g.drawImage(sheet!, 0, 0); g.setTransform(ratio, 0, 0, ratio, 0, 0); drawPlace(g, 'leuchtturm', ...at(goal), 1.1);
      const n = Math.min(HOPS - 1, Math.floor(t / EVERY)), since = t - n * EVERY; if (n > sounded) { sounded = n; if (n) bus.emit('desk:sound', { signal: 'aprs' }); }
      for (let i = 0; i < n; i++) { const [x, y] = at(points[i]); g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fillStyle = '#c23c12'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.stroke(); }
      const p = points[n], q = points[Math.min(HOPS - 1, n + 1)], [x, y] = at(p); if (since < 1.1) { g.beginPath(); g.arc(x, y, 10 + since * 34, 0, 7); g.strokeStyle = `rgba(18, 49, 63, ${1 - since / 1.1})`; g.lineWidth = 3; g.stroke(); }
      drawMe(g, x, y, n < HOPS - 1 ? Math.atan2(q.x - p.x, -(q.z - p.z)) : 0, 9); g.font = '700 13px system-ui, sans-serif'; g.textBaseline = 'middle'; const name = CALLS.wagen, w = g.measureText(name).width + 12, tx = Math.max(3, Math.min(W - w - 3, x + 15)), ty = Math.max(14, y - 18); g.fillStyle = '#12313f'; g.beginPath(); g.roundRect(tx, ty - 11, w, 22, 4); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(name, tx + 6, ty + 0.5);
    };
    return { seconds: 1e9, stays: true, draw, end: () => draw(Math.max(seen, 1)) };
  }

  let map: Show & { t: number } | null = null;
  function frame(t: number) { raf = requestAnimationFrame(frame); const dt = Math.min(0.25, (t - last) / 1000); last = t; if (map) map.draw(map.t += dt); if (!now) return; now.t += dt; if (now.t >= now.seconds) finish(); else now.draw(now.t); }
  function finish() { const n = now; now = null; n?.end(); }
  const begin = (what: Show | null) => { finish(); if (what) now = Object.assign(what, { t: -0.15 }); };
  bus.on('station:signal', (s) => {
    if (open !== 'screen') return;
    if (mode === 'cw' && s.morse) begin(morse(s.morse, s.veiled)); else if (mode === 'sstv' && s.image) begin(paint(s.image));
    else if (mode === 'aprs' && !map) { const way = drive(); map = way && Object.assign(way, { t: 0 }); } if (s.screen) begin(type(s.signal === 'rtty' ? rtty(s.screen) : js8(s.screen)));
  });
  bus.on('desk:sent', ({ text }) => { if (open !== 'screen') return; if (mode === 'cw' && !codes.open) unveil(); if (mode === 'sstv') return; finish(); row(true).append(h('span', {}, text)); down(); });
  bus.on('ui:pause', ({ on }) => { if (open !== 'screen') return; cancelAnimationFrame(raf); if (on) finish(); else { last = performance.now(); raf = requestAnimationFrame(frame); } });
  bus.on('desk', (d) => {
    receiver.close(); cancelAnimationFrame(raf); now = map = null; mode = ('mode' in d && d.mode) || null; open = d.kind; place(open); screen.hidden = open !== 'screen'; tape.replaceChildren(); codes = []; picture.hidden = true;
    if (d.kind === 'receiver') receiver.open(d.band); if (open === 'screen') { screen.dataset.mode = mode!; title.textContent = SCREENS[mode!]; last = performance.now(); raf = requestAnimationFrame(frame); }
  });
  return { el, get handle() { return receiver.handle; }, wheel: (e: WheelEvent) => receiver.wheel(e), key: (e: KeyboardEvent) => receiver.key(e), setData(d: DeskData) { data = { ...data, ...d }; road = null; }, get tuning() { return receiver.tuning; }, get mode() { return open && (mode ?? open); }, dispose() { cancelAnimationFrame(raf); receiver.dispose(); } };
}
