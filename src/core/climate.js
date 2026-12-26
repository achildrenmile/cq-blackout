// Season and weather. The season is fixed while the world is built; the weather lives and changes while you play.
// Only what really happens in Auenbruck: the town lies in a basin with little wind. Fog and high fog come in autumn and winter,
// thunderstorms from spring to summer, heavy snow with lows over Italy. No fog in July. Short snow storms, hail and gusts come as incidents (src/story/incidents.js).
// `start` is the clock when the mission begins: always after dark, 45 minutes after the blackout.
export const SEASONS = {
  winter: { label: 'Winter', month: 'im Dezember', start: 17 * 60 + 20 },
  spring: { label: 'Frühling', month: 'im April', start: 20 * 60 + 50 },
  summer: { label: 'Sommer', month: 'im Juli', start: 22 * 60 + 10 },
  autumn: { label: 'Herbst', month: 'im Oktober', start: 19 * 60 + 20 },
};
/** Targets of one kind of weather: 0..1 each. `fall` is rain or snow, depending on the season. */
export const STATES = {
  clear: { cloud: 0.1, fall: 0, fog: 0, wind: 0.15, thunder: 0 },
  cloudy: { cloud: 0.7, fall: 0, fog: 0, wind: 0.35, thunder: 0 },
  wet: { cloud: 0.9, fall: 0.5, fog: 0.05, wind: 0.3, thunder: 0 },
  storm: { cloud: 1, fall: 1, fog: 0.1, wind: 1, thunder: 1 },
  heavy: { cloud: 1, fall: 1, fog: 0.4, wind: 0.45, thunder: 0 },
  fog: { cloud: 0.6, fall: 0, fog: 1, wind: 0.05, thunder: 0 },
};
/** Per season: names, temperature in the evening (°C) and what may follow, with weights. */
export const WEATHER = {
  winter: {
    clear: { label: 'Klar', temp: -7, next: { cloudy: 2, fog: 1 } }, cloudy: { label: 'Bewölkt', temp: -3, next: { wet: 3, clear: 1 } }, wet: { label: 'Schneefall', temp: -1, next: { heavy: 2, cloudy: 2 } },
    heavy: { label: 'Starker Schneefall', temp: 0, next: { wet: 1 } }, fog: { label: 'Nebel', temp: -4, next: { cloudy: 1 } },
  },
  spring: {
    clear: { label: 'Klar', temp: 6, next: { cloudy: 1 } }, cloudy: { label: 'Bewölkt', temp: 9, next: { wet: 3, clear: 1, storm: 1 } }, wet: { label: 'Regen', temp: 7, next: { cloudy: 1 } },
    storm: { label: 'Gewitter', temp: 8, next: { wet: 1 } },
  },
  summer: {
    clear: { label: 'Klar', temp: 21, next: { cloudy: 1 } }, cloudy: { label: 'Schwül', temp: 23, next: { storm: 3, wet: 1, clear: 1 } }, wet: { label: 'Regen', temp: 17, next: { clear: 1, cloudy: 1 } },
    storm: { label: 'Gewitter', temp: 16, next: { wet: 1 } },
  },
  autumn: {
    clear: { label: 'Klar', temp: 6, next: { fog: 2, cloudy: 1 } }, cloudy: { label: 'Bewölkt', temp: 10, next: { wet: 2, clear: 1 } }, wet: { label: 'Regen', temp: 9, next: { cloudy: 1, fog: 1 } },
    fog: { label: 'Nebel', temp: 5, next: { clear: 1, cloudy: 1 } },
  },
};
export const LIVE = 'live';
/** What can be chosen in the menu: changing weather first, then the kinds of the season. */
export const weatherChoices = (season) => [[LIVE, 'Wechselhaft'], ...Object.entries(WEATHER[season]).filter(([id]) => id !== 'cloudy').map(([id, w]) => [id, w.label])];

export const climate = { season: 'winter', weather: LIVE, snow: true, start: SEASONS.winter.start };

/** Called once before anything is built. Unknown or impossible choices become winter and changing weather. */
export function setClimate(season, weather) {
  const s = Object.hasOwn(SEASONS, season ?? '') ? season : 'winter', w = weather !== 'cloudy' && Object.hasOwn(WEATHER[s], weather ?? '') ? weather : LIVE;
  return Object.assign(climate, { season: s, weather: w, snow: s === 'winter', start: SEASONS[s].start });
}
/** 'HH:MM' of the blackout. */
export const blackoutTime = (c = climate) => clockText(c.start - 45);
export const clockText = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
