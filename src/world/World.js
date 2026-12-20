// =============================================================================
// World.js — the map as DATA (no THREE, no meshes).
//
// The map is a grid of WORLD_TILES x WORLD_TILES tiles.
//   tile coords  (tx, tz): integers, 0 .. size-1
//   world coords (x, z)  : floats, the grid is CENTERED on the origin
//
//   tileToWorld(0, 0)          -> center of the top-left tile  (≈ -59, -59)
//   tileToWorld(size/2, size/2)-> ≈ (1, 1), next to the origin
//
// Meshes are built from this data by src/world/WorldBuilder.js.
// =============================================================================
import { CONFIG } from '../config.js';
import { createRng } from '../core/rng.js';

export const TILE = Object.freeze({
    GRASS: 0,      // walkable ground (any biome)
    WATER: 1,      // blocks walking, not projectiles
    BRIDGE: 2,     // walkable, drawn over water
    TREE: 3,       // blocks walking and projectiles
    MOUNTAIN: 4,   // blocks walking and projectiles (also the map border)
    ICE: 5,        // frozen river: walkable
});

export const BIOME = Object.freeze({
    FOREST: 0,
    SWAMP: 1,
    SNOW: 2,
});

export const BIOME_NAMES = ['forest', 'swamp', 'snow'];

const WALKABLE = new Set([TILE.GRASS, TILE.BRIDGE, TILE.ICE]);
const BLOCKS_PROJECTILES = new Set([TILE.TREE, TILE.MOUNTAIN]);

export class World {
    constructor(seed) {
        this.seed = seed;
        this.size = CONFIG.WORLD_TILES;
        this.tileSize = CONFIG.TILE_SIZE;
        this.tiles = new Uint8Array(this.size * this.size);
        this.biomes = new Uint8Array(this.size * this.size);
        this.rng = createRng(seed);
        this.generate();
    }

    // ---------------------------------------------------------------- queries

    inBounds(tx, tz) {
        return tx >= 0 && tz >= 0 && tx < this.size && tz < this.size;
    }

    getTile(tx, tz) {
        if (!this.inBounds(tx, tz)) return TILE.MOUNTAIN;
        return this.tiles[tz * this.size + tx];
    }

    setTile(tx, tz, type) {
        if (this.inBounds(tx, tz)) this.tiles[tz * this.size + tx] = type;
    }

    getBiome(tx, tz) {
        if (!this.inBounds(tx, tz)) return BIOME.FOREST;
        return this.biomes[tz * this.size + tx];
    }

    // Center of a tile, in world units.
    tileToWorld(tx, tz) {
        const half = this.size / 2;
        return {
            x: (tx - half + 0.5) * this.tileSize,
            z: (tz - half + 0.5) * this.tileSize,
        };
    }

    worldToTile(x, z) {
        const half = this.size / 2;
        return {
            tx: Math.floor(x / this.tileSize + half),
            tz: Math.floor(z / this.tileSize + half),
        };
    }

    tileAtWorld(x, z) {
        const { tx, tz } = this.worldToTile(x, z);
        return this.getTile(tx, tz);
    }

    biomeNameAt(x, z) {
        const { tx, tz } = this.worldToTile(x, z);
        return BIOME_NAMES[this.getBiome(tx, tz)];
    }

    isWalkable(x, z) {
        return WALKABLE.has(this.tileAtWorld(x, z));
    }

    // True if a circle of radius r centered on (x, z) only touches walkable tiles.
    isWalkableCircle(x, z, r) {
        return this.isWalkable(x, z)
            && this.isWalkable(x + r, z)
            && this.isWalkable(x - r, z)
            && this.isWalkable(x, z + r)
            && this.isWalkable(x, z - r);
    }

    isProjectilePassable(x, z) {
        return !BLOCKS_PROJECTILES.has(this.tileAtWorld(x, z));
    }

    // Where the player starts: the center of the map (kept clear by generate()).
    get spawnPoint() {
        const c = Math.floor(this.size / 2);
        return this.tileToWorld(c, c);
    }

    // Random walkable position. `accept(pos)` can reject candidates.
    // Uses Math.random (gameplay), not the world rng (world shape).
    randomWalkablePosition(accept = () => true, maxTries = 300) {
        for (let i = 0; i < maxTries; i++) {
            const tx = Math.floor(Math.random() * this.size);
            const tz = Math.floor(Math.random() * this.size);
            if (!WALKABLE.has(this.getTile(tx, tz))) continue;
            const pos = this.tileToWorld(tx, tz);
            if (accept(pos)) return pos;
        }
        return null;
    }

