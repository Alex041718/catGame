// =============================================================================
// WorldBuilder.js — turns World data into meshes.
//
// Performance rule: one InstancedMesh per kind of object (ground, water,
// pine trunks, pine foliage, ...). Thousands of objects = a dozen draw calls.
// Geometries are translated so that y = 0 is the ground: an instance matrix
// then only needs position / rotation.y / scale.
// =============================================================================
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { TILE, BIOME } from './World.js';
import { createRng, randRange } from '../core/rng.js';
import { loadTexture, getNoiseTexture } from '../engine/Assets.js';
import { createWaterMaterial } from '../shaders/water.js';
import { applyWind } from '../shaders/wind.js';

const C = CONFIG.COLORS;
const GROUND_COLORS = {
    [BIOME.FOREST]: C.GRASS,
    [BIOME.SWAMP]: C.SWAMP_GROUND,
    [BIOME.SNOW]: C.SNOW_GROUND,
};

// Collects instance transforms + colors, then creates the InstancedMesh.
class InstanceBatch {
    constructor(geometry, material, { castShadow = true, receiveShadow = true } = {}) {
        this.geometry = geometry;
        this.material = material;
        this.castShadow = castShadow;
        this.receiveShadow = receiveShadow;
        this.matrices = [];
        this.colors = [];
    }

    add(x, y, z, rotationY = 0, scale = 1, color = null) {
        const m = new THREE.Matrix4();
        m.compose(
            new THREE.Vector3(x, y, z),
            new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotationY),
            new THREE.Vector3(scale, scale, scale),
        );
        this.matrices.push(m);
        this.colors.push(color);
    }

    build(scene) {
        if (this.matrices.length === 0) return null;
        const mesh = new THREE.InstancedMesh(this.geometry, this.material, this.matrices.length);
        this.matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
        if (this.colors.some((c) => c !== null)) {
            const white = new THREE.Color(0xffffff);
            this.colors.forEach((c, i) => mesh.setColorAt(i, c ?? white));
            mesh.instanceColor.needsUpdate = true;
        }
        mesh.instanceMatrix.needsUpdate = true;
        mesh.castShadow = this.castShadow;
        mesh.receiveShadow = this.receiveShadow;
        mesh.computeBoundingSphere();
        scene.add(mesh);
        return mesh;
    }
}

// Returns a THREE.Color close to `hex`, randomly darker/lighter.
function varied(hex, rng, amount = 0.08) {
    const color = new THREE.Color(hex);
    const hsl = {};
    color.getHSL(hsl);
    color.setHSL(hsl.h, hsl.s, THREE.MathUtils.clamp(hsl.l + randRange(rng, -amount, amount), 0, 1));
    return color;
}

