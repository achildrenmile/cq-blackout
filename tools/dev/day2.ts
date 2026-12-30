// What the four players of day two share: one browser, the way into the game, the end. morning.ts, midday.ts, afternoon.ts and evening.ts each play their section alone;
// day.ts plays them one after the other in the same browser, as one day.
import '../../lang/node.ts';
import { SEASONS, weatherChoices } from '../../src/core/climate.ts';
import type { Season } from '../../src/core/events.ts';
import { human, sleep, type Human } from './human.ts';
import { CARRY, listen } from './listen.ts';
import type { Part } from '../../src/story/day2-whole.ts';
const E = process.env, [tag, size, dev, port = 5460] = process.argv.slice(2), [w, h] = (size ?? '1280x720').split('x').map(Number), mobile = dev === 'mobile', en = E.CQ_LANG === 'en';
/** Phones held both ways, from the smallest on, tablets and a PC. */
export const SIZES = [[844, 390], [667, 375], [740, 360], [568, 320], [932, 430], [844, 340], [390, 664], [360, 640], [1024, 768], [768, 1024], [1280, 720]];
export const seat = { w, h, mobile, en, read: !!E.CQ_READ, T: (de: string, e: string) => (en ? e : de), whole: false, g: null as Human | null, problems: new Set<string>(), times: [] as [Part, number][], hear: '' };
let ears: Awaited<ReturnType<typeof listen>> | null = null;
/** A new sentence is on the screen. CQ_HEAR=1 waits until it has been spoken, CQ_READ=1 `ms`; otherwise nobody waits. -> true: the dialog has gone on by itself, look again. */
export async function hearOut(ms: number) { if (ears) return ears.wait(ms); if (seat.read) await sleep(ms); return false; }
/** The browser. A section that is played alone begins in the menu with what is remembered in the address, in a whole day only the first one does. */
export async function sit(part: Part, known: Record<string, string | undefined>, hear = '') {
  const first = !seat.g, query = new URLSearchParams(Object.entries({ day: '2', part, season: E.CQ_SEASON ?? 'winter', weather: E.CQ_WEATHER, operator: E.CQ_OPERATOR ?? 'free', lang: en ? 'en' : 'de', ...known }).filter((e): e is [string, string] => e[1] !== undefined)); if (seat.whole) query.delete('part'); if (E.CQ_MENU) for (const k of ['day', 'season', 'weather', 'operator']) query.delete(k);
  seat.hear = hear; const g = seat.g ??= await human({ w, h, mobile, tag, url: `http://127.0.0.1:${port}/${en ? 'en.html' : ''}?${query}`, q: E.CQ_Q ?? (mobile ? 'low' : 'medium') }); if (first && E.CQ_HEAR) ears = await listen(g, en); if (first && E.CQ_ON && E.CQ_SOUND) await g.b.cmd('Page.addScriptToEvaluateOnNewDocument', { source: CARRY }); if (first) await g.open(); if (first && E.CQ_MENU) await choose(g); if (hear) await g.ev(hear); return { g, first };
}
/** Day, season and weather in the menu; each choice loads the town anew. */
async function choose(g: Human) {
  const of = await import(`../../src/core/climate.ts${en ? '?lang=en' : ''}`) as { SEASONS: typeof SEASONS; weatherChoices: typeof weatherChoices }, season = (E.CQ_SEASON ?? 'winter') as Season, weather = E.CQ_WEATHER ?? 'live';
  await g.must(seat.T('Neues Spiel', 'New game')); await sleep(400);
  for (const [group, label] of [[seat.T('Tag', 'Day'), seat.T('Zweiter Tag', 'Second day')], ...(E.CQ_OPERATOR === 'ham' ? [[seat.T('Wer funkt', 'Who is on the radio'), seat.T('Mit Amateurfunkprüfung', 'With an amateur licence')]] : []), [seat.T('Jahreszeit', 'Season'), of.SEASONS[season].label], [seat.T('Wetter', 'Weather'), of.weatherChoices(season).find(([id]) => id === weather)![1]]]) {
    await g.ev(`(()=>{document.querySelectorAll('[data-want]').forEach((e)=>e.removeAttribute('data-want'));[...document.querySelectorAll('.title [role=group][aria-label="${group}"] button')].find((e)=>e.textContent.replace(/\\u00ad/g,'').trim().startsWith(${JSON.stringify(label)}))?.setAttribute('data-want','')})()`);
    if (!(await g.hit('[data-want]'))) seat.problems.add(`menu: "${label}" cannot be chosen`); await sleep(1500); await g.ready(); await sleep(600);
  }
  await g.shot('chosen'); await g.must(seat.T('Zurück', 'Back')); const now = await g.ev<{ day: boolean; season: string; weather: string }>(`({day:!!__cq.today,season:__cq.climate.season,weather:__cq.climate.weather})`); g.log('MENU', JSON.stringify(now)); if (!now.day || now.season !== season || now.weather !== weather) seat.problems.add(`menu: ${JSON.stringify(now)}`);
}
/** The sounds and the weather of the section, as far as they are noticed. */
const heard = new Set<string>();
export async function notice() { if (ears) for (let i = 0; i < 200 && await seat.g!.ev<boolean>(`window.__takes?.busy&&!document.querySelector('.dialog').offsetParent`).catch(() => false); i++) await sleep(100); for (const n of await seat.g!.ev<string[]>(`[...(__cq.noises?.board.names??[]),'weather '+__cq.weather.state]`).catch(() => [])) heard.add(n); }
/** The next section is played, or the picture is dark before it. */
export async function gone(part: Part) {
  if (E.CQ_JOINTS || E.CQ_LATER) { // CQ_JOINTS=1 closes the page as soon as the next section is saved and before it is played, and goes on. CQ_LATER=low: only before the afternoon, which goes on in this quality
    const joint = await seat.g!.ev<boolean>(`(()=>{const at=sessionStorage.getItem('joint');if(at){sessionStorage.removeItem('joint');return true}window.__joint??=setInterval(()=>{const s=window.__cq?.today?.save();if(s&&s.story===null&&(${!!E.CQ_JOINTS}||s.part==='afternoon')&&sessionStorage.getItem('jointDone')!==s.part){sessionStorage.setItem('jointDone',s.part);sessionStorage.setItem('joint',s.part);const q=${JSON.stringify(E.CQ_LATER ?? '')},u=new URL(location.href);if(q&&s.part==='afternoon'){u.searchParams.set('q',q);location.href=u.href}else location.reload()}},20);return false})()`).catch(() => false);
    if (joint) { const g = seat.g!; await g.ready(); if (!(await g.hit(seat.T('Fortsetzen', 'Continue')))) seat.problems.add(`no "continue" after ${part}`); await sleep(4000); if (seat.hear) await g.ev(seat.hear); const now = await g.ev<Part>('__cq.today?.part'); g.log('JOINT', part, '->', now); if (now === part) seat.problems.add(`still ${part} after a reload at its end`); return now !== part; }
  }
  await notice();
  const now = await seat.g!.ev<Part>('__cq.today?.part').catch(() => part); if (now === part) return false; if (!E.CQ_FAST) await seat.g!.shot(`title-${now}`); return true;
}
/** Closes the page and goes on as a person does, without anything in the address that names the section. */
export async function reload(problems: Set<string>, key: string) { const g = seat.g!; await g.b.cmd('Page.reload'); await g.ready(); if (!(await g.hit(seat.T('Fortsetzen', 'Continue')))) problems.add(`no "continue" in ${key}`); await sleep(1100); if (seat.hear) await g.ev(seat.hear); }
/** The report of a section; alone it is the end. */
export async function rise(part: Part, seconds: number, took: string, fps: number[], problems: Set<string>, note: string) {
  const g = seat.g!, sorted = fps.filter((f) => f > 0).sort((a, b) => a - b); g.log('TIME', part, `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`, took); g.log('FPS', sorted[0], 'median', sorted[sorted.length >> 1]);
  g.log('HEARD', part, [...heard].join(', ')); heard.clear(); seat.times.push([part, seconds]); for (const e of await g.broken().catch(() => [])) problems.add(e); for (const p of problems) seat.problems.add(`${part}: ${p}`); console.log(part, note); if (seat.whole && part !== 'evening') return;
  if (part === 'evening') { await sleep(2500); await g.ready(); const left = await g.ev<{ save: string | null; title: boolean }>(`({save:localStorage.getItem('cq-save2') ?? localStorage.getItem('cq-test-save2'),title:!!document.querySelector('.title').offsetParent})`); if (left.save) seat.problems.add('a save is left over'); if (left.title === !!E.CQ_ON) seat.problems.add(E.CQ_ON ? 'the menu is in the way after day two' : 'not back in the menu'); }
  if (ears) { const { wrong, heard: lines, cut, missing } = await ears.report(); for (const t of wrong) seat.problems.add(`voice: ${t}`); console.log(`VOICES ${lines.length} heard to their end; broken off: ${cut.join(' ') || 'none'}\nNOT ON THIS WAY ${missing.join(' ')}`); }
  for (const e of g.b.bad) seat.problems.add(`error: ${e.slice(0, 300)}`); const all = seat.times.reduce((n, [, t]) => n + t, 0); if (seat.whole) console.log('WHOLE DAY', (all / 60).toFixed(1), 'minutes:', seat.times.map(([p, t]) => `${p} ${(t / 60).toFixed(1)}`).join(', '));
  if (E.CQ_ON) { ears = null; return; }
  console.log(seat.problems.size ? `PROBLEMS ${seat.problems.size}\n${[...seat.problems].join('\n')}` : 'OK'); g.close(); process.exit(seat.problems.size ? 2 : 0);
}
