import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { EARLY, blend, createDaylight, isDay, toneOf, type LightName } from '../src/world/day2-light.ts';
const NAMES: LightName[] = ['night', 'dawn', 'sunrise', 'morning', 'noon', 'afternoon', 'gather', 'dusk'], DAY = NAMES.filter(isDay), SEASONS = ['winter', 'spring', 'summer', 'autumn'] as const, src = (f: string) => fs.readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8');
test('every name is either a step of the early morning or a daylight', () => { assert.deepEqual(NAMES.filter((n) => !isDay(n)), Object.keys(EARLY)); assert.equal(DAY.length, 5); });
test('the day has one brightest hour and ends with lamps on and no sun, in every season', () => {
  for (const s of SEASONS) {
    const t = DAY.map((n) => toneOf(n, s)), light = t.map((o) => o.power * Math.sin(o.sun[1] * Math.PI / 180) + o.soft); assert.equal(light.indexOf(Math.max(...light)), 1, s);
    assert.ok(t[2].front > t[1].front && t[3].front >= t[2].front, `${s}: the weather comes nearer`); assert.equal(t[4].power, 0); assert.equal(t[4].lamps, 1); assert.equal(t[1].torch, 0); assert.ok(t.every((o) => o.sun[1] >= 5), 'long shadows only as far as the shadow map reaches');
    for (const o of t) for (const c of [o.zenith, o.rim, o.lit, o.shade, o.storm, o.haze]) assert.ok(c.every((v) => v > 0 && v < 0.9), 'below the glow of lamps, which begins at 0.9');
  }
});
test('between two lights everything changes evenly', () => { const a = toneOf('noon', 'winter'), b = toneOf('dusk', 'winter'), m = blend(a, b, .5); assert.deepEqual(blend(a, b, 0), a); assert.equal(m.soft, (a.soft + b.soft) / 2); assert.equal(m.haze[2], (a.haze[2] + b.haze[2]) / 2); });
test('the pieces of the shaders of the night that the day exchanges are still there', () => {
  const sky = src('sky.ts'), air = src('look-air.ts'), city = src('city.ts');
  for (const p of ['uniform samplerCube open', 'c = mix(min(c,', 'float d = length(w.xz);', 'haze * 1.']) assert.ok(sky.includes(p), p); assert.equal(sky.split('c += vec3(1.0, 0.93, 0.82) *').length, 4, 'snow, rain, hail'); assert.equal([...sky.matchAll(/\bc = vec3\([\d., ]+\);/g)].length, 3);
  for (const p of ['c = glow;', '* k * 0.20']) assert.ok(air.includes(p), p); for (const p of ['vec3 streetGlow(vec3 r){', '), sky, up); }']) assert.ok(city.includes(p), p);
});
test('the street by day keeps a shader that the graphics card accepts', () => {
  const day = createDaylight({ scene: {}, renderer: {}, quality: { name: 'low' } } as never), road = { onBeforeCompile(_s: unknown) {} }, wall = { onBeforeCompile(_s: unknown) {} }, shader = { uniforms: {} as Record<string, unknown>, fragmentShader: '#define STANDARD\nvoid main() {\nfloat roughnessFactor = gRough;\n}' };
  day.panes(wall as never, road as never); road.onBeforeCompile(shader); assert.ok('dullK' in shader.uniforms); assert.match(shader.fragmentShader, /max\(gRough, 0\.82\), dullK\)/);
  for (const l of shader.fragmentShader.split('\n')) assert.ok(l.indexOf('#') < 1, `a # has to be the first on its line, or no street is drawn: ${l}`);
});
