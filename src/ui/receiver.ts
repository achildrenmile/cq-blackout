// The receiver panel: waterfall, frequency, signal bars and the big knob. What it shows comes from src/radio/band.ts; the sound listens to `receiver:dial`.
import { LANG } from '../core/lang.ts';
import type { Bus } from '../core/bus.ts';
import type { Trace } from '../core/events.ts';
import { h } from './dom.ts';
import { DESK } from '../story/desk-text.ts';
import { BANDS, CELL, CELLS, HOP, PASS, createTuning, describe, digits, garble, heardAt, holdHz, knobHz, madeUp, playing, station, wheelHz, type Band, type BandId, type Station, type Tuning } from '../radio/band.ts';
import { morseTimes } from '../radio/modes.ts';
const TARGET: Record<string, string> = DESK.target;
/** A hint, or one for each direction. */
type Hints = { [name: string]: string | Hints };
const WIDE = 4000, ROWS = 96, LINE = 70; // columns for the whole band, lines kept, ms per line
// Brightness alone carries the picture, the hue only goes along with it.
const SHADES = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 1; const g = c.getContext('2d')!, f = g.createLinearGradient(0, 0, 256, 0); ([[0, '#071016'], [0.22, '#0c2733'], [0.5, '#1f6a7a'], [0.76, '#8fd0c8'], [1, '#fffbe6']] as [number, string][]).forEach((s) => f.addColorStop(...s)); g.fillStyle = f; g.fillRect(0, 0, 256, 1); return new Uint32Array(g.getImageData(0, 0, 256, 1).data.buffer); })();

