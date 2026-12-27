// Text and picture modes as tones, with the moment at which each letter or line is complete, so that eye and ear agree. Pure.
import { morseUnits } from '../audio/audio.ts';
import type { Tone } from '../core/events.ts';
/** `to`: the second at which it is complete. */
type Item = { char: string; to: number };
type Letter = Item & { code: string; from: number };
export const DIT = 0.07; // seconds, the speed of the Morse contact
/** -> { items: [{ char, code, from, to }], seconds }: every letter with its dots and dashes, `to` is when it has been heard */
export function morseTimes(text: string, dit = DIT) {
  const units: number[] = morseUnits(text), items: Letter[] = []; let t = 0, i = 0;
  for (const word of text.split(' ')) { for (const char of word) { const from = t; let code = ''; for (;;) { const on = units[i++], off = -units[i++]; code += on > 1 ? '−' : '·'; t += on * dit; const to = t; t += off * dit; if (off > 1) { items.push({ char, code, from, to }); break; } } } items.push({ char: ' ', code: ' ', from: t, to: t }); }
  items.pop(); return { items, seconds: t };
}

// Teleprinter: the real five-bit code (ITA2) with start and stop, 45.45 baud, 170 Hz apart. A decoder can read it.
const LETTERS = '\x00E\nA SIU\rDRJNFCKTZLWHYPQOBG\x0eMXV\x0f', FIGURES = '\x003\n- \'87\r\x054\x07,!:(5+)2\x006019?&\x0e./=\x0f', BAUD = 1 / 45.45;
export const RTTY = { mark: 1275, space: 1445 };
/** -> { tones: [[Hz, seconds]], items: [{ char, to }], seconds } */
export function rtty(text: string) {
  const tones: Tone[] = [], items: Item[] = []; let t = 0, figures = false;
  const send = (code: number) => { const add = (bit: number, d: number) => { tones.push([bit ? RTTY.mark : RTTY.space, d]); t += d; }; add(0, BAUD); for (let b = 0; b < 5; b++) add(code >> b & 1, BAUD); add(1, BAUD * 1.5); };
  send(31);
  for (const char of text) {
    const a = LETTERS.indexOf(char), f = FIGURES.indexOf(char);
    if (char === ' ') send(4); else if (a > 0) { if (figures) { send(31); figures = false; } send(a); } else if (f > 0) { if (!figures) { send(27); figures = true; } send(f); } else continue;
    items.push({ char, to: t });
  }
  return { tones, items, seconds: t };
}
/** JS8: eight tones 6.25 Hz apart. A frame of real 15 seconds is shortened to about two; inside it the letters follow each other. */
export function js8(text: string) {
  const items: Item[] = [], tones: Tone[] = []; let t = 0.5, n = 7;
  for (const word of text.split(/(?<= )/)) { for (const char of word) items.push({ char, to: (t += 0.045) }); t += 0.34; }
  for (let s = 0; s < t; s += 0.16) tones.push([1500 + 6.25 * ((n = (n * 5 + 3) % 8193) % 8), 0.16]);
  return { tones, items, seconds: t };
}
export const PICTURE = { lines: 128, dots: 10, seconds: 13 };
/** Picture as sound: black is 1500 Hz, white 2300 Hz, 1200 Hz begins a line. light(x, y) in 0..1 for dot and line. Many times faster than in reality. */
export function sstv(light: (x: number, y: number) => number) {
  const { lines, dots, seconds } = PICTURE, line = seconds / lines, tones: Tone[] = [];
  for (let y = 0; y < lines; y++) { tones.push([1200, line * 0.1]); for (let x = 0; x < dots; x++) tones.push([1500 + 800 * light(x, y), line * 0.09]); }
  return { tones, seconds };
}
/** How many items are complete after so many seconds */
export const upTo = (items: { to: number }[], t: number) => { let n = 0; while (n < items.length && items[n].to <= t) n++; return n; };
