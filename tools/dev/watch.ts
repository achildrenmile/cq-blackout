// Looks over the shoulder of mission.ts: is the evening going on, is every text in the chosen language, does a script fail? Says so in plain words and leaves <tag>-state.json.
import fs from 'node:fs'; import { sleep } from './cdp.ts';
import type { Human } from './human.ts';
const STUCK = 180; // seconds in which nothing new comes; the longest wait in a good evening is about 30
/** What has to happen next, for the message when it does not. */
const EXPECTED: Record<string, string> = {
  title: 'the title, a new game and the opening', intro: 'Gerti hears the player after the talk key was held', request: 'whoever waits outside the Leuchtturm says what is needed', compose: 'the first message is written on the form',
  send1: 'the call stays unanswered down in the town, so that Gerti gives advice', advice: 'Gerti explains the mesh node', climb: 'the player gets the node and arrives on the Föhrenkogel', place: 'the node is set up and finds the network',
  return: 'the player calls the dispatch centre', send2: 'the dispatch centre acknowledges the first message', dispatch: 'the other two emergencies come in, are written and sent, and the dispatch centre acknowledges them',
  arrival: 'whoever waits hears the good news, the light comes back and the help arrives', done: 'the end page and the card open',
};
// Words that only one of the two languages has. Nearly every sentence contains one. The names of licences and map sources are English in both.
const word = (list: string) => new RegExp(`(?<!\\p{L})(?:${list})(?!\\p{L})`, 'iu');
const WORDS = { de: word('und|nicht|ist|der|das|ein|eine|einen|wir|ich|auf|für|von|zum|zur|sie|kein|keine|noch'), en: word('the|and|you|is|are|with|we|of|your|for|to|at|from|has|have|not|it') }, SOURCES = /©|CC BY|CC0|licen[cs]e|lizenz/i;
// Everything that shows that the evening goes on, without clock and metres: they change also when it stands still. The way counts in steps of 20 m.
type Look = { state: string; goal?: string; dialog?: string; form?: string; step?: string; messages?: string; scene?: string | false; end?: boolean; way?: number | null; lang?: string; radio?: string };
const LOOK = `(()=>{const c=window.__cq,D=document,ui=D.querySelector('.cq-ui'),t=(q)=>{const e=D.querySelector(q);return e?.offsetParent?e.innerText.split('\\n')[0]:''};if(!c?.ready||!ui)return null;const s=c.story.snapshot();
 return {state:s.started||s.state!=='intro'?s.state:'title',goal:t('.objective'),dialog:t('.dialog .line'),form:t('.form header > span'),step:s.build?.step,messages:Object.entries(s.req).map(([k,r])=>k+': '+r.status).join(', '),scene:c.closing.playing&&c.closing.shot,end:!!D.querySelector('.end .box')?.offsetParent,way:c.way?Math.round(c.way.length/20):null,lang:D.documentElement.lang,radio:t('.radio-text'),lines:ui.innerText.split('\\n').filter(Boolean)}})()`;

export function watch(g: Human, { tag, lang }: { tag: string; lang: 'de' | 'en' }) {
  const other = lang === 'de' ? 'en' : 'de', seen = new Set(), wrong = new Set(), right = new Set(); let now: Look = { state: 'title' }, since = Date.now(), over = false;
  const soon = (job: Promise<unknown>) => Promise.race([job, sleep(20000)]).catch(() => null); // a browser that hangs must not hold up the message
  async function fail(reason: string) {
    if (over) return; over = true; clearInterval(timer);
    await sleep(process.env.CI ? 2500 : 300); await soon(g.shot('failed')); const story = await soon(g.ev('__cq.story.snapshot()'));
    fs.writeFileSync(`${tag}-state.json`, JSON.stringify({ reason, expected: EXPECTED[now.state], now, story, wrongLanguage: [...wrong], errors: g.b.bad, console: g.errs() }, null, 1));
    const lines = [`FAIL at step "${now.state}": ${reason}`, `  expected: ${EXPECTED[now.state]}`, `  goal on the screen: ${now.goal || 'none'}`, ...(now.dialog ? [`  said last: ${now.dialog}`] : []), ...(now.radio ? [`  on the radio: ${now.radio}`] : []), ...(now.messages ? [`  messages: ${now.messages}`] : []), ...[...new Set(g.b.bad)].slice(0, 5).map((e) => `  error: ${e.slice(0, 400)}`)];
    console.log(lines.join('\n')); g.close(); process.exit(1);
  }
  let busy = false; const timer = setInterval(async () => {
    if (Date.now() - since > STUCK * 1000) { fail(`nothing new for ${STUCK} s`); return; }
    if (busy) return; busy = true; const l = await g.ev<(Look & { lines: string[]; radio: string }) | null>(LOOK).catch(() => null); busy = false; if (!l) return; // a page that is loading
    const { lines, radio, ...rest } = l, key = JSON.stringify(rest); now = { ...rest, radio }; // what the radio shows holds the time of day, so it proves nothing
     if (!seen.has(key)) { seen.add(key); since = Date.now(); }
    for (const t of lines) { if (WORDS[lang].test(t)) right.add(t); else if (WORDS[other].test(t) && !SOURCES.test(t) && !wrong.has(t)) { wrong.add(t); g.log(`WRONG LANGUAGE (${other} in ${lang}):`, t); } }
  }, 700);
  return {
    fail,
    /** The evening is over: was it also free of errors, and in one language? */
    async done() {
      const bad = [g.b.bad.length && `${g.b.bad.length} errors in the page`, now.lang !== lang && `the page says it is in "${now.lang}", not in "${lang}"`, wrong.size && `${wrong.size} texts are not in "${lang}": ${[...wrong].slice(0, 5).map((t) => `"${t}"`).join(', ')}`,
        right.size < 40 && `only ${right.size} texts were recognised as "${lang}", so the check of the language has seen too little`].filter(Boolean);
      if (bad.length) return fail(`the evening came to its end, but: ${bad.join('; ')}`);
      if (over) return; over = true; clearInterval(timer); console.log(`OK, played from the title to the end. ${right.size} texts in "${lang}", none in "${other}", no script errors.`); g.close();
    },
  };
}
