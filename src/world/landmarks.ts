import * as THREE from 'three';
import type { Context } from '../core/context.ts';
import { climate } from '../core/climate.ts';
import { NOISE_GLSL } from './glsl.ts';
// Towers and fountain of Auenbruck: how they look. Their shapes: landmarks-mesh.ts. One mesh, also seen from far beyond the houses.
/** a: arrays from landmarks-mesh.ts */
export function createLandmarks(ctx: Context, a: Record<'position' | 'normal' | 'color' | 'flood', Float32Array>, uni: Record<string, THREE.IUniform>) {
  const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['flood', 1]] as const) g.setAttribute(k, new THREE.BufferAttribute(a[k], n));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), clear = Math.min(1, (.5 * ctx.quality.viewDistance) / 1400) ** 2; // they stand over the haze that hides the houses
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float flood; varying vec3 mP, mN; varying float mF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nmP = position; mN = normal; mF = flood;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 mP, mN; varying float mF; uniform vec4 grid;\n' + NOISE_GLSL).replace('#include <color_fragment>', `#include <color_fragment>
      vec3 bare = diffuseColor.rgb; diffuseColor.rgb *= 0.78 + 0.4 * fbm(vec2(mP.x + mP.z, mP.y * 0.4) * 0.9); ${climate.snow ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.66, 0.70, 0.76), smoothstep(0.45, 0.72, mN.y + (vnoise(mP.xz * 2.1) - 0.5) * 0.3));' : ''}`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += bare * vec3(1.0, 0.86, 0.66) * mF * 0.34 * (0.75 - 0.25 * mN.y) * mix(1.25, 0.55, smoothstep(0.0, 1.0, fract((mP.y - 10.0) / 40.0))) * (0.7 + 0.5 * fbm(mP.xz * 0.5 + mP.y * 0.3)) * grid.w * step(grid.z, distance(mP.xz, grid.xy)); // floodlight, gone with the grid')
      .replace('#include <fog_fragment>', `#ifdef USE_FOG
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth * ${clear.toFixed(4)}));
      #endif`);
  };
  const mesh = new THREE.Mesh(g, mat); mesh.name = 'landmarks'; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; ctx.scene.add(mesh); return mesh;
}
