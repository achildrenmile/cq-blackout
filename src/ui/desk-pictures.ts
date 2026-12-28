// The three pictures of the SSTV contact, drawn by hand: no photo, no real place. words come from src/story/desk-text.ts.
import type { CALLS as Calls } from '../radio/callsigns.ts';
import type { Pt } from '../world/city-data.ts';
import type { Ink } from './sheet.ts';
const line = (g: Ink, pts: Pt[], color: string, w: number) => { g.strokeStyle = color; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); };
/** What is written on one, see DESK.pictures. */
export type Picture = { title: string; words?: string[]; names?: string[]; note?: string };
export function drawPicture(g: Ink, W: number, H: number, name: string, { title, words, names, note }: Picture, CALLS: Pick<typeof Calls, 'seewalden' | 'mitte'>) {
  const text = (t: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'left') => { g.font = `700 ${size}px "CQ Schild", system-ui, sans-serif`; g.textAlign = align; g.fillStyle = color; g.fillText(t, x, y); };
  const head = (t: string, back: string) => { g.fillStyle = back; g.fillRect(0, 0, W, 34); text(t, W / 2, 26, 24, '#fff', 'center'); };
  if (name === 'hello') { // a lighthouse by a lake, in the evening
    const sky = g.createLinearGradient(0, 0, 0, 170); sky.addColorStop(0, '#13264a'); sky.addColorStop(1, '#d98a55'); g.fillStyle = sky; g.fillRect(0, 0, W, H); g.fillStyle = '#26324a'; g.beginPath(); g.moveTo(0, 165); g.lineTo(60, 112); g.lineTo(110, 146); g.lineTo(170, 98); g.lineTo(235, 150); g.lineTo(W, 118); g.lineTo(W, 175); g.lineTo(0, 175); g.fill(); g.fillStyle = '#2d5573'; g.fillRect(0, 170, W, 90);
    for (let i = 0; i < 9; i++) line(g, [[20 + i * 34, 186 + (i % 3) * 16], [40 + i * 34, 186 + (i % 3) * 16]], '#7fa7bd', 2); g.fillStyle = '#ffe9a8'; g.beginPath(); g.moveTo(232, 76); g.lineTo(0, 48); g.lineTo(0, 92); g.fill();
    g.fillStyle = '#f4efe4'; g.beginPath(); g.moveTo(218, 206); g.lineTo(224, 90); g.lineTo(252, 90); g.lineTo(258, 206); g.fill(); g.fillStyle = '#b8352a'; for (const y of [104, 142, 180]) g.fillRect(219, y, 38, 17); g.fillStyle = '#222'; g.fillRect(222, 84, 32, 6); g.fillStyle = '#ffd55e'; g.fillRect(228, 66, 20, 18); g.fillStyle = '#b8352a'; g.beginPath(); g.moveTo(223, 66); g.lineTo(238, 52); g.lineTo(253, 66); g.fill();
    head(`${title}  DE ${CALLS.seewalden}`, '#0b1530'); text(words!.join(' '), 10, H - 12, 25, '#fff'); return;
  }
  const back = name === 'back'; g.fillStyle = back ? '#dfe9dc' : '#f3eedf'; g.fillRect(0, 0, W, H); head(back ? `${CALLS.mitte} DE ${CALLS.seewalden}` : `${CALLS.seewalden} DE ${CALLS.mitte}`, back ? '#1f5a3a' : '#1f3f6a'); text(title, W / 2, 68, 28, '#1b1f21', 'center');
  names!.forEach((n, i) => { const y = 112 + i * 40; text(n, back ? 84 : W / 2, y, 38, '#16305c', back ? 'left' : 'center'); if (back) line(g, [[34, y - 14], [45, y - 2], [66, y - 28]], '#1d8a45', 8); }); if (note) text(note, W / 2, H - 14, 28, '#a3301f', 'center'); else line(g, [[40, H - 24], [W - 40, H - 27]], '#b8352a', 4);
}
