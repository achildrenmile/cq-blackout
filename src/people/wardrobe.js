// Clothes for the season. The models are dressed for winter; outside winter the wool, the gloves and the padding come off again.
// Everything happens once per model while it loads, on the packed data: no second set of files.
export const WEAR = {
  winter: { beanie: true, scarf: true, gloves: true, puff: 1, short: false },
  autumn: { beanie: false, scarf: true, gloves: false, puff: 0.6, short: false },
  spring: { beanie: false, scarf: false, gloves: false, puff: 0.4, short: false },
  summer: { beanie: false, scarf: false, gloves: false, puff: 0, short: true },
};
// Glove colour and padding as in tools/models.mjs. short: the sleeves end above the elbow in summer; blazers and uniforms stay long.
const MODEL = {
  resident: { gloves: 0x3a2a2e, puff: 0.014 }, helper: { gloves: 0x26282c, puff: 0.012, short: true }, police: { gloves: 0x1c1e22, puff: 0.010 },
  man1: { gloves: 0x1f1f22, puff: 0.014 }, man2: { gloves: 0x24262a, puff: 0.016 }, man3: { gloves: 0x2b2622, puff: 0.016, short: true }, man4: { gloves: 0x2a3038, puff: 0.018, short: true },
  woman1: { gloves: 0x3b3030, puff: 0.014 }, woman2: { gloves: 0x33363e, puff: 0.012, short: true },
};
const SIZE = 1024, KNIT = [512, 448, 512, 64]; // the wool strip in the atlas: left half beanie, right half scarf
const TORSO = ['Spine', 'Spine1', 'Spine2', 'L_Clavicle', 'R_Clavicle', 'L_UpperArm', 'R_UpperArm', 'L_Forearm', 'R_Forearm'];
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Which piece of wool a texture position belongs to, or null. u, v in 0..1 from the top left. */
export function wool(u, v) {
  const x = u * SIZE - KNIT[0], y = v * SIZE - KNIT[1];
  return x < 0 || y < 0 || y > KNIT[3] || x > KNIT[2] ? null : x < KNIT[2] / 2 ? 'beanie' : 'scarf';
}

const flags = (bones, names) => { const f = new Uint8Array(256); for (const n of names) f[bones.indexOf(n)] = 1; return f; }; // by bone number
const share = (set, si, sw, i) => { let t = 0; for (let k = i * 4; k < i * 4 + 4; k++) if (set[si[k]]) t += sw[k] / 255; return t; }; // of a vertex, 0..1
/** A canvas for reading pixels, also in a worker. */
export const canvas = (w, h) => (typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width: w, height: h }) : new OffscreenCanvas(w, h));

/** Index list without the wool that is not worn. uv: Uint16, normalised. */
export function undress(index, uv, wear) {
  const out = new Uint16Array(index.length); let n = 0;
  for (let i = 0; i < index.length; i += 3) {
    let u = 0, v = 0; for (let k = 0; k < 3; k++) { u += uv[index[i + k] * 2]; v += uv[index[i + k] * 2 + 1]; }
    const piece = wool(u / 3 / 65535, v / 3 / 65535); if (!piece || wear[piece]) { out[n++] = index[i]; out[n++] = index[i + 1]; out[n++] = index[i + 2]; }
  }
  return out.slice(0, n);
}

/** Takes the padding of the winter jackets away again. Vertices at the same place move together, so seams stay closed. */
export function slim(name, wear, { pos, nor, si, sw, uv, bones, pelvisY, bindP }) {
  if (wear.short && MODEL[name]?.short) bareArms({ pos, si, sw, bones, bindP });
  const puff = (MODEL[name]?.puff ?? 0) * (1 - wear.puff); if (!puff) return;
  const n = pos.length / 3, torso = flags(bones, TORSO), nearest = (v) => Math.round(v * 5e3) + 32768, first = new Map(), at = new Uint32Array(n), sum = new Float64Array(n * 3);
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

// A sleeve that turns into an arm in summer is drawn in to the width of an arm.
function bareArms({ pos, si, sw, bones, bindP }) {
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
export async function repaint(name, wear, image, { uv, si, sw, index, bones }) {
  const cfg = MODEL[name]; if (!cfg) return image;
  const W = image.width, H = image.height, cv = canvas(W, H);
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(image, 0, 0); const data = g.getImageData(0, 0, W, H), px = data.data;
  // The canvas forgets the colour under transparent texels: give the hair cards their mean colour again.
  const mean = [0, 0, 0]; let count = 0;
  for (let y = 0; y < H * 0.43; y++) for (let x = W / 2; x < W; x++) { const i = (y * W + x) * 4; if (px[i + 3] > 200) { for (let k = 0; k < 3; k++) mean[k] += px[i + k]; count++; } }
  for (let y = 0; y < H / 2; y++) for (let x = W / 2; x < W; x++) { const i = (y * W + x) * 4; if (px[i + 3] < 60) for (let k = 0; k < 3; k++) px[i + k] = mean[k] / Math.max(1, count); }
  // Skin tone from the cheeks.
  const tone = [0, 0, 0]; let m = 0; for (let y = 0.17; y < 0.2; y += 0.002) for (let x = 0.22; x < 0.3; x += 0.002) { const i = ((y * H | 0) * W + (x * W | 0)) * 4; for (let k = 0; k < 3; k++) tone[k] += px[i + k]; m++; }
  for (let k = 0; k < 3; k++) tone[k] /= m;
  const arm = armMask(uv, si, sw, index, bones, W, H), gl = [cfg.gloves >> 16, (cfg.gloves >> 8) & 255, cfg.gloves & 255], bare = wear.short && cfg.short;
  // Sleeve colour: the mean of the forearm. Cuffs were speckled with glove colour when the models were made, so they are woven again.
  const cloth = [0, 0, 0]; let n = 0; for (let i = arm.from; i < arm.to; i++) if (arm.fore[i] > 0.6 && arm.hand[i] < 0.25 && !arm.bare[i]) { for (let k = 0; k < 3; k++) cloth[k] += px[i * 4 + k]; n++; } for (let k = 0; k < 3; k++) cloth[k] /= Math.max(1, n);
  const L = (r, g1, b) => r * 0.3 + g1 * 0.59 + b * 0.11, lum = Math.max(8, L(...cloth));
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

// Weight of hand and forearm for every texel, drawn triangle by triangle. bare: texel of a piece that is only hand. Nothing lies before texel `from` or after `to`.
function armMask(uv, si, sw, index, bones, W, H) {
  const hand = new Float32Array(W * H), fore = new Float32Array(W * H), bare = new Uint8Array(W * H), n = si.length / 4, hands = flags(bones, ['L_Hand', 'R_Hand']), fores = flags(bones, ['L_Forearm', 'R_Forearm']);
  const wh = new Float64Array(n), wf = new Float64Array(n), sum = new Float64Array(n), count = new Uint32Array(n); for (let i = 0; i < n; i++) { wh[i] = share(hands, si, sw, i); wf[i] = share(fores, si, sw, i); }
  const piece = Uint16Array.from({ length: n }, (_, i) => i), root = (i) => { while (piece[i] !== i) i = piece[i] = piece[piece[i]]; return i; };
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
