// Why the upper Stollenweg is cleared in the evening of day two, and so what lies there in the morning of day three. Both days read it here; the sentences stand with the days.
// Nobody is hurt, nobody was there, and it is never seen how it happens. What each reason means the next morning:
//   avalanche  snow has come down over the slope and the road
//   flood      the brook was over the road, mud, gravel and driftwood lie there; the slope has not moved
//   mud        the slope has come down, mud and stones lie there
//   gale       trees lie across the road, roof tiles are off; the slope has not moved
import { bySeason, type BySeason } from '../core/climate.ts';

export type NightReason = 'avalanche' | 'flood' | 'mud' | 'gale';
export const NIGHT: BySeason<NightReason> = { winter: 'avalanche', spring: 'flood', summer: 'mud', autumn: 'gale' };
export const nightReason = () => bySeason(NIGHT);
