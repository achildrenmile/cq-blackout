// Prints all spoken lines as JSON, for generate.py and check.py.
import * as day1 from '../../src/story/day1-content.js';
import { PHRASES, voiceLines } from '../../src/audio/voice-lines.js';
console.log(JSON.stringify(voiceLines({ ...day1, PHRASES })));
