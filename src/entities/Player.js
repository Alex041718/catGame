// =============================================================================
// Player.js — the cat knight: model, movement, stats, inventory, progression.
//
// Player does NOT know about enemies. Game asks it to attack (tryAttack) and
// then resolves hits itself (Game.resolvePlayerAttack). This keeps the
// dependencies one-way: Game -> Player, never Player -> Game.
//
// Model layout (all children of this.group, facing +z):
//   group (position + rotation.y)
//    ├─ body, head, ears, eyes, legs[4], tail
//    ├─ armor (visible only when hasArmor)
//    └─ swordPivot (rotates during the swing) └─ sword blade + guard
// =============================================================================
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { damp, lerpAngle, headingFromDirection } from '../core/math.js';

const P = CONFIG.PLAYER;

export class Player {
    constructor(scene) {
        this.scene = scene;

        // ---- Stats ----
        this.maxHealth = P.MAX_HEALTH;
        this.health = this.maxHealth;
        this.speed = P.SPEED;
        this.bonusDamage = 0;

        // ---- Progression ----
        this.level = 1;
        this.xp = 0;
        this.nextLevelXp = CONFIG.LEVELING.BASE_XP;
        this.skillPoints = 0;

        // ---- Inventory ----
        this.gold = 0;
        this.potions = 1;
        this.hasArmor = false;
        this.swordIndex = 0;
        this.forgeLevels = CONFIG.SWORDS.map(() => 0); // per-sword forge level (never mutate CONFIG)
        this.kills = 0;

        // ---- Timers (seconds) ----
        this.attackCooldown = 0;
        this.attackTimer = 0;     // > 0 while the swing animation plays
        this.invulnerable = 0;
        this.timeSinceHit = 0;    // seconds since the last damage taken
        this.flash = 0;
        this.walkTime = 0;
        this.stepTimer = 0;
        this.isMoving = false;

        this.group = new THREE.Group();
        this._buildModel();
        this._refreshSword();
        this.scene.add(this.group);
    }

    // ------------------------------------------------------------ accessors

    get position() { return this.group.position; }
    get facing() { return this.group.rotation.y; }
    get isDead() { return this.health <= 0; }
    get isAttacking() { return this.attackTimer > 0; }
    get sword() { return CONFIG.SWORDS[this.swordIndex]; }

    get attackDamage() {
        const forge = Math.pow(CONFIG.FORGE.DAMAGE_MULT, this.forgeLevels[this.swordIndex]);
        return Math.round(this.sword.damage * forge + this.bonusDamage);
    }

    isSwordUnlocked(index) {
        return this.level >= CONFIG.SWORDS[index].unlockLevel;
    }

    // ---------------------------------------------------------------- model

