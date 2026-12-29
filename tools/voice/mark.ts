// Marks every recording as made by AI, in a form that programs can read (EU AI Act, Article 50): an ID3 tag with the IPTC term for media made by a trained model.
// The sound itself is not touched.   node tools/voice/mark.ts [--check]
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

export const SOURCE = 'http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia';
const NOTE = 'AI-generated voice, made for the game CQ Blackout. No person was recorded for it.';
const size7 = (n: number) => Buffer.from([n >> 21 & 127, n >> 14 & 127, n >> 7 & 127, n & 127]);
const frame = (id: string, body: Buffer) => { const head = Buffer.alloc(10); head.write(id, 'latin1'); head.writeUInt32BE(body.length, 4); return Buffer.concat([head, body]); };
const TAG = (() => {
  const all = Buffer.concat([frame('TXXX', Buffer.from(`\0DigitalSourceType\0${SOURCE}`, 'latin1')), frame('COMM', Buffer.from(`\0eng\0${NOTE}`, 'latin1'))]);
  return Buffer.concat([Buffer.from([0x49, 0x44, 0x33, 3, 0, 0]), size7(all.length), all]);
})();
/** The sound without the tag in front of it. */
export const sound = (b: Buffer) => (b.toString('latin1', 0, 3) === 'ID3' ? b.subarray(10 + (b[6] << 21 | b[7] << 14 | b[8] << 7 | b[9])) : b);
export const marked = (b: Buffer) => b.subarray(0, TAG.length).equals(TAG);
export const mark = (b: Buffer) => Buffer.concat([TAG, sound(b)]);

/** All recordings, German and English, of all days; those of day three lie apart. */
export function recordings(...roots: URL[]) {
  if (!roots.length) roots = ['../../public/voice/', '../../public-day3/voice/'].map((d) => new URL(d, import.meta.url));
  return roots.flatMap((root) => [root, new URL('en/', root)]).filter((d) => fs.existsSync(d)).flatMap((d) => fs.readdirSync(d).filter((f) => f.endsWith('.mp3')).map((f) => new URL(f, d)));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const open = recordings().filter((f) => !marked(fs.readFileSync(f)));
  if (process.argv.includes('--check')) { console.log(`${open.length} recordings without the mark`); process.exit(open.length ? 1 : 0); }
  for (const f of open) fs.writeFileSync(f, mark(fs.readFileSync(f))); console.log(`${open.length} recordings marked`);
}
