// =============================================================================
// autotest.js — scripted self-test, runs inside the real game.
//
// Open index.html?autotest=1&seed=42 (or run `npm run smoke`).
// It drives the game through simulated key presses and prints:
//   [AUTOTEST] ok   - <step>
//   [AUTOTEST] PASS               (everything worked)
//   [AUTOTEST] FAIL: <reason>     (first failing step)
//
// When you add a feature, add a step here. Keep steps independent and short.
// =============================================================================
import { CONFIG } from '../config.js';
import { TILE } from '../world/World.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitUntil(condition, timeoutMs, label) {
    const start = performance.now();
    while (!condition()) {
        if (performance.now() - start > timeoutMs) throw new Error(`timeout: ${label}`);
        await sleep(50);
    }
}

function assert(condition, message) {
    if (!condition) throw new Error(message);
}

// Waits until the game loop has run `count` more frames.
// Never use a fixed sleep() after an input: headless Chrome can render at 5 FPS.
async function waitFrames(game, count = 2) {
    const target = game.frame + count;
    await waitUntil(() => game.frame >= target, 5000, `${count} frames`);
}

// Holds a key for `ms` milliseconds (and at least a few frames).
async function hold(game, code, ms) {
    game.input.press(code);
    await sleep(ms);
    await waitFrames(game, 3);
    game.input.release(code);
}

// Simulates one tap: the key is seen by wasPressed() during the next frame.
async function tap(game, code) {
    game.input.press(code);
    await waitFrames(game, 2);
    game.input.release(code);
    await waitFrames(game, 1);
}

