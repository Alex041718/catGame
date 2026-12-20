// Ranged goblin: keeps its distance and throws stones.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { Goblin } from './Goblin.js';

const HOOD_GEO = new THREE.ConeGeometry(0.3, 0.45, 6).translate(0, 1.5, 0);
const HOOD_MAT = new THREE.MeshLambertMaterial({ color: 0x5d4037 });

export class ArcherGoblin extends Goblin {
    constructor(scene, x, z, playerLevel = 1) {
        super(scene, x, z, playerLevel, CONFIG.ENEMIES.archer);
        this.type = 'archer';
    }

    decorate(model) {
        const hood = new THREE.Mesh(HOOD_GEO, HOOD_MAT);
        hood.castShadow = true;
        model.add(hood);
        this.weapon.visible = false; // no club: it throws stones
    }

    combat(dt, ctx, dist) {
        const s = this.stats;
        const player = ctx.player.position;
        this.faceTowards(player.x, player.z, dt);

        if (dist > s.ATTACK_RANGE) {
            this.moveTowards(player.x, player.z, this.speed, dt, ctx.world);
        } else if (dist < s.PREFERRED_DISTANCE * 0.7) {
            // Too close: back off (move towards a point opposite to the player).
            const awayX = this.position.x * 2 - player.x;
            const awayZ = this.position.z * 2 - player.z;
            this.moveTowards(awayX, awayZ, this.speed * 0.8, dt, ctx.world);
        }

        if (dist <= s.ATTACK_RANGE && this.attackCooldown <= 0) {
            this.attackCooldown = s.ATTACK_COOLDOWN;
            this.lunge = 1;
            ctx.spawnProjectile(this.position, player, this.damage, s.PROJECTILE_SPEED);
        }
    }
}
