// Which sentences are spoken, by whom, and in which file. Used by the game, by tools/voice and by the test.

import { SWAPS } from '../story/seasons.js';
import { spoken } from '../story/moments.js';
import { ANSWER, phonetic } from '../radio/callsigns.js';

const VOICES = { mentor: 'gerti', dispatch: 'leitstelle' };
/** Women speak with a woman's voice, men with a man's: the test checks the pitch of every recording. */
export const GENDER = { gerti: 'f', moser: 'f', mitzi: 'f', jakob: 'm', petek: 'm', reiter: 'm', leitstelle: 'm', seewalden: 'f', hamburg: 'f', hochau: 'm', wien: 'm', neighbour1: 'f', neighbour2: 'm', neighbour3: 'm', neighbour4: 'f' };
export const PITCH = { f: [170, 320], m: [70, 165] }; // Hz, median
const BY_NAME = [['Moser', 'moser'], ['Jakob', 'jakob'], ['Petek', 'petek']];
// Residents and helpers stand in front of you, except in these dialogs, where they call on the radio.
const CALLS = ['blankets', 'lift'];

/** -> [{ id, text, voice, radio }], file: voice/<id>.mp3 */
export function voiceLines({ DIALOGS, REQUESTS, FIELDS, TALK = {}, DOORS = [], OPENING, CLOSING = {}, ASIDES = {}, CONTACTS = {} }) {
  const list = [];
  const add = (id, text, voice, radio, door, stranger) => { if (!list.some((l) => l.text === text && l.voice === voice && l.radio === radio)) list.push({ id, text, voice, radio, ...(door ? { door } : {}), ...(stranger ? { stranger } : {}) }); }; // the same sentence is recorded once
  const who = (d) => VOICES[d.role] ?? BY_NAME.find(([name]) => d.speaker.includes(name))[1];
  for (const [id, d] of Object.entries(DIALOGS)) {
    const radio = d.role in VOICES || CALLS.includes(id);
    d.lines.forEach((text, i) => add(`${id}-${i}`, text, who(d), radio));
  }
  OPENING?.call.forEach((text, i) => add(`opening-${i}`, text, 'gerti', true));
  for (const [id, d] of Object.entries(CLOSING)) d.lines.forEach((text, i) => add(`${id}-${i}`, text, who(d), d.role in VOICES));
  for (const [id, text] of Object.entries(ASIDES)) add(id, text, 'gerti', true);
  for (const l of spoken()) add(l.id, l.text, l.voice, !!l.radio, false, l.voice !== 'gerti'); // strangers share the voices behind the doors
  for (const [id, r] of Object.entries(REQUESTS)) {
    const d = Object.values(DIALOGS).find((e) => e.hub === id);
    for (const q of r.questions ?? []) q.lines.forEach((text, i) => add(`${id}-${q.id}-${i}`, text, who(d), false));
  }
  // The dispatch centre on voice radio. day1.js puts its questions together from these sentences.
  [ANSWER.call, ...ANSWER.reports, ANSWER.bye].forEach((text, i) => add(`leitstelle-ham-${i}`, text, 'leitstelle', true));
  PHRASES.forEach((text, i) => add(`leitstelle-${i}`, text, 'leitstelle', true));
  for (const f of FIELDS) add(`leitstelle-${f.id}`, f.ask, 'leitstelle', true);
  for (const [name, topics] of Object.entries(TALK)) {
    for (const [topic, texts] of Object.entries(topics)) texts.forEach((text, i) => add(`${name}-${topic}-${i}`, text, name, false));
  }
  DOORS.forEach((d, i) => { if (d.voice) add(`door-${i}`, d.text, d.voice, false, true); });
  for (const [id, c] of Object.entries(CONTACTS)) c.turns.forEach((t, k) => t.lines.forEach((l, i) => { if (l.voice) add(`station-${id}-${k}-${i}`, l.text, l.voice, true); }));
  for (const l of [...list]) { const s = SWAPS.find((e) => e.from === l.text); if (s) list.push({ ...l, id: `${l.id}-mild`, text: s.to }); } // outside winter
  for (const l of list) { const say = phonetic(l.text); if (say !== l.text) l.say = say; } // callsigns are spelled
  return list;
}

/** Fixed sentences of the dispatch centre in src/story/day1.js; the test checks that they are still there. */
export const PHRASES = [
  'Hier Leitstelle. Senden Sie Ihre Meldung, kommen.',
  'Da fehlt uns noch etwas.',
  'Das ist uns noch nicht klar, bitte prüfen Sie es.',
];
