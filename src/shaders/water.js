// Animated water surface. Works on a normal Mesh AND on an InstancedMesh.
import * as THREE from 'three';
import { GLOBAL_UNIFORMS } from './uniforms.js';

const vertexShader = /* glsl */ `
    varying vec2 vWorld;
    void main() {
        vec4 p = vec4(position, 1.0);
        #ifdef USE_INSTANCING
            p = instanceMatrix * p;   // three.js declares instanceMatrix for us
        #endif
        vec4 world = modelMatrix * p;
        vWorld = world.xz;            // world coords => tiles join seamlessly
        gl_Position = projectionMatrix * viewMatrix * world;
    }
`;

const fragmentShader = /* glsl */ `
    uniform float uTime;
    uniform vec3 uColor;
    varying vec2 vWorld;
    void main() {
        // Interference of sine waves = cheap caustics.
        float w = sin(vWorld.x * 1.7 + uTime * 1.3) * cos(vWorld.y * 1.3 - uTime * 0.9);
        w += 0.5 * sin((vWorld.x + vWorld.y) * 2.3 + uTime * 2.0);
        float light = 0.85 + 0.15 * w;
        // Quantize for a pixel-art look.
        light = floor(light * 6.0) / 6.0;
        gl_FragColor = vec4(uColor * light, 1.0);
        #include <colorspace_fragment>
    }
`;

export function createWaterMaterial(color) {
    return new THREE.ShaderMaterial({
        uniforms: {
            uTime: GLOBAL_UNIFORMS.uTime,          // shared object, updated by Renderer
            uColor: { value: new THREE.Color(color) },
        },
        vertexShader,
        fragmentShader,
    });
}
