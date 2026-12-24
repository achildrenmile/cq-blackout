export const LEVELS = {
  low: { name: 'low', viewDistance: 700, shadows: false, people: 8, pixelRatio: 1.25, snow: 1500 },
  medium: { name: 'medium', viewDistance: 1400, shadows: true, people: 18, pixelRatio: 1.5, snow: 4000 },
  high: { name: 'high', viewDistance: 2600, shadows: true, people: 32, pixelRatio: 2, snow: 9000 },
};
export function pickQuality(params = new URLSearchParams()) {
  const wanted = params.get('q');
  if (LEVELS[wanted]) return { ...LEVELS[wanted] };
  const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  return { ...(touch ? LEVELS.low : LEVELS.medium) };
}
