// What the devices show: a channel number, a channel with S-meter, a frequency, or a chat. All on one square sheet: the screen on top, the lettering of the keys from 256 down.
import type { RadioState } from '../core/events.ts';
import type { DeviceId } from '../radio/operators.ts';
import type { Print } from './devices.ts';
type Ink = CanvasRenderingContext2D;
/** A message on the text device. */
export type Note = { text: string; mine: boolean };
/** bars 0 to 5, battery 0 to 1; typed: how much of the newest message is written, in steps of three letters, -1 nothing. */
export type Shown = { id: DeviceId; mode?: string; bars: number; tx: boolean; busy?: boolean; battery: number; chat: Note[]; typed: number };
export const SHEET = 512;
const FONT = 'system-ui,sans-serif';
/** Points on the sheet per metre for the lettering: it fits into the lower half. */
export const printScale = (p: Pick<Print, 'w' | 'h'>) => Math.min(SHEET / p.w, SHEET / 2 / p.h);
/** Lettering of the keys; stays until another device is taken out. */
export function drawPrint(g: Ink, { print: p }: { print: Print }) {
  const k = printScale(p); g.clearRect(0, 0, SHEET, SHEET); g.fillStyle = p.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [t, x, y, size] of p.text) { g.font = `700 ${(size * k).toFixed(1)}px ${FONT}`; g.fillText(t, (x - p.x + p.w / 2) * k, 256 + (p.y + p.h / 2 - y) * k + size * k * .06); } g.textAlign = 'left';
}
const plain = (g: Ink, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(0, 0, w, h); const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, '#0000'); v.addColorStop(1, '#0003'); g.fillStyle = v; g.fillRect(0, 0, w, h); };
const cell = (g: Ink, x: number, y: number, b: number, w = 34, h = 17) => { g.lineWidth = 2.5; g.strokeRect(x, y, w, h); g.fillRect(x + 3.5, y + 3.5, (w - 7) * Math.max(.1, b), h - 7); g.fillRect(x + w + 1, y + h * .3, 4, h * .4); };
const text = (g: Ink, t: string, x: number, y: number, size: number, max?: number, weight = 700) => { g.font = `${weight} ${size}px ${FONT}`; g.fillText(t, x, y, max); };
const steps = (g: Ink, bars: number, x: number, y: number, w = 7, gap = 11) => { g.lineWidth = 1.5; for (let i = 0; i < 5; i++) g[i < bars ? 'fillRect' : 'strokeRect'](x + i * gap, y - i * 3.6, w, 6 + i * 3.6); };
const scale = (g: Ink, bars: number, x: number, y: number, w: number, h: number) => { const n = 14, on = Math.round(bars / 5 * n); for (let i = 0; i < n; i++) { g.globalAlpha = i < on ? 1 : .18; g.fillRect(x + i * w / n, y, w / n - 3, h); } g.globalAlpha = 1; };
const DRAW: Record<DeviceId, (g: Ink, o: Shown) => void> = {
  pmr(g, { bars, tx, battery }) { // 270 x 190
    plain(g, 270, 190, tx ? '#dcec9a' : '#b4c878'); g.fillStyle = g.strokeStyle = '#1a2210'; steps(g, tx ? 5 : bars, 14, 34, 8, 13); cell(g, 212, 14, battery, 38, 20);
    g.textAlign = 'center'; text(g, '8', 135, 112, 138, 200, 800); g.textAlign = 'left'; g.textAlign = 'right'; text(g, tx ? 'TX' : 'PMR', 258, 164, 36); g.textAlign = 'left';
  },
  cb(g, { bars, tx, battery }) { // 320 x 171
    plain(g, 320, 171, tx ? '#ffb65a' : '#ee9233'); g.fillStyle = g.strokeStyle = '#2b1204'; text(g, 'CH', 14, 66, 52, 90, 800); text(g, '9', 100, 66, 122, 90, 800); g.textAlign = 'right'; text(g, 'FM', 306, 82, 48, 90, 800); g.textAlign = 'left'; if (tx) { g.fillRect(180, 14, 56, 34); g.fillStyle = '#ffb65a'; text(g, 'TX', 189, 32, 30); g.fillStyle = '#2b1204'; }
    cell(g, 262, 16, battery, 38, 20); text(g, 'S', 14, 146, 28); scale(g, tx ? 5 : bars, 42, 134, 264, 24);
  },
  ham(g, { mode, bars, tx, battery }) { // 320 x 169
    plain(g, 320, 169, tx ? '#eef7ff' : '#c3dcec'); g.fillStyle = g.strokeStyle = '#0d1a28'; text(g, mode === 'uhf' ? '70 cm' : '2 m', 14, 26, 32); text(g, 'FM', 128, 26, 26); if (tx) { g.fillRect(180, 10, 52, 32); g.fillStyle = '#eef7ff'; text(g, 'TX', 188, 27, 28); g.fillStyle = '#0d1a28'; } cell(g, 262, 16, battery, 38, 20);
    text(g, mode === 'uhf' ? '433.500' : '145.500', 12, 88, 82, 296, 800); scale(g, tx ? 5 : bars, 14, 134, 292, 22);
  },
  mesh(g, { bars, battery, chat, typed }) { // 320 x 240
    g.fillStyle = '#0c1719'; g.fillRect(0, 0, 320, 240); g.fillStyle = '#17605c'; g.fillRect(0, 0, 320, 38); g.fillStyle = g.strokeStyle = '#eafffb'; text(g, 'Leitstelle', 10, 20, 24, 180); steps(g, bars, 212, 24, 6, 9); cell(g, 270, 11, battery, 34, 17);
    const say = typed >= 0 ? chat.findLast((c) => c.mine) : null, list = say ? chat.filter((c) => c !== say) : chat; let y = 194; // newest message at the bottom, above the line for typing
    for (let i = list.length - 1; i >= 0 && y > 60; i--) { const c = list[i]; g.font = `600 21px ${FONT}`; const rows = wrap(g, c.text, 250).slice(0, 3), w = Math.min(286, Math.max(...rows.map((r) => g.measureText(r).width)) + 22 + (c.mine ? 18 : 0)), h = rows.length * 24 + 12, x = c.mine ? 312 - w : 8; y -= h; if (y < 42) break; g.fillStyle = c.mine ? '#1f7a70' : '#2b383c'; g.beginPath(); g.roundRect(x, y, w, h, 9); g.fill(); g.fillStyle = '#f2fbf8'; rows.forEach((r, k) => text(g, r, x + 11, y + 19 + k * 24, 21, 270, 600)); if (c.mine) { g.strokeStyle = '#a9f5e4'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x + w - 17, y + h - 12); g.lineTo(x + w - 13, y + h - 8); g.lineTo(x + w - 6, y + h - 17); g.stroke(); } y -= 6; }
    if (!list.length && !say) { g.fillStyle = '#7f9a99'; g.textAlign = 'center'; text(g, 'Noch keine Nachricht', 160, 118, 21, 300, 500); g.textAlign = 'left'; }
    g.fillStyle = '#1b282b'; g.beginPath(); g.roundRect(6, 202, 308, 33, 8); g.fill(); g.fillStyle = say ? '#f2fbf8' : '#7f9a99'; const line = say ? say.text.slice(0, typed * 3) : 'Nachricht …'; g.font = `500 20px ${FONT}`; let cut = line; while (g.measureText(cut).width > 282) cut = cut.slice(1); text(g, cut, 16, 219, 20, 290, 500); if (say) g.fillRect(18 + g.measureText(cut).width, 209, 2.5, 20);
  },
};
function wrap(g: Ink, t: string, max: number) { const out = ['']; for (const w of t.split(' ')) { const next = out.at(-1) ? `${out.at(-1)} ${w}` : w; if (g.measureText(next).width > max && out.at(-1)) out.push(w); else out[out.length - 1] = next; } return out; }
/** The chat on the text device, from what the story shows: quoted text is a message, by the player if it does not come from the dispatch centre. */
export function noteChat(chat: Note[], { text: t, phase, readback, messages, current }: Partial<RadioState>) {
  if (!t) return; const quote = /[„“](.+)[“”]/.exec(t)?.[1], theirs = t.startsWith('Leitstelle:') || t.startsWith('Gerti gibt weiter:') || t.includes('schreibt: „');
  const add = (text: string, mine: boolean) => { if (chat.at(-1)?.text !== text) chat.push({ text, mine }); if (chat.length > 6) chat.shift(); };
  if (quote) add(quote, !theirs); else if (t.startsWith('Du gibst')) add(messages?.find((m) => m.id === current)?.title ?? 'Meldung', true); else if (phase === 'readback' && readback) add(`Gelesen: ${readback.map((r) => r.heard).join(', ')}. Stimmt das?`, false);
}
export function drawScreen(g: Ink, o: Shown) { const [w, h] = { pmr: [270, 190], cb: [320, 171], ham: [320, 169], mesh: [320, 240] }[o.id]; g.clearRect(0, 0, w, 254); g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.textBaseline = 'middle'; DRAW[o.id](g, o); g.restore(); }
