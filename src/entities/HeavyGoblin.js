import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { Goblin } from './Goblin.js';

export class HeavyGoblin extends Goblin {
    constructor(scene, x, z) {
        super(scene, x, z);
        // Heavy has much more health but is slower
        this.health = CONFIG.GOBLIN_HEALTH * 2.0;
        this.maxHealth = this.health;
        this.radius = CONFIG.GOBLIN_RADIUS * 1.3;
        
        // Visual distinction: larger and wider
        this.mesh.scale.set(1.5, 1.0, 1.5);
        this.mesh.material.color.set(0x555555);
    }

    update(playerPos, playerLevel) {
        super.update(playerPos, playerLevel);
        
        // Heavy goblin is slower
        if (this.mesh.position.distanceTo(playerPos) > this.radius) {
            const dir = new THREE.Vector3().subVectors(playerPos, this.mesh.position).normalize();
            this.mesh.position.add(dir.multiplyScalar(0.04)); // Slower than normal goblin
        }
    }
}
