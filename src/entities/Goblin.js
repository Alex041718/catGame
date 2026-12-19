import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { Item } from './Item.js';

export class Goblin {
    constructor(scene, x, z) {
        this.scene = scene;
        this.health = CONFIG.GOBLIN_HEALTH;
        this.maxHealth = CONFIG.GOBLIN_HEALTH;
        this.isDead = false;
        this.radius = CONFIG.GOBLIN_RADIUS;
        this.projectiles = [];
        this.damage = CONFIG.GOBLIN_DAMAGE;

        // Goblin model
        const geometry = new THREE.ConeGeometry(0.6, 2.0, 8);
        const texture = new THREE.TextureLoader().load('textures/stone.png');
        const material = new THREE.MeshStandardMaterial({ map: texture });
        this.mesh = new THREE.Mesh(geometry, material);
        
        this.mesh.position.set(x, 1.0, z);
        this.mesh.castShadow = true;
        this.scene.add(this.mesh);
        this.flash = 0;
    }

    update(playerPos, playerLevel) {
        if (this.isDead) return;

        // Scaling based on player level
        const targetMaxHealth = CONFIG.GOBLIN_HEALTH + (playerLevel * 15);
        if (targetMaxHealth > this.maxHealth) {
            this.maxHealth = targetMaxHealth;
            this.health = this.maxHealth;
        }
        this.damage = CONFIG.GOBLIN_DAMAGE + (playerLevel * 5);

        const dist = this.mesh.position.distanceTo(playerPos);
        
        if (dist < this.radius) {
            this.mesh.lookAt(playerPos.x, 1.0, playerPos.z);
            const dir = new THREE.Vector3().subVectors(playerPos, this.mesh.position).normalize();
            this.mesh.position.add(dir.multiplyScalar(0.06));
            
            if (Math.random() < 0.03) {
                this.projectiles.push(new Projectile(this.scene, this.mesh.position.x, this.mesh.position.y, playerPos));
            }
        } else {
            this.mesh.rotation.y += 0.01;
        }

        if (this.flash > 0) {
            this.flash -= 0.1;
            this.mesh.material.emissive.setRGB(this.flash, this.flash, this.flash);
        } else {
            this.mesh.material.emissive.setRGB(0, 0, 0);
        }
    }

    die() {
        if (this.isDead) return;
        this.isDead = true;
        this.mesh.scale.set(1.5, 0, 1.5);
        this.mesh.rotation.x = Math.PI / 2;
        this.scene.remove(this.mesh);
        
        // Drop items
        if (Math.random() < 0.3) {
            const type = Math.random() < 0.8 ? 'gold' : 'potion';
            const item = new Item(this.scene, this.mesh.position.x, this.mesh.position.z, type);
            Item.droppedItems.push(item);
        }
    }
}
