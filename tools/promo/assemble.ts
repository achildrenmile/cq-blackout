// node assemble.ts <film> : pictures, written lines and sound -> out/*.mp4 (H.264 on the graphics card through VAAPI, never on the processor)
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process'; import { FILMS, folder, length } from './films.ts';
const film = process.argv[2], f = FILMS[film], out = `out/${({ quer: 'cq-blackout-promo', hoch: 'cq-blackout-promo-hoch', story: 'cq-blackout-story' } as Record<string, string>)[film]}.mp4`, qp = process.env.CQ_QP ?? ({ quer: 28, hoch: 30, story: 31 } as Record<string, number>)[film];
fs.mkdirSync('out', { recursive: true });
const tmp = fs.mkdtempSync(path.resolve(`frames/${film}-parts-`)), PART = 60, parts: { dir: string; qp: number; i: number; at: number; len: number; file: string }[] = [];
const ff = (args: string[], lock?: boolean) => { const cmd = ['nice', '-n', '19', 'ffmpeg', '-filter_complex_threads', '2', '-v', 'error', '-y', ...args]; if (lock && process.env.CQ_LOCK) cmd.unshift('flock', process.env.CQ_LOCK); execFileSync(cmd[0], cmd.slice(1), { stdio: 'inherit' }); };
// Constant quality after a mild noise filter (snow and needles shimmer); falling snow hides coarser steps and would take a third of the file otherwise.
// In parts of at most two seconds: the shared lock is free in between, and pictures of another size start a fresh filter.
let n = 0;
for (const c of f.cuts) {
  const len = Math.round(c.len * 30), dir = path.resolve(folder(film, c));
  for (let i = 0; i < len; i++) if (!fs.existsSync(`${dir}/${String(i).padStart(4, '0')}.jpg`)) throw new Error(`missing ${dir} ${i}`);
  for (let i = 0; i < len; i += PART) parts.push({ dir, qp: Number(qp) + (['climb', 'gust'].includes(c.scene) ? 3 : 0), i, at: n + i, len: Math.min(PART, len - i), file: '' });
  n += len;
}
if (n !== Math.round(length(f) * 30)) throw new Error('length');
// A light lift of the dark tones for phones and bright rooms; the pictures stay what the game draws.
const look = `scale=${f.w}:${f.h}:flags=lanczos:in_range=pc:out_range=pc,format=gbrp,curves=all='0/0 0.06/0.075 0.25/0.30 0.5/0.55 1/1'`;
const vf = `[0:v]${look}[p];[1:v]format=gbrap[t];[p][t]overlay=format=gbrp:shortest=1,scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,hqdn3d=1.5:1.5:4:4,format=nv12,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709,hwupload[v]`;
parts.forEach((p, k) => { p.file = `${tmp}/${String(k).padStart(3, '0')}.mp4`;
  ff(['-vaapi_device', process.env.CQ_VAAPI ?? '/dev/dri/renderD128', '-threads', '2', '-framerate', '30', '-start_number', String(p.i), '-i', `${p.dir}/%04d.jpg`, '-threads', '2', '-framerate', '30', '-start_number', String(p.at), '-i', `frames/${film}-text/%05d.png`, '-filter_complex', vf, '-map', '[v]', '-frames:v', String(p.len),
    '-c:v', 'h264_vaapi', '-qp', String(p.qp), '-g', '60', '-profile:v', 'high', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-video_track_timescale', '15360', p.file], true); });
fs.writeFileSync(`${tmp}/list`, parts.map((p) => `file '${p.file}'`).join('\n'));
ff(['-f', 'concat', '-safe', '0', '-i', `${tmp}/list`, '-i', `snd/${f.safe ? 'story' : 'film'}.wav`, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', String(n / 30), '-movflags', '+faststart', '-metadata', 'title=CQ Blackout', out]);
console.log(out, (fs.statSync(out).size / 1e6).toFixed(1), 'MB', n / 30, 's');
