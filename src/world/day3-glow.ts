// Day three, the very beginning: a pale shine behind the mountains in the west, where Seewalden has light again. It hangs in the backdrop between the stars and the mountains, so their ridge stands black before it. The first line of a summer morning is the same thing in another place.
import * as THREE from 'three';
const FAR = 76000; // metres
/** turn: degrees to the left from north; wide: radians to each side; high: tangent of the angle where it ends; fall: how quickly it gets weaker upwards; low, top: colours at the ground and above. */
type Shine = { turn: number; wide: number; high: number; fall: number; k: number; low: number[]; top: number[] };
/** From the yard the houses in the west reach 9 to 13 degrees, so it has to be seen well above them. */
export const SEEWALDEN: Shine = { turn: 90, wide: 1.15, high: 0.75, fall: 2.6, k: 1.0, low: [1.0, 0.80, 0.56], top: [0.62, 0.70, 0.86] };
export const SUNRISE: Shine = { turn: -58, wide: 1.3, high: 0.42, fall: 4.0, k: 0.8, low: [1.0, 0.72, 0.52], top: [0.50, 0.66, 0.92] };
const vec = (c: number[]) => `vec3(${c.map((v) => v.toFixed(2)).join(', ')})`;
export function createGlow(back: THREE.Object3D, { turn, wide, high, fall, k: full, low, top }: Shine) {
  const k = { value: 0 }, mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 1, 24, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k },
    vertexShader: `varying vec2 u; void main(){ u = vec2(position.x, position.y + 0.5); float a = position.x * ${wide.toFixed(2)} + ${(turn * Math.PI / 180).toFixed(4)}; gl_Position = projectionMatrix * modelViewMatrix * vec4(-sin(a) * ${FAR.toFixed(1)}, (u.y * ${high.toFixed(2)} - 0.03) * ${FAR.toFixed(1)}, -cos(a) * ${FAR.toFixed(1)}, 1.0); }`,
    fragmentShader: `varying vec2 u; uniform float k; void main(){ float side = exp(-u.x * u.x * 7.0) * smoothstep(1.0, 0.7, abs(u.x)), up = exp(-u.y * ${fall.toFixed(1)}) * smoothstep(1.0, 0.4, u.y); vec3 c = mix(${vec(low)}, ${vec(top)}, smoothstep(0.0, 0.6, u.y + abs(u.x) * 0.5)) * side * up * k * ${full.toFixed(2)};
      c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.003 * step(0.001, k); gl_FragColor = vec4(max(c, 0.0), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); mesh.name = 'glow'; mesh.frustumCulled = false; mesh.visible = false; back.add(mesh);
  return { set(v: number) { k.value = v; mesh.visible = v > 0.002; } };
}
