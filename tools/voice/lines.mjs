// Prints all spoken lines as JSON, for generate.py and check.py.
import * as day1 from '../../src/story/day1-content.js';
import { CONTACTS } from '../../src/story/station.js';
import { DOORS, TALK } from '../../src/world/talk.js';
import { GENDER, PITCH, voiceLines } from '../../src/audio/voice-lines.js';
console.log(JSON.stringify(voiceLines({ ...day1, TALK, DOORS, CONTACTS }).map((l) => ({ ...l, range: PITCH[GENDER[l.voice]] }))));
