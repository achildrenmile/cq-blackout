// What is left of a sentence when the signal is weak. The same words are lost every time for the same quality, so the text does not flicker.
const hash = (t: string, i: number) => { let h = 2166136261 ^ (i * 7919); for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
/** quality 0..1: from about 0.9 everything is there. Whole words are lost, and now and then the end of one. */
export function broken(text: string, quality: number) {
  const out: string[] = []; let lost = false;
  text.split(' ').forEach((w, i) => {
    const h = hash(w, i), keep = Math.max(0, (quality - 0.05) / 0.8);
    if (h < keep) { out.push(w); lost = false; return; }
    if (h < keep + 0.12 && w.length > 6) { out.push(`${w.slice(0, Math.ceil(w.length / 2))}…`); lost = true; return; }
    if (!lost) out.push('…'); lost = true;
  });
  return out.join(' ');
}
