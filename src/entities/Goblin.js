// =============================================================================
// Goblin.js — base enemy. ArcherGoblin and HeavyGoblin extend it.
//
// Lifecycle (managed by Game):
//   new Goblin(scene, x, z, playerLevel)   -> added to the scene
//   goblin.update(dt, ctx)                 -> every frame
//   goblin.takeHit(damage, fromPos)        -> returns true if it just died
//   goblin.removed === true                -> Game calls dispose() and drops it
//
// `ctx` passed to update():
//   { player, world, camera, spawnProjectile(from, to, damage, speed), onPlayerHit(dealt, enemy) }
//
// To make a new enemy type, extend this class and override:
//   - decorate(model)          : add meshes to the model (hat, weapon...)
//   - combat(dt, ctx, dist)    : what to do while the player is in aggro range
// =============================================================================
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { distanceXZ, headingFromDirection } from '../core/math.js';

// Geometries shared by every goblin (never dispose them).
const GEO = {
    body: new THREE.ConeGeometry(0.42, 0.95, 6).translate(0, 0.48, 0),
    head: new THREE.BoxGeometry(0.46, 0.4, 0.42).translate(0, 1.12, 0),
    ear: new THREE.ConeGeometry(0.08, 0.35, 4),
    eye: new THREE.BoxGeometry(0.08, 0.07, 0.02),
    club: new THREE.BoxGeometry(0.1, 0.1, 0.7).translate(0, 0, 0.35),
    barBg: new THREE.PlaneGeometry(0.9, 0.12),
    barFill: new THREE.PlaneGeometry(0.86, 0.08).translate(0.43, 0, 0), // grows from the left
};
const EYE_MAT = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
const CLUB_MAT = new THREE.MeshLambertMaterial({ color: 0x6d4c41 });
const BAR_BG_MAT = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.6, depthTest: false });

export class Goblin {
    constructor(scene, x, z, playerLevel = 1, stats = CONFIG.ENEMIES.goblin) {
        this.scene = scene;
        this.stats = stats;
        this.type = 'goblin';

        const S = CONFIG.SPAWN;
        const lvl = Math.max(0, playerLevel - 1);
        this.maxHealth = Math.round(stats.HEALTH * (1 + lvl * S.HEALTH_SCALE_PER_LEVEL));
        this.health = this.maxHealth;
        this.damage = Math.round(stats.DAMAGE * (1 + lvl * S.DAMAGE_SCALE_PER_LEVEL));
        this.speed = stats.SPEED;
        this.radius = 0.35 * stats.SCALE;

        this.state = 'wander';          // 'wander' | 'chase' | 'dead'
        this.attackCooldown = Math.random() * stats.ATTACK_COOLDOWN;
        this.wanderTarget = null;
        this.wanderTimer = 0;
        this.knockback = new THREE.Vector2(0, 0);
        this.flash = 0;
        this.lunge = 0;
        this.deathTimer = 0;
        this.isDead = false;
        this.removed = false;

        // root: position only (no rotation) so the health bar can face the camera.
        this.root = new THREE.Group();
        this.root.position.set(x, 0, z);
        this.model = new THREE.Group();
        this.root.add(this.model);
        this._buildModel();
        this._buildHealthBar();
        this.scene.add(this.root);
    }

    get position() { return this.root.position; }

    // -------------------------------------------------------------- model

    _buildModel() {
        // Per-goblin materials (not shared) so the hit flash only lights this goblin.
        this.skinMat = new THREE.MeshLambertMaterial({ color: this.stats.COLOR });
        this.bodyMat = new THREE.MeshLambertMaterial({ color: this.stats.TUNIC });
        const add = (geo, mat, x = 0, y = 0, z = 0) => {
            const m = new THREE.Mesh(geo, mat);
            m.position.set(x, y, z);
            m.castShadow = true;
            this.model.add(m);
            return m;
        };
        add(GEO.body, this.bodyMat);
        add(GEO.head, this.skinMat);
        for (const side of [-1, 1]) {
            const ear = add(GEO.ear, this.skinMat, side * 0.3, 1.18, 0);
            ear.rotation.z = -side * Math.PI / 2.4;
        }
        add(GEO.eye, EYE_MAT, -0.1, 1.15, 0.22);
        add(GEO.eye, EYE_MAT, 0.1, 1.15, 0.22);
        this.weapon = add(GEO.club, CLUB_MAT, 0.35, 0.6, 0.1);
        this.decorate(this.model);
        this.model.scale.setScalar(this.stats.SCALE);
    }

    // Hook for subclasses: add extra meshes to the model.
    decorate(model) { }

    _buildHealthBar() {
        this.healthBar = new THREE.Group();
        this.healthBar.position.y = 1.7 * this.stats.SCALE;
        const bg = new THREE.Mesh(GEO.barBg, BAR_BG_MAT);
        this.barFillMat = new THREE.MeshBasicMaterial({ color: 0xff5252, depthTest: false });
        this.barFill = new THREE.Mesh(GEO.barFill, this.barFillMat);
        this.barFill.position.set(-0.43, 0, 0.001);
        bg.renderOrder = 10;
        this.barFill.renderOrder = 11;
        this.healthBar.add(bg, this.barFill);
        this.healthBar.visible = false;
        this.root.add(this.healthBar);
    }

    // ------------------------------------------------------------- update

