// =============================================================================
// Game.js — owns every system and runs the main loop.
//
// Frame order (see update()):
//   1. global keys (pause, inventory)       5. projectiles  (+ hits on player)
//   2. player actions (potion, sword...)    6. items        (+ pickup)
//   3. player.update  + attack resolution   7. spawner, particles, camera
//   4. enemies.update                       8. HUD, death check
//
// States:  'START' -> 'PLAYING' <-> 'PAUSED'
//                         └──────> 'GAME_OVER'
//
// All times are in SECONDS. dt is clamped to 0.05 s so a frozen tab does not
// teleport everything when it comes back.
// =============================================================================
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { Renderer } from '../engine/Renderer.js';
import { AudioManager } from '../engine/AudioManager.js';
import { ParticleSystem } from '../engine/ParticleSystem.js';
import { Input } from './Input.js';
import { World } from '../world/World.js';
import { buildWorldMeshes } from '../world/WorldBuilder.js';
import { Player } from '../entities/Player.js';
import { Goblin } from '../entities/Goblin.js';
import { ArcherGoblin } from '../entities/ArcherGoblin.js';
import { HeavyGoblin } from '../entities/HeavyGoblin.js';
import { Projectile } from '../entities/Projectile.js';
import { Item } from '../entities/Item.js';
import { Hud } from '../ui/Hud.js';
import { distanceXZ } from './math.js';
import { isInAttackArc } from './combat.js';
import { rollLoot, pickWeighted } from './loot.js';

// Enemy type name (CONFIG.ENEMIES key) -> class. Add new enemy types here.
export const ENEMY_CLASSES = {
    goblin: Goblin,
    archer: ArcherGoblin,
    heavy: HeavyGoblin,
};

const MAX_DT = 0.05;
const HIT_STOP = 0.05; // freeze-frame on a successful hit (game feel)

export class Game {
    constructor({ seed, debug = false }) {
        this.seed = seed;
        this.debug = debug;
        this.state = 'START';
        this.elapsed = 0;
        this.hitStop = 0;
        this.spawnTimer = CONFIG.SPAWN.RESPAWN_INTERVAL;
        this.errors = [];
        this.frame = 0; // number of frames rendered (used by the autotest)

        this.renderer = new Renderer();
        this.audio = new AudioManager();
        this.input = new Input();
        this.hud = new Hud();
        this.particles = new ParticleSystem(this.renderer.scene);

        this.world = new World(seed);
        this.worldMeshes = buildWorldMeshes(this.renderer.scene, this.world);

        this.player = new Player(this.renderer.scene);
        const spawn = this.world.spawnPoint;
        this.player.position.set(spawn.x, 0, spawn.z);
        this.renderer.follow(this.player.position, 0, true);

        this.enemies = [];
        this.projectiles = [];
        this.items = [];
        for (let i = 0; i < CONFIG.SPAWN.INITIAL_ENEMIES; i++) this.spawnEnemy();

        // Context object handed to enemies every frame (see Goblin.update).
        this.enemyContext = {
            player: this.player,
            world: this.world,
            camera: this.renderer.camera,
            spawnProjectile: (from, to, damage, speed) => this.spawnProjectile(from, to, damage, speed),
            onPlayerHit: (dealt, enemy) => this.onPlayerHit(dealt, enemy.stats.SHAKE),
        };

        this._bindUi();
        this.clock = new THREE.Clock();
        this.loop = this.loop.bind(this);
    }

    // ------------------------------------------------------------ lifecycle

    start() {
        this.hud.showStart(true);
        this.hud.fade(0, 1.5);
        requestAnimationFrame(this.loop);
    }

    // Leaves the start screen. Called from a click / key press, which lets audio start.
    begin() {
        if (this.state !== 'START') return;
        this.audio.unlock();
        this.state = 'PLAYING';
        this.hud.showStart(false);
        this.hud.toast('Bonne chance, chevalier !');
    }

    setPaused(paused) {
        if (paused && this.state === 'PLAYING') {
            this.state = 'PAUSED';
            this.audio.pause();
            this.hud.showPause(true, this.player);
        } else if (!paused && this.state === 'PAUSED') {
            this.state = 'PLAYING';
            this.audio.resume();
            this.hud.showPause(false);
        }
    }

    gameOver() {
        this.state = 'GAME_OVER';
        this.hud.showGameOver(this.player);
        this.hud.fade(0.5, 2);
    }

    restart() {
        window.location.reload(); // simplest way to get a clean state
    }

    _bindUi() {
        const e = this.hud.el;
        e.startButton.addEventListener('click', () => this.begin());
        e.resumeButton.addEventListener('click', () => this.setPaused(false));
        e.quitButton.addEventListener('click', () => this.restart());
        e.restartButton.addEventListener('click', () => this.restart());
    }

    // ----------------------------------------------------------------- loop

