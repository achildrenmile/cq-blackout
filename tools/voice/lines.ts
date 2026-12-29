// Prints all spoken lines as JSON, for generate.py and check.py. With `en`: the English ones, for english.py. With `day2` or `day3`: those of that day. With `asks`: the questions after the player has spoken himself on days two and three (src/audio/saying-lines.ts).
const args = process.argv.slice(2), en = args.includes('en');
if (en) await import('../../lang/node.ts');
const at = (file: string) => import(`../../src/${file}${en ? '?lang=en' : ''}`);
const [day1, { CONTACTS }, { DOORS, TALK }, { GENDER, PITCH, voiceLines }] = await Promise.all(['story/day1-content.ts', 'story/station.ts', 'world/talk.ts', 'audio/voice-lines.ts'].map(at)) as [
  typeof import('../../src/story/day1-content.ts'), typeof import('../../src/story/station.ts'), typeof import('../../src/world/talk.ts'), typeof import('../../src/audio/voice-lines.ts')];
const { GENDER2, day2Lines } = await at('audio/day2-lines.ts') as typeof import('../../src/audio/day2-lines.ts'), { GENDER3, day3Lines } = await at('audio/day3-lines.ts') as typeof import('../../src/audio/day3-lines.ts'), { sayingLines } = await at('audio/saying-lines.ts') as typeof import('../../src/audio/saying-lines.ts'), sex = { ...GENDER, ...GENDER2, ...GENDER3 };
console.log(JSON.stringify((args.includes('asks') ? sayingLines() : args.includes('day3') ? day3Lines() : args.includes('day2') ? day2Lines() : voiceLines({ ...day1, TALK, DOORS, CONTACTS })).map((l) => ({ ...l, range: PITCH[sex[l.voice]] }))));
