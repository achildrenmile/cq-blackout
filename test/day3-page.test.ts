// The last page of day three against what the player has really done: days by chance, watched from outside, never read from the memory. And the page of somebody whose day one was played before the browser kept its emergencies (0.5.1).
import test from 'node:test';
import assert from 'node:assert/strict';
import '../lang/node.ts';
import { createRng } from '../src/core/rng.ts';
import { NOTES, SAY as AFTERNOON } from '../src/story/day3-afternoon-content.ts';
import { PAGE } from '../src/story/day3-evening-content.ts';
import { pageOf } from '../src/story/day3-evening.ts';
import { memory3Of, type Loose3 } from '../src/story/day3-memory.ts';
import { WORK_ID } from '../src/story/day3-section.ts';
import { createGame3, play3 } from './play-day3.ts';

const DAYS = 80, SENTENCES = ['heat', 'lamp', 'lift', 'water'];
test(`${DAYS} days by chance: the page says what was done, and nothing else`, () => {
  const seen = new Set<string>();
  for (let i = 1; i <= DAYS; i++) {
    const roll = createRng(500 + i), pick = <T>(...of: readonly T[]) => of[Math.floor(roll() * of.length)], yes = () => roll() < 0.5;
    const played = { one: yes(), two: yes() }, before = { first: pick('water', 'node'), kofler: pick('trusts', 'honest', 'evasive'), nodes: pick('good', 'medium', 'poor') } as const, memory: Loose3 = { operator: pick('free', 'ham'), played, before };
    const g = createGame3({ season: pick('winter', 'summer'), roll, strays: yes(), clumsy: yes(), memory }), chosen: string[] = [], told: string[] = [], heard = new Set<string>(); let pulled = false;
    g.bus.on('dialog:choice', ({ id }) => { told.push(id); if (g.whole.part === 'forenoon' && SENTENCES.includes(id) && chosen.length < 2) chosen.push(id); }); g.bus.on('aside:say', ({ lines }) => { for (const l of lines) heard.add(l.text); }); g.bus.on('player:interact', ({ id }) => { if (id === WORK_ID && g.story.state === 'dawn-plugs') pulled = true; });
    play3(g); assert.equal(chosen.length, 2); const said = (id: string) => told.includes(id), not = (id: string, line: string) => (chosen.includes(id) ? [] : [line]), one = (a: string, b: string) => { assert.notEqual(said(a), said(b), `${a} or ${b}`); return said(a); };
    const hasty = heard.has(AFTERNOON['d3a-fast-0'].text) || heard.has(AFTERNOON['d3a-fast-1'].text), pressed = heard.has(NOTES.pressed);
    const page = pageOf(g.whole.now.result.memory, null), want = [
      played.one ? [PAGE.fox] : [PAGE.others], played.two ? [before.first === 'water' ? PAGE.water : PAGE.node, before.kofler === 'trusts' ? PAGE.shop : PAGE.board, before.nodes === 'good' ? PAGE.reached : PAGE.ran, PAGE.fourteen] : [PAGE.others],
      [PAGE.unknown, ...(pulled ? [PAGE.plugs] : []), ...not('lift', PAGE.lift), ...not('lamp', PAGE.lamp), ...not('heat', PAGE.heat), ...not('water', PAGE.coffee), one('honest', 'guess') ? PAGE.honest : PAGE.guess, one('toni', 'kofler') ? PAGE.toni : PAGE.kofler, hasty ? PAGE.hasty : PAGE.calm, PAGE.quarter, pressed ? PAGE.pressed : PAGE.waited, said('wash') ? PAGE.washed : PAGE.ladle, PAGE.bath],
    ]; assert.deepEqual(page.days.map((d) => d.lines), want, `day ${i}`); for (const l of want.flat()) seen.add(l);
  }
  for (const name of ['plugs', 'lift', 'lamp', 'heat', 'coffee', 'honest', 'guess', 'toni', 'kofler', 'hasty', 'calm', 'pressed', 'waited', 'washed', 'ladle'] as const) assert.ok(seen.has(PAGE[name]), `${name} never came up`);
});
test('a day one of 0.5.1 without its emergencies: the page has its last line and no gap', () => { assert.deepEqual(pageOf(memory3Of({ played: { one: true } }), null).days[0].lines, [PAGE.fox]); });
test('day two was played before its result was kept (0.6.0): nobody else has done it, and nothing is claimed about it', () => {
  const two = (played: Loose3['played']) => pageOf(memory3Of({ played }), null).days[1].lines; assert.deepEqual(two({ early: true }), [PAGE.fourteen]); assert.deepEqual(two({}), [PAGE.others]); assert.ok(two({ two: true, early: true }).length > 2, 'a result counts more than a trace');
});