    loop() {
        const dt = Math.min(this.clock.getDelta(), MAX_DT);
        try {
            this.update(dt);
            this.renderer.render(this.elapsed);
        } catch (err) {
            // Log once per message, keep the loop alive so the error is visible.
            if (!this.errors.includes(err.message)) {
                this.errors.push(err.message);
                console.error(err);
            }
        }
        this.input.endFrame();
        this.frame++;
        requestAnimationFrame(this.loop);
    }

    update(dt) {
        this.handleGlobalKeys();
        if (this.debug) this.updateDebug(dt);
        if (this.state !== 'PLAYING') return;

        if (this.hitStop > 0) {
            this.hitStop -= dt;
            return;
        }
        this.elapsed += dt;

        this.updatePlayerScreenPosition();
        this.handlePlayerActions();
        this.player.update(dt, this.input, this.world, this.audio, this.particles);
        this.updateRegeneration(dt);
        if ((this.input.isDown('KeyE', 'Space') || this.input.mouseLeftJustPressed) && this.player.tryAttack()) {
            this.audio.playSwing();
            this.resolvePlayerAttack();
        }

        this.updateEnemies(dt);
        this.updateProjectiles(dt);
        this.updateItems(dt);
        this.updateSpawner(dt);
        this.particles.update(dt);

        this.renderer.follow(this.player.position, dt);
        this.renderer.setAtmosphere(this.world.biomeNameAt(this.player.position.x, this.player.position.z), dt);
        this.hud.update(this.player);

        if (this.player.isDead) this.gameOver();
    }

    // Project the player position to screen pixels so Input can measure the
    // mouse distance to the cat while the right button is held.
    updatePlayerScreenPosition() {
        const v = new THREE.Vector3(this.player.position.x, 0, this.player.position.z);
        v.project(this.renderer.camera);
        this.input.playerScreen.x = (v.x + 1) * 0.5 * window.innerWidth;
        this.input.playerScreen.y = (1 - v.y) * 0.5 * window.innerHeight;
    }

    // ---------------------------------------------------------------- input

    handleGlobalKeys() {
        const input = this.input;
        if (this.state === 'START' && input.wasPressed('Enter', 'Space')) this.begin();
        if (input.wasPressed('Escape', 'KeyP')) this.setPaused(this.state === 'PLAYING');
        if (input.wasPressed('KeyI') && this.state === 'PLAYING') this.hud.toggleInventory(this.player);
    }

    // One-shot actions: wasPressed() so holding a key does not repeat them.
    handlePlayerActions() {
        const input = this.input;
        const player = this.player;

        if (input.wasPressed('KeyF')) {
            if (player.usePotion()) {
                this.audio.playPotion();
                this.particles.burst(player.position.x, 0.8, player.position.z, 0x66ff66, 14);
            } else {
                this.audio.playError();
                this.hud.toast(player.potions > 0 ? 'Santé déjà pleine' : 'Pas de potion');
            }
        }

        if (input.wasPressed('KeyG')) {
            if (player.cycleSword()) this.hud.toast(player.sword.name);
            else this.hud.toast('Aucune autre épée débloquée');
        }

        if (input.wasPressed('KeyK')) {
            if (player.forgeSword()) {
                this.audio.playLevelUp();
                this.hud.toast(`${player.sword.name} forgée : ${player.attackDamage} dégâts`);
            } else {
                this.audio.playError();
                this.hud.toast(`Forge : ${CONFIG.FORGE.COST} or nécessaires`);
            }
        }

        const upgrades = { Digit1: 'speed', Digit2: 'health', Digit3: 'damage' };
        for (const [code, type] of Object.entries(upgrades)) {
            if (!input.wasPressed(code)) continue;
            if (player.spendSkillPoint(type)) this.hud.toast(`Amélioration : ${type}`);
            else this.hud.toast('Aucun point de compétence');
        }
    }

    // --------------------------------------------------------------- combat

    resolvePlayerAttack() {
        const p = this.player;
        let hitSomething = false;
        for (const enemy of this.enemies) {
            if (enemy.isDead) continue;
            if (!isInAttackArc(p.position, p.facing, enemy.position, CONFIG.PLAYER.ATTACK_RANGE, CONFIG.PLAYER.ATTACK_HALF_ARC)) continue;
            hitSomething = true;
            const killed = enemy.takeHit(p.attackDamage, p.position);
            this.particles.burst(enemy.position.x, 0.8, enemy.position.z, 0xffffff, 8);
            if (killed) this.onEnemyKilled(enemy);
        }
        if (hitSomething) {
            this.audio.playHit();
            this.renderer.shake(0.25);
            this.hitStop = HIT_STOP;
        }
    }

    onEnemyKilled(enemy) {
        const p = this.player;
        p.kills++;
        this.audio.playEnemyDeath();
        this.particles.burst(enemy.position.x, 0.6, enemy.position.z, enemy.stats.COLOR, 16, { speed: 4 });

        const levels = p.gainXp(enemy.stats.XP);
        if (levels > 0) {
            this.audio.playLevelUp();
            this.particles.burst(p.position.x, 1, p.position.z, 0xffd700, 30, { speed: 5, life: 1 });
            const unlocked = CONFIG.SWORDS.find((s) => s.unlockLevel === p.level);
            this.hud.toast(unlocked
                ? `Niveau ${p.level} ! ${unlocked.name} débloquée (G)`
                : `Niveau ${p.level} ! +1 point de compétence`, 3);
        }

        const loot = rollLoot(enemy.stats);
        if (loot) this.items.push(new Item(this.renderer.scene, enemy.position.x, enemy.position.z, loot));
    }

