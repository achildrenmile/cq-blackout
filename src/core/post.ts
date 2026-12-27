import * as THREE from 'three';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import type { Quality } from './quality.ts';
// Medium and high draw the night into one HDR target: bright lamps glow, a light grade, a soft vignette and dither.
let hdr = false;
export const useHdr = (on: boolean) => { hdr = on; };
// Shaders that write screen colours themselves end with this: inside the HDR target colours are linear.
export const raw = () => (hdr ? 'gl_FragColor.rgb = pow(max(gl_FragColor.rgb, vec3(0.0)), vec3(2.2)) * 1.25;' : '');
// The look of the night, part of the tone mapping and so without a pass of its own: dark darks, cool shadows, warm lights.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) {
  float l = dot(color, vec3(0.2126, 0.7152, 0.0722)); color = mix(vec3(l), color, 1.0 + 0.10 * smoothstep(0.0, 0.2, l)); color *= mix(vec3(0.90, 0.99, 1.14), vec3(1.06, 1.0, 0.92), smoothstep(0.01, 0.40, l));
  color *= mix(0.70, 1.0, smoothstep(0.0, 0.10, l)); return ACESFilmicToneMapping(color); }`);
export type Post = NonNullable<ReturnType<typeof createPost>>;
export function createPost(renderer: THREE.WebGLRenderer, quality: Quality) {
  if (quality.name === 'low') return null;
  const size = new THREE.Vector2(4, 4), rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const bloom = new UnrealBloomPass(size.clone(), quality.name === 'high' ? 0.32 : 0.26, 0.55, 0.9);
  // One broken pixel (not a number, or endless) would spread over the whole picture; and no reflection may outshine the lamp itself.
  const SAFE = 'vec3 safe(vec3 c){ return any(isnan(c)) || any(isinf(c)) ? vec3(0.0) : clamp(c, 0.0, 6.0); }\n', pick = bloom.materialHighPassFilter;
  pick.fragmentShader = pick.fragmentShader.replace('void main() {', SAFE + 'void main() {').replace(/vec4 texel = [^;]+;/, 'vec4 texel = vec4(safe(texture2D(tDiffuse, vUv).rgb), 1.0);');
  const quad = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { map: { value: rt.texture } },
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `varying vec2 u; uniform sampler2D map; ${SAFE}
      void main(){ vec3 c = safe(texture2D(map, u).rgb); vec2 q = u - 0.5; c *= 1.0 - 0.55 * smoothstep(0.12, 0.62, dot(q, q));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
      }` }));
  if (!pick.fragmentShader.includes('vec4(safe(')) console.warn('bloom shader changed, broken pixels are not caught');
  return {
    rt,
    /** Hands the shaders over before the first picture; they compile while the world is built. */
    compile() {
      const glow = new THREE.Scene(), last = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), plane = new THREE.PlaneGeometry(2, 2); plane.deleteAttribute('normal'); /* as in FullScreenQuad: what a mesh has is part of the shader */ for (const m of [pick, ...bloom.separableBlurMaterials, bloom.compositeMaterial, bloom.blendMaterial]) glow.add(new THREE.Mesh(plane, m)); last.add(new THREE.Mesh(plane, quad.material));
      renderer.setRenderTarget(bloom.renderTargetBright); renderer.compile(glow, eye); renderer.setRenderTarget(null); renderer.compile(last, eye);
    },
    resize() { renderer.getDrawingBufferSize(size); if (rt.width !== size.x || rt.height !== size.y) { rt.setSize(size.x, size.y); bloom.setSize(size.x, size.y); } },
    begin() { renderer.setRenderTarget(rt); },
    end() { bloom.render(renderer, null!, rt, 0, false); renderer.setRenderTarget(null); quad.render(renderer); },
  };
}
