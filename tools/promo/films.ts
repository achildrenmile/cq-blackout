// The film as a list of cuts. 100 beats a minute: one beat is 0.6 s or 18 pictures, every cut sits on a beat.
// `quer` and `hoch` have the same cuts, the same sound and the same length; only the shape, the lettering and a few cameras differ.
export const BEAT = 0.6;
/** One scene in a film. set: goes into F in the page; css, more: rules for its interface; page: its size in CSS pixels; settle: steps before the first picture. */
export type Cut = { scene: string; len: number; take?: number; set?: { hits?: number[]; rings?: number[]; long?: number; lift?: number }; page?: number[]; css?: string; more?: string; settle?: number };
export type Line = [from: number, to: number, kind: string, text?: string, small?: string];
export type Film = { w: number; h: number; css: number[]; over: number; safe?: number[]; cuts: Cut[]; text?: Line[]; black?: [from: number, to: number, darkFrom: number, darkTo: number][] };
const CUTS: Cut[] = [
  { scene: 'evening', len: 2.4 }, { scene: 'street', len: 1.8 }, { scene: 'outage', len: 3.6, set: { hits: [0.3, 1.5, 2.7] } }, { scene: 'dive', len: 5.4, set: { long: 5.4 } },
  { scene: 'answer', len: 5.4 }, { scene: 'title', len: 1.8 }, { scene: 'moser', take: 2, len: 3.6 }, { scene: 'map', take: 2, len: 3.6 }, { scene: 'climb', len: 1.8 },
  { scene: 'raise', len: 1.8 }, { scene: 'gust', len: 2.4 }, { scene: 'green', len: 2.4 }, { scene: 'readback', take: 2, len: 4.2 }, { scene: 'stranger', take: 2, len: 4.2 },
  { scene: 'pmr', len: 1.2 }, { scene: 'cb', len: 1.2 }, { scene: 'mesh', len: 1.2 }, { scene: 'ham', len: 1.2 }, { scene: 'tuning', take: 2, len: 3.6 },
  { scene: 'birth', len: 1.2 }, { scene: 'farm', len: 1.2 }, { scene: 'cellar', len: 1.2 }, { scene: 'interpreter', len: 1.2 }, { scene: 'ambulance', len: 2.4 }, { scene: 'rise', len: 4.8 }, { scene: 'closing', len: 5.4 },
];
/** Second at which a scene begins. */
export const at = (name: string | undefined, cuts = CUTS) => { let t = 0; for (const c of cuts) { if (c.scene === name) return +t.toFixed(3); t += c.len; } throw new Error(name); };
// The story: shorter, for Instagram, Facebook and WhatsApp. Their own bars cover the top 270 and the bottom 380 of 1920 lines, so the interface of the game and all lettering stay between them.
const inner = (top: number, bottom = 20.3) => ` .cq-ui{top:${top}%!important;bottom:${bottom}%!important;height:auto!important;min-height:0!important} .cq-ui .look-layer, .cq-ui .map{background:none!important} .cq-ui .stick, .cq-ui .action{display:none!important}`;
const STORY: Cut[] = [
  { scene: 'outage', len: 3, set: { hits: [0.3, 1.2, 2.1], rings: [0, 900, 1150, 1700] } }, { scene: 'dive', len: 5.4, set: { long: 5.4 } }, { scene: 'answer', len: 5.4, more: inner(14.2) + ' .cq-ui .gauges, .cq-ui.radio-open .toasts{display:none!important} .cq-ui .objective{top:var(--t)!important} .cq-ui .toasts{top:calc(var(--t) + 96px)!important} .cq-ui .radio{max-height:calc(100% - 76px)!important;border-radius:16px!important}' }, { scene: 'title', len: 1.8 }, { scene: 'moser', len: 3.6 },
  { scene: 'map', len: 3.6, more: inner(27) + ' .cq-ui .map .box > header{display:none!important} .cq-ui .overlay.map{padding-top:0!important;padding-bottom:0!important}' }, { scene: 'raise', len: 1.8 }, { scene: 'green', len: 2.4 },
  { scene: 'readback', len: 4.2, page: [476, 846], more: inner(23.5) + ' .cq-ui .objective{display:none!important} .cq-ui .radio{border-radius:16px!important;border-width:1px!important;padding-bottom:14px!important}' }, { scene: 'stranger', len: 4.2, more: inner(14.2) + ' .cq-ui .objective{top:var(--t)!important}' },
  { scene: 'pmr', len: 1.2 }, { scene: 'cb', len: 1.2 }, { scene: 'mesh', len: 1.2, set: { lift: 0.1 } }, { scene: 'ham', len: 1.2 },
  { scene: 'birth', len: 1.2 }, { scene: 'cellar', len: 1.2 }, { scene: 'interpreter', len: 1.2 }, { scene: 'ambulance', len: 2.4 }, { scene: 'rise', len: 4.8 }, { scene: 'closing', len: 5.4 },
];
export const FILMS: Record<string, Film> = {
  quer: { w: 1920, h: 1080, css: [1280, 720], over: 4 / 3, cuts: CUTS },
  story: { w: 1080, h: 1920, css: [540, 960], over: 1, safe: [270, 380], cuts: STORY },
  hoch: { w: 1080, h: 1920, css: [540, 960], over: 1, cuts: CUTS.map((c) => c.scene === 'mesh' ? { ...c, take: 2 } : c.scene === 'stranger' ? { ...c, take: 3 } : c) },
};
/** Folder with the pictures of a cut. A new `take` keeps the older pictures. */
export const folder = (film: string, c: Pick<Cut, 'scene' | 'take'>) => `frames/${film}-${c.scene}${c.take ? '-' + c.take : ''}`;
export const length = (f: Film) => f.cuts.reduce((a, c) => a + c.len, 0);