    // Passive regeneration: heals the player slowly when it is safe.
    // Settings: CONFIG.REGEN (RATE, SAFE_RADIUS, DELAY_AFTER_HIT).
    // Available: this.player.health / maxHealth / timeSinceHit / isDead,
    //            this.enemies (each has .isDead and .position), distanceXZ(a, b).
    updateRegeneration(dt) {
        // TODO(human): decide when the cat regenerates, then heal it.
    }

    onPlayerHit(dealt, shake = 0.3) {
        this.audio.playHurt();
        this.renderer.shake(shake);
        this.particles.burst(this.player.position.x, 0.8, this.player.position.z, 0xff4444, 10);
    }

    // ------------------------------------------------------------- entities

    updateEnemies(dt) {
        for (const enemy of this.enemies) enemy.update(dt, this.enemyContext);
        // Remove finished enemies (filter = no index bugs, unlike splice in forEach).
        this.enemies = this.enemies.filter((enemy) => {
            if (!enemy.removed) return true;
            enemy.dispose();
            return false;
        });
    }

    updateProjectiles(dt) {
        const player = this.player;
        for (const proj of this.projectiles) {
            proj.update(dt, this.world);
            if (!proj.dead && distanceXZ(proj.position, player.position) < 0.6) {
                proj.dead = true;
                const dealt = player.takeDamage(proj.damage);
                if (dealt > 0) this.onPlayerHit(dealt, 0.2);
            }
        }
        this.projectiles = this.projectiles.filter((proj) => {
            if (!proj.dead) return true;
            proj.dispose();
            return false;
        });
    }

    updateItems(dt) {
        const player = this.player;
        for (const item of this.items) {
            item.update(dt);
            if (distanceXZ(item.position, player.position) < CONFIG.PLAYER.PICKUP_RADIUS) {
                item.collected = true;
                this.hud.toast(player.collect(item));
                this.audio.playPickup();
            }
        }
        this.items = this.items.filter((item) => {
            if (!item.collected && !item.expired) return true;
            item.dispose();
            return false;
        });
    }

    updateSpawner(dt) {
        this.spawnTimer -= dt;
        if (this.spawnTimer > 0) return;
        this.spawnTimer = CONFIG.SPAWN.RESPAWN_INTERVAL;
        const alive = this.enemies.filter((e) => !e.isDead).length;
        if (alive < CONFIG.SPAWN.MAX_ENEMIES) this.spawnEnemy();
    }

    // Spawns an enemy. type: a key of ENEMY_CLASSES (random if omitted).
    // x, z: position (random walkable spot far from the player if omitted).
    spawnEnemy(type, x, z) {
        const enemyType = type ?? pickWeighted(
            Object.entries(CONFIG.SPAWN.WEIGHTS).map(([t, weight]) => ({ type: t, weight })),
        );
        const EnemyClass = ENEMY_CLASSES[enemyType];
        if (!EnemyClass) throw new Error(`[Game] Unknown enemy type "${enemyType}"`);

        if (x === undefined || z === undefined) {
            const pos = this.world.randomWalkablePosition(
                (p) => distanceXZ(p, this.player.position) > CONFIG.SPAWN.MIN_DIST_FROM_PLAYER,
            );
            if (!pos) return null;
            x = pos.x;
            z = pos.z;
        }
        const enemy = new EnemyClass(this.renderer.scene, x, z, this.player.level);
        this.enemies.push(enemy);
        return enemy;
    }

    spawnProjectile(from, to, damage, speed) {
        this.projectiles.push(new Projectile(this.renderer.scene, from, to, damage, speed));
        this.audio.playShoot();
    }

    // ---------------------------------------------------------------- debug

    updateDebug(dt) {
        this.fpsAccum = (this.fpsAccum ?? 0) + dt;
        this.fpsFrames = (this.fpsFrames ?? 0) + 1;
        if (this.fpsAccum < 0.5) return;
        const fps = Math.round(this.fpsFrames / this.fpsAccum);
        this.fpsAccum = 0;
        this.fpsFrames = 0;
        const p = this.player.position;
        const { tx, tz } = this.world.worldToTile(p.x, p.z);
        const info = this.renderer.renderer.info.render;
        this.hud.setDebug(
            `FPS ${fps} | state ${this.state} | seed ${this.seed}\n`
            + `pos ${p.x.toFixed(1)}, ${p.z.toFixed(1)} | tile ${tx},${tz} | ${this.world.biomeNameAt(p.x, p.z)}\n`
            + `enemies ${this.enemies.length} | projectiles ${this.projectiles.length} | items ${this.items.length}\n`
            + `draw calls ${info.calls} | triangles ${info.triangles}`,
        );
    }
}
