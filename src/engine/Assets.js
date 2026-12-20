// Texture loading with a cache. ALWAYS load textures through here:
// creating a new TextureLoader per object loads the same file thousands of times.
import * as THREE from 'three';
import { createRng } from '../core/rng.js';

const loader = new THREE.TextureLoader();
const cache = new Map();

function makePixelated(texture) {
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
}

// path is relative to index.html, e.g. 'textures/wood.png'
export function loadTexture(path) {
    if (!cache.has(path)) {
        const texture = loader.load(
            path,
            undefined,
            undefined,
            () => console.error(`[Assets] Texture not found: ${path}`),
        );
        cache.set(path, makePixelated(texture));
    }
    return cache.get(path);
}

// Grey noise texture generated in code (no file needed).
// Multiplied with a material/instance color it adds pixel-art grain.
export function getNoiseTexture(size = 16, min = 0.82, max = 1.0, seed = 7) {
    const key = `noise:${size}:${min}:${max}:${seed}`;
    if (!cache.has(key)) {
        const rng = createRng(seed);
        const data = new Uint8Array(size * size * 4);
        for (let i = 0; i < size * size; i++) {
            const v = Math.round(255 * (min + rng() * (max - min)));
            data[i * 4] = v;
            data[i * 4 + 1] = v;
            data[i * 4 + 2] = v;
            data[i * 4 + 3] = 255;
        }
        const texture = new THREE.DataTexture(data, size, size);
        texture.needsUpdate = true;
        cache.set(key, makePixelated(texture));
    }
    return cache.get(key);
}
