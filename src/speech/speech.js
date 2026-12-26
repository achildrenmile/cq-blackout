// The switch "Selbst sprechen (Test)": loads a recogniser once the player wants it, holds the microphone only while a message is due, and hands the story what was understood.
// In: speech:want { what: 'on' | 'load' | 'off' }, speech:key { on, short }, radio:state. Out: speech:state { state, text, keep, quiet }, speech:on { on }, speech:heard { heard, short }.
// Whatever fails ends in the state 'failed': speaks() is false, and the story offers its buttons as always.
import { ENGINES } from './engines.js';
import { openMic } from './mic.js';
import { understand } from './understand.js';
import { WHO } from './words.js';

const LONGEST = 30000; // one message, then the key is taken as released
const SAY = {
  ready: 'Bereit. Halte beim Durchgeben der Meldung die Sprechtaste und sprich.',
  load: 'Die Spracherkennung konnte nicht geladen werden. Du sendest wie bisher mit der Taste.',
  mic: 'Kein Mikrofon gefunden. Du sendest wie bisher mit der Taste.',
  refused: 'Das Mikrofon ist nicht erlaubt. Du sendest wie bisher mit der Taste.',
  broken: 'Die Spracherkennung antwortet nicht mehr. Du sendest wie bisher mit der Taste.',
};

/** request(id): the case in the words of this evening. base: where the big files lie. mic, engines: for tests. */
export function createSpeech(bus, { engine: wish, streets, request, base = 'speech/', mic: ask = openMic, engines = ENGINES }) {
  const kind = engines[wish] ?? engines[DEFAULT], mb = Math.round(kind.bytes / 1e6);
  let state = 'off', engine = null, mic = null, opening = null, turn = 0, talk = null, due = null;
  const tell = (now, text = '', more = {}) => { state = now; bus.emit('speech:state', { state, text, ...more }); };
  const drop = () => { mic?.close(); mic = null; };
  function fail(why, more) { turn++; engine?.close(); engine = null; drop(); const open = talk; talk = null; tell('failed', SAY[why], more); if (open) bus.emit('speech:heard', { heard: null, short: true }); }
  const reason = (e) => (['NotAllowedError', 'SecurityError'].includes(e?.name) ? 'refused' : 'mic');
  /** One microphone at a time, and none that comes too late. */
  async function open() {
    if (mic?.live) return mic; drop(); opening ??= ask().finally(() => { opening = null; }); const got = await opening;
    if (state === 'off' || state === 'failed') { got.close(); throw new DOMException('', 'AbortError'); } return (mic = got);
  }
  async function load(again) {
    const mine = ++turn; tell('loading', `Wird geladen, 0 % von ${mb} MB`); let shown = 0;
    try {
      const made = await kind.make({ base, streets, progress: (k) => { const p = Math.round(k * 100); if (mine === turn && p !== shown) { shown = p; tell('loading', p < 100 ? `Wird geladen, ${p} % von ${mb} MB` : 'Wird vorbereitet …'); } } });
      if (mine !== turn) { made.close(); return; } engine = made;
    } catch (e) { if (mine === turn) { console.warn('speech', e); fail('load', { keep: again ? undefined : false, quiet: again }); } return; }
    if (!again) { tell('loading', 'Dein Browser fragt jetzt nach dem Mikrofon.'); try { await open(); if (mine !== turn) return; } catch (e) { if (mine === turn) fail(reason(e), { keep: false }); return; } }
    tell('ready', SAY.ready, { keep: true }); if (mic) engine.prepare(mic.rate); if (due) ready(); else drop();
  }
  /** A message will be spoken: the microphone is opened before the key goes down, or the first word would be lost. */
  async function ready() { try { const m = await open(); if (!due && !talk) drop(); else if (!talk) engine?.prepare(m.rate); } catch (e) { if (state === 'ready') fail(reason(e)); } }

  async function down() {
    if (state !== 'ready' || talk) return; const mine = talk = { up: false, short: false };
    bus.emit('speech:on', { on: true });
    try { const m = await open(); if (talk !== mine) return; if (!mine.up) { mine.on = true; engine.start(m.rate); m.record((s) => engine?.feed(s)); mine.timer = setTimeout(() => up(), LONGEST); return; } } catch (e) { if (talk === mine) fail(reason(e)); return; }
    talk = null; bus.emit('speech:heard', { heard: null, short: true }); // the key was up before the microphone was there
  }
  async function up(short = false) {
    const mine = talk; if (!mine || mine.up) return; mine.up = true; clearTimeout(mine.timer); if (!mine.on) return;
    bus.emit('speech:on', { on: false }); const t = performance.now();
    try {
      await mic.pause(short ? 0 : undefined); if (talk !== mine) return; const text = await engine.stop(); if (talk !== mine) return; talk = null; if (!due) drop();
      if (short) { bus.emit('speech:heard', { heard: null, short: true }); return; }
      const id = due?.id ?? mine.id, r = request(id); bus.emit('speech:heard', { heard: r ? understand(text, r, id, { streets, asked: due?.asked }) : null, text, ms: performance.now() - t });
    } catch (e) { if (talk === mine) { console.warn('speech', e); fail('broken'); } }
  }

  bus.on('speech:want', ({ what }) => {
    if (what === 'off') { turn++; engine?.close(); engine = null; drop(); const open = talk; talk = null; tell('off', '', { keep: false }); if (open) bus.emit('speech:heard', { heard: null, short: true }); }
    else if (what === 'load') { if (state === 'asked' || state === 'failed') load(false); }
    else if (what === 'on' && !['loading', 'ready', 'asked'].includes(state)) tell('asked', `Dafür werden einmal ${mb} MB geladen, am besten im WLAN. Danach fragt der Browser nach dem Mikrofon. Die Aufnahme bleibt auf deinem Gerät und wird nicht gespeichert.`);
  });
  bus.on('speech:key', ({ on, short }) => { if (on) down(); else up(short); });
  bus.on('radio:state', (r) => {
    const was = due; if (!r.busy || r.phase !== 'message') due = ['call', 'message'].includes(r.phase) && r.current && WHO[r.current] && r.mode !== 'mesh' ? { id: r.current, asked: r.crib?.filter((c) => c.open).map((c) => c.id) } : null; // while he speaks everything stays as it is
    if (state !== 'ready') return; if (due && !was) ready(); else if (!due && was && !talk) drop();
  });
  for (const t of ['ui:start', 'ui:restart', 'end']) bus.on(t, () => { due = null; if (!talk) drop(); });
  return { /** The message of this case can be said. */ speaks: (id) => state === 'ready' && !!WHO[id], /** Switched on last time: from the cache, without a question. */ resume: () => load(true), get state() { return state; } };
}
export const DEFAULT = 'vosk-words';
