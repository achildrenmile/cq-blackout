// "Selbst sprechen": loads Vosk once the player wants it, opens the microphone with the key and closes it when the key goes up, and hands the story what was understood.
// Not part of the page: a file of its own, fetched by switch.ts when the switch is turned on. tools/speech.ts builds it and lists the files it loads (__SPEECH_FILES__).
// In: speech:want { what: 'on' | 'load' | 'off' }, speech:key { on, short }, radio:state. Out: speech:state { state, text, keep, quiet }, speech:on { on }, speech:live (the first sound has arrived: speak now), speech:heard { heard, short, said }.
// Days two and three have sayings of their own (sayings/, src/story/saying.ts): `say` in radio:state on the panel, say:state in a window. Of these only the ids of the options go on, in `said`.
// Private: sound goes from the microphone to the worker and is gone, the recognised words never leave up(): only the five answers of the form go to the story. No console, no storage, no address may get any of it (test/speech-private.test.ts).
// Whatever fails ends in the state 'failed': speaks() is false, and the story offers its buttons as always.
import type { Bus } from '../core/bus.ts';
import { LANG } from '../core/lang.ts';
import type { Case } from '../story/types.ts';
import type { FieldId, RadioState } from '../core/events.ts';
import { lies } from './files.ts';
import { openMic, rateOf } from './mic.ts';
import type { Mic } from './mic.ts';
import { SAYINGS } from './sayings/index.ts';
import { understanding } from './understand.ts';
import type { Ways, Words } from './understand.ts';
import { createVosk } from './vosk.ts';
import type { Engine, SpeechFiles } from './vosk.ts';
import * as WORDS from './words.ts'; // in the English game words-en.ts, tools/speech.ts sees to it

declare const __SPEECH_FILES__: SpeechFiles;
const { SAID } = WORDS as Words, { certain, grammar, hearParts, sayingGrammar, understand } = understanding(WORDS), vocabulary = (id: string) => (Object.hasOwn(SAYINGS, id) ? SAYINGS[id] : null), lang = LANG as keyof Ways;
const GERTI = 'gerti'; // the answer to her first call, and the call to the dispatch centre: any words will do, so the recogniser is not asked
const LONGEST = 30000; // one message, then the key is taken as released
const SAY = {
  ready: 'Bereit. Halte beim Durchgeben der Meldung die Sprechtaste, warte auf „Sprich jetzt“ und sprich.',
  load: 'Die Spracherkennung konnte nicht geladen werden. Lade die Seite neu und versuch es noch einmal. Bis dahin sendest du mit der Taste.',
  mic: 'Kein Mikrofon gefunden. Du sendest wie bisher mit der Taste.',
  refused: 'Das Mikrofon ist nicht erlaubt. Du sendest wie bisher mit der Taste.',
  broken: 'Die Spracherkennung antwortet nicht mehr. Du sendest wie bisher mit der Taste.',
};

