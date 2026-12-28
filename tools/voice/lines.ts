// Prints all spoken lines as JSON, for generate.py and check.py. With `en`: the English ones, for english.py.
if (process.argv[2] === 'en') await import('../../lang/node.ts');
const at = (file: string) => import(`../../src/${file}${process.argv[2] === 'en' ? '?lang=en' : ''}`);
const [day1, { CONTACTS }, { DOORS, TALK }, { GENDER, PITCH, voiceLines }] = await Promise.all(['story/day1-content.ts', 'story/station.ts', 'world/talk.ts', 'audio/voice-lines.ts'].map(at)) as [
  typeof import('../../src/story/day1-content.ts'), typeof import('../../src/story/station.ts'), typeof import('../../src/world/talk.ts'), typeof import('../../src/audio/voice-lines.ts')];
console.log(JSON.stringify(voiceLines({ ...day1, TALK, DOORS, CONTACTS }).map((l) => ({ ...l, range: PITCH[GENDER[l.voice as keyof typeof GENDER] as keyof typeof PITCH] }))));
