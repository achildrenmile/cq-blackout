// What lies in the browser when somebody comes to day three or leaves it: nothing of it is lost without a question, and nobody is told that others did what he may have done himself.
import { goesOn3 } from './day3-whole.ts';
import type { Settings } from '../core/events.ts';

/** A day three that somebody is in the middle of. After the last answer only its last page is left, and that is no loss. */
export const inDay3 = (save: unknown) => goesOn3(save) && !(save.story as { over?: boolean } | null)?.over;
/** Season and weather of the first evening come back with it. Days two and three have only two seasons, and a weather of their own. */
export const firstEvening = (s: Partial<Settings>): Partial<Settings> => ({ day: 1, season: s.firstSeason ?? s.season, weather: s.firstWeather ?? s.weather });
/** Up to 0.6.0 the end of day two left no result behind. Asked once, before anything of day three has been written: had day two been chosen here before? */
export const choseTwo = (s: Partial<Settings>, save2: unknown) => s.day === 2 || !!s.firstSeason || !!save2;
