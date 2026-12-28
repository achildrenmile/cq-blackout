import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { ANSWER, CALLS, phonetic } from '../src/radio/callsigns.ts';
import { CONTACTS } from '../src/story/station.ts';
import * as day1 from '../src/story/day1-content.ts';
import { TALK } from '../src/world/talk.ts';
import { voiceLines } from '../src/audio/voice-lines.ts';
import { morseUnits } from '../src/audio/audio.ts';

const CALL = /(?:DL\/)?OE0[A-Z]{3}(?:-\d{1,2})?/g;
const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const p = `${dir}/${f}`; return statSync(p).isDirectory() ? files(p) : /\.[jt]s$/.test(p) ? [p] : []; });

test('every callsign is OE0 with three letters, so none belongs to anybody', () => {
  for (const [who, c] of Object.entries(CALLS)) assert.match(c, /^(DL\/)?OE0[A-Z]{3}(-\d{1,2})?$/, who);
  assert.equal(new Set(Object.values(CALLS)).size, Object.keys(CALLS).length);
  for (const who of ['leitstelle', 'mitte', 'relais', 'seewalden', 'hochau', 'winlink', 'wetter']) assert.equal(CALLS[who as keyof typeof CALLS][3], 'X', `${who} is not one person`);
  for (const who of ['player', 'wien', 'hamburg', 'lienz', 'graz', 'wagen']) assert.notEqual(CALLS[who as keyof typeof CALLS].replace('DL/', '')[3], 'X', `${who} is one person`);
});

test('callsigns stand in one place only', () => {
  const src = new URL('../src', import.meta.url).pathname;
  for (const f of files(src)) if (!/callsigns\.[jt]s$/.test(f)) assert.doesNotMatch(readFileSync(f, 'utf8'), /\bOE\d[A-Z]{2,3}\b/, f);
});

test('in every amateur contact both sides give their callsign', () => {
  for (const [id, c] of Object.entries(CONTACTS)) {
    const theirs = c.speaker.match(CALL)![0], said = c.turns.flatMap((t) => [...t.lines.flatMap((l) => [l.text, l.screen ?? '']), ...(t.options ?? []).filter((o) => !o.wrong).map((o) => o.label)]);
    const quoted = said.join(' '); assert.ok(quoted.includes(theirs), `${id}: ${theirs}`); assert.ok(quoted.includes(CALLS.mitte), `${id}: ${CALLS.mitte}`);
    for (const call of quoted.match(CALL)!) assert.ok(Object.values(CALLS).includes(call), `${id}: ${call}`);
    for (const l of c.turns.flatMap((t) => t.lines)) if (l.morse) { assert.ok(!l.veiled || c.turns.some((t) => t.lines.some((e) => e.text.includes(`„${l.morse}“`))), `${id}: keyed but not shown: ${l.morse}`); morseUnits(l.morse).forEach((u) => assert.ok(Number.isFinite(u))); }
  }
});

test('nobody outside amateur radio uses a callsign', () => {
  const { ASIDES, CLOSING, DIALOGS, FIELDS, OPENING, REQUESTS } = day1;
  assert.doesNotMatch(JSON.stringify({ ASIDES, CLOSING, DIALOGS, FIELDS, OPENING, REQUESTS, TALK }), CALL);
});

test('callsigns are spelled when they are spoken', () => {
  assert.equal(phonetic(CALLS.leitstelle), 'Oscar Echo Null, X-Ray, Lima, Sierra');
  assert.equal(phonetic('73, DL/OE0HBK, Ende.'), '73, Delta Lima, Schrägstrich, Oscar Echo Null, Hotel, Bravo, Kilo, Ende.');
  for (const l of voiceLines({ ...day1, TALK, CONTACTS })) assert.equal(/OE0/.test(l.text), !!l.say, l.id);
  assert.equal(ANSWER.report(1), ANSWER.reports[0]); assert.equal(ANSWER.report(0.1), ANSWER.reports[2]);
});
