// Day three, the very beginning: a pale shine behind the mountains in the west, where Seewalden has light again. It hangs in the backdrop between the stars and the mountains, so their ridge stands black before it.
import * as THREE from 'three';
const FAR = 76000, WIDE = 1.15, HIGH = 0.62; // metres; radians to each side; height as the tangent of the angle
export function createGlow(back: THREE.Object3D) {
  const k = { value: 0 }, mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 1, 24, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k },
    vertexShader: `varying vec2 u; void main(){ u = vec2(position.x, position.y + 0.5); float a = position.x * ${WIDE.toFixed(2)}; gl_Position = projectionMatrix * modelViewMatrix * vec4(-cos(a) * ${FAR.toFixed(1)}, (u.y * ${HIGH.toFixed(2)} - 0.03) * ${FAR.toFixed(1)}, sin(a) * ${FAR.toFixed(1)}, 1.0); }`,
    fragmentShader: `varying vec2 u; uniform float k; void main(){ float side = exp(-u.x * u.x * 7.0) * smoothstep(1.0, 0.7, abs(u.x)), up = exp(-u.y * 3.4) * smoothstep(1.0, 0.6, u.y); vec3 c = mix(vec3(1.0, 0.80, 0.56), vec3(0.62, 0.70, 0.86), smoothstep(0.0, 0.6, u.y + abs(u.x) * 0.5)) * side * up * k * 1.05;
      c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.003 * step(0.001, k); gl_FragColor = vec4(max(c, 0.0), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); mesh.name = 'glow'; mesh.frustumCulled = false; mesh.visible = false; back.add(mesh);
  return { set(v: number) { k.value = v; mesh.visible = v > 0.002; } };
}
