// Loot rules. Pure functions: easy to test and to tweak.
import { CONFIG } from '../config.js';

// Picks one entry from a weighted table: [{ type, weight }, ...].
// `random` is a function returning a float in [0, 1) (Math.random by default).
// Returns the chosen `type` string.
export function pickWeighted(table, random = Math.random) {
    const total = table.reduce((sum, entry) => sum + entry.weight, 0);
    let roll = random() * total;
    for (const entry of table) {
        roll -= entry.weight;
        if (roll < 0) return entry.type;
    }
    return table[table.length - 1].type;
}

// Decides what a dead enemy drops. Returns an item type string or null.
export function rollLoot(enemyStats, random = Math.random) {
    if (random() >= enemyStats.LOOT_CHANCE) return null;
    return pickWeighted(CONFIG.LOOT.TABLE, random);
}
