// node day.ts <tag> <w>x<h> <pc|mobile> [port]: plays the whole second day in one go with real input, in a test build (CQ_TEST=1) or the normal one. The environment is that of morning.ts, midday.ts, afternoon.ts and evening.ts together.
// CQ_MENU=1 chooses day, licence, season and weather (CQ_OPERATOR, CQ_SEASON, CQ_WEATHER) in the menu, as a person does, and not in the address. CQ_ON=1 goes straight on into day three and plays it with day3.ts in the same browser, whose environment then counts too.
import { seat } from './day2.ts';
seat.whole = true;
for (const part of ['morning', 'midday', 'afternoon', 'evening']) await import(`./${part}.ts`);
if (process.env.CQ_ON) await import('./day3.ts');
