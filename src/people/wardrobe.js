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

/** Index list without the wool that is not worn. uv: Uint16, normalised. */
export function undress(index, uv, wear) {
  const out = [];
  for (let i = 0; i < index.length; i += 3) {
    let u = 0, v = 0; for (let k = 0; k < 3; k++) { u += uv[index[i + k] * 2]; v += uv[index[i + k] * 2 + 1]; }
    const piece = wool(u / 3 / 65535, v / 3 / 65535); if (!piece || wear[piece]) out.push(index[i], index[i + 1], index[i + 2]);
  }
  return new Uint16Array(out);
}

/** Takes the padding of the winter jackets away again. Vertices at the same place move together, so seams stay closed. */
export function slim(name, wear, { pos, nor, si, sw, uv, bones, pelvisY, bindP }) {
  if (wear.short && MODEL[name]?.short) bareArms({ pos, si, sw, bones, bindP });
  const puff = (MODEL[name]?.puff ?? 0) * (1 - wear.puff); if (!puff) return;
  const torso = new Set(TORSO.map((n) => bones.indexOf(n))), sum = new Map(), n = pos.length / 3, key = (i) => `${Math.round(pos[i * 3] * 5e3)},${Math.round(pos[i * 3 + 1] * 5e3)},${Math.round(pos[i * 3 + 2] * 5e3)}`, keys = Array.from({ length: n }, (_, i) => key(i));
  for (let i = 0; i < n; i++) { const s = sum.get(keys[i]) ?? [0, 0, 0]; for (let k = 0; k < 3; k++) s[k] += nor[i * 3 + k]; sum.set(keys[i], s); }
  for (let i = 0; i < n; i++) {
    if (uv[i * 2 + 1] < 32768) continue; // only clothes, which sit in the lower half of the atlas
    let t = 0; for (let k = 0; k < 4; k++) if (torso.has(si[i * 4 + k])) t += sw[i * 4 + k] / 255;
    const s = sum.get(keys[i]), l = Math.hypot(...s) || 1, d = puff * t * smooth(pelvisY - 0.12, pelvisY + 0.04, pos[i * 3 + 1]);
    for (let k = 0; k < 3; k++) pos[i * 3 + k] -= s[k] / l * d;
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
  const W = image.width, H = image.height, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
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
  const cloth = [0, 0, 0]; let n = 0; for (let i = 0; i < arm.hand.length; i++) if (arm.fore[i] > 0.6 && arm.hand[i] < 0.25 && !arm.bare[i]) { for (let k = 0; k < 3; k++) cloth[k] += px[i * 4 + k]; n++; } for (let k = 0; k < 3; k++) cloth[k] /= Math.max(1, n);
  const L = (r, g1, b) => r * 0.3 + g1 * 0.59 + b * 0.11, lum = Math.max(8, L(...cloth));
  for (let i = 0; i < arm.hand.length; i++) {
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

// Weight of hand and forearm for every texel, drawn triangle by triangle. bare: texel of a piece that is only hand.
function armMask(uv, si, sw, index, bones, W, H) {
  const hand = new Float32Array(W * H), fore = new Float32Array(W * H), bare = new Uint8Array(W * H), is = (list) => new Set(list.map((n) => bones.indexOf(n))), hands = is(['L_Hand', 'R_Hand']), fores = is(['L_Forearm', 'R_Forearm']);
  const of = (set, i) => { let t = 0; for (let k = 0; k < 4; k++) if (set.has(si[i * 4 + k])) t += sw[i * 4 + k] / 255; return t; };
  const piece = Uint16Array.from({ length: si.length / 4 }, (_, i) => i), root = (i) => { while (piece[i] !== i) i = piece[i] = piece[piece[i]]; return i; }, sum = new Map();
  for (let i = 0; i < index.length; i += 3) { piece[root(index[i])] = root(index[i + 1]); piece[root(index[i + 1])] = root(index[i + 2]); }
  for (let i = 0; i < piece.length; i++) { const r = root(i), s = sum.get(r) ?? [0, 0]; s[0] += of(hands, i); s[1]++; sum.set(r, s); }
  for (let i = 0; i < index.length; i += 3) {
    const t = [index[i], index[i + 1], index[i + 2]], own = sum.get(root(t[0])), b0 = own[0] / own[1] > 0.9 ? 1 : 0, h = t.map((v) => of(hands, v)), f = t.map((v) => of(fores, v)); if (Math.max(...h, ...f) < 0.05 || uv[t[0] * 2 + 1] < 32768) continue;
    const x = t.map((v) => uv[v * 2] / 65535 * W), y = t.map((v) => uv[v * 2 + 1] / 65535 * H), area = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0]); if (!area) continue;
    for (let v = Math.max(0, Math.floor(Math.min(...y)) - 2); v <= Math.min(H - 1, Math.max(...y) + 2); v++) for (let u = Math.max(0, Math.floor(Math.min(...x)) - 2); u <= Math.min(W - 1, Math.max(...x) + 2); u++) {
      const b = ((u + 0.5 - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (v + 0.5 - y[0])) / area, c = ((x[1] - x[0]) * (v + 0.5 - y[0]) - (u + 0.5 - x[0]) * (y[1] - y[0])) / area, a = 1 - b - c, e = 2.5 * Math.max(...x.map((q, j) => Math.hypot(x[(j + 1) % 3] - q, y[(j + 1) % 3] - y[j]))) / Math.abs(area);
      if (a < -e || b < -e || c < -e) continue; const o = v * W + u, inside = a >= 0 && b >= 0 && c >= 0; if (!inside && hand[o] + fore[o] > 0) continue;
      bare[o] = b0; hand[o] = a * h[0] + b * h[1] + c * h[2]; fore[o] = a * f[0] + b * f[1] + c * f[2];
    }
  }
  return { hand, fore, bare };
}
