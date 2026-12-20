// Wind sway for standard three.js materials (grass, foliage).
//
// Instead of writing a full ShaderMaterial (and losing lights/shadows/fog),
// we patch the built-in shader with onBeforeCompile and only bend vertices.
// The bend grows with the vertex height, so the base of a plant stays put.
//
//   const mat = new THREE.MeshLambertMaterial({ color: 0x00ff00 });
//   applyWind(mat, 0.15);   // strength in world units per unit of height
import { GLOBAL_UNIFORMS } from './uniforms.js';

export function applyWind(material, strength = 0.1) {
    material.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = GLOBAL_UNIFORMS.uTime;
        shader.uniforms.uWindStrength = { value: strength };
        shader.vertexShader = shader.vertexShader
            .replace(
                '#include <common>',
                '#include <common>\nuniform float uTime;\nuniform float uWindStrength;',
            )
            .replace(
                '#include <begin_vertex>',
                `#include <begin_vertex>
                vec2 anchor = vec2(0.0);
                #ifdef USE_INSTANCING
                    anchor = vec2(instanceMatrix[3].x, instanceMatrix[3].z);
                #endif
                float h = max(position.y, 0.0);
                float sway = sin(uTime * 1.6 + anchor.x * 0.35 + anchor.y * 0.25)
                           + 0.4 * sin(uTime * 3.1 + anchor.x * 0.9);
                transformed.x += sway * uWindStrength * h;
                transformed.z += sway * uWindStrength * 0.5 * h;`,
            );
    };
    // Tell three.js the program differs from an unpatched material of the same type.
    material.customProgramCacheKey = () => `wind-${strength}`;
    return material;
}
