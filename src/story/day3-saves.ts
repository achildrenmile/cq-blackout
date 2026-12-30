// What lies in the browser when somebody comes to day three or leaves it: nothing of it is lost without a question, and nobody is told that others did what he may have done himself.
import { goesOn3 } from './day3-whole.ts';
import type { Season, Settings } from '../core/events.ts';

/** A day three that somebody is in the middle of. After the last answer only its last page is left, and that is no loss. */
export const inDay3 = (save: unknown) => goesOn3(save) && !(save.story as { over?: boolean } | null)?.over;
/** Up to 0.7.0 days two and three had only two seasons and a weather of their own, and the choice for the first evening was put aside in the settings. */
export type OldSettings = Partial<Settings> & { firstSeason?: Season; firstWeather?: string };
/** Now one season and one weather hold for all days: what was put aside is the choice again, unless somebody is in the middle of day two or three (waits), whose season then stays. On the first evening it had come back already. */
export function oneChoice({ firstSeason, firstWeather, ...s }: OldSettings, waits: boolean): Partial<Settings> {
  return (s.day ?? 1) === 1 || waits ? s : { ...s, ...(firstSeason ? { season: firstSeason } : {}), ...(firstWeather ? { weather: firstWeather } : {}) };
}
/** Up to 0.6.0 the end of day two left no result behind. Asked once, before anything of day three has been written: had day two been chosen here before? */
export const choseTwo = (s: OldSettings, save2: unknown) => s.day === 2 || !!s.firstSeason || !!save2;
