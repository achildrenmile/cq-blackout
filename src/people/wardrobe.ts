import type { Season } from '../core/events.ts';
// Clothes for the season. The models are dressed for winter; outside winter the wool, the gloves and the padding come off again.
// Everything happens once per model while it loads, on the packed data: no second set of files.
export type Wear = { beanie: boolean; scarf: boolean; gloves: boolean; puff: number; short: boolean };
export const WEAR: Record<Season, Wear> = {
  winter: { beanie: true, scarf: true, gloves: true, puff: 1, short: false },
  autumn: { beanie: false, scarf: true, gloves: false, puff: 0.6, short: false },
  spring: { beanie: false, scarf: false, gloves: false, puff: 0.4, short: false },
  summer: { beanie: false, scarf: false, gloves: false, puff: 0, short: true },
};
// Glove colour and padding as in tools/models.mjs. short: the sleeves end above the elbow in summer; blazers and uniforms stay long.
const MODEL: Partial<Record<string, { gloves: number; puff: number; short?: boolean }>> = {
  resident: { gloves: 0x3a2a2e, puff: 0.014 }, helper: { gloves: 0x26282c, puff: 0.012, short: true }, police: { gloves: 0x1c1e22, puff: 0.010 },
  man1: { gloves: 0x1f1f22, puff: 0.014 }, man2: { gloves: 0x24262a, puff: 0.016 }, man3: { gloves: 0x2b2622, puff: 0.016, short: true }, man4: { gloves: 0x2a3038, puff: 0.018, short: true },
  woman1: { gloves: 0x3b3030, puff: 0.014 }, woman2: { gloves: 0x33363e, puff: 0.012, short: true },
};
const SIZE = 1024, KNIT = [512, 448, 512, 64]; // the wool strip in the atlas: left half beanie, right half scarf
const TORSO = ['Spine', 'Spine1', 'Spine2', 'L_Clavicle', 'R_Clavicle', 'L_UpperArm', 'R_UpperArm', 'L_Forearm', 'R_Forearm'];
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Which piece of wool a texture position belongs to, or null. u, v in 0..1 from the top left. */
export function wool(u: number, v: number) {
  const x = u * SIZE - KNIT[0], y = v * SIZE - KNIT[1];
  return x < 0 || y < 0 || y > KNIT[3] || x > KNIT[2] ? null : x < KNIT[2] / 2 ? 'beanie' : 'scarf';
}

const flags = (bones: string[], names: string[]) => { const f = new Uint8Array(256); for (const n of names) f[bones.indexOf(n)] = 1; return f; }; // by bone number
const share = (set: Uint8Array, si: Uint8Array, sw: Uint8Array, i: number) => { let t = 0; for (let k = i * 4; k < i * 4 + 4; k++) if (set[si[k]]) t += sw[k] / 255; return t; }; // of a vertex, 0..1
/** A canvas for reading pixels, also in a worker. */
export const canvas = (w: number, h: number) => (typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width: w, height: h }) : new OffscreenCanvas(w, h));

/** Index list without the wool that is not worn. uv: Uint16, normalised. */
export function undress(index: Uint16Array, uv: Uint16Array, wear: Wear) {
  const out = new Uint16Array(index.length); let n = 0;
  for (let i = 0; i < index.length; i += 3) {
    let u = 0, v = 0; for (let k = 0; k < 3; k++) { u += uv[index[i + k] * 2]; v += uv[index[i + k] * 2 + 1]; }
    const piece = wool(u / 3 / 65535, v / 3 / 65535); if (!piece || wear[piece]) { out[n++] = index[i]; out[n++] = index[i + 1]; out[n++] = index[i + 2]; }
  }
  return out.slice(0, n);
}

// Loose strands of hair: transparent cards in the upper right of the atlas. On the bald head of man1 they are black splinters, around the smooth hair of Frau Moser a ragged fringe; under a headscarf nobody sees them.
const strands = (name: string, u: number, v: number) => u > 0.5 && v < (name === 'man1' ? 0.437 : 0.312);
/** Index list without strands that only do harm. */
export function comb(name: string, index: Uint16Array, uv: Uint16Array) {
  if (name !== 'man1' && name !== 'resident') return index;
  const keep = []; for (let i = 0; i < index.length; i += 3) if (![0, 1, 2].every((k) => strands(name, uv[index[i + k] * 2] / 65535, uv[index[i + k] * 2 + 1] / 65535))) keep.push(index[i], index[i + 1], index[i + 2]);
  return Uint16Array.from(keep);
}

