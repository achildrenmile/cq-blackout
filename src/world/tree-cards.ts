import * as THREE from 'three';
// Trees in the distance: flat cards with the picture of a whole tree (foliage.ts). They must be as bright as the models close by (trees.ts, props.ts), or the wood goes dark where they change.
export const COLS = 6; // the picture of all foliage: a spray, then every form as a whole tree
export const FAR_UV: [number, number] = [1.13 / COLS, 1.87 / COLS]; // no form fills the sides of its picture: narrower cards cost less
export const pack = (P: number[], N: number[], U: number[], C: number[], I: number[]) => { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]] as [string, number[], number][]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex([...I]); return g; };
/** Brightness of a distant tree by its form, so that it matches the model close by (measured in the game, docs/architecture.md): with leaves, and under snow. */
export const farTone = (form: number, snow: boolean) => (snow ? [.60, .90, .80, 1.35, .75] : [.80, .90, .70, .70, .85])[form];
/** Two or three crossed cards with the picture of a whole tree. Normals turn outwards, so one side catches the light and the other stays darker, but also up, as those of the branches close by do: most light comes from above.
 * The shade between the branches is in the picture already, so the foot of a card is hardly darker than its top. light: above 1 where the picture is darker than the branches it was made from. */
function cards(n: number, H: number, W: number, u0: number, u1: number, light: number, round: number, up: number, rise: number) {
  const P: number[] = [], N: number[] = [], U: number[] = [], C: number[] = [], I: number[] = [];
  for (let k = 0; k < n; k++) { const a = k * Math.PI / n + .3, c = Math.cos(a), s = Math.sin(a), b = P.length / 3; for (const y of [0, .5, 1]) for (const e of [-1, 0, 1]) { P.push(c * W * e, y * H, s * W * e); N.push(c * e * round - s * .2, up + rise * y, s * e * round + c * .2); U.push(u0 + (u1 - u0) * (e * .5 + .5), .995 - y * .99); const l = light * (.85 + .15 * y); C.push(l, l, l); } for (const o of [0, 1, 3, 4]) I.push(b + o, b + o + 1, b + o + 4, b + o, b + o + 4, b + o + 3); }
  return pack(P, N, U, C, I);
}
export const farSpruce = (low: boolean) => cards(low ? 2 : 3, 13, 3.3, .505, .995, 1.45, .5, .8, 0);
export const farLeaves = () => cards(2, 10, 3.7, ...FAR_UV, 1, .7, .3, .6);
