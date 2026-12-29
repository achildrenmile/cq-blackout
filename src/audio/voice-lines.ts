// Which sentences are spoken, by whom, and in which file. Used by the game, by tools/voice and by the test.

import { LANG } from '../core/lang.ts';
import { CHOICES, OTHER_FIRST, VARIANTS } from '../story/day1-content.ts';
import { REPORTS, SWAPS } from '../story/seasons.ts';
import { INCIDENTS, byGerti } from '../story/incidents.ts';
import { spoken } from '../story/moments.ts';
import { ANSWER, phonetic } from '../radio/callsigns.ts';
import type { Case, Contact, Field, Snatch, Spoken, Talk } from '../story/types.ts';

const VOICES: Record<string, string> = { mentor: 'gerti', dispatch: 'leitstelle' };
/** Women speak with a woman's voice, men with a man's: the test checks the pitch of every recording. */
export const GENDER: Record<string, 'm' | 'f'> = { wallner: 'm', kern: 'f', sommer: 'f', lackner: 'm', gerti: 'f', moser: 'f', mitzi: 'f', jakob: 'm', petek: 'm', reiter: 'm', leitstelle: 'm', seewalden: 'f', hamburg: 'f', hochau: 'm', wien: 'm', neighbour1: 'f', neighbour2: 'm', neighbour3: 'm', neighbour4: 'f', air1: 'f', air2: 'm', driver1: 'm', driver2: 'm' };
export const PITCH = { f: [170, 320], m: [70, 165] }; // Hz, median
const BY_NAME = [['Moser', 'moser'], ['Jakob', 'jakob'], ['Petek', 'petek'], ['Wallner', 'wallner'], ['Kern', 'kern'], ['Sommer', 'sommer'], ['Lackner', 'lackner'], ['Berger', 'wallner'], ['Fink', 'sommer']]; // the last two borrow a voice of the same kind of case: both are never heard in one evening;
const KNOWN_AIR: Record<string, number> = { seewalden: 1, hochau: 1 }; // the player can meet them at the station too
/** Written, but not yet recorded: the game shows these sentences and stays silent. Take an id out as soon as its file is there; the test watches both. German only: the English recordings are made all at once. */
export const PENDING: string[] = [];

/** pending: not recorded yet. stranger: may share a voice with somebody else. say: how it is spelled for the recording. door: heard through wood. */
export type VoiceLine = { id: string; text: string; voice: string; radio: boolean; door?: boolean; stranger?: boolean; pending?: boolean; /** Days two and three: a question on the radio panel after the player has spoken himself, see saying-lines.ts. */ asks?: boolean; say?: string; /** What stands on the screen if the signal is weak and letters are missing; the recording is whole. */ shown?: string; /** How well it comes in, below 0.9 the voice tears off. */ quality?: number };
/** What day1-content.ts offers, and what people say in the street (world/talk.ts). */
export type Script = {
  DIALOGS: Record<string, Talk>; REQUESTS: Record<string, Case>; FIELDS: Field[];
  OPENING?: { call: string[] }; CLOSING?: Record<string, Spoken>; ASIDES?: Record<string, string>; HAIL?: Record<string, string>; NIGHT?: Record<string, string>;
  TRAFFIC?: Record<string, Snatch[][]>; TRUCKER?: { text: string; voice: string } | null; CONTACTS?: Record<string, Contact>;
  TALK?: Record<string, Record<string, string[]>>; DOORS?: { text: string; voice?: string }[];
};

