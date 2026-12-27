export type QualityName = 'low' | 'medium' | 'high';
export type Quality = { name: QualityName; viewDistance: number; shadows: boolean; people: number; pixelRatio: number; snow: number };
export const LEVELS: Record<QualityName, Quality> = {
  low: { name: 'low', viewDistance: 700, shadows: false, people: 8, pixelRatio: 1.25, snow: 1500 },
  medium: { name: 'medium', viewDistance: 1400, shadows: true, people: 18, pixelRatio: 1.5, snow: 4000 },
  high: { name: 'high', viewDistance: 2600, shadows: true, people: 32, pixelRatio: 2, snow: 9000 },
};
export function pickQuality(params = new URLSearchParams()): Quality {
  const wanted = params.get('q') as QualityName;
  if (LEVELS[wanted]) return { ...LEVELS[wanted] };
  const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  return { ...(touch ? LEVELS.low : LEVELS.medium) };
}
