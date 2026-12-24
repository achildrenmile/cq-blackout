import * as THREE from 'three';
import { BASE_Y } from '../core/geo.js';
const BASE = import.meta.env.BASE_URL;
export const MOON_DIR = new THREE.Vector3(0.45, 0.52, 0.62).normalize(); // south-east, over the Karawanken
const HAZE = new THREE.Color(0x141a23);

export function createSky(ctx) {
  const { scene, camera, quality, rng } = ctx;
  scene.fog = new THREE.FogExp2(HAZE, 1.35 / quality.viewDistance);
  const hemi = new THREE.HemisphereLight(0x66758c, 0x23262c, 0.62); scene.add(hemi);
  const moon = new THREE.DirectionalLight(0xc3d0e4, 1.15);
  moon.castShadow = quality.shadows;
  if (quality.shadows) { moon.shadow.mapSize.setScalar(2048); const c = moon.shadow.camera; c.left = c.bottom = -70; c.right = c.top = 70; c.near = 10; c.far = 420; moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.35; }
  scene.add(moon, moon.target);

  // Backdrop scene, drawn first with its own depth range: sky dome, stars, real mountains.
  const back = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 50, 90000);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(80000, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { moon: { value: MOON_DIR }, haze: { value: HAZE } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 d; uniform vec3 moon, haze;
      void main(){ vec3 n = normalize(d); float h = clamp(n.y, 0.0, 1.0);
        vec3 c = mix(haze * 1.25, vec3(0.005, 0.008, 0.017), pow(h, 0.42));
        float m = max(dot(n, moon), 0.0);
        c += vec3(0.30, 0.38, 0.52) * (pow(m, 350.0) * 0.55 + pow(m, 24.0) * 0.10);
        float disc = smoothstep(0.99988, 0.99993, m); c = mix(c, vec3(1.6, 1.55, 1.42), disc);
        gl_FragColor = vec4(c, 1.0); 
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  back.add(dome);
  const sp = [], sc = [];
  for (let i = 0; i < 2600; i++) { // no light pollution in a blackout
    const a = rng() * 6.283, y = 0.03 + rng() * 0.97, r = Math.sqrt(1 - y * y), b = 0.25 + 0.75 * rng() ** 5;
    sp.push(Math.cos(a) * r * 70000, y * 70000, Math.sin(a) * r * 70000); sc.push(b, b * (0.92 + rng() * 0.08), b * (0.95 + rng() * 0.15));
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
  back.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.7, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false })));

  fetch(BASE + 'data/far.bin').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then((buf) => {
    const v = new DataView(buf), nx = v.getUint16(4, true), nz = v.getUint16(6, true), x0 = v.getInt32(8, true), z0 = v.getInt32(12, true), s = v.getUint16(16, true), k = v.getUint16(18, true), raw = new Uint16Array(buf.slice(20));
    const pos = [], idx = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + i * s, z = z0 + j * s, d = Math.hypot(x, z); // sink the area the detailed terrain covers
      pos.push(x, raw[i + j * nx] / k - BASE_Y - (d < 5200 ? 160 : 0) - (d * d) / 1.7e7, z);
      if (i < nx - 1 && j < nz - 1) { const a = i + j * nx, b = a + nx; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    back.add(new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { moon: { value: MOON_DIR }, haze: { value: HAZE } },
      vertexShader: 'varying vec3 n, w; void main(){ n = normal; w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `varying vec3 n, w; uniform vec3 moon, haze;
        void main(){ float alt = w.y + ${BASE_Y.toFixed(1)}; vec3 N = normalize(n); float l = max(dot(N, moon), 0.0);
          float snow = smoothstep(900.0, 1550.0, alt) * smoothstep(0.55, 0.85, N.y);
          vec3 c = mix(vec3(0.030, 0.040, 0.055), vec3(0.34, 0.41, 0.54), snow) * (0.28 + 1.1 * l);
          float d = length(w.xz); c = mix(c, haze * 1.15, 1.0 - exp(-d / 30000.0));
          c = mix(c, haze * 1.25, 1.0 - smoothstep(20.0, 420.0, w.y));
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })));
  }).catch((e) => console.warn('mountain backdrop missing', e));

  // Snowfall: a box of flakes that wraps around the camera in the shader.
  const N = quality.snow, fp = new Float32Array(N * 3); for (let i = 0; i < fp.length; i++) fp[i] = rng();
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
  ctx.shelter = { value: new THREE.Vector4(0, 0, 1, 0) }; // entrance x, z and direction of the Leuchtturm: no snow in its rooms
  const flakes = new THREE.Points(fg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, eye: { value: new THREE.Vector3() }, px: { value: 1 }, shelter: ctx.shelter },
    vertexShader: `uniform float t, px; uniform vec3 eye; uniform vec4 shelter; varying float a;
      void main(){ vec3 B = vec3(44.0, 26.0, 44.0); vec3 p = position * B;
        p.y -= t * (0.9 + position.x * 0.7); p.x += t * 0.55 + sin(t * 0.7 + position.z * 40.0) * 0.5; p.z += cos(t * 0.6 + position.x * 40.0) * 0.4;
        p = mod(p - eye, B) - B * 0.5 + eye; vec4 v = viewMatrix * vec4(p, 1.0); float d = -v.z;
        a = smoothstep(0.4, 1.6, d) * (1.0 - smoothstep(14.0, 22.0, d)); { vec2 q = p.xz - shelter.xy; q = vec2(q.x * shelter.z - q.y * shelter.w, q.x * shelter.w + q.y * shelter.z); if (abs(q.x) < 11.4 && q.y < 0.05 && q.y > -13.9) a = 0.0; } gl_PointSize = clamp(px * 26.0 / d, 1.0, 9.0); gl_Position = projectionMatrix * v; }`,
    fragmentShader: 'varying float a; void main(){ float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(0.62, 0.70, 0.82, a * 0.42 * smoothstep(0.5, 0.12, r)); }',
  }));
  flakes.frustumCulled = false; flakes.renderOrder = 5; scene.add(flakes);

  return {
    moon, hemi, back,
    renderBack(renderer) {
      cam.fov = camera.fov; cam.aspect = camera.aspect; cam.updateProjectionMatrix();
      cam.position.copy(camera.position); cam.quaternion.copy(camera.quaternion); dome.position.copy(cam.position);
      renderer.render(back, cam); renderer.clearDepth();
    },
    update(dt, t, p) {
      // Snap to texels so shadows do not shimmer while walking.
      const s = 140 / 2048 * 8, x = Math.round(p.x / s) * s, z = Math.round(p.z / s) * s;
      moon.target.position.set(x, p.y, z); moon.position.set(x, p.y, z).addScaledVector(MOON_DIR, 200);
      const u = flakes.material.uniforms; u.t.value = t; u.eye.value.copy(camera.position); u.px.value = ctx.renderer.getPixelRatio();
    },
  };
}
