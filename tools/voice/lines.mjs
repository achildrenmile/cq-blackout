// Prints all spoken lines as JSON, for generate.py and check.py. With `en`: the English ones, for english.py.
if (process.argv[2] === 'en') await import('../../lang/node.mjs');
const at = (file) => import(`../../src/${file}${process.argv[2] === 'en' ? '?lang=en' : ''}`);
const [day1, { CONTACTS }, { DOORS, TALK }, { GENDER, PITCH, voiceLines }] = await Promise.all(['story/day1-content.js', 'story/station.js', 'world/talk.js', 'audio/voice-lines.js'].map(at));
console.log(JSON.stringify(voiceLines({ ...day1, TALK, DOORS, CONTACTS }).map((l) => ({ ...l, range: PITCH[GENDER[l.voice]] }))));