const FILES = typeof __SPEECH_FILES__ === 'undefined' ? null : __SPEECH_FILES__; // { code, model: [parts] }, each { name, bytes, sha256 }
/** request(id): the case in the words of this evening. mic, rate, make, bytes, have: for tests. */
export type SpeechOptions = {
  streets: string[]; request: (id: string) => Case | undefined;
  mic?: () => Promise<Mic>; rate?: () => number; make?: (o: { progress: (k: number) => void }) => Promise<Engine>; bytes?: number; have?: () => Promise<unknown>;
};
export type Speech = ReturnType<typeof createSpeech>;
/** talk: from the key down until the answer is there. */
type Turn = { up: boolean; short: boolean; on?: boolean; id?: string; timer?: ReturnType<typeof setTimeout> };
/** What the player may say now. asked: the fields of the form that are still open. */
type Due = { id: string; asked?: FieldId[] } | null;
type State = 'off' | 'asked' | 'loading' | 'ready' | 'failed';
export function createSpeech(bus: Bus, { streets, request, mic: ask = openMic, rate = rateOf, make = (o) => createVosk({ files: FILES!, base: document.baseURI, ...o }), bytes = FILES! && [FILES!.code, ...FILES!.model].reduce((n, f) => n + f.bytes, 0), have = () => lies(FILES!.model) }: SpeechOptions) {
  const mb = Math.round(bytes / 1e6), big = Math.round((FILES?.unpacked ?? bytes) / 1e7) * 10, lists = new Map<string, string[]>();
  /** The phrases of a case, made once for each evening: the labels differ. */
  const list = (id: string) => { const v = vocabulary(id); if (v) { if (!lists.has(id)) lists.set(id, sayingGrammar(v, lang)); return lists.get(id)!; } const r = request(id), key = r && `${id} ${r.options.where.map((o) => o.label)}`; if (key && !lists.has(key)) lists.set(key, grammar(id, r, streets)); return lists.get(key!); };
  let state: State = 'off', engine: Engine | null = null, mic: Mic | null = null, opening: Promise<Mic> | null = null, turn = 0, talk: Turn | null = null, due: Due = null, panel: Due = null, inWindow: Due = null;
  type More = { keep?: boolean; quiet?: boolean };
  const tell = (now: State, text = '', more: More = {}) => { state = now; bus.emit('speech:state', { state, text, ...more }); };
  const drop = () => { mic?.close(); mic = null; };
  function fail(why: keyof typeof SAY, more?: More, e?: unknown) { turn++; engine?.close(); engine = null; drop(); const open = talk; clearTimeout(open?.timer); talk = null; tell('failed', SAY[why] + ((e as Error)?.name && why !== 'refused' ? ` [${(e as Error).name}]` : ''), more); if (open) bus.emit('speech:heard', { heard: null, short: true }); }
  const reason = (e: unknown) => (['NotAllowedError', 'SecurityError'].includes((e as Error)?.name) ? 'refused' : 'mic');
  /** One microphone at a time, and none that comes too late. */
  async function open() {
    if (mic?.live) return mic; drop(); opening ??= ask().finally(() => { opening = null; }); const got = await opening;
    if (state === 'off' || state === 'failed') { got.close(); throw new DOMException('', 'AbortError'); } return (mic = got);
  }
  async function load(again: boolean) {
    const mine = ++turn; tell('loading', `Wird geladen, 0 % von ${mb} MB`); let shown = 0;
    try {
      const made = await make({ progress: (k) => { const p = Math.round(k * 100); if (mine === turn && p !== shown) { shown = p; tell('loading', p < 100 ? `Wird geladen, ${p} % von ${mb} MB` : 'Wird vorbereitet …'); } } });
      if (mine !== turn) { made.close(); return; } engine = made;
    } catch (e) { if (mine === turn) { fail('load', { keep: again ? undefined : false, quiet: again }, e); } return; }
    if (!again) { tell('loading', 'Dein Browser fragt jetzt nach dem Mikrofon.'); try { await open(); if (mine !== turn) return; } catch (e) { if (mine === turn) fail(reason(e), { keep: false }, e); return; } }
    tell('ready', SAY.ready, { keep: true }); drop(); if (due) ready();
  }
  /** A message will be spoken: its words are put together before the key goes down. The microphone stays closed until then. */
  function ready() { if (due!.id === GERTI) return; try { engine!.prepare(rate(), list(due!.id)); } catch { /* it is tried again with the key */ } }

  async function down() {
    if (state !== 'ready' || talk) return; const mine: Turn = talk = { up: false, short: false };
    bus.emit('speech:on', { on: true });
    try { const m = await open(); if (talk !== mine) return; if (!mine.up) { mine.on = true; mine.id = due?.id; const free = mine.id === GERTI; if (!free) { engine!.prepare(m.rate, list(mine.id!)); engine!.start(m.rate); } let live = false; const t0 = performance.now();
      m.record((s) => { if (!live && (performance.now() - t0 > 400 || s.some((x) => x !== 0))) { live = true; bus.emit('speech:live', {}); } if (!free) engine?.feed(s); }); // some devices send nothing but zeros while they wake up
      mine.timer = setTimeout(() => up(), LONGEST); return; } } catch (e) { if (talk === mine) fail(reason(e), undefined, e); return; }
    talk = null; bus.emit('speech:heard', { heard: null, short: true }); // the key was up before the microphone was there
  }
  async function up(short = false) {
    const mine = talk; if (!mine || mine.up) return; mine.up = true; clearTimeout(mine.timer); if (!mine.on) return;
    bus.emit('speech:on', { on: false });
    try {
      await mic!.pause(short ? 0 : undefined); if (talk !== mine) return; const words = mine.id === GERTI ? [] : await engine!.stop(); if (talk !== mine) return; talk = null; drop(); /* with the microphone open an iPhone plays the answer too softly */
      if (short) { bus.emit('speech:heard', { heard: null, short: true }); return; }
      const id = mine.id!, v = vocabulary(id); if (v) { bus.emit('speech:heard', { heard: null, said: { id, parts: hearParts(certain(words, true), v, lang) } }); return; } const r = id === GERTI ? null : request(id); bus.emit('speech:heard', { heard: r ? understand(certain(words), r, id, { streets, asked: due?.asked }) : null });
    } catch (e) { if (talk === mine) fail('broken', undefined, e); }
  }

  bus.on('speech:want', ({ what }) => {
    if (what === 'off') { turn++; engine?.close(); engine = null; drop(); const open = talk; clearTimeout(open?.timer); talk = null; tell('off', '', { keep: false }); if (open) bus.emit('speech:heard', { heard: null, short: true }); }
    else if (what === 'load') { if (state === 'asked' || state === 'failed') load(false); }
    else if (what === 'on' && !['loading', 'ready', 'asked'].includes(state)) have().catch(() => null).then((there) => { if (state === 'loading' || state === 'ready') return; if (there) load(false); else question(); });
  });
  const question = () => tell('asked', `Deine Stimme wird nur auf deinem Gerät in Text umgewandelt. Nichts wird aufgenommen, gespeichert oder verschickt. Dafür werden einmal rund ${mb} MB geladen und im Browser gespeichert (entpackt rund ${big} MB), du kannst sie hier wieder löschen.`);
  bus.on('speech:key', ({ on, short }) => { if (on) down(); else up(short); });
  bus.on('radio:state', (r) => {
    if (r.say) panel = { id: r.say }; else if (r.free || r.reply) panel = r.free ? { id: GERTI } : null; else if (!r.busy || r.phase !== 'message') panel = ['call', 'message'].includes(r.phase) && r.current && SAID[r.current] && r.mode !== 'mesh' ? { id: r.current, asked: r.crib?.filter((c) => c.open).map((c) => c.id as FieldId) } : null; // while he speaks everything stays as it is
    turnTo();
  });
  bus.on('say:state', (w) => { inWindow = w && { id: w.id }; turnTo(); }); // a window lies over the panel
  function turnTo() { const was = due; due = inWindow ?? panel; if (state !== 'ready') return; if (due && !was) ready(); else if (!due && was && !talk) drop(); }
  for (const t of ['ui:start', 'ui:restart', 'end'] as const) bus.on(t, () => { due = panel = inWindow = null; if (!talk) drop(); });
  return { /** The message of this case can be said. */ speaks: (id: string | null) => state === 'ready' && (id === GERTI || !!SAID[id!] || !!vocabulary(id!)), /** Switched on last time: from what lies in the browser. If that is gone or belongs to another language, nothing is loaded without a new question. */ resume: () => have().catch(() => null).then((there) => (there ? load(true) : question())), get state() { return state; } };
}
