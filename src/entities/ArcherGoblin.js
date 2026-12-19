import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { Goblin } from './Goblin.js';

export class ArcherGoblin extends Goblin {
    constructor(scene, x, z) {
        super(scene, x, z);
        // Archer has less health but is faster
        this.health = CONFIG.GOBLIN_HEALTH * 0.7;
        this.maxHealth = this.health;
        this.radius = CONFIG.GOBLIN_RADIUS * 0.9;
        
        // Visual distinction: thinner and taller
        this.mesh.scale.set(0.8, 1.2, 0.8);
        this.mesh.material.color.set(0xaaaaaa);
    }

    update(playerPos, playerLevel) {
        super.update(playerPos, playerLevel);
        
        // Archer specific behavior: move slightly faster
        if (this.mesh.position.distanceTo(playerPos) > this.radius) {
            const dir = new THREE.Vector3().subVectors(playerPos, this.mesh.position).normalize();
            this.mesh.position.add(dir.multiplyScalar(0.08)); // Faster than normal goblin
        }
    }
}