// ---- what is written over the pictures: [from, to, kind, text, small line] --------------------------------------------
// Kinds: gone (big, on the hit), line (lower left), title, end, call (what is spoken; only in the upright film, which is often watched without sound; `high` where the panel of the game needs the lower half).
const span = (scene: string, from: number, to: number, ...rest: [kind: string, text?: string, small?: string]): Line => [at(scene) + from, at(scene) + to, ...rest], FREE = 'jeder darf, ohne Prüfung', HAM = 'Amateurfunk, mit Prüfung';
const LINES = [
  span('evening', 0.4, 2.3, 'line', 'Ein ganz normaler Abend.'),
  span('outage', 0.3, 1.4, 'gone', 'Kein Licht.'), span('outage', 1.5, 2.6, 'gone', 'Kein Telefon.'), span('outage', 2.7, 3.6, 'gone', 'Kein Internet.'),
  span('title', 0, 1.8, 'title'),
  span('climb', 0.1, 3.5, 'line top', 'Je höher, desto weiter reicht Funk.'),
  span('gust', 0.2, 2.2, 'line', 'Mast festhalten!'),
  span('pmr', 0, 1.2, 'line top plate', 'PMR', FREE), span('cb', 0, 1.2, 'line top plate', 'CB', FREE), span('mesh', 0, 1.2, 'line top plate', 'Mesh', FREE), span('ham', 0, 1.2, 'line top plate', '2 Meter, 70 Zentimeter', HAM),
  span('tuning', 0.1, 3.6, 'line top', 'Kurzwelle', HAM),
  span('birth', 0.1, 2.4, 'line', 'Zwölf Notfälle. Jedes Spiel anders.'),
  span('ambulance', 0.1, 2.4, 'line', 'Hilfe kommt.'),
  span('closing', 0, 5.4, 'end'),
];
/** The spoken lines: [scene, seconds after its cut, file, who, kind, cut out of the recording, words]. Kinds: r radio, n face to face, w lost in the noise, t tuned in. sound.py reads this as well. */
export const SPOKEN: [scene: string, after: number, file: string, who: string, kind: string, cut: [number, number] | null, words: string][] = [
  ['dive', 0.2, 'opening-0', 'Gerti, über Funk', 'r', null, 'An alle, an alle. Hier ist Funkbrücke 1. Hört mich jemand?'],
  ['answer', 2.0, 'intro-yes', 'Gerti, über Funk', 'r', null, 'Ja! Da ist wer! Ich hab schon geglaubt, mich hört keiner.'],
  ['moser', 0.05, 'moser-1', 'Frau Moser', 'n', null, 'Mein Vater braucht sein Insulin, und ich erreich niemanden.'],
  ['map', 0.05, 'adviceHam-1', 'Gerti, über Funk', 'r', null, 'Durch den Berg kommen wir nicht. Also gehen wir oben drüber.'],
  ['green', 1.25, 'placed-0', 'Gerti, über Funk', 'r', [0, 1.05], 'Da ist er!'],
  ['readback', 0.35, 'mesh-exact', 'Gerti, über Funk', 'r', [3.75, 6.5], 'Gesagt wird aus vierzehn schnell einundvierzig.'],
  ['stranger', 0, 'call-lift-1', 'Unbekannte Stimme', 'w', null, 'Da sind Leute drin! Drei Leute! Hört mich denn keiner?'],
  ['tuning', 0.1, 'station-ssb-loop-1', 'Station in Wien, Kurzwelle', 't', [0, 4.35], 'Bei uns sitzt das ganze Haus mit Taschenlampen im Stiegenhaus beisammen.'],
  ['cellar', 0.1, 'dispatchLift-0', 'Leitstelle, über Funk', 'r', null, 'Die Feuerwehr ist zum Sonnwendhof unterwegs.'],
  ['ambulance', 0.7, 'arriveInsulin-0', 'Frau Moser', 'n', [0, 1.4], 'Der Wagen ist da!'],
  ['rise', 0.1, 'arriveLift-1', 'Gerti, über Funk', 'r', null, 'Weißt, heut Abend hab ich ins Finstere gerufen, ob mich jemand hört. Und dann warst du da. Danke dir.'],
];
// In the wide film the lower left corner is free; at the top the line would cross barriers and antennas. Only the receiver fills the lower half.
FILMS.quer.text = LINES.map(([a, z, kind, ...rest]): Line => [a, z, rest[0] === 'Kurzwelle' ? kind : kind.replace(' top', '').replace(' plate', ''), ...rest]);
FILMS.hoch.text = [...LINES,
  span('dive', 0.35, 2.0, 'call', 'An alle, an alle.', 'Gerti, über Funk'), span('dive', 2.0, 5.2, 'call', 'Hier ist Funkbrücke 1. Hört mich jemand?', 'Gerti, über Funk'),
  span('moser', 0.1, 3.5, 'call', 'Mein Vater braucht sein Insulin, und ich erreich niemanden.', 'Frau Moser'),
  span('map', 0.15, 3.5, 'call head', 'Durch den Berg kommen wir nicht. Also gehen wir oben drüber.', 'Gerti, über Funk'),
  span('green', 1.3, 2.4, 'call', 'Da ist er!', 'Gerti, über Funk'),
  span('readback', 0.4, 3.4, 'call high', 'Gesagt wird aus vierzehn schnell einundvierzig.', 'Gerti, über Funk'),
  span('rise', 0.2, 4.0, 'call', 'Heut Abend hab ich ins Finstere gerufen, ob mich jemand hört.', 'Gerti, über Funk'), span('rise', 4.0, 4.8, 'call', 'Und dann warst du da.', 'Gerti, über Funk'),
];
const told = (scene: string, from: number, to: number, ...rest: [kind: string, text?: string, small?: string]): Line => [at(scene, STORY) + from, at(scene, STORY) + to, ...rest];
FILMS.story.text = [
  told('outage', 0.3, 1.1, 'gone', 'Kein Licht.'), told('outage', 1.2, 2.0, 'gone', 'Kein Telefon.'), told('outage', 2.1, 3.0, 'gone', 'Kein Internet.'),
  told('dive', 0.35, 2.0, 'call', 'An alle, an alle.', 'Gerti, über Funk'), told('dive', 2.0, 5.2, 'call', 'Hier ist Funkbrücke 1. Hört mich jemand?', 'Gerti, über Funk'),
  told('title', 0, 1.8, 'title'),
  told('moser', 0.1, 3.5, 'call', 'Mein Vater braucht sein Insulin, und ich erreich niemanden.', 'Frau Moser'),
  told('map', 0, 3.6, 'call head', 'Durch den Berg kommen wir nicht. Also gehen wir oben drüber.', 'Gerti, über Funk'),
  told('raise', 0.05, 2.9, 'line', 'Je höher, desto weiter reicht Funk.'),
  told('green', 1.3, 2.4, 'call', 'Da ist er!', 'Gerti, über Funk'),
  told('readback', 0.1, 4.2, 'call head', 'Gesagt wird aus vierzehn schnell einundvierzig.', 'Gerti, über Funk'),
  told('pmr', 0, 1.2, 'line top plate', 'PMR', FREE), told('cb', 0, 1.2, 'line top plate', 'CB', FREE), told('mesh', 0, 1.2, 'line top plate', 'Mesh', FREE), told('ham', 0, 1.2, 'line top plate', '2 Meter, 70 Zentimeter', HAM),
  told('birth', 0.05, 2.4, 'line top', 'Zwölf Notfälle. Jedes Spiel anders.'),
  told('cellar', 0.2, 2.4, 'call', 'Die Feuerwehr ist zum Sonnwendhof unterwegs.', 'Leitstelle, über Funk'),
  told('ambulance', 0.1, 2.4, 'line', 'Hilfe kommt.'),
  told('rise', 0.2, 4.0, 'call', 'Heut Abend hab ich ins Finstere gerufen, ob mich jemand hört.', 'Gerti, über Funk'), told('rise', 4.0, 4.8, 'call', 'Und dann warst du da.', 'Gerti, über Funk'),
  told('closing', 0, 5.4, 'end'),
];
// Black between pictures: [from, to, darkness at from, darkness at to]
for (const f of Object.values(FILMS)) { const end = length(f); f.black = [[0, 0.5, 1, 0], [end - 0.8, end - 0.03, 0, 1]]; }
FILMS.story.black = [[length(FILMS.story) - 0.3, length(FILMS.story) - 0.03, 0, 1]]; // it starts with the lights on, and the address stays to the end
/** For sound.py: node films.ts [quer|story] */
if (globalThis.process?.argv?.[1]?.endsWith('films.ts')) { const c = FILMS[process.argv[2] ?? 'quer'].cuts, has = (n: string) => c.some((e) => e.scene === n); console.log(JSON.stringify({ at: Object.fromEntries(c.map((e) => [e.scene, at(e.scene, c)])), total: +c.reduce((a, e) => a + e.len, 0).toFixed(3), hits: c.find((e) => e.scene === 'outage')!.set!.hits, spoken: SPOKEN.filter((e) => has(e[0])), tuned: 1.4 })); }