    _buildModel() {
        const C = CONFIG.COLORS;
        this.furMat = new THREE.MeshLambertMaterial({ color: C.CAT_FUR });
        const bellyMat = new THREE.MeshLambertMaterial({ color: C.CAT_BELLY });
        const darkMat = new THREE.MeshLambertMaterial({ color: 0x222222 });
        const pinkMat = new THREE.MeshLambertMaterial({ color: 0xff8fa3 });

        const box = (w, h, d, mat, x, y, z) => {
            const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
            m.position.set(x, y, z);
            m.castShadow = true;
            this.group.add(m);
            return m;
        };

        box(0.6, 0.45, 0.85, this.furMat, 0, 0.5, 0);          // body
        box(0.5, 0.2, 0.7, bellyMat, 0, 0.32, 0.02);           // belly
        this.head = box(0.55, 0.48, 0.5, this.furMat, 0, 0.88, 0.45);
        box(0.1, 0.1, 0.02, darkMat, -0.13, 0.94, 0.71);       // eyes
        box(0.1, 0.1, 0.02, darkMat, 0.13, 0.94, 0.71);
        box(0.08, 0.06, 0.03, pinkMat, 0, 0.82, 0.71);         // nose

        for (const side of [-1, 1]) {                           // ears
            const ear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.25, 4), this.furMat);
            ear.position.set(side * 0.17, 1.22, 0.42);
            ear.castShadow = true;
            this.group.add(ear);
        }

        this.legs = [[-0.2, 0.28], [0.2, 0.28], [-0.2, -0.28], [0.2, -0.28]].map(([x, z]) => {
            const pivot = new THREE.Group();
            pivot.position.set(x, 0.32, z);
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.32, 0.15), this.furMat);
            leg.position.y = -0.16;
            leg.castShadow = true;
            pivot.add(leg);
            this.group.add(pivot);
            return pivot;
        });

        this.tail = new THREE.Group();
        this.tail.position.set(0, 0.6, -0.42);
        const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.6), this.furMat);
        tailMesh.position.z = -0.3;
        tailMesh.castShadow = true;
        this.tail.add(tailMesh);
        this.tail.rotation.x = -0.7;
        this.group.add(this.tail);

        // Accessory: collar + bell (always worn).
        box(0.58, 0.08, 0.1, new THREE.MeshLambertMaterial({ color: C.COLLAR }), 0, 0.66, 0.36);
        const bell = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6),
            new THREE.MeshLambertMaterial({ color: C.BELL, emissive: 0x332200 }));
        bell.position.set(0, 0.58, 0.43);
        this.group.add(bell);

        // Armor plate on the back, hidden until picked up.
        this.armorMesh = box(0.68, 0.18, 0.7, new THREE.MeshLambertMaterial({ color: C.ARMOR }), 0, 0.78, -0.02);
        this.armorMesh.visible = false;

        // Sword: the pivot sits at the cat's right paw; the blade extends along +z.
        this.swordPivot = new THREE.Group();
        this.swordPivot.position.set(0.42, 0.55, 0.15);
        this.group.add(this.swordPivot);
        this.swordMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
        this.blade = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), this.swordMat);
        this.blade.castShadow = true;
        this.swordPivot.add(this.blade);
        const guard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.06),
            new THREE.MeshLambertMaterial({ color: 0x5d4037 }));
        guard.position.z = 0.05;
        this.swordPivot.add(guard);
    }

    // Resizes / recolors the blade to match the current sword.
    _refreshSword() {
        const s = this.sword;
        this.blade.scale.set(s.width, s.width * 0.5, s.length);
        this.blade.position.z = s.length / 2 + 0.08;
        this.swordMat.color.setHex(s.color);
        this.swordMat.emissive.setHex(s.id === 'fire' ? 0x551100 : 0x000000);
    }

    // --------------------------------------------------------------- update

    update(dt, input, world, audio, particles) {
        // Timers
        this.attackCooldown = Math.max(0, this.attackCooldown - dt);
        this.attackTimer = Math.max(0, this.attackTimer - dt);
        this.invulnerable = Math.max(0, this.invulnerable - dt);
        this.timeSinceHit += dt;

        // Movement with collision. X and Z are tested separately so the cat
        // slides along walls instead of stopping dead.
        let move = input.getMoveVector();
        // Mouse fallback: hold right button and move the mouse to walk toward
        // the pointer direction relative to the cat's screen position.
        if (move.x === 0 && move.z === 0 && typeof input.mouseMoveVector === 'function') {
            const mouse = input.mouseMoveVector();
            if (mouse) move = mouse;
        }
        this.isMoving = move.x !== 0 || move.z !== 0;
        if (this.isMoving) {
            const step = this.speed * dt;
            const pos = this.position;
            const nx = pos.x + move.x * step;
            if (world.isWalkableCircle(nx, pos.z, P.RADIUS)) pos.x = nx;
            const nz = pos.z + move.z * step;
            if (world.isWalkableCircle(pos.x, nz, P.RADIUS)) pos.z = nz;

            if (!this.isAttacking) {
                const target = headingFromDirection(move.x, move.z);
                this.group.rotation.y = lerpAngle(this.group.rotation.y, target, 1 - Math.exp(-15 * dt));
            }

            this.walkTime += dt;
            this.stepTimer -= dt;
            if (this.stepTimer <= 0) {
                this.stepTimer = 0.3;
                audio?.playStep();
                particles?.dust(pos.x, pos.z);
            }
        }

        this._animate(dt);
    }

    _animate(dt) {
        // Legs + tail
        const swing = this.isMoving ? Math.sin(this.walkTime * 14) * 0.6 : 0;
        this.legs[0].rotation.x = swing;
        this.legs[3].rotation.x = swing;
        this.legs[1].rotation.x = -swing;
        this.legs[2].rotation.x = -swing;
        this.tail.rotation.y = Math.sin(performance.now() * 0.004) * 0.4;

        // Sword: horizontal sweep from right to left while attacking.
        if (this.isAttacking) {
            const t = 1 - this.attackTimer / P.ATTACK_DURATION; // 0 -> 1
            this.swordPivot.rotation.y = 1.3 - t * 2.6;
            this.swordPivot.rotation.x = 0.1;
        } else {
            this.swordPivot.rotation.y = damp(this.swordPivot.rotation.y, 0.25, 10, dt);
            this.swordPivot.rotation.x = damp(this.swordPivot.rotation.x, -0.5, 10, dt);
        }

        // Hit flash + blinking while invulnerable
        this.flash = Math.max(0, this.flash - dt * 4);
        this.furMat.emissive.setRGB(this.flash, this.flash * 0.3, this.flash * 0.3);
        this.group.visible = this.invulnerable <= 0 || Math.floor(this.invulnerable * 20) % 2 === 0;
    }

    // ---------------------------------------------------------------- actions

    // Starts a swing if the cooldown allows it. Returns true if a swing started.
    tryAttack() {
        if (this.attackCooldown > 0 || this.isDead) return false;
        this.attackCooldown = P.ATTACK_COOLDOWN;
        this.attackTimer = P.ATTACK_DURATION;
        return true;
    }

    // Returns the damage actually taken (0 if invulnerable or dead).
    takeDamage(amount) {
        if (this.invulnerable > 0 || this.isDead) return 0;
        const dealt = Math.round(this.hasArmor ? amount * (1 - CONFIG.ARMOR.DAMAGE_REDUCTION) : amount);
        this.health = Math.max(0, this.health - dealt);
        this.invulnerable = P.INVULNERABLE_TIME;
        this.timeSinceHit = 0;
        this.flash = 1;
        return dealt;
    }

    usePotion() {
        if (this.potions <= 0 || this.health >= this.maxHealth) return false;
        this.potions--;
        this.health = Math.min(this.maxHealth, this.health + P.POTION_HEAL);
        return true;
    }

    // Adds XP, handles (possibly several) level ups. Returns the number of levels gained.
    gainXp(amount) {
        const L = CONFIG.LEVELING;
        this.xp += amount;
        let levels = 0;
        while (this.xp >= this.nextLevelXp) {
            this.xp -= this.nextLevelXp;
            this.nextLevelXp = Math.floor(this.nextLevelXp * L.XP_GROWTH);
            this.level++;
            this.maxHealth += L.HEALTH_PER_LEVEL;
            this.health = this.maxHealth;
            this.skillPoints += L.SKILL_POINTS_PER_LEVEL;
            levels++;
        }
        return levels;
    }

    // type: 'speed' | 'health' | 'damage'. Returns true if a point was spent.
    spendSkillPoint(type) {
        if (this.skillPoints <= 0 || !(type in CONFIG.UPGRADES)) return false;
        const amount = CONFIG.UPGRADES[type];
        if (type === 'speed') this.speed += amount;
        if (type === 'health') {
            this.maxHealth += amount;
            this.health += amount;
        }
        if (type === 'damage') this.bonusDamage += amount;
        this.skillPoints--;
        return true;
    }

    // Selects the next UNLOCKED sword. Returns true if the sword changed.
    cycleSword() {
        const count = CONFIG.SWORDS.length;
        for (let step = 1; step < count; step++) {
            const index = (this.swordIndex + step) % count;
            if (this.isSwordUnlocked(index)) {
                this.swordIndex = index;
                this._refreshSword();
                return true;
            }
        }
        return false;
    }

    // Forge upgrade of the current sword. Returns true if paid.
    forgeSword() {
        if (this.gold < CONFIG.FORGE.COST) return false;
        this.gold -= CONFIG.FORGE.COST;
        this.forgeLevels[this.swordIndex]++;
        return true;
    }

    // Applies a picked-up item. Returns a short message for the HUD.
    collect(item) {
        switch (item.type) {
            case 'gold':
                this.gold += CONFIG.LOOT.GOLD_AMOUNT;
                return `+${CONFIG.LOOT.GOLD_AMOUNT} or`;
            case 'potion':
                this.potions++;
                return '+1 potion';
            case 'armor':
                if (this.hasArmor) {
                    this.gold += CONFIG.LOOT.GOLD_AMOUNT * 3;
                    return `Armure en double : +${CONFIG.LOOT.GOLD_AMOUNT * 3} or`;
                }
                this.hasArmor = true;
                this.armorMesh.visible = true;
                return 'Armure équipée ! (-30% dégâts)';
            default:
                console.warn(`[Player] Unknown item type: ${item.type}`);
                return '';
        }
    }
}
