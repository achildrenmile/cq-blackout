// node day.ts <tag> <w>x<h> <pc|mobile> [port]: plays the whole second day in one go with real input, in a test build (CQ_DAY2=1). The environment is that of morning.ts, midday.ts, afternoon.ts and evening.ts together.
import { seat } from './day2.ts';
seat.whole = true;
for (const part of ['morning', 'midday', 'afternoon', 'evening']) await import(`./${part}.ts`);
