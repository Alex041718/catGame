// =============================================================================
// config.js — EVERY gameplay tuning value lives here.
//
// Rules:
//   - Plain data only. Do NOT import THREE here (no geometries, no materials).
//   - Units: distances in world units (1 tile = TILE_SIZE units),
//            speeds in units/SECOND, durations in SECONDS.
//   - Never mutate CONFIG at runtime. Store per-game state on the objects
//     (e.g. player.forgeLevels), not in CONFIG.
// =============================================================================

export const CONFIG = {
    // World generation seed. null = random each load. Override with ?seed=123
    SEED: null,

    WORLD_TILES: 60,        // the world is WORLD_TILES x WORLD_TILES tiles
    TILE_SIZE: 2,           // world units per tile. World spans [-60, +60] on x and z.

    // Size of one "game pixel" in physical screen pixels (pixel-art look).
    // 1 = full resolution, 3 = chunky pixels.
    PIXEL_SCALE: 3,

    CAMERA: {
        VIEW_HEIGHT: 18,                   // world units visible vertically
        OFFSET: { x: 20, y: 20, z: 20 },   // isometric offset from the followed point
        FOLLOW_SPEED: 6,                   // higher = camera catches up faster
    },

    PLAYER: {
        MAX_HEALTH: 100,
        SPEED: 6,                  // units / second
        RADIUS: 0.4,               // collision radius
        ATTACK_COOLDOWN: 0.45,     // seconds between two swings
        ATTACK_DURATION: 0.2,      // seconds the swing animation lasts
        ATTACK_RANGE: 2.3,         // reach of the sword, from the cat's center
        ATTACK_HALF_ARC: 1.1,      // radians each side of the facing direction (~63°)
        INVULNERABLE_TIME: 0.6,    // seconds of immunity after being hit
        POTION_HEAL: 30,
        PICKUP_RADIUS: 1.2,
    },

    // Passive health regeneration (see Game.updateRegeneration)
    REGEN: {
        RATE: 2,              // health per second
        SAFE_RADIUS: 8,       // no living enemy closer than this
        DELAY_AFTER_HIT: 3,   // seconds without taking damage before regen starts
    },

    LEVELING: {
        BASE_XP: 50,               // XP needed for level 2
        XP_GROWTH: 1.5,            // each level needs 1.5x more XP
        HEALTH_PER_LEVEL: 10,      // max health gained per level
        SKILL_POINTS_PER_LEVEL: 1,
    },

    // What one skill point buys (keys 1 / 2 / 3)
    UPGRADES: {
        speed: 0.6,    // + units/second
        health: 20,    // + max health
        damage: 5,     // + flat damage on every sword
    },

    FORGE: {
        COST: 50,            // gold per forge upgrade (key K)
        DAMAGE_MULT: 1.1,    // each forge level multiplies the current sword damage
    },

    // Swords unlock with the player level. Key G cycles through unlocked swords.
    SWORDS: [
        { id: 'wood', name: 'Épée en bois', damage: 20, color: 0x8b5a2b, length: 1.0, width: 0.12, unlockLevel: 1 },
        { id: 'iron', name: 'Épée en fer',  damage: 35, color: 0xb8c0c8, length: 1.2, width: 0.13, unlockLevel: 3 },
        { id: 'gold', name: 'Épée en or',   damage: 50, color: 0xffd700, length: 1.35, width: 0.15, unlockLevel: 5 },
        { id: 'fire', name: 'Épée de Feu',  damage: 75, color: 0xff4500, length: 1.5, width: 0.17, unlockLevel: 8 },
    ],

    ARMOR: {
        DAMAGE_REDUCTION: 0.3,   // 30% less damage taken when wearing armor
    },

    // Enemy stats. Keys must match ENEMY_CLASSES in src/core/Game.js
    // COLOR = skin (head, ears), TUNIC = body. Keep TUNIC readable on green grass.
    ENEMIES: {
        goblin: {
            NAME: 'Gobelin', HEALTH: 50, SPEED: 3.0, DAMAGE: 10,
            AGGRO_RADIUS: 10, ATTACK_RANGE: 1.4, ATTACK_COOLDOWN: 1.0,
            XP: 15, COLOR: 0x7cb342, TUNIC: 0xa0522d, SCALE: 1.0, SHAKE: 0.25,
            LOOT_CHANCE: 0.45,
        },
        archer: {
            NAME: 'Gobelin archer', HEALTH: 35, SPEED: 3.2, DAMAGE: 8,
            AGGRO_RADIUS: 14, ATTACK_RANGE: 9, ATTACK_COOLDOWN: 1.8,
            PREFERRED_DISTANCE: 6,   // tries to stay this far from the player
            PROJECTILE_SPEED: 10,
            XP: 20, COLOR: 0x9ccc65, TUNIC: 0x3f6fb5, SCALE: 0.9, SHAKE: 0.2,
            LOOT_CHANCE: 0.5,
        },
        heavy: {
            NAME: 'Gobelin lourd', HEALTH: 120, SPEED: 1.8, DAMAGE: 22,
            AGGRO_RADIUS: 9, ATTACK_RANGE: 1.9, ATTACK_COOLDOWN: 1.6,
            XP: 40, COLOR: 0x558b2f, TUNIC: 0x424242, SCALE: 1.4, SHAKE: 0.6,
            LOOT_CHANCE: 0.8,
        },
    },

    SPAWN: {
        INITIAL_ENEMIES: 10,
        MAX_ENEMIES: 14,
        RESPAWN_INTERVAL: 4,        // seconds between two spawns when below MAX
        MIN_DIST_FROM_PLAYER: 16,   // never spawn closer than this
        WEIGHTS: { goblin: 0.6, archer: 0.25, heavy: 0.15 },
        HEALTH_SCALE_PER_LEVEL: 0.15,   // +15% enemy health per player level above 1
        DAMAGE_SCALE_PER_LEVEL: 0.10,   // +10% enemy damage per player level above 1
    },

    // Weighted loot table used when an enemy drops something (see rollLoot in src/core/loot.js)
    LOOT: {
        TABLE: [
            { type: 'gold', weight: 70 },
            { type: 'potion', weight: 25 },
            { type: 'armor', weight: 5 },
        ],
        GOLD_AMOUNT: 10,
        DESPAWN_TIME: 60,   // seconds before an item on the ground disappears
    },

    WORLD_GEN: {
        SWAMP_WIDTH: 0.22,      // fraction of the map (west side) that is swamp
        SNOW_DEPTH: 0.25,       // fraction of the map (north side) that is snow
        TREE_DENSITY: { forest: 0.14, swamp: 0.10, snow: 0.09 },
        ROCK_DENSITY_SNOW: 0.04,
        POND_CHANCE: 0.06,      // chance for a swamp tile to be water
        RIVER_X: 0.72,          // river center, as a fraction of the map width
        RIVER_WIDTH: 2,         // tiles
        BRIDGE_EVERY: 9,        // a bridge every N rows of river
        SPAWN_CLEAR_RADIUS: 4,  // tiles kept empty around the spawn point
        GRASS_BLADES: 2600,
    },

    // Fog / background per biome. Renderer blends towards the player's biome.
    ATMOSPHERE: {
        forest: { color: 0x9fc9a8, near: 45, far: 110 },
        swamp:  { color: 0x5d6b52, near: 22, far: 60 },
        snow:   { color: 0xdbe8f0, near: 35, far: 90 },
    },

    COLORS: {
        GRASS: 0x5a8f3e,
        SWAMP_GROUND: 0x4b5a32,
        SNOW_GROUND: 0xe8eef2,
        WATER: 0x2f7fd8,
        SWAMP_WATER: 0x3c5248,
        ICE: 0xa8d4f0,
        PINE: 0x2f6b34,
        SNOW_PINE: 0x9fbfa8,
        SWAMP_TREE: 0x445a2a,
        TRUNK: 0x7a5232,
        STONE: 0x8a8d91,
        CAT_FUR: 0xf0a060,
        CAT_BELLY: 0xffe0c0,
        ARMOR: 0xc0c8d0,
        COLLAR: 0xd32f2f,
        BELL: 0xffd54f,
    },

    AUDIO: {
        MASTER_VOLUME: 0.5,
        WIND_VOLUME: 0.25,
    },
};
