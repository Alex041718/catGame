export const CONFIG = {
    WORLD_SIZE: 80,
    TILE_SIZE: 2,
    PLAYER_SPEED: 0.18,
    PLAYER_HEALTH: 100,
    GOBLIN_RADIUS: 6,
    GOBLIN_DAMAGE: 10,
    GOBLIN_HEALTH: 50,
    ATTACK_RANGE: 2.5,
    COLORS: {
        GRASS: 0x335533,
        RIVER: 0x0044ff,
        SWAMP_RIVER: 0x2c3e50,
        FROZEN_RIVER: 0x99ccff,
        WOOD: 0x885533,
        STONE: 0x888888,
        CAT: 0xffccaa,
        GOBLIN: 0x44aa44,
        ARMOR: 0xaaaaaa,
        ACCESSORY: 0xffffff
    },
    UPGRADE_COST: 50,
    SWORDS: [
        { name: "Épée en bois", damage: 20, color: 0x8b4513, geometry: new THREE.BoxGeometry(0.2, 0.2, 1.5) },
        { name: "Épée en fer", damage: 35, color: 0xaaaaaa, geometry: new THREE.BoxGeometry(0.25, 0.25, 1.8) },
        { name: "Épée en or", damage: 50, color: 0xffd700, geometry: new THREE.BoxGeometry(0.3, 0.3, 2.0) },
        { name: "Épée de Feu", damage: 75, color: 0xff4500, geometry: new THREE.BoxGeometry(0.35, 0.35, 2.2) }
    ]
};
