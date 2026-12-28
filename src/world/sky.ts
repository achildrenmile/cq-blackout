import type { Season } from '../core/events.ts';
import { raw } from '../core/post.ts';
import type { Context } from '../core/context.ts';
import { climate } from '../core/climate.ts';
import { air } from '../core/weather.ts';
import * as THREE from 'three';
import { BASE_Y } from '../core/geo.ts';
import { PLACES } from './places.ts';
import { NOISE_GLSL } from './glsl.ts';
import { loadFar } from './crew.ts';
import { lampLight, lampColor } from './look-air.ts';
export const MOON_DIR = new THREE.Vector3(0.45, 0.52, 0.62).normalize(); // south-east, over the Karawanken
const SIDE = new THREE.Vector3(0, 1, 0).cross(MOON_DIR).normalize(), UPWARD = MOON_DIR.clone().cross(SIDE); // the axes of the shadow map
const HAZE = new THREE.Color(0x1a212d), NIGHT = new THREE.Color(0x1a212d), MIST = new THREE.Color(0x3a434f); // mist catches the light
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const SNOWLINE: Record<Season, [number, number]> = { winter: [900, 1550], spring: [1500, 2100], summer: [3500, 4000], autumn: [1900, 2500] };
// Broken snow clouds with moonlight in them; the same function hides the stars behind them.
const CLOUDS = NOISE_GLSL + `
uniform float cover; // lower edge of the clouds: smaller means more of them
float cloudAt(vec3 n){ vec2 p = n.xz / (max(n.y, 0.0) + 0.16); float d = fbm(p * 0.55 + vec2(3.7, 1.2)) * 0.62 + fbm(p * 1.9 + 8.0) * 0.26 + vnoise(p * 7.0) * 0.12; return smoothstep(cover, cover + 0.26, d + 0.10 * (1.0 - n.y)); }`;

/** The first light of day two. The sun is still under the horizon: below it a red strip, over it the edge of the coming clouds. dir: where it will rise. */
const DAWN = new THREE.Color(0x66717d), SUNUP: Partial<Record<Season, [number, number, number]>> = { winter: [0.85, 0, 0.53], summer: [0.85, 0, -0.53] };
const DAWN_GLSL = `uniform float dawn; uniform vec3 sunup; vec3 morning(vec3 c, vec3 d) { vec3 n = normalize(d); float h = max(n.y, 0.0), s = max(dot(normalize(vec3(n.x, 0.0, n.z) + 1e-5), sunup), 0.0), near = s * s;
  vec3 day = mix(vec3(0.17, 0.19, 0.22), vec3(0.07, 0.09, 0.13), smoothstep(0.0, 0.7, h)); float edge = 0.115 + 0.018 * sin(n.x * 23.0) + 0.012 * sin(n.z * 41.0 + 1.0) + 0.006 * sin(n.x * 57.0 + n.z * 31.0);
  day = mix(day, mix(vec3(0.95, 0.20, 0.06), vec3(0.62, 0.24, 0.13), smoothstep(0.02, 0.11, h)), near * (1.0 - smoothstep(edge - 0.03, edge + 0.02, h)) * dawn); day *= 1.0 - 0.45 * near * smoothstep(edge - 0.02, edge + 0.03, h) * (1.0 - smoothstep(0.35, 0.7, h));
  day *= 1.0 - 0.72 * dawn * smoothstep(0.35, 0.95, dot(normalize(vec3(n.x, 0.0, n.z) + 1e-5), vec3(-0.35, 0.0, 0.94))) * (1.0 - smoothstep(0.12, 0.6, h)); // the snow that comes from the south
  return mix(c, day, dawn) + c * dawn * 0.8; }`;

