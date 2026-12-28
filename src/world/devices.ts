// The four devices the player carries: sizes in metres, where screen, print and lamp sit. Shared by the worker (hand-mesh.ts) and the page (hand.ts). Pure.
// x to the right, y up, z towards the player; 0, 0 is where the middle of the palm lies. Sizes come from real devices, see docs/assets.md. No brand is copied.
import type { ModeId } from '../radio/propagation.ts';
import { HANDHELD, type DeviceId } from '../radio/operators.ts';
/** What stands on a key, and where. */
type Key = [text: string, x: number, y: number];
/** Something flat on the front, metres: its middle, width and height. */
export type Plate = { x: number; y: number; z: number; w: number; h: number };
/** text: with the height of the letters. */
export type Print = Plate & { text: [string, number, number, number][]; ink: string };
export type Device = { w: number; h: number; front: number; back: number; y: number; screen: Plate & { px: [number, number] }; led: [number, number, number]; print: Print };
export type Wear = 'full' | 'half' | 'bare';
const row = (text: string, x: number, y: number, step: number) => [...text].map((t, i): Key => [t, x + i * step, y]);
export const KEYBOARD: { step: number; w: number; h: number; rows: Key[] } = { step: .0064, w: .0056, h: .0056, rows: [...row('QWERTZUIOP', -.0288, -.0135, .0064), ...row('ASDFGHJKL', -.0288, -.0207, .0064), ['←', .0288, -.0207], ['alt', -.0288, -.0279], ...row('YXCVBNM', -.0224, -.0279, .0064), ['?', .0224, -.0279], ['↵', .0288, -.0279]] };
export const KEYPAD = [['1', '2', '3', 'A'], ['4', '5', '6', 'B'], ['7', '8', '9', 'C'], ['*', '0', '#', 'D']].flatMap((r, j) => r.map((t, i): Key => [t, -.0156 + i * .0104, +.0010 - j * .0077]));
export const DEVICES: Record<DeviceId, Device> = {
  // 56 x 100 x 30 mm, the antenna is part of the case
  pmr: { w: .056, h: .100, front: .0150, back: .0150, y: .004, screen: { x: 0, y: .0275, z: .0176, w: .0270, h: .0190, px: [270, 190] }, led: [.0190, .0455, .0156], print: { x: 0, y: .0085, z: .0186, w: .044, h: .012, text: [['−', -.0130, .0085, .0080], ['MENU', 0, .0085, .0031], ['+', .0130, .0085, .0080]], ink: '#1a1405' } },
  // 72 x 115 x 20 mm, landscape screen of 57 x 43 mm over a ball and a small keyboard
  mesh: { w: .072, h: .115, front: .0100, back: .0100, y: .0110, screen: { x: 0, y: .0375, z: .0108, w: .0576, h: .0432, px: [320, 240] }, led: [.0305, .0634, .0104], print: { x: 0, y: -.0232, z: .0126, w: .066, h: .030, text: [...KEYBOARD.rows.map(([t, x, y]): Print['text'][number] => [t, x, y, t.length > 1 ? .0032 : .0046])], ink: '#dff6ee' } },
  // 70 x 140 x 32 mm, two knobs, long antenna on a socket
  cb: { w: .070, h: .140, front: .0160, back: .0170, y: .0180, screen: { x: 0, y: .0610, z: .0186, w: .0420, h: .0225, px: [320, 171] }, led: [.0262, .0800, .0168], print: { x: 0, y: .0345, z: .0196, w: .056, h: .012, text: [['CH −', -.0195, .0345, .0036], ['CH 9', -.0065, .0345, .0036], ['SQ', .0065, .0345, .0038], ['CH +', .0195, .0345, .0036]], ink: '#f2ead8' } },
  // 52.5 x 104.5 x 31 mm, display, sixteen keys, one large knob
  ham: { w: .0525, h: .1045, front: .0155, back: .0155, y: .0130, screen: { x: 0, y: .0335, z: .0176, w: .0360, h: .0190, px: [320, 169] }, led: [.0180, .0560, .0158], print: { x: 0, y: -.0106, z: .0181, w: .044, h: .034, text: KEYPAD.map(([t, x, y]): Print['text'][number] => [t, x, y, .0052]), ink: '#dfe9f2' } },
};
export const deviceOf = (mode: string | undefined) => HANDHELD[mode as ModeId]?.device ?? 'pmr';
/** What the player wears on the hands: 'full' gloves in winter, 'half' (without fingertips) on a cold evening in spring and autumn, otherwise nothing. `before` keeps it from changing to and fro. */
export function handwear(season: string, temp: number, before: Wear | null = null): Wear {
  if (season === 'winter') return 'full'; if (season === 'summer') return 'bare';
  return temp <= (before === 'half' ? 7.5 : 6) ? 'half' : 'bare';
}
/** Everything that can be worn in a season, for the worker. */
export const wearsOf = (season: string): Wear[] => (season === 'winter' ? ['full'] : season === 'summer' ? ['bare'] : ['bare', 'half']);
