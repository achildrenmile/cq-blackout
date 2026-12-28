// Which Rocketbox avatar becomes which model, and how it is dressed for winter.
// r = [x0, y0, x1, y1] in texture space, top left origin.
type Rect = [x0: number, y0: number, x1: number, y1: number];
type Wool = { c: number; c2?: number };
/** src: file of the avatar, g: clips of a man or a woman, puff: padding of the coat in m, s: the texture an edit belongs to, tris: triangles of the finest level. Colours are 0xrrggbb. */
export type Look = {
  src: string; g: 'm' | 'f'; puff?: number; greyHair?: boolean; vest?: boolean; socks?: boolean; tint?: boolean; gloves?: number; chest?: number; white?: number; skin?: number[]; scarf?: Wool; beanie?: Wool; quality?: number; tris?: number; drop?: string[];
  erase?: { s: string; r: Rect; c?: number }[]; text?: { s: string; t: string; r: Rect; flip?: boolean; c?: string }[]; recolor?: { h: [from: number, to: number]; s?: number; v?: number; to: number; k?: number }[];
};
export const MODELS: Record<string, Look> = {
  resident: { src: 'Business_Female_02', g: 'f', puff: 0.014, greyHair: true, gloves: 0x3a2a2e, scarf: { c: 0x8d8478, c2: 0x5c4a52 }, quality: 80, tris: 5000 },
  helper: { src: 'Male_Adult_05', g: 'm', puff: 0.012, vest: true, gloves: 0x26282c, beanie: { c: 0x23303f }, scarf: { c: 0x2e3b33 }, text: [{ s: 'body', t: 'HELFER', r: [0.39, 0.24, 0.61, 0.30], flip: true, c: '#30363a' }] },
  medic: { src: 'Medical_Male_02', g: 'm', puff: 0.008, gloves: 0x2a2d33,
    erase: [{ s: 'body', r: [0.545, 0.48, 0.60, 0.55] }, { s: 'body', r: [0.82, 0.49, 0.882, 0.572] }, { s: 'body', r: [0.39, 0.28, 0.60, 0.337] }],
    text: [{ s: 'body', t: 'RETTUNG', r: [0.39, 0.275, 0.60, 0.337], flip: true }] },
  dispatcher: { src: 'Female_Adult_09', g: 'f', puff: 0.004, socks: true, chest: 0x3a4048, quality: 78, tris: 4600 },
  firefighter: { src: 'Fire_Male_01', g: 'm', puff: 0,
    erase: [{ s: 'body', r: [0.43, 0.215, 0.565, 0.265] }, { s: 'body', r: [0.395, 0.48, 0.45, 0.507] }, { s: 'body', r: [0.122, 0.565, 0.188, 0.65], c: 0x9a9a96 }, { s: 'body', r: [0.82, 0.565, 0.884, 0.65], c: 0x9a9a96 }],
    text: [{ s: 'body', t: 'FEUERWEHR', r: [0.40, 0.205, 0.60, 0.265], flip: true }], tris: 4600 },
  police: { src: 'Security_Female_01', g: 'f', puff: 0.010, drop: ['pistol'], gloves: 0x1c1e22,
    erase: [{ s: 'body', r: [0.42, 0.22, 0.578, 0.282] }, { s: 'body', r: [0.37, 0.46, 0.438, 0.503] }, { s: 'hat', r: [0.52, 0.74, 0.685, 0.85] }],
    text: [{ s: 'body', t: 'POLIZEI', r: [0.41, 0.215, 0.59, 0.285], flip: true }, { s: 'body', t: 'POLIZEI', r: [0.37, 0.462, 0.438, 0.5] }],
    recolor: [{ h: [0, 360], s: 0, v: 0, to: 0x40527c, k: 3.4 }] },
  man1: { src: 'Male_Adult_03', g: 'm', puff: 0.014, gloves: 0x1f1f22, scarf: { c: 0x3c4a5c, c2: 0x7d8790 }, tint: true },
  man2: { src: 'Male_Adult_04', g: 'm', puff: 0.016, gloves: 0x24262a, beanie: { c: 0x4a4e54 }, recolor: [{ h: [170, 330], s: 0.35, to: 0x3a3f46 }], tint: true },
  man3: { src: 'Delivery_Male_01', g: 'm', puff: 0.016, gloves: 0x2b2622, scarf: { c: 0x4a4438 }, tint: true },
  man4: { src: 'Male_Adult_02', g: 'm', puff: 0.018, gloves: 0x2a3038, beanie: { c: 0x6b2f2c, c2: 0xb9b2a4 }, recolor: [{ h: [20, 50], s: 0.12, v: 0.33, to: 0x4c5a68, k: 1.6 }], tint: true },
  woman1: { src: 'Female_Adult_07', g: 'f', puff: 0.014, gloves: 0x3b3030, beanie: { c: 0x9a8f80 }, scarf: { c: 0x7a3f38, c2: 0xa89a88 }, tint: true },
  woman2: { src: 'Female_Adult_14', g: 'f', puff: 0.012, gloves: 0x33363e, beanie: { c: 0x31475a, c2: 0xb8bec4 }, scarf: { c: 0x31475a }, tint: true },
};