export async function runAutotest(game) {
    const log = (msg) => console.log(`[AUTOTEST] ${msg}`);
    const step = async (name, fn) => {
        await fn();
        log(`ok   - ${name}`);
    };

    try {
        const player = game.player;

        await step('world generated', async () => {
            const stats = game.world.stats();
            assert(stats.GRASS > 1000, `too little grass: ${stats.GRASS}`);
            assert(stats.WATER > 0 && stats.BRIDGE > 0, 'no river or no bridge');
            assert(game.world.isWalkable(player.position.x, player.position.z), 'player spawned on a blocked tile');
            assert(game.worldMeshes.length >= 8, `only ${game.worldMeshes.length} world meshes`);
        });

        await step('enemies spawned', async () => {
            assert(game.enemies.length > 0, 'no enemies');
            for (const e of game.enemies) {
                assert(game.world.isWalkable(e.position.x, e.position.z), `${e.type} spawned on a blocked tile`);
            }
        });

        await step('start screen -> playing', async () => {
            assert(game.state === 'START', `state is ${game.state}`);
            await tap(game, 'Enter');
            await waitUntil(() => game.state === 'PLAYING', 2000, 'state PLAYING');
        });

        // Remove enemies so they do not interfere with the next steps.
        game.enemies.forEach((e) => e.dispose());
        game.enemies = [];
        game.spawnTimer = 9999;

        await step('player moves', async () => {
            const before = { x: player.position.x, z: player.position.z };
            await hold(game, 'KeyD', 500);
            const moved = Math.hypot(player.position.x - before.x, player.position.z - before.z);
            assert(moved > 0.5, `moved only ${moved.toFixed(2)} units`);
            assert(Number.isFinite(player.position.x) && Number.isFinite(player.position.z), 'position is NaN');
        });

        await step('mouse movement (right button + cursor)', async () => {
            // Hold the right button with the cursor to the right of the cat:
            // same world direction as pressing KeyD (screen right).
            const input = game.input;
            const before = { x: player.position.x, z: player.position.z };
            input.mouseRight = true;
            input.mouseX = input.playerScreen.x + 200;
            input.mouseY = input.playerScreen.y;
            await waitFrames(game, 10);
            input.mouseRight = false;
            const moved = Math.hypot(player.position.x - before.x, player.position.z - before.z);
            assert(moved > 0.5, `moved only ${moved.toFixed(2)} units with the mouse`);
            // With no right button held, the mouse must not move the cat.
            const after = { x: player.position.x, z: player.position.z };
            await waitFrames(game, 5);
            const drift = Math.hypot(player.position.x - after.x, player.position.z - after.z);
            assert(drift <= 0.01, `cat drifted ${drift.toFixed(2)} units without the mouse`);
        });

        await step('player is blocked by obstacles', async () => {
            // Find a walkable tile whose west neighbour is blocked, then push west for 2 s.
            // Runs synchronously (no frame in between), with a fake input object.
            const w = game.world;
            let found = null;
            for (let tz = 2; tz < w.size - 2 && !found; tz++) {
                for (let tx = 2; tx < w.size - 2 && !found; tx++) {
                    const walkable = w.getTile(tx, tz) === TILE.GRASS;
                    const blocked = [TILE.TREE, TILE.MOUNTAIN, TILE.WATER].includes(w.getTile(tx - 1, tz));
                    if (walkable && blocked) found = { tx, tz };
                }
            }
            assert(found, 'no test spot found');
            const saved = player.position.clone();
            const spot = w.tileToWorld(found.tx, found.tz);
            player.position.set(spot.x, 0, spot.z);
            const pushWest = { getMoveVector: () => ({ x: -1, z: 0 }) };
            for (let i = 0; i < 120; i++) player.update(1 / 60, pushWest, w, null, null);
            const { tx } = w.worldToTile(player.position.x, player.position.z);
            assert(tx === found.tx, `player walked into a blocked tile (tile x ${tx}, expected ${found.tx})`);
            player.position.copy(saved);
        });

        await step('attack kills a goblin and gives XP', async () => {
            const f = player.facing;
            const ex = player.position.x + Math.sin(f) * 1.2;
            const ez = player.position.z + Math.cos(f) * 1.2;
            // Make sure the test spot is walkable.
            const tile = game.world.tileAtWorld(ex, ez);
            assert(tile === TILE.GRASS || tile === TILE.BRIDGE || tile === TILE.ICE, 'test spot blocked');
            const goblin = game.spawnEnemy('goblin', ex, ez);
            const xpBefore = player.xp + player.level * 1000;
            player.health = player.maxHealth;
            game.input.press('KeyE');
            await waitUntil(() => goblin.isDead, 8000, 'goblin dies');
            game.input.release('KeyE');
            await waitUntil(() => !game.enemies.includes(goblin), 2000, 'goblin removed');
            assert(player.xp + player.level * 1000 > xpBefore, 'no XP gained');
            assert(player.kills === 1, `kills = ${player.kills}`);
        });

        await step('attack has a cooldown', async () => {
            player.attackCooldown = 0;
            assert(player.tryAttack() === true, 'first attack refused');
            assert(player.tryAttack() === false, 'second attack in the same frame accepted');
        });

        await step('potion heals', async () => {
            player.potions = 1;
            player.health = 40;
            await tap(game, 'KeyF');
            assert(player.health === 40 + CONFIG.PLAYER.POTION_HEAL, `health = ${player.health}`);
            assert(player.potions === 0, `potions = ${player.potions}`);
        });

        await step('items are picked up', async () => {
            const goldBefore = player.gold;
            game.items.push(new (await import('../entities/Item.js')).Item(
                game.renderer.scene, player.position.x, player.position.z, 'gold'));
            await waitUntil(() => player.gold > goldBefore, 2000, 'gold picked up');
            assert(game.items.length === 0, 'item not removed');
        });

        await step('level up unlocks the next sword', async () => {
            player.gainXp(10_000);
            assert(player.level >= 3, `level = ${player.level}`);
            await tap(game, 'KeyG');
            assert(player.swordIndex !== 0, 'sword did not change');
        });

        await step('skill point upgrade', async () => {
            const speedBefore = player.speed;
            const points = player.skillPoints;
            await tap(game, 'Digit1');
            assert(player.speed > speedBefore, 'speed unchanged');
            assert(player.skillPoints === points - 1, 'skill point not spent');
        });

        await step('forge upgrade', async () => {
            player.gold = CONFIG.FORGE.COST;
            const dmg = player.attackDamage;
            await tap(game, 'KeyK');
            assert(player.gold === 0, `gold = ${player.gold}`);
            assert(player.attackDamage > dmg, 'damage unchanged');
            assert(CONFIG.SWORDS[player.swordIndex].damage < player.attackDamage, 'forge must not mutate CONFIG');
        });

        await step('inventory toggles', async () => {
            await tap(game, 'KeyI');
            assert(game.hud.isInventoryOpen, 'inventory not open');
            await tap(game, 'KeyI');
            assert(!game.hud.isInventoryOpen, 'inventory not closed');
        });

        await step('pause and resume', async () => {
            await tap(game, 'Escape');
            assert(game.state === 'PAUSED', `state = ${game.state}`);
            const t = game.elapsed;
            await waitFrames(game, 5);
            assert(game.elapsed === t, 'time advanced while paused');
            await tap(game, 'Escape');
            assert(game.state === 'PLAYING', `state = ${game.state}`);
        });

        await step('archer throws projectiles that hurt', async () => {
            player.health = player.maxHealth;
            player.invulnerable = 0;
            const f = player.facing + Math.PI;
            const archer = game.spawnEnemy('archer',
                player.position.x + Math.sin(f) * 5, player.position.z + Math.cos(f) * 5);
            assert(archer, 'archer not spawned');
            archer.attackCooldown = 0;
            await waitUntil(() => player.health < player.maxHealth, 6000, 'player hurt by a stone');
            archer.die();
        });

        await step('enemies spawn over time', async () => {
            const count = game.enemies.filter((e) => !e.isDead).length;
            game.spawnTimer = 0;
            await waitFrames(game, 3);
            assert(game.enemies.filter((e) => !e.isDead).length > count, 'no enemy spawned');
        });

        await step('death -> game over', async () => {
            player.invulnerable = 0;
            player.takeDamage(99999);
            await waitUntil(() => game.state === 'GAME_OVER', 2000, 'state GAME_OVER');
        });

        assert(game.errors.length === 0, `errors in the game loop: ${game.errors.join(' | ')}`);
        const info = game.renderer.renderer.info.render;
        log(`draw calls ${info.calls}, triangles ${info.triangles}`);
        log('PASS');
        document.body.dataset.autotest = 'pass';
    } catch (err) {
        log(`FAIL: ${err.message}`);
        document.body.dataset.autotest = 'fail';
    }
}