/** -> [{ id, text, voice, radio }], file: voice/<id>.mp3 */
export function voiceLines({ DIALOGS, REQUESTS, FIELDS, TALK = {}, DOORS = [], OPENING, CLOSING = {}, ASIDES = {}, CONTACTS = {}, HAIL = {}, NIGHT = {}, TRAFFIC = {}, TRUCKER = null }: Script) {
  const list: VoiceLine[] = [];
  const add = (id: string, text: string, voice: string, radio: boolean, door?: boolean, stranger?: boolean) => { if (!list.some((l) => l.text === text && l.voice === voice && l.radio === radio)) list.push({ id, text, voice, radio, ...(door ? { door } : {}), ...(stranger ? { stranger } : {}) }); }; // the same sentence is recorded once
  const who = (d: Spoken) => VOICES[d.role] ?? d.voice ?? BY_NAME.find(([name]) => d.speaker.includes(name))![1];
  const onAir = (d: Talk) => d.role === 'radio-call' || (!!d.hub && REQUESTS[d.hub].arrives?.how === 'text'); // residents and helpers stand in front of you, except when they call
  for (const [id, d] of Object.entries(DIALOGS)) {
    const radio = d.role in VOICES || onAir(d);
    d.lines.forEach((text, i) => add(`${id}-${i}`, text, who(d), radio));
  }
  OPENING?.call.forEach((text, i) => add(`opening-${i}`, text, 'gerti', true));
  for (const [id, d] of Object.entries(CLOSING)) d.lines.forEach((text, i) => add(`${id}-${i}`, text, who(d), d.role in VOICES));
  for (const [id, text] of Object.entries(ASIDES)) add(id, text, 'gerti', true);
  for (const l of spoken()) add(l.id, l.text, l.voice, !!l.radio, false, l.voice !== 'gerti'); // strangers share the voices behind the doors
  const weather = (id: string, text?: string) => { const words = text && byGerti(text); if (words) add(`weather-${id}`, words, 'gerti', true); };
  for (const [id, i] of Object.entries(INCIDENTS)) for (const k of ['warn', 'start', 'hill', 'end'] as const) weather(`${id}-${k}`, (i as Partial<Record<typeof k, string>>)[k]);
  for (const [id, text] of Object.entries(REPORTS)) weather(id, text);
  for (const [id, r] of Object.entries(REQUESTS)) {
    const d = Object.values(DIALOGS).find((e) => e.hub === id)!;
    for (const q of r.questions ?? []) q.lines.forEach((text, i) => add(`${id}-${q.id}-${i}`, text, who(d), onAir(d)));
    for (const k of ['meet', 'news', 'slow', 'later'] as const) if (r[k]) add(`${k}-${id}`, r[k], 'gerti', true);
    for (const [k, text] of Object.entries(r.hail ?? {})) add(`hail-${id}-${k}`, text, 'gerti', true);
    if (r.patience) add(`wait-${id}`, r.patience, who(d), true);
    if (r.call) [...r.call.cry, r.call.cut, ...r.call.pleas, r.call.window].forEach((text, i) => add(`call-${id}-${i}`, text, who(d), true));
  }
  for (const [k, c] of Object.entries(CHOICES.pick)) add(`pick-${k}`, c.say, 'gerti', true);
  for (const [k, c] of Object.entries(CHOICES.power)) add(`power-${k}`, c.say, 'jakob', true);
  for (const [id, text] of Object.entries(HAIL)) add(`hail-${id}`, text, 'gerti', true);
  for (const [id, text] of Object.entries(NIGHT)) add(`night-${id}`, text, 'jakob', true);
  for (const [mode, all] of Object.entries(TRAFFIC)) all.forEach((talk, k) => talk.forEach((l, i) => { if (l.voice) add(`air-${mode}-${k}-${i}`, l.text, l.voice, true, false, !(l.voice in KNOWN_AIR)); })); // strangers share the voices behind the doors
  if (TRUCKER) add('air-trucker', TRUCKER.text, TRUCKER.voice, true, false, true);
  // The dispatch centre on voice radio. day1.ts puts its questions together from these sentences.
  [ANSWER.call, ...ANSWER.reports, ANSWER.bye].forEach((text, i) => add(`leitstelle-ham-${i}`, text, 'leitstelle', true));
  PHRASES.forEach((text, i) => add(`leitstelle-${i}`, text, 'leitstelle', true));
  for (const f of FIELDS) add(`leitstelle-${f.id}`, f.ask, 'leitstelle', true);
  for (const [name, topics] of Object.entries(TALK)) {
    for (const [topic, texts] of Object.entries(topics)) texts.forEach((text, i) => add(`${name}-${topic}-${i}`, text, name, false));
  }
  DOORS.forEach((d, i) => { if (d.voice) add(`door-${i}`, d.text, d.voice, false, true); });
  for (const [id, c] of Object.entries(CONTACTS)) c.turns.forEach((t, k) => t.lines.forEach((l, i) => { if (l.voice) add(`station-${id}-${k}-${i}`, l.text, l.voice, true); }));
  for (const [id, c] of Object.entries(CONTACTS)) c.tune?.loop.forEach((text, i) => add(`station-${id}-loop-${i}`, text, c.turns.flatMap((t) => t.lines).find((l) => l.voice)!.voice!, true));
  for (const l of [...list]) { const s = SWAPS.find((e) => e.from === l.text); if (s) list.push({ ...l, id: `${l.id}-mild`, text: s.to }); } // outside winter
  // The same case with other numbers, and an evening that begins with somebody else (story/draw.ts).
  const more = (id: string, l: VoiceLine, text: string) => { if (!list.some((e) => e.text === text && e.voice === l.voice && e.radio === l.radio)) list.push({ ...l, id, text }); };
  for (const l of [...list]) { for (const all of Object.values(VARIANTS)) all.forEach((v, i) => { if (Object.hasOwn(v.swap, l.text)) more(`${l.id}-v${i + 1}`, l, v.swap[l.text]); }); if (Object.hasOwn(OTHER_FIRST, l.text)) more(`${l.id}-other`, l, OTHER_FIRST[l.text]); }
  if (LANG === 'de') for (const l of list) if (PENDING.includes(l.id)) l.pending = true;
  for (const l of list) { const say = phonetic(l.text); if (say !== l.text) l.say = say; } // callsigns are spelled
  return list;
}

/** Fixed sentences of the dispatch centre in src/story/day1.ts; the test checks that they are still there. */
export const PHRASES = [
  'Hier Leitstelle. Senden Sie Ihre Meldung, kommen.',
  'Da fehlt uns noch etwas.',
  'Das ist uns noch nicht klar, bitte prüfen Sie es.',
  'Wir hören Sie gut, kommen.',
  'Wir hören Sie nur schwach, kommen.',
];