/** The packed data of one body, a row per vertex. bindP: the bones in the rest pose, x, y, z. */
type Parts = { pos: Float32Array; nor: Int8Array; si: Uint8Array; sw: Uint8Array; uv: Uint16Array; bones: string[]; pelvisY: number; bindP: number[] };
/** Takes the padding of the winter jackets away again. Vertices at the same place move together, so seams stay closed. */
export function slim(name: string, wear: Wear, { pos, nor, si, sw, uv, bones, pelvisY, bindP }: Parts) {
  if (wear.short && MODEL[name]?.short) bareArms({ pos, si, sw, bones, bindP });
  if (wear.short && name === 'man3') bareHead({ pos, uv, bones, bindP });
  const puff = (MODEL[name]?.puff ?? 0) * (1 - wear.puff); if (!puff) return;
  const n = pos.length / 3, torso = flags(bones, TORSO), nearest = (v: number) => Math.round(v * 5e3) + 32768, first = new Map<number, number>(), at = new Uint32Array(n), sum = new Float64Array(n * 3);
  for (let i = 0; i < n; i++) {
    const key = (nearest(pos[i * 3]) * 65536 + nearest(pos[i * 3 + 1])) * 65536 + nearest(pos[i * 3 + 2]); let f = first.get(key); if (f === undefined) first.set(key, f = i);
    at[i] = f; for (let k = 0; k < 3; k++) sum[f * 3 + k] += nor[i * 3 + k];
  }
  for (let i = 0; i < n; i++) {
    if (uv[i * 2 + 1] < 32768) continue; // only clothes, which sit in the lower half of the atlas
    const s = at[i] * 3, l = Math.hypot(sum[s], sum[s + 1], sum[s + 2]) || 1, d = puff * share(torso, si, sw, i) * smooth(pelvisY - 0.12, pelvisY + 0.04, pos[i * 3 + 1]);
    for (let k = 0; k < 3; k++) pos[i * 3 + k] -= sum[s + k] / l * d;
  }
}

// The painted hat is wider than hair: drawn in to the shape of a head.
function bareHead({ pos, uv, bones, bindP }: Pick<Parts, 'pos' | 'uv' | 'bones' | 'bindP'>) {
  const h = bones.indexOf('Head') * 3, c = [bindP[h], bindP[h + 1] + 0.092, bindP[h + 2] + 0.006], r = [0.083, 0.104, 0.106];
  for (let i = 0; i < pos.length / 3; i++) {
    const x = uv[i * 2] / 32767.5, y = uv[i * 2 + 1] / 32767.5; if (x > 1 || y > edge(x) + 0.004) continue;
    const l = Math.hypot(...c.map((v, k) => (pos[i * 3 + k] - v) / r[k])); if (l > 1) for (let k = 0; k < 3; k++) pos[i * 3 + k] = c[k] + (pos[i * 3 + k] - c[k]) / l;
  }
}

// A sleeve that turns into an arm in summer is drawn in to the width of an arm.
function bareArms({ pos, si, sw, bones, bindP }: Pick<Parts, 'pos' | 'si' | 'sw' | 'bones' | 'bindP'>) {
  for (const s of ['L', 'R']) {
    const [f, h] = [`${s}_Forearm`, `${s}_Hand`].map((n) => bones.indexOf(n)), a = [0, 1, 2].map((k) => bindP[f * 3 + k]), d = a.map((v, k) => bindP[h * 3 + k] - v), len = Math.hypot(...d);
    for (let i = 0; i < pos.length / 3; i++) {
      let w = 0; for (let k = 0; k < 4; k++) if (si[i * 4 + k] === f || si[i * 4 + k] === h) w += sw[i * 4 + k] / 255; if (w < 0.4) continue;
      const q = a.map((v, k) => pos[i * 3 + k] - v), t = (q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) / (len * len); if (t > 1.12) continue;
      const o = q.map((v, k) => v - d[k] * t), r = Math.hypot(...o), max = 0.047 - 0.018 * Math.min(1, Math.max(0, t)), to = r > max ? max + (r - max) * 0.12 : r, k0 = 1 + (to / Math.max(r, 1e-5) - 1) * smooth(0.4, 0.7, w); for (let k = 0; k < 3; k++) pos[i * 3 + k] = a[k] + d[k] * t + o[k] * k0;
    }
  }
}

