// Season and weather. Both are fixed while the world is built, so shaders and models only contain what is needed.
// `start` is the clock when the mission begins: always after dark, 45 minutes after the blackout.
export const SEASONS = {
  winter: { label: 'Winter', month: 'im Dezember', start: 17 * 60 + 20 },
  spring: { label: 'Frühling', month: 'im April', start: 20 * 60 + 50 },
  summer: { label: 'Sommer', month: 'im Juli', start: 22 * 60 + 10 },
  autumn: { label: 'Herbst', month: 'im Oktober', start: 19 * 60 + 20 },
};
export const WEATHER = {
  clear: { label: 'Klar' },
  wet: { label: 'Regen', winter: 'Schneefall' },
  fog: { label: 'Nebel' },
  storm: { label: 'Gewitter', winter: 'Schneesturm' },
};
export const weatherLabel = (weather, season) => WEATHER[weather][season] ?? WEATHER[weather].label;

export const climate = { season: 'winter', weather: 'wet', snow: true, rain: false, storm: false, fog: false, start: SEASONS.winter.start };

/** Called once before anything is built. Unknown values fall back to snowfall in winter. */
export function setClimate(season, weather) {
  const s = SEASONS[season] ? season : 'winter', w = WEATHER[weather] ? weather : 'wet', snow = s === 'winter';
  return Object.assign(climate, { season: s, weather: w, snow, fog: w === 'fog', storm: w === 'storm', rain: !snow && (w === 'wet' || w === 'storm'), start: SEASONS[s].start });
}
/** 'HH:MM' of the blackout. */
export const blackoutTime = (c = climate) => { const m = c.start - 45; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