export type Sky = ReturnType<typeof createSky>;
export function createSky(ctx: Context) {
  const { scene, camera, quality, rng, bus } = ctx, [snow0, snow1] = SNOWLINE[climate.season], murk = { value: 30000 }, cover = { value: 0.6 };
  const early = climate.start < 12 * 60, dawn = { value: 0 }; // only the morning has a dawn, the sky of the evening stays as it is
  const fog = scene.fog = new THREE.FogExp2(HAZE, 1.6 / quality.viewDistance);
  const hemi = new THREE.HemisphereLight(0x8b99b0, climate.snow ? 0x3f444a : 0x262a26, climate.snow ? 0.8 : 1.5); scene.add(hemi);
  const moon = new THREE.DirectionalLight(0xc6d3ea, 1.75);
  moon.castShadow = quality.shadows;
  if (quality.shadows) { moon.shadow.mapSize.setScalar(2048); const c = moon.shadow.camera; c.left = c.bottom = -70; c.right = c.top = 70; c.near = 10; c.far = 420; moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.07; }
  scene.add(moon, moon.target);

  // Backdrop scene, drawn first with its own depth range: sky dome, stars, real mountains.
  const back = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 50, 90000);
  const dome: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial> = new THREE.Mesh(new THREE.SphereGeometry(80000, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { moon: { value: MOON_DIR }, haze: { value: NIGHT }, cover },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 d; uniform vec3 moon, haze; ${CLOUDS}
      void main(){ vec3 n = normalize(d); float h = clamp(n.y, 0.0, 1.0);
        vec3 c = mix(haze * 1.1, vec3(0.006, 0.010, 0.021), pow(h, 0.45)); float m = max(dot(n, moon), 0.0), k = cloudAt(n);
        c += vec3(0.30, 0.38, 0.52) * (pow(m, 500.0) * 0.5 + pow(m, 40.0) * 0.07);
        float disc = smoothstep(0.99985, 0.99991, m); c = mix(c, vec3(1.5, 1.45, 1.32) * (0.8 + 0.25 * vnoise(n.xy * 260.0)), disc);
        float thin = 1.0 - 0.75 * k; vec3 cl = vec3(0.021, 0.026, 0.037) * (0.7 + 0.6 * thin) + vec3(0.33, 0.37, 0.44) * thin * (pow(m, 14.0) * 0.30 + pow(m, 120.0) * 0.9);
        c = mix(c, cl, k * 0.94); c = mix(c, haze * 1.05, smoothstep(0.16, 0.0, n.y) * 0.85);
        if (n.y < 0.0) c = mix(c, ${climate.snow ? 'vec3(0.055, 0.066, 0.09)' : 'vec3(0.016, 0.018, 0.018)'}, smoothstep(0.0, -0.2, n.y)); // the ground, only in reflections
        c += (hash21(gl_FragCoord.xy) - 0.5) * 0.003;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  back.add(dome);
  const sp: number[] = [], sc: number[] = [];
  for (let i = 0; i < 1500; i++) {
    const a = rng() * 6.283, y = 0.05 + rng() * 0.95, r = Math.sqrt(1 - y * y), b = 0.10 + 0.9 * rng() ** 9;
    sp.push(Math.cos(a) * r * 70000, y * 70000, Math.sin(a) * r * 70000); const w = rng(); sc.push(b * (0.85 + 0.15 * w), b * 0.93, b * (1.05 - 0.2 * w));
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('tone', new THREE.Float32BufferAttribute(sc, 3));
  const stars = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px: { value: 1 }, cover, veil: { value: 0 } },
    vertexShader: `attribute vec3 tone; uniform float px, veil; varying vec3 c; ${CLOUDS} void main(){ vec3 n = normalize(position); c = tone * (1.0 - veil) * (1.0 - cloudAt(n)) * smoothstep(0.03, 0.30, n.y); gl_PointSize = px * (1.0 + 0.9 * tone.g); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: 'varying vec3 c; void main(){ gl_FragColor = vec4(c * 1.15, 1.0); ' + raw() + ' }' })); back.add(stars);
  // Hands shaders of the backdrop to the driver as soon as they are known, set up as the game draws them (see core/post.ts): it links them beside the loading, not in the first picture.
  const warm = () => { const r = ctx.renderer, old = r.getRenderTarget(), rt = quality.name === 'low' ? null : new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); r.setRenderTarget(rt); r.compile(back, cam); r.setRenderTarget(old); rt?.dispose(); };
  let base = 1; // light of the open sky, before the weather
  { // The clouds are painted twice into cube maps, broken and closed; the dome then only blends them. On high the sky also lights and mirrors.
    const r = ctx.renderer, old = r.toneMapping, high = quality.name === 'high'; r.toneMapping = THREE.NoToneMapping; stars.visible = false;
    if (high) { const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(back, 0, 50, 90000).texture; pm.dispose(); scene.environmentIntensity = 1.1; hemi.intensity = climate.snow ? 0.55 : 1.15; } base = hemi.intensity;
    const paint = (size: number, c: number) => { cover.value = c; const cube = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType }); new THREE.CubeCamera(50, 90000, cube).update(r, back); return { value: cube.texture }; };
    const open = paint(high ? 1536 : quality.name === 'low' ? 512 : 1024, 0.6), closed = paint(high ? 1024 : quality.name === 'low' ? 256 : 512, 0.2); r.toneMapping = old; stars.visible = true;
    dome.material.dispose(); dome.material = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { open, closed, haze: { value: HAZE }, cloud: { value: 0 }, fog: { value: 0 }, ...(early ? { dawn, sunup: { value: new THREE.Vector3(...SUNUP[climate.season] ?? [1, 0, 0]) } } : {}) }, vertexShader: dome.material.vertexShader,
      fragmentShader: `varying vec3 d; ${early ? DAWN_GLSL : ''} uniform samplerCube open, closed; uniform vec3 haze; uniform float cloud, fog; void main(){ vec3 c = mix(textureCube(open, d).rgb, textureCube(closed, d).rgb, cloud);${early ? ' c = morning(c, d);' : ''} c = mix(min(c, mix(vec3(9.0), haze * 2.2, fog)), haze, fog * (0.78 + 0.22 * smoothstep(0.5, 0.0, normalize(d).y))); c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.003; gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    warm();
  }

  loadFar().then(({ position, normal, index, ball }) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(normal, 3)); g.setIndex(new THREE.BufferAttribute(index, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(ball[0], ball[1], ball[2]), ball[3]);
    back.add(new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { moon: { value: MOON_DIR }, haze: { value: HAZE }, murk },
      vertexShader: 'varying vec3 n, w; void main(){ n = normal; w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `varying vec3 n, w; uniform vec3 moon, haze; uniform float murk;
        void main(){ float alt = w.y + ${BASE_Y.toFixed(1)}; vec3 N = normalize(n); float l = max(dot(N, moon), 0.0);
          float snow = smoothstep(${snow0.toFixed(1)}, ${snow1.toFixed(1)}, alt) * smoothstep(0.55, 0.85, N.y);
          vec3 c = mix(vec3(0.030, 0.040, 0.055), vec3(0.34, 0.41, 0.54), snow) * (0.28 + 1.1 * l);
          float d = length(w.xz); c = mix(c, haze * 1.15, 1.0 - exp(-d / murk));
          c = mix(c, haze * 1.25, 1.0 - smoothstep(20.0, 420.0, w.y));
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }))); warm();
  }).catch((e) => console.warn('mountain backdrop missing', e));

  // Snowfall: a box of flakes that wraps around the camera in the shader.
  const N = climate.snow ? quality.snow * 3 : 1, fp = new Float32Array(N * 3); for (let i = 0; i < fp.length; i++) fp[i] = rng();
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
  ctx.shelter = { value: new THREE.Vector4(0, 0, 1, 0) }; // entrance x, z and direction of the Leuchtturm: no snow in its rooms
  const flakes = new THREE.Points(fg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, gust: { value: 0 }, fall: { value: 0 }, drift: { value: 0 }, slant: { value: 0 }, eye: { value: new THREE.Vector3() }, px: { value: 1 }, look: { value: new THREE.Vector3() }, lampLight, lampColor, shelter: ctx.shelter },
    vertexShader: `uniform float t, px, fall, drift, gust; uniform vec3 eye, look; uniform vec4 shelter; uniform vec4 lampLight[5]; uniform vec3 lampColor[5]; varying float a; varying vec3 c;
      void main(){ vec3 B = vec3(44.0, 26.0, 44.0) * (1.0 - 0.45 * gust); vec3 p = position * B;
        p.y -= fall * (0.9 + position.x * 0.7); p.x += drift + sin(t * 0.7 + position.z * 40.0) * 0.5; p.z += cos(t * 0.6 + position.x * 40.0) * 0.4;
        p = mod(p - eye, B) - B * 0.5 + eye; vec4 v = viewMatrix * vec4(p, 1.0); float d = -v.z;
        c = vec3(0.46, 0.52, 0.62); for (int i = 0; i < 5; i++) { vec3 q = lampLight[i].xyz - p; c += lampColor[i] * lampLight[i].w / (3.0 + dot(q, q)); }
        vec3 e = p - eye; float l = length(e); c += vec3(1.0, 0.93, 0.82) * smoothstep(0.80, 0.97, dot(e / l, look)) * 2.4 / (1.0 + l * l * 0.35);
        a = smoothstep(0.5, 2.0, d) * (1.0 - smoothstep(14.0, 22.0, d)); float s = px * (15.0 + 15.0 * position.y) * (1.0 + 0.5 * gust) / d; a *= min(1.0, s); { vec2 q = p.xz - shelter.xy; q = vec2(q.x * shelter.z - q.y * shelter.w, q.x * shelter.w + q.y * shelter.z); if (abs(q.x) < 11.4 && q.y < 0.05 && q.y > -13.9) a = 0.0; } gl_PointSize = clamp(s, 1.4, 8.0 + 10.0 * gust); gl_Position = projectionMatrix * v; }`,
    fragmentShader: 'varying float a; varying vec3 c; void main(){ float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(min(c, vec3(1.0)), a * 0.8 * smoothstep(0.5, 0.1, r)); ' + raw() + ' }',
  }));
  flakes.frustumCulled = false; flakes.renderOrder = 5; if (climate.snow) scene.add(flakes);

  // Rain: streaks in the same wrapping box, two points per drop.
  let rain: THREE.LineSegments<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null;
  if (!climate.snow) {
    const n = quality.snow * 1.4 | 0, at = new Float32Array(n * 6), end = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const p = [rng(), rng(), rng()]; at.set([...p, ...p], i * 6); end[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('end', new THREE.BufferAttribute(end, 1));
    rain = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: flakes.material.uniforms,
      vertexShader: `attribute float end; uniform float fall, drift, slant; uniform vec3 eye, look; uniform vec4 shelter; uniform vec4 lampLight[5]; uniform vec3 lampColor[5]; varying vec3 c; varying float a;
        void main(){ vec3 B = vec3(30.0, 18.0, 30.0), v = vec3(slant, -11.0 - position.x * 3.0, 0.6); vec3 p = mod(position * B + vec3(drift, v.y * fall, 0.6 * fall) - eye, B) - B * 0.5 + eye; vec3 h = p; p -= v * end * 0.045;
          c = vec3(0.10, 0.12, 0.15); for (int i = 0; i < 5; i++) { vec3 q = lampLight[i].xyz - h; c += lampColor[i] * lampLight[i].w / (3.0 + dot(q, q)); }
          vec3 e = h - eye; float l = length(e); c += vec3(1.0, 0.93, 0.82) * smoothstep(0.80, 0.97, dot(e / l, look)) * 1.6 / (1.0 + l * l * 0.25);
          a = smoothstep(0.6, 2.0, l) * (1.0 - smoothstep(9.0, 15.0, l)) * (0.35 + 0.65 * end) * 0.55; { vec2 q = h.xz - shelter.xy; q = vec2(q.x * shelter.z - q.y * shelter.w, q.x * shelter.w + q.y * shelter.z); if (abs(q.x) < 11.4 && q.y < 0.05 && q.y > -13.9) a = 0.0; }
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: 'varying vec3 c; varying float a; void main(){ gl_FragColor = vec4(min(c, vec3(1.0)) * a, 1.0); ' + raw() + ' }' }));
    rain.frustumCulled = false; rain.renderOrder = 5; scene.add(rain);
  }
  // Hail: balls that shoot down, and others that jump on the ground around the player.
  let hail: (THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> & { floorAt: THREE.Vector4 }) | null = null;
  if (climate.season === 'spring' || climate.season === 'summer') {
    const n = quality.snow * 0.6 | 0, at = new Float32Array(n * 3); for (let i = 0; i < at.length; i++) at[i] = rng(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); const floor = { value: new THREE.Vector4() };
    hail = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...flakes.material.uniforms, floorAt: floor },
      vertexShader: `uniform float t, px, slant; uniform vec3 eye, look; uniform vec4 shelter, floorAt; uniform vec4 lampLight[5]; uniform vec3 lampColor[5]; varying vec3 c; varying float a;
        void main(){ vec3 p; if (position.y < 0.45) { float s = t * (1.7 + position.z) + position.y * 40.0, k = fract(s), r = floor(s); vec2 q = fract(position.xz + vec2(r * 0.371, r * 0.713)) * 20.0; q = mod(q - eye.xz, 20.0) - 10.0; p = vec3(q.x + k * 0.25, 0.0, q.y) + eye; p.y = floorAt.x + dot(floorAt.yz, q) + 0.02 + 4.0 * k * (1.0 - k) * (0.10 + 0.45 * position.x * position.x); }
          else { vec3 B = vec3(24.0, 14.0, 24.0); p = position * B; p.y -= t * (15.0 + position.x * 5.0); p.x += slant * t * 0.8; p = mod(p - eye, B) - B * 0.5 + eye; }
          vec4 v = viewMatrix * vec4(p, 1.0); float d = -v.z; c = vec3(0.34, 0.39, 0.46); for (int i = 0; i < 5; i++) { vec3 q = lampLight[i].xyz - p; c += lampColor[i] * lampLight[i].w / (3.0 + dot(q, q)); }
          vec3 e = p - eye; float l = length(e); c += vec3(1.0, 0.93, 0.82) * smoothstep(0.80, 0.97, dot(e / l, look)) * 2.6 / (1.0 + l * l * 0.25); a = smoothstep(0.4, 1.2, d) * (1.0 - smoothstep(8.0, 12.0, l));
          { vec2 q = p.xz - shelter.xy; q = vec2(q.x * shelter.z - q.y * shelter.w, q.x * shelter.w + q.y * shelter.z); if (abs(q.x) < 11.4 && q.y < 0.05 && q.y > -13.9) a = 0.0; }
          gl_PointSize = clamp(px * (9.0 + 9.0 * position.z) / d, 1.5, 9.0); gl_Position = projectionMatrix * v; }`,
      fragmentShader: 'varying vec3 c; varying float a; void main(){ float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(min(c, vec3(1.0)) * (1.1 - r), a * smoothstep(0.5, 0.36, r)); ' + raw() + ' }' })) as THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> & { floorAt: THREE.Vector4 };
    hail.floorAt = floor.value; hail.frustumCulled = false; hail.renderOrder = 5; hail.visible = false; scene.add(hail);
  }
  // Lightning far away: a soft double flash over everything, thunder some seconds later.
  const flash = !climate.snow ? new THREE.HemisphereLight(0xb9c8ff, 0x4a5570, 0) : null; let strike = 4, since = 9; if (flash) scene.add(flash);

  return {
    moon, hemi, back,
    /** Day two: how far the morning has come, 0 night to 1 just before sunrise. */ get dawn() { return dawn.value; }, set dawn(k) { dawn.value = k; },
    dim: { hemi: 1, moon: 1, fog: 1, clear: 0 }, // the opening steers light and mist with these; clear 1: the clouds open and the stars come out
    get flash() { return flash?.intensity ?? 0; },
    renderBack(renderer: THREE.WebGLRenderer) {
      cam.fov = camera.fov; cam.aspect = camera.aspect; cam.updateProjectionMatrix();
      cam.position.copy(camera.position); cam.quaternion.copy(camera.quaternion); stars.material.uniforms.px.value = renderer.getPixelRatio(); dome.position.copy(cam.position);
      renderer.render(back, cam); renderer.clearDepth();
    },
    /** Light, mist and clouds for the weather of this moment. */
    live(cloud: number, fall: number, mist: number) {
      const { dim } = this, k = Math.max(0, (cloud - 0.1) / 0.9) * (1 - dim.clear), low = quality.viewDistance; HAZE.copy(NIGHT).lerp(MIST, mist); if (dawn.value) HAZE.lerp(DAWN, dawn.value * 0.85); fog.color.copy(HAZE); cover.value = lerp(0.6, 0.2, k);
      const thin = lerp(1.6, 2.2, fall) / low; fog.density = lerp(thin, Math.max(thin, 0.028 + 0.022 * flakes.material.uniforms.gust.value), mist ** 1.6) * (mist > 0.2 ? dim.fog : 1); murk.value = 1 / lerp(1 / 30000, 1 / 9000, fall) * lerp(1, 0.08, mist);
      moon.intensity = 1.75 * (climate.snow ? 1 : 1.5) * lerp(1.1, 0.2, k) * lerp(1, 0.4, mist) * dim.moon; hemi.intensity = base * lerp(0.85, 1.25, Math.max(k, mist)) * dim.hemi * (1 + 3.4 * dawn.value); moon.intensity *= 1 - 0.85 * dawn.value; if (dawn.value) scene.environmentIntensity = 1.1 + 2 * dawn.value; // clouds and fog spread what the moon gives
      stars.material.uniforms.veil.value = Math.max(mist, k * k) - 3.4 * dim.clear; const d = dome.material.uniforms; d.cloud.value = k; d.fog.value = mist;
    },
    update(dt: number, t: number, p: THREE.Vector3Like) {
      // Snap to texels so shadows do not shimmer while walking.
      const s = 140 / 2048, a = SIDE.dot(p), b = UPWARD.dot(p);
      moon.target.position.set(p.x, p.y, p.z).addScaledVector(SIDE, Math.round(a / s) * s - a).addScaledVector(UPWARD, Math.round(b / s) * s - b); moon.position.copy(moon.target.position).addScaledVector(MOON_DIR, 200);
      const u = flakes.material.uniforms; u.t.value = t; u.eye.value.copy(camera.position); u.px.value = ctx.renderer.getPixelRatio(); camera.getWorldDirection(u.look.value); u.look.value.y -= .1;
      const k = air.cloud, wet = air.fall, mist = Math.min(1, air.fog); this.live(k, wet, mist);
      if (quality.name === 'low') { const top = 1 - Math.min(1, Math.max(0, (Math.hypot(p.x - PLACES.kogel.x, p.z - PLACES.kogel.z) - 30) / 150)); moon.intensity *= 1 + 0.8 * top; hemi.intensity *= 1 + 0.6 * top; } // on a phone the hilltop would be nearly black
      u.fall.value += dt * (climate.snow ? 1 + air.wind : 1); u.slant.value = climate.snow ? 0 : 0.5 + air.wind * 2.9; u.drift.value += dt * (climate.snow ? 0.4 + air.wind * 2.4 + 7 * u.gust.value : u.slant.value); u.gust.value = Math.min(1, Math.max(0, air.wind * wet - 0.5) * 2);
      if (climate.snow) flakes.geometry.setDrawRange(0, Math.round(N * wet)); else rain!.geometry.setDrawRange(0, Math.round(rain!.geometry.attributes.end.count / 2 * wet) * 2);
      if (hail && (hail.visible = air.hail > 0.02)) { hail.geometry.setDrawRange(0, Math.round(hail.geometry.attributes.position.count * air.hail)); const e = 2, h = ctx.heightAt; if (h) hail.floorAt.set(h(p.x, p.z), (h(p.x + e, p.z) - h(p.x - e, p.z)) / 4, (h(p.x, p.z + e) - h(p.x, p.z - e)) / 4, 0); }
      if (flash) { since += dt; if (air.thunder > 0.5 && (strike -= dt) < 0) { strike = 9 + Math.random() * 16; since = 0; bus.emit('weather:thunder', { delay: 1.5 + Math.random() * 3 }); } flash.intensity = since < 0.9 ? 2.6 * Math.exp(-since * 7) * (since > 0.12 && since < 0.2 ? 0.2 : 1) : 0; }
    },
  };
}