/** Texture with clean cuffs, bare hands unless gloves are worn, and bare forearms in summer. Skin gets alpha 0.8 so the shader leaves it out when it tints clothes. */
export async function repaint(name: string, wear: Wear, image: ImageBitmap, { uv, si, sw, index, bones }: Pick<Parts, 'uv' | 'si' | 'sw' | 'bones'> & { index: Uint16Array }) {
  const cfg = MODEL[name]; if (!cfg) return image;
  const W = image.width, H = image.height, cv = canvas(W, H);
  const g = cv.getContext('2d', { willReadFrequently: true })!; g.drawImage(image, 0, 0); const data = g.getImageData(0, 0, W, H), px = data.data;
  // The canvas forgets the colour under transparent texels: give the hair cards their mean colour again.
  const mean = [0, 0, 0]; let count = 0;
  for (let y = 0; y < H * 0.43; y++) for (let x = W / 2; x < W; x++) { const i = (y * W + x) * 4; if (px[i + 3] > 200) { for (let k = 0; k < 3; k++) mean[k] += px[i + k]; count++; } }
  for (let y = 0; y < H / 2; y++) for (let x = W / 2; x < W; x++) { const i = (y * W + x) * 4; if (px[i + 3] < 225) { const t = 1 - smooth(60, 225, px[i + 3]); for (let k = 0; k < 3; k++) px[i + k] += (mean[k] / Math.max(1, count) - px[i + k]) * t; } }
  // Skin tone from the cheeks.
  const tone = [0, 0, 0]; let m = 0; for (let y = 0.17; y < 0.2; y += 0.002) for (let x = 0.22; x < 0.3; x += 0.002) { const i = ((y * H | 0) * W + (x * W | 0)) * 4; for (let k = 0; k < 3; k++) tone[k] += px[i + k]; m++; }
  for (let k = 0; k < 3; k++) tone[k] /= m;
  if (name === 'man3') tidyFace(px, W, H, wear.short); if (name === 'resident') tidyNeck(px, W, H, tone);
  const arm = armMask(uv, si, sw, index, bones, W, H), gl = [cfg.gloves >> 16, (cfg.gloves >> 8) & 255, cfg.gloves & 255], bare = wear.short && cfg.short;
  // Sleeve colour: the mean of the forearm. Cuffs were speckled with glove colour when the models were made, so they are woven again.
  const cloth: [number, number, number] = [0, 0, 0]; let n = 0; for (let i = arm.from; i < arm.to; i++) if (arm.fore[i] > 0.6 && arm.hand[i] < 0.25 && !arm.bare[i]) { for (let k = 0; k < 3; k++) cloth[k] += px[i * 4 + k]; n++; } for (let k = 0; k < 3; k++) cloth[k] /= Math.max(1, n);
  const L = (r: number, g1: number, b: number) => r * 0.3 + g1 * 0.59 + b * 0.11, lum = Math.max(8, L(...cloth));
  for (let i = arm.from; i < arm.to; i++) {
    const d = i * 4, hand = arm.hand[i], fore = arm.fore[i]; if (hand + fore < 0.3) continue; let k = 0;
    if (arm.bare[i]) { // the hand itself, a separate piece of the atlas: the wrist line is where the sleeve ends
      if (wear.gloves) continue; const q = (px[d] * gl[0] + px[d + 1] * gl[1] + px[d + 2] * gl[2]) / (gl[0] ** 2 + gl[1] ** 2 + gl[2] ** 2), off = Math.max(...gl.map((c, j) => Math.abs(px[d + j] - c * q))); if (off < 16 && q > 0.25 && q < 1.9) k = 0.45 + 0.6 * Math.min(q, 1.25);
    } else if (bare && fore + hand > 0.55) {
      if (fore + hand < 0.62) { for (let j = 0; j < 3; j++) px[d + j] *= 0.6; continue; } k = 0.86 + 0.16 * Math.min(1.4, L(px[d], px[d + 1], px[d + 2]) / lum);
    } else if (hand > 0.3) {
      const t = smooth(0.3, 0.42, hand), w = 0.86 + 0.09 * ((i % W >> 1) + (i / W >> 1) & 1) + 0.1 * Math.sin(i * 12.9898) , hem = hand > 0.9 ? 0.42 : hand > 0.82 ? 0.68 : 1; // woven like the sleeve, a seam, a dark edge
      for (let j = 0; j < 3; j++) px[d + j] = (px[d + j] * (1 - t) + cloth[j] * w * t) * hem;
    }
    if (k) { for (let j = 0; j < 3; j++) px[d + j] = Math.min(255, tone[j] * k); px[d + 3] = 204; }
  }
  return createImageBitmap(data, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}

// Behind the ears of Frau Moser the atlas is unpainted: a white patch between hair and neck. It becomes skin in the shade of the hair.
function tidyNeck(px: Uint8ClampedArray, W: number, H: number, tone: number[]) {
  for (let y = 0.17 * H | 0; y < 0.266 * H; y++) for (let x = 0.085 * W | 0; x < 0.425 * W; x++) {
    const u = x / W, k = (y / H - 0.17) / 0.092, i = (y * W + x) * 4, hi = Math.max(px[i], px[i + 1], px[i + 2]), lo = Math.min(px[i], px[i + 1], px[i + 2]);
    if (!((u > 0.106 - 0.014 * k && u < 0.16) || (u > 0.34 && u < 0.404 + 0.012 * k)) || lo < 105) continue;
    const t = 1 - smooth(24, 52, hi - lo); for (let j = 0; j < 3; j++) px[i + j] += (tone[j] * 0.84 - px[i + j]) * t;
  }
}

// The courier came with soot on his face and a woolly hat that is painted on his head. The soot goes; in summer the hat becomes short hair.
const HAT = [[0, .370], [.19, .370], [.235, .335], [.285, .312], [.325, .285], [.34, .245], [.39, .212], [.5, .180], [.61, .208], [.665, .245], [.695, .295], [.73, .320], [.78, .355], [.83, .372], [1, .372]]; // its lower edge, in halves of the atlas
const edge = (x: number) => { let i = 1; while (i < HAT.length - 1 && HAT[i][0] < x) i++; const [a, b] = [HAT[i - 1], HAT[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };
function tidyFace(px: Uint8ClampedArray, W: number, H: number, summer: boolean) {
  const S = W / 2, T = H / 2, box = (x: number, y: number, [a, b, c, d]: [number, number, number, number], e = .02) => smooth(a - e, a + e, x) * smooth(c + e, c - e, x) * smooth(b - e, b + e, y) * smooth(d + e, d - e, y), skin = [170, 116, 92];
  for (let v = 0; v < T * .4; v++) for (let u = 0; u < S; u++) {
    const x = (u + .5) / S, y = (v + .5) / T, d = (v * W + u) * 4, rim = edge(x), l = px[d] * .3 + px[d + 1] * .59 + px[d + 2] * .11;
    if (y > rim && y < .37 && x > .33 && x < .69) { // forehead, temples and cheeks, but not brows, eyes and nose
      const m = Math.max(Math.max(box(x, y, [.36, .15, .66, .232], .008), box(x, y, [.32, .2, .385, .345]), box(x, y, [.625, .2, .68, .318]), box(x, y, [.37, .31, .455, .36], .012), box(x, y, [.56, .31, .66, .345], .012)) * smooth(60, 90, l), box(x, y, [.622, .298, .662, .332], .010));
      if (m > 0) { const k = .93 + .10 * (l - 100) / 100; for (let j = 0; j < 3; j++) px[d + j] += (skin[j] * k - px[d + j]) * m * .88; }
    }
    if (summer) { // strands run away from the crown; the hairline is not a straight cut
      const cx = x < .5 ? .25 : .75, a = Math.atan2(y - .06, x - cx), n = Math.sin(a * 190 + Math.sin(a * 37) * 3) * .5 + Math.sin(a * 83 + 1.7) * .5, m = 1 - smooth(rim - .008 + .010 * n, rim + .012 + .010 * n, y); if (m <= 0) continue;
      const k = .80 + .42 * n + .22 * Math.sin(Math.hypot(x - cx, y - .06) * 60 + n * 2); px[d] += (52 * k - px[d]) * m; px[d + 1] += (38 * k - px[d + 1]) * m; px[d + 2] += (29 * k - px[d + 2]) * m;
    }
  }
}

// Weight of hand and forearm for every texel, drawn triangle by triangle. bare: texel of a piece that is only hand. Nothing lies before texel `from` or after `to`.
function armMask(uv: Uint16Array, si: Uint8Array, sw: Uint8Array, index: Uint16Array, bones: string[], W: number, H: number) {
  const hand = new Float32Array(W * H), fore = new Float32Array(W * H), bare = new Uint8Array(W * H), n = si.length / 4, hands = flags(bones, ['L_Hand', 'R_Hand']), fores = flags(bones, ['L_Forearm', 'R_Forearm']);
  const wh = new Float64Array(n), wf = new Float64Array(n), sum = new Float64Array(n), count = new Uint32Array(n); for (let i = 0; i < n; i++) { wh[i] = share(hands, si, sw, i); wf[i] = share(fores, si, sw, i); }
  const piece = Uint16Array.from({ length: n }, (_, i) => i), root = (i: number) => { while (piece[i] !== i) i = piece[i] = piece[piece[i]]; return i; };
  for (let i = 0; i < index.length; i += 3) { piece[root(index[i])] = root(index[i + 1]); piece[root(index[i + 1])] = root(index[i + 2]); }
  for (let i = 0; i < n; i++) { const r = root(i); sum[r] += wh[i]; count[r]++; }
  let top = H, end = 0;
  for (let i = 0; i < index.length; i += 3) {
    const p = index[i], q = index[i + 1], r = index[i + 2], h0 = wh[p], h1 = wh[q], h2 = wh[r], f0 = wf[p], f1 = wf[q], f2 = wf[r]; if (Math.max(h0, h1, h2, f0, f1, f2) < 0.05 || uv[p * 2 + 1] < 32768) continue;
    const x0 = uv[p * 2] / 65535 * W, y0 = uv[p * 2 + 1] / 65535 * H, x1 = uv[q * 2] / 65535 * W, y1 = uv[q * 2 + 1] / 65535 * H, x2 = uv[r * 2] / 65535 * W, y2 = uv[r * 2 + 1] / 65535 * H;
    const dx1 = x1 - x0, dy1 = y1 - y0, dx2 = x2 - x0, dy2 = y2 - y0, area = dx1 * dy2 - dx2 * dy1; if (!area) continue;
    const own = root(p), b0 = sum[own] / count[own] > 0.9 ? 1 : 0, e = 2.5 * Math.max(Math.hypot(dx1, dy1), Math.hypot(x2 - x1, y2 - y1), Math.hypot(x0 - x2, y0 - y2)) / Math.abs(area); // e: 2.5 texels around it
    const u0 = Math.max(0, Math.floor(Math.min(x0, x1, x2)) - 2), u1 = Math.min(W - 1, Math.max(x0, x1, x2) + 2), v0 = Math.max(0, Math.floor(Math.min(y0, y1, y2)) - 2), v1 = Math.min(H - 1, Math.max(y0, y1, y2) + 2), kb = dy2 / area, kc = -dy1 / area, ka = -kb - kc;
    top = Math.min(top, v0); end = Math.max(end, Math.floor(v1) + 1);
    for (let v = v0; v <= v1; v++) {
      // The part of the row that can lie inside, one texel wider than needed; the exact test follows.
      const my = v + 0.5 - y0, mb = dx2 * my, mc = dx1 * my, b1 = ((0.5 - x0) * dy2 - mb) / area, c1 = (mc - (0.5 - x0) * dy1) / area, a1 = 1 - b1 - c1; let lo = u0, hi = u1;
      if (ka > 0) lo = Math.max(lo, (-e - a1) / ka - 1); else if (ka < 0) hi = Math.min(hi, (-e - a1) / ka + 1);
      if (kb > 0) lo = Math.max(lo, (-e - b1) / kb - 1); else if (kb < 0) hi = Math.min(hi, (-e - b1) / kb + 1);
      if (kc > 0) lo = Math.max(lo, (-e - c1) / kc - 1); else if (kc < 0) hi = Math.min(hi, (-e - c1) / kc + 1);
      for (let u = Math.ceil(lo); u <= hi; u++) {
        const mx = u + 0.5 - x0, b = (mx * dy2 - mb) / area, c = (mc - mx * dy1) / area, a = 1 - b - c;
        if (a < -e || b < -e || c < -e) continue; const o = v * W + u; if (!(a >= 0 && b >= 0 && c >= 0) && hand[o] + fore[o] > 0) continue;
        bare[o] = b0; hand[o] = a * h0 + b * h1 + c * h2; fore[o] = a * f0 + b * f1 + c * f2;
      }
    }
  }
  return { hand, fore, bare, from: Math.min(top, end) * W, to: end * W };
}