    // ------------------------------------------------------------- generation

    generate() {
        const G = CONFIG.WORLD_GEN;
        const n = this.size;
        const rng = this.rng;
        const phase = rng() * 100;

        // 1. Biomes, with wavy borders.
        for (let tz = 0; tz < n; tz++) {
            for (let tx = 0; tx < n; tx++) {
                const snowLine = n * G.SNOW_DEPTH + Math.sin(tx * 0.3 + phase) * 1.5;
                const swampLine = n * G.SWAMP_WIDTH + Math.sin(tz * 0.25 + phase) * 1.5;
                let biome = BIOME.FOREST;
                if (tz < snowLine) biome = BIOME.SNOW;
                else if (tx < swampLine) biome = BIOME.SWAMP;
                this.biomes[tz * n + tx] = biome;
                this.tiles[tz * n + tx] = TILE.GRASS;
            }
        }

        // 2. Mountain border (one solid ring + a ragged second ring).
        for (let tz = 0; tz < n; tz++) {
            for (let tx = 0; tx < n; tx++) {
                const edge = Math.min(tx, tz, n - 1 - tx, n - 1 - tz);
                if (edge === 0 || (edge === 1 && rng() < 0.5)) {
                    this.setTile(tx, tz, TILE.MOUNTAIN);
                }
            }
        }

        // 3. River flowing north -> south, frozen in the snow biome.
        for (let tz = 1; tz < n - 1; tz++) {
            const cx = n * G.RIVER_X + Math.sin(tz * 0.18 + phase) * 3.5 + Math.sin(tz * 0.05) * 2;
            const start = Math.round(cx) - Math.floor(G.RIVER_WIDTH / 2);
            const isBridgeRow = tz % G.BRIDGE_EVERY === Math.floor(G.BRIDGE_EVERY / 2);
            for (let w = 0; w < G.RIVER_WIDTH; w++) {
                const tx = start + w;
                if (this.getTile(tx, tz) === TILE.MOUNTAIN) continue;
                if (this.getBiome(tx, tz) === BIOME.SNOW) {
                    this.setTile(tx, tz, TILE.ICE);
                } else {
                    this.setTile(tx, tz, isBridgeRow ? TILE.BRIDGE : TILE.WATER);
                }
            }
            if (isBridgeRow) {
                // Keep both ends of the bridge reachable.
                this._clearIfBlocked(start - 1, tz);
                this._clearIfBlocked(start + G.RIVER_WIDTH, tz);
            }
        }

        // 4. Ponds, trees and rocks on remaining grass.
        for (let tz = 0; tz < n; tz++) {
            for (let tx = 0; tx < n; tx++) {
                if (this.getTile(tx, tz) !== TILE.GRASS) continue;
                const biome = this.getBiome(tx, tz);
                const r = rng();
                if (biome === BIOME.SWAMP && r < G.POND_CHANCE) {
                    this.setTile(tx, tz, TILE.WATER);
                } else if (biome === BIOME.SNOW && r < G.ROCK_DENSITY_SNOW) {
                    this.setTile(tx, tz, TILE.MOUNTAIN);
                } else if (rng() < G.TREE_DENSITY[BIOME_NAMES[biome]]) {
                    this.setTile(tx, tz, TILE.TREE);
                }
            }
        }

        // 5. Clear the spawn area.
        const c = Math.floor(n / 2);
        const R = G.SPAWN_CLEAR_RADIUS;
        for (let tz = c - R; tz <= c + R; tz++) {
            for (let tx = c - R; tx <= c + R; tx++) {
                if ((tx - c) ** 2 + (tz - c) ** 2 <= R * R) this.setTile(tx, tz, TILE.GRASS);
            }
        }
    }

    _clearIfBlocked(tx, tz) {
        const edge = Math.min(tx, tz, this.size - 1 - tx, this.size - 1 - tz);
        if (edge <= 1) return; // never open the border
        const t = this.getTile(tx, tz);
        if (t === TILE.TREE || t === TILE.MOUNTAIN || t === TILE.WATER) this.setTile(tx, tz, TILE.GRASS);
    }

    // Counts tiles of each type. Handy for debugging and the autotest.
    stats() {
        const counts = {};
        for (const [name, value] of Object.entries(TILE)) {
            counts[name] = this.tiles.filter((t) => t === value).length;
        }
        return counts;
    }
}
