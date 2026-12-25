// The two films as lists of cuts. 100 beats a minute: one beat is 0.6 s or 18 pictures, so every cut after the title sits on a beat.
export const BEAT = 0.6;
export const FILMS = {
  quer: { w: 1920, h: 1080, css: [1280, 720], over: 4 / 3, cuts: [
    { scene: 'evening', len: 3.6 }, { scene: 'street', len: 2.4 }, { scene: 'outage', len: 4.2, set: { hits: [0.4, 1.6, 2.8] } }, { scene: 'stars', len: 2.8 }, { scene: 'dive', len: 8.0, take: 3, set: { long: 5.8 } },
    { scene: 'fire', len: 2.4 }, { scene: 'moser', take: 2, len: 3.6 }, { scene: 'climb', len: 2.4 }, { scene: 'node', len: 2.4 }, { scene: 'message', len: 3.6, take: 2 }, { scene: 'ambulance', len: 3.6 },
    { scene: 'station', take: 2, len: 2.4, css: '.cq-ui .hud{opacity:0!important}' }, { scene: 'thunder', len: 2.4 }, { scene: 'winter', len: 1.2 }, { scene: 'spring', len: 1.2 }, { scene: 'summer', len: 1.2 }, { scene: 'autumn', len: 1.2 }, { scene: 'helpers', len: 2.4 }, { scene: 'closing', len: 7.2 } ] },
  hoch: { w: 1080, h: 1920, css: [540, 960], over: 1, cuts: [
    { scene: 'outage', len: 4.8, set: { hits: [0.9, 2.1, 3.3] } }, { scene: 'dive', len: 9.0, take: 3, set: { long: 6.2 } },
    { scene: 'fire', len: 1.8 }, { scene: 'climb', len: 0.6 }, { scene: 'node', len: 1.2 }, { scene: 'message', len: 2.4 }, { scene: 'ambulance', len: 1.8, settle: 922 }, { scene: 'winter', len: 0.6 }, { scene: 'spring', len: 0.6 }, { scene: 'summer', len: 0.6 }, { scene: 'autumn', len: 0.6 }, { scene: 'closing', len: 5.4 } ] },
};
// What is written over the pictures: [from, to, kind, text, small line]. Kinds: gone (big, on the hit), line (lower left), title, end, call (what is spoken, only in the film for the phone).
FILMS.quer.text = [
  [0.7, 3.4, 'line', 'Ein ganz normaler Abend.'],
  [6.4, 7.5, 'gone', 'Kein Licht.'], [7.6, 8.7, 'gone', 'Kein Telefon.'], [8.8, 10.2, 'gone', 'Kein Internet.'],
  [18.6, 21.0, 'title'],
  [21.0, 23.4, 'line', 'Was Funk kann, wenn sonst nichts mehr geht.'],
  [31.8, 33.4, 'line high', 'PMR · CB · Mesh', 'ohne Lizenz'],
  [36.6, 39.0, 'line', 'Hilfe kommt.'],
  [39.0, 41.4, 'line top', 'Kurzwelle · Relais · QO-100', 'mit Amateurfunklizenz'],
  [43.8, 48.6, 'line', 'Vier Jahreszeiten. Jedes Spiel anders.'],
  [51.0, 58.2, 'end'],
];
FILMS.hoch.text = [
  [0.9, 2.0, 'gone', 'Kein Licht.'], [2.1, 3.2, 'gone', 'Kein Telefon.'], [3.3, 4.8, 'gone', 'Kein Internet.'],
  [4.9, 6.9, 'call', 'CQ, CQ.', 'Gerti, über Funk'], [6.9, 8.6, 'call', 'Hier ist Funkbrücke 1.', 'Gerti, über Funk'], [8.6, 11.1, 'call', 'Hört mich jemand?', 'Gerti, über Funk'],
  [11.4, 13.8, 'title'],
  [13.8, 17.3, 'line', 'Was Funk kann, wenn sonst nichts mehr geht.'], [19.8, 21.6, 'line', 'Hilfe kommt.'], [21.6, 24.0, 'line', 'Vier Jahreszeiten. Jedes Spiel anders.'],
  [24.0, 29.4, 'end'],
];
// Black between pictures: [from, to, darkness at from, darkness at to]
FILMS.quer.black = [[0, 0.7, 1, 0], [12.7, 13.0, 0, 1], [13.0, 13.7, 1, 0], [57.4, 58.17, 0, 1]];
FILMS.hoch.black = [[0, 0.3, 0.6, 0], [28.8, 29.37, 0, 1]];
/** Folder with the pictures of a cut. A new `take` keeps the older pictures. */
export const folder = (film, c) => `frames/${film}-${c.scene}${c.take ? '-' + c.take : ''}`;
export const length = (f) => f.cuts.reduce((a, c) => a + c.len, 0);