/** The marks of a Morse station: from, to in seconds. */
type Marks = { on: [number, number][]; seconds: number };
type Cw = Station & { kind: 'cw' };
export function createReceiver(bus: Bus) {
  const canvas = h('canvas', { class: 'waterfall', role: 'img', 'aria-label': DESK.waterfall });
  const freq = h('b', { class: 'freq' }), mode = h('span', { class: 'mode' }), bars = Array.from({ length: 12 }, () => h('i')), air = h('em', { class: 'on-air' }, DESK.onAir);
  const heard = h('p', { class: 'heard-now', role: 'status' }), quote = h('p', { class: 'quote', 'aria-hidden': 'true' }), hint = h('p', { class: 'set-hint', role: 'status' });
  const cap = h('i', { class: 'cap' }, h('i', { class: 'dimple' })), knob = h('div', { class: 'vfo', role: 'slider', tabindex: '0', 'aria-label': DESK.knob }, cap);
  const nudge = (label: string, text: string, dir: number) => { const b = h('button', { type: 'button', class: 'nudge', 'aria-label': label }, text); const off = () => { if (held?.by === b) held = null; }; b.addEventListener('pointerdown', (e) => { e.preventDefault(); hold(dir, b); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave'] as const) b.addEventListener(t, off); b.addEventListener('click', (e) => { if (!e.detail) step(dir * 20); }); return b; };
  const help = h('button', { type: 'button', class: 'assist', hidden: true, onclick: () => { tuning?.assist(); knob.focus({ preventScroll: true }); } }, DESK.assist);
  const el = h('div', { class: 'set', hidden: true }, canvas, h('div', { class: 'face' }, h('div', { class: 'readout' }, mode, freq, h('span', { class: 'level', 'aria-hidden': 'true' }, bars), air), h('div', { class: 'ear' }, heard, quote), hint, help), h('div', { class: 'dial' }, nudge(DESK.down, '−', -1), knob, nudge(DESK.up, '+', 1)));
  const pen = canvas.getContext('2d')!, sheet = document.createElement('canvas'); sheet.width = WIDE; sheet.height = ROWS; const paper = sheet.getContext('2d')!, row = paper.createImageData(WIDE, 1), ink = new Uint32Array(row.data.buffer), value = new Float32Array(WIDE);
  let tuning: Tuning | null = null, band: Band = null! /* from open() on */, traces: Record<string, Trace> = {}, head = 0, raf = 0, last = 0, due = 0, held: { dir: number; by: HTMLElement | string; t: number } | null = null, coast = 0, turned = 0, paused = false, sending = false, shown = 0, level = 0, since = 0, begun = 0, keys: Record<string, { marks: Marks | null }> = {}, words = { heard: '', at: 0 }, touch = matchMedia('(pointer: coarse)').matches;
  const cell = () => (band.to - band.from) / WIDE;

  const step = (hz: number) => { if (sending || paused) return; tuning?.turn(hz); };
  const hold = (dir: number, by: HTMLElement | string) => { if (held?.by === by) return; held = { dir, by, t: 0 }; coast = 0; step(dir * 20); };

  // ---- one line of the waterfall ----
  const at = (hz: number) => (hz - band.from) / cell();
  const dab = (hz: number, v: number, w = 0.8) => { const x = at(hz); for (let i = Math.max(0, Math.floor(x - w * 2)); i <= Math.min(WIDE - 1, x + w * 2); i++) value[i] = Math.max(value[i], v * Math.exp(-(((i - x) / w) ** 2))); };
  function line(now: number) {
    const t = (now - begun) / 1000, crash = band.statics && Math.random() < 0.03 ? 0.22 : 0; for (let i = 0; i < WIDE; i++) value[i] = 0.05 + 0.15 * Math.random() * Math.random() * (0.6 + band.noise) + crash * Math.random();
    for (const s of band.stations) {
      const fade = 1 - band.fading * (0.5 + 0.5 * Math.sin(t * 0.5 + s.hz)), k = (0.35 + 0.65 * s.level) * fade;
      if (s.kind === 'voice') {
        const on = playing(traces[s.id], now); if (!on) continue; const { part } = on, inside = on.t - part.at, rows = part.rows, n = rows ? rows.length / CELLS : 0, r = rows && Math.min(n - 1, Math.floor((part.foreign ? part.seconds - inside : inside) / HOP));
        for (let x = Math.ceil(PASS[0] / cell()); x * cell() < 2900; x++) { const f = x * cell(), c = Math.min(CELLS - 1, Math.floor(f / CELL)), v = rows ? rows[r! * CELLS + c] / 255 : madeUp(inside, f), i = Math.round(at(s.hz + band.side * f)); if (v > 0.12 && i >= 0 && i < WIDE) value[i] = Math.max(value[i], k * v); }
      } else if (s.kind === 'cw') { const c: { marks: Marks | null } = keys[s.id] ??= { ...morseTimes(s.text, s.dit), marks: null }; c.marks ??= marksOf(s); const u = ((t % c.marks.seconds) + c.marks.seconds) % c.marks.seconds; if (c.marks.on.some(([a, b]) => u >= a && u < b)) dab(s.hz, k); }
      else if (s.kind === 'carrier') dab(s.hz, k); else if (s.kind === 'psk') for (let f = -s.wide; f <= s.wide; f += cell()) dab(s.hz + f, k * (0.55 + 0.4 * Math.random()) * (1 - 0.55 * Math.abs(f) / s.wide)); else dab(s.hz + (Math.floor(Math.random() * s.tones) / (s.tones - 1) - 0.5) * s.wide, k);
    }
    for (let i = 0; i < WIDE; i++) ink[i] = SHADES[Math.min(255, value[i] * 255 | 0)]; head = (head + ROWS - 1) % ROWS; paper.putImageData(row, 0, head);
  }
  function marksOf(s: Cw): Marks { const on: [number, number][] = []; let t = 0; for (const i of morseTimes(s.text, s.dit).items) { let a = i.from; for (const c of i.code.trim()) { const d = (c === '·' ? 1 : 3) * s.dit; on.push([a, a + d]); a += d + s.dit; } t = Math.max(t, i.to); } return { on, seconds: t + 47 * s.dit }; }

  // ---- the picture: the dial stands in the middle, the band moves ----
  function paint() {
    const box = canvas.getBoundingClientRect(), W = box.width, H = box.height; if (W < 20 || H < 20) return; const ratio = Math.min(2, devicePixelRatio || 1), w = Math.round(W * ratio), hh = Math.round(H * ratio); if (canvas.width !== w || canvas.height !== hh) { canvas.width = w; canvas.height = hh; }
    const px = Math.max(26, Math.min(40, W / 20)) / 1000, x = (hz: number) => W / 2 + (hz - tuning!.dial) * px, top = 20, g = pen; g.setTransform(ratio, 0, 0, ratio, 0, 0); g.imageSmoothingEnabled = true; g.fillStyle = '#071016'; g.fillRect(0, 0, W, H);
    const scale = cell() * px, left = x(band.from), tall = H - top, one = Math.max(1.5, tall / ROWS), a = Math.max(0, Math.floor(-left / scale) - 1), n = Math.min(WIDE - a, Math.ceil(W / scale) + 3);
    if (n > 0) for (const [from, count, y] of [[head, ROWS - head, 0], [0, head, ROWS - head]]) if (count) g.drawImage(sheet, a, from, n, count, left + a * scale, top + y * one, n * scale, count * one);
    // frequency scale
    g.fillStyle = '#0c0f10'; g.fillRect(0, 0, W, top); g.font = '600 12px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const every = px * 1000 * 5 < 150 ? 5000 : 2000;
    for (let f = Math.ceil((tuning!.dial - W / 2 / px) / 1000) * 1000; f < tuning!.dial + W / 2 / px; f += 1000) { if (f < band.from || f > band.to) continue; const big = f % every === 0; g.fillStyle = big ? '#ece9e1' : '#7d888b'; g.fillRect(x(f) - 0.5, big ? top - 5 : top - 3, 1, big ? 5 : 3); if (big) g.fillText(f > 1e9 ? ((f - 10489e6) / 1e3).toFixed(0) : (f / 1e6).toFixed(3).replace('.', LANG === 'de' ? ',' : '.'), x(f), 8); }
    // the bracket: what is inside it is heard
    const b0 = x(tuning!.dial + band.side * PASS[0]), b1 = x(tuning!.dial + band.side * PASS[1]), l = Math.min(b0, b1), r = Math.max(b0, b1), done = tuning!.clear; g.fillStyle = done ? '#ffffff14' : '#e9a23b1c'; g.fillRect(l, top, r - l, tall);
    for (const [color, wide] of [['#071016', 6], [done ? '#fff' : '#ffb44a', 2.5]] as [string, number][]) { g.strokeStyle = color; g.lineWidth = wide; g.beginPath(); for (const [q, d] of [[l, 8], [r, -8]]) { g.moveTo(q + d, top + 2); g.lineTo(q, top + 2); g.lineTo(q, H - 2); g.lineTo(q + d, H - 2); } g.stroke(); }
    g.setLineDash([3, 4]); g.strokeStyle = '#ece9e1a0'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(W / 2, top); g.lineTo(W / 2, H); g.stroke(); g.setLineDash([]);
    if (tuning!.marked && !done) { // the last help: an arrow on the trace, or at the rim if it lies outside
      const name = TARGET[band.target], m = x(station(band, band.target)!.hz + band.side * 1500), q = Math.max(16, Math.min(W - 16, m)), out = q !== m, y = top + 24; g.font = '650 14px system-ui, sans-serif'; const tw = g.measureText(name).width + 14, bx = Math.max(4, Math.min(W - tw - 4, q - tw / 2)); g.fillStyle = '#ffb44a'; g.beginPath();
      if (out) { const d = Math.sign(m - q); g.moveTo(q + d * 13, y + 20); g.lineTo(q - d * 5, y + 11); g.lineTo(q - d * 5, y + 29); } else { g.moveTo(q, y + 24); g.lineTo(q - 9, y + 11); g.lineTo(q + 9, y + 11); } g.fill(); g.beginPath(); g.roundRect(bx, y - 12, tw, 22, 4); g.fill(); g.fillStyle = '#1b1405'; g.fillText(name, bx + tw / 2, y);
    }
  }

  // ---- words ----
  function speakUp(now: number, dt: number) {
    const target = playing(traces[band.target], now), gap = describe(band, tuning!.dial, !!target), what = sending ? null : gap === 'gap' && tuning!.clear ? 'none' : gap, h0 = heardAt(band, tuning!.dial), near = h0?.id === band.target && target;
    const text = sending ? '' : DESK.heard[what!]; if (text !== words.heard && now - words.at > 260) { words = { heard: text, at: now }; heard.textContent = text; heard.dataset.what = what ?? ''; knob.setAttribute('aria-valuetext', DESK.value(tuning!.dial, text)); }
    let line = ''; if (near && !sending && traces[band.target].loop && target.part.text) { const k = Math.min(1, (target.t - target.part.at) / target.part.seconds / 0.92), all = target.part.text, cut = all.slice(0, Math.ceil(all.length * k)); line = `„${garble(cut, h0.off)}`; if (k === 1) line += '“'; } if (quote.textContent !== line) quote.textContent = line;
    const h1 = tuning!.clear || !tuning ? null : tuning.hint, H = DESK.hints as Hints, own = H[band === BANDS.satellite ? 'satellite' : 'shortwave'] as Hints; let tip = tuning!.clear ? '' : tuning!.helping ? DESK.assisting : ''; if (h1) { const v = own[h1[0]] ?? H[h1[0]]; tip = typeof v === 'string' ? v : v[h1[1]!] as string; if (h1[0] === 'begin' && tuning!.seconds < 5) tip = touch ? DESK.touch : DESK.keys; }
    if (hint.textContent !== tip) hint.textContent = tip; help.hidden = !tuning!.offer;
    const strong = sending ? 1 : h0 && (h0.kind !== 'voice' || playing(traces[h0.id], now)) ? station(band, h0.id)!.level * (0.8 + 0.25 * Math.random()) : 0.12 + 0.08 * Math.random(); level += (strong - level) * Math.min(1, dt * (strong > level ? 14 : 4)); const lit = Math.round(level * bars.length); bars.forEach((b, i) => b.classList.toggle('on', i < lit));
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame); const dt = Math.min(0.1, (now - last) / 1000 || 0.016); last = now; if (paused || !tuning) return;
    if (held) { held.t += dt; step(held.dir * holdHz(held.t) * dt); }
    if (coast) { step(knobHz(coast * dt, coast)); coast *= Math.exp(-dt * 4.5); if (Math.abs(coast) < 0.5) coast = 0; }
    const found = tuning.update(dt, !!playing(traces[band.target], now)); let fresh = tuning.dial !== shown; if (tuning.dial !== shown) { turned += (tuning.dial - shown) / 2400 / (1 + Math.abs(tuning.dial - shown) / 400); shown = tuning.dial; cap.style.transform = `rotate(${(turned * 360).toFixed(1)}deg)`; freq.textContent = digits(shown); knob.setAttribute('aria-valuenow', String(Math.round(shown))); bus.emit('receiver:dial', { hz: shown }); }
    if ((due -= dt * 1000) <= 0) { due = Math.max(due + LINE, 0); line(now); fresh = true; } since += dt; if (fresh) { speakUp(now, since); paint(); since = 0; } // nothing new, nothing to draw
    if (found) { el.classList.add('clear'); coast = 0; held = null; bus.emit('receiver:clear', {}); }
  }

  // ---- hands on ----
  let grip: { id: number; x: number; y: number; r: number; px: number; py: number; t: number; speed: number } | null = null;
  knob.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); knob.focus({ preventScroll: true }); touch = e.pointerType !== 'mouse'; coast = 0; const r = knob.getBoundingClientRect(); grip = { id: e.pointerId, x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2, px: e.clientX, py: e.clientY, t: e.timeStamp, speed: 0 }; try { knob.setPointerCapture(e.pointerId); } catch { /* gone */ } knob.classList.add('gripped'); });
  knob.addEventListener('pointermove', (e) => {
    if (grip?.id !== e.pointerId) return; const q = grip, a = Math.atan2(q.py - q.y, q.px - q.x), b = Math.atan2(e.clientY - q.y, e.clientX - q.x); let d = b - a; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
    const far = Math.min(Math.hypot(q.px - q.x, q.py - q.y), Math.hypot(e.clientX - q.x, e.clientY - q.y)); d *= Math.min(1, far / (q.r * 0.45)); // across the middle the angle jumps, the dial must not
    const turns = d / (2 * Math.PI), dt = Math.max(4, e.timeStamp - q.t) / 1000; q.speed += (turns / dt - q.speed) * Math.min(1, dt * 18); q.px = e.clientX; q.py = e.clientY; q.t = e.timeStamp; step(knobHz(turns, q.speed));
  });
  const letGo = (e: PointerEvent) => { if (grip?.id !== e.pointerId) return; if (Math.abs(grip.speed) > 1.3 && e.timeStamp - grip.t < 60) coast = Math.max(-4, Math.min(4, grip.speed)); grip = null; knob.classList.remove('gripped'); };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) knob.addEventListener(t, letGo);
  // Waterfall: a pull moves the band, a tap brings the place under the finger into the bracket.
  let pull: { id: number; x: number; from: number; far: boolean } | null = null;
  canvas.addEventListener('pointerdown', (e) => { if (e.button) return; touch = e.pointerType !== 'mouse'; coast = 0; pull = { id: e.pointerId, x: e.clientX, from: e.clientX, far: false }; try { canvas.setPointerCapture(e.pointerId); } catch { /* gone */ } });
  const perPixel = () => 1000 / Math.max(26, Math.min(40, canvas.getBoundingClientRect().width / 20));
  canvas.addEventListener('pointermove', (e) => { if (pull?.id !== e.pointerId) return; if (Math.abs(e.clientX - pull.from) > 6) pull.far = true; if (pull.far) { step((pull.x - e.clientX) * perPixel()); pull.x = e.clientX; } });
  canvas.addEventListener('pointerup', (e) => { if (pull?.id !== e.pointerId) return; if (!pull.far && !sending && !paused) { const r = canvas.getBoundingClientRect(); tuning?.jump(tuning.dial + (e.clientX - r.left - r.width / 2) * perPixel()); } pull = null; });
  canvas.addEventListener('pointercancel', () => { pull = null; });
  let notch = { t: 0, rate: 0 };
  function wheel(e: WheelEvent) { if (el.hidden) return; e.preventDefault(); const n = -(e.deltaY || e.deltaX) / (e.deltaMode === 1 ? 3 : e.deltaMode === 2 ? 1 : 100), gap = Math.max(8, e.timeStamp - notch.t) / 1000; notch.rate = gap > 0.35 ? 0 : notch.rate + (Math.abs(n) / gap - notch.rate) * 0.35; notch.t = e.timeStamp; coast = 0; step(wheelHz(n, notch.rate)); }
  const keyup = (e: KeyboardEvent) => { if (held?.by === e.code) held = null; }, drop = () => { held = null; };
  window.addEventListener('keyup', keyup); window.addEventListener('blur', drop);

  bus.on('receiver:trace', (t) => { traces[t.id] = t; });
  bus.on('receiver:tx', ({ on }) => { sending = on; el.classList.toggle('tx', on); el.closest('.dialog')?.classList.toggle('tx', on); });
  bus.on('ui:pause', ({ on }) => { paused = on; held = null; coast = 0; if (on) traces = {}; else begun = performance.now(); }); // the sound begins anew as well
  return {
    el, wheel,
    open(name: BandId) { band = BANDS[name]; tuning = createTuning(band); traces = {}; sending = false; el.classList.remove('clear', 'tx'); shown = 0; turned = 0; begun = performance.now(); level = 0; keys = {}; words = { heard: '', at: 0 }; const [a, b] = DESK.receiver[name]; mode.replaceChildren(h('b', {}, b), ` ${a}`); knob.setAttribute('aria-valuemin', String(band.from)); knob.setAttribute('aria-valuemax', String(band.to)); for (let i = 0; i < ROWS; i++) line(begun - i * LINE); shown = tuning.dial; freq.textContent = digits(shown); el.hidden = false; last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); },
    close() { el.hidden = true; cancelAnimationFrame(raf); tuning = null; held = grip = pull = null; coast = 0; el.closest('.dialog')?.classList.remove('tx'); },
    /** What gets the focus while the station is still to be found: never the button that gives up. */
    get handle() { return !el.hidden && !tuning?.clear ? knob : null; },
    /** Arrow keys turn the dial, wherever the focus is. -> true if the key was used */
    key(e: KeyboardEvent) { if (!el.hidden && !tuning!.clear && ['KeyE', 'Space', 'Enter'].includes(e.code) && document.activeElement?.tagName !== 'BUTTON') return true; if (el.hidden || !['ArrowLeft', 'ArrowRight'].includes(e.code)) return false; touch = false; if (!e.repeat) hold(e.code === 'ArrowLeft' ? -1 : 1, e.code); return true; },
    get tuning() { return tuning; },
    dispose() { cancelAnimationFrame(raf); window.removeEventListener('keyup', keyup); window.removeEventListener('blur', drop); },
  };
}