export function buildWorldMeshes(scene, world) {
    const rng = createRng(world.seed + 1);
    const ts = world.tileSize;
    const meshes = [];

    // ---- Materials (shared) ----
    const noise = getNoiseTexture();
    const groundMat = new THREE.MeshLambertMaterial({ map: noise });
    const woodMat = new THREE.MeshLambertMaterial({ map: loadTexture('textures/wood.png') });
    const stoneMat = new THREE.MeshLambertMaterial({ map: loadTexture('textures/stone.png'), flatShading: true });
    const snowCapMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
    const pineMat = applyWind(new THREE.MeshLambertMaterial({ flatShading: true }), 0.04);
    const swampLeafMat = applyWind(new THREE.MeshLambertMaterial({ flatShading: true }), 0.03);
    const grassMat = applyWind(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), 0.35);

    // ---- Geometries (translated so y=0 is the ground) ----
    const groundGeo = new THREE.BoxGeometry(ts, 0.4, ts).translate(0, -0.2, 0);
    const waterGeo = new THREE.PlaneGeometry(ts, ts).rotateX(-Math.PI / 2).translate(0, -0.15, 0);
    const bridgeGeo = new THREE.BoxGeometry(ts, 0.2, ts * 0.8).translate(0, 0.0, 0);
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.32, 1.2, 6).translate(0, 0.6, 0);
    const pineLowGeo = new THREE.ConeGeometry(1.25, 2.2, 7).translate(0, 2.0, 0);
    const pineHighGeo = new THREE.ConeGeometry(0.85, 1.7, 7).translate(0, 3.2, 0);
    const swampTrunkGeo = new THREE.CylinderGeometry(0.3, 0.5, 1.8, 6).translate(0, 0.9, 0);
    const swampLeafGeo = new THREE.IcosahedronGeometry(1.4, 0).translate(0, 2.5, 0);
    const mountainGeo = new THREE.ConeGeometry(1.9, 4.5, 5).translate(0, 2.25, 0);
    const snowCapGeo = new THREE.ConeGeometry(0.68, 1.6, 5).translate(0, 3.7, 0);
    const bladeGeo = new THREE.ConeGeometry(0.07, 0.55, 3).translate(0, 0.27, 0);

    // ---- Batches ----
    const ground = new InstanceBatch(groundGeo, groundMat, { castShadow: false });
    const water = new InstanceBatch(waterGeo, createWaterMaterial(C.WATER), { castShadow: false, receiveShadow: false });
    const swampWater = new InstanceBatch(waterGeo, createWaterMaterial(C.SWAMP_WATER), { castShadow: false, receiveShadow: false });
    const bridges = new InstanceBatch(bridgeGeo, woodMat);
    const trunks = new InstanceBatch(trunkGeo, woodMat);
    const pineLow = new InstanceBatch(pineLowGeo, pineMat);
    const pineHigh = new InstanceBatch(pineHighGeo, pineMat);
    const swampTrunks = new InstanceBatch(swampTrunkGeo, woodMat);
    const swampLeaves = new InstanceBatch(swampLeafGeo, swampLeafMat);
    const mountains = new InstanceBatch(mountainGeo, stoneMat);
    const snowCaps = new InstanceBatch(snowCapGeo, snowCapMat);
    const blades = new InstanceBatch(bladeGeo, grassMat, { castShadow: false, receiveShadow: false });

    for (let tz = 0; tz < world.size; tz++) {
        for (let tx = 0; tx < world.size; tx++) {
            const tile = world.getTile(tx, tz);
            const biome = world.getBiome(tx, tz);
            const { x, z } = world.tileToWorld(tx, tz);
            const rot = rng() * Math.PI * 2;
            const jx = x + randRange(rng, -0.35, 0.35);
            const jz = z + randRange(rng, -0.35, 0.35);

            if (tile === TILE.WATER || tile === TILE.BRIDGE) {
                (biome === BIOME.SWAMP ? swampWater : water).add(x, 0, z);
                if (tile === TILE.BRIDGE) bridges.add(x, 0, z);
                continue;
            }

            const groundColor = tile === TILE.ICE ? C.ICE : GROUND_COLORS[biome];
            ground.add(x, 0, z, 0, 1, varied(groundColor, rng, tile === TILE.ICE ? 0.02 : 0.05));

            if (tile === TILE.TREE) {
                const s = randRange(rng, 0.8, 1.2);
                if (biome === BIOME.SWAMP) {
                    swampTrunks.add(jx, 0, jz, rot, s);
                    swampLeaves.add(jx, 0, jz, rot, s, varied(C.SWAMP_TREE, rng));
                } else {
                    const leaf = biome === BIOME.SNOW ? C.SNOW_PINE : C.PINE;
                    trunks.add(jx, 0, jz, rot, s);
                    pineLow.add(jx, 0, jz, rot, s, varied(leaf, rng));
                    pineHigh.add(jx, 0, jz, rot, s, varied(leaf, rng));
                }
            } else if (tile === TILE.MOUNTAIN) {
                const s = randRange(rng, 0.8, 1.3);
                mountains.add(x, 0, z, rot, s, varied(0xffffff, rng, 0.1));
                snowCaps.add(x, 0, z, rot, s);
            }
        }
    }

    // Grass blades, scattered on GRASS tiles (fewer in the snow).
    let placed = 0;
    for (let tries = 0; placed < CONFIG.WORLD_GEN.GRASS_BLADES && tries < CONFIG.WORLD_GEN.GRASS_BLADES * 4; tries++) {
        const tx = Math.floor(rng() * world.size);
        const tz = Math.floor(rng() * world.size);
        if (world.getTile(tx, tz) !== TILE.GRASS) continue;
        const biome = world.getBiome(tx, tz);
        if (biome === BIOME.SNOW && rng() < 0.8) continue;
        const { x, z } = world.tileToWorld(tx, tz);
        const color = biome === BIOME.SWAMP ? 0x6b7a3a : biome === BIOME.SNOW ? 0x9db08a : 0x7fbf4a;
        blades.add(
            x + randRange(rng, -ts / 2, ts / 2), 0, z + randRange(rng, -ts / 2, ts / 2),
            rng() * Math.PI, randRange(rng, 0.7, 1.4), varied(color, rng, 0.1),
        );
        placed++;
    }

    for (const batch of [ground, water, swampWater, bridges, trunks, pineLow, pineHigh,
        swampTrunks, swampLeaves, mountains, snowCaps, blades]) {
        const mesh = batch.build(scene);
        if (mesh) meshes.push(mesh);
    }
    return meshes;
}