    update(dt, ctx) {
        if (this.isDead) {
            this._updateDeath(dt);
            return;
        }
        this.attackCooldown = Math.max(0, this.attackCooldown - dt);

        const dist = distanceXZ(this.position, ctx.player.position);
        if (dist < this.stats.AGGRO_RADIUS && !ctx.player.isDead) {
            this.state = 'chase';
            this.combat(dt, ctx, dist);
        } else {
            this.state = 'wander';
            this.wander(dt, ctx.world);
        }

        // Knockback decays quickly.
        if (this.knockback.lengthSq() > 0.001) {
            this.tryMove(this.knockback.x * dt, this.knockback.y * dt, ctx.world);
            this.knockback.multiplyScalar(Math.exp(-10 * dt));
        }

        // Visual feedback
        this.flash = Math.max(0, this.flash - dt * 5);
        this.bodyMat.emissive.setRGB(this.flash, this.flash, this.flash);
        this.skinMat.emissive.setRGB(this.flash, this.flash, this.flash);
        this.lunge = Math.max(0, this.lunge - dt * 4);
        this.weapon.rotation.x = -this.lunge * 1.5;

        this.healthBar.visible = this.health < this.maxHealth;
        this.healthBar.quaternion.copy(ctx.camera.quaternion);
        this.barFill.scale.x = Math.max(0.001, this.health / this.maxHealth);
    }

    // Default behavior: melee. Walk to the player, hit when in range.
    combat(dt, ctx, dist) {
        const player = ctx.player.position;
        this.faceTowards(player.x, player.z, dt);
        if (dist > this.stats.ATTACK_RANGE * 0.8) {
            this.moveTowards(player.x, player.z, this.speed, dt, ctx.world);
        }
        if (dist <= this.stats.ATTACK_RANGE && this.attackCooldown <= 0) {
            this.attackCooldown = this.stats.ATTACK_COOLDOWN;
            this.lunge = 1;
            const dealt = ctx.player.takeDamage(this.damage);
            if (dealt > 0) ctx.onPlayerHit(dealt, this);
        }
    }

    wander(dt, world) {
        this.wanderTimer -= dt;
        if (this.wanderTimer <= 0 || !this.wanderTarget) {
            this.wanderTimer = 2 + Math.random() * 3;
            const a = Math.random() * Math.PI * 2;
            const r = 1 + Math.random() * 4;
            this.wanderTarget = { x: this.position.x + Math.cos(a) * r, z: this.position.z + Math.sin(a) * r };
        }
        if (distanceXZ(this.position, this.wanderTarget) > 0.3) {
            this.faceTowards(this.wanderTarget.x, this.wanderTarget.z, dt);
            const moved = this.moveTowards(this.wanderTarget.x, this.wanderTarget.z, this.speed * 0.4, dt, world);
            if (!moved) this.wanderTimer = 0; // blocked: pick another target
        }
    }

    // ------------------------------------------------------------ helpers

    faceTowards(x, z, dt) {
        const target = headingFromDirection(x - this.position.x, z - this.position.z);
        let diff = target - this.model.rotation.y;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        this.model.rotation.y += diff * (1 - Math.exp(-10 * dt));
    }

    // Moves towards (x, z) at `speed`. Returns false if fully blocked.
    moveTowards(x, z, speed, dt, world) {
        const dx = x - this.position.x;
        const dz = z - this.position.z;
        const len = Math.sqrt(dx * dx + dz * dz);
        if (len < 0.001) return true;
        return this.tryMove((dx / len) * speed * dt, (dz / len) * speed * dt, world);
    }

    // Moves by (dx, dz) with per-axis collision. Returns false if both axes are blocked.
    tryMove(dx, dz, world) {
        const p = this.position;
        let moved = false;
        if (world.isWalkableCircle(p.x + dx, p.z, this.radius)) { p.x += dx; moved = true; }
        if (world.isWalkableCircle(p.x, p.z + dz, this.radius)) { p.z += dz; moved = true; }
        return moved;
    }

    // ------------------------------------------------------- damage & death

    // Returns true if this hit killed the goblin.
    takeHit(damage, fromPos) {
        if (this.isDead) return false;
        this.health -= damage;
        this.flash = 1;
        const dx = this.position.x - fromPos.x;
        const dz = this.position.z - fromPos.z;
        const len = Math.sqrt(dx * dx + dz * dz) || 1;
        const force = 8 / this.stats.SCALE;
        this.knockback.set((dx / len) * force, (dz / len) * force);
        if (this.health <= 0) {
            this.die();
            return true;
        }
        return false;
    }

    die() {
        this.isDead = true;
        this.state = 'dead';
        this.health = 0;
        this.deathTimer = 0.4;
        this.healthBar.visible = false;
    }

    _updateDeath(dt) {
        this.deathTimer -= dt;
        const k = Math.max(0, this.deathTimer / 0.4);
        this.model.scale.set(this.stats.SCALE * (1 + (1 - k) * 0.5), this.stats.SCALE * k, this.stats.SCALE * (1 + (1 - k) * 0.5));
        if (this.deathTimer <= 0) this.removed = true;
    }

    // Removes meshes from the scene and frees per-instance materials.
    // Shared geometries/materials (GEO, EYE_MAT...) are NOT disposed.
    dispose() {
        this.scene.remove(this.root);
        this.bodyMat.dispose();
        this.skinMat.dispose();
        this.barFillMat.dispose();
    }
}
