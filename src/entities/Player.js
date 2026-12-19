import * as THREE from 'three';
import { CONFIG } from '../config.js';

export class Player {
    constructor(scene, particles) {
        this.scene = scene;
        this.particles = particles;
        this.health = CONFIG.PLAYER_HEALTH;
        this.maxHealth = CONFIG.PLAYER_HEALTH;
        this.speed = CONFIG.PLAYER_SPEED;
        this.attackDamage = 20;

        // XP System
        this.xp = 0;
        this.level = 1;
        this.nextLevelXp = 100;

        // Inventory
        this.gold = 0;
        this.potions = 0;

        // Geometry
        this.geometry = new THREE.BoxGeometry(0.8, 0.5, 1.2);
        const texture = new THREE.TextureLoader().load('textures/wood.png');
        this.material = new THREE.MeshStandardMaterial({ map: texture });
        this.mesh = new THREE.Mesh(this.geometry, this.material);
        
        this.mesh.position.set(0, 0.25, 0);
        this.mesh.castShadow = true;
        this.scene.add(this.mesh);

        // Sword
        this.currentSwordIndex = 0;
        
        const swordData = CONFIG.SWORDS[this.currentSwordIndex];
        this.sword = new THREE.Mesh(
            swordData.geometry, 
            new THREE.MeshStandardMaterial({ color: swordData.color })
        );
        
        // Position the sword in front of the cat
        this.sword.position.set(0.5, 0.2, 0.5);
        this.sword.rotation.x = Math.PI / 4;
        this.sword.castShadow = true;
        this.scene.add(this.sword);
        
        this.updateSword();

        // Armor & Accessories
        this.armor = null;
        this.accessories = [];

        this.state = 'idle';

        this.state = 'idle';
        this.flash = 0;
    }

    updateSword() {
        const swordData = CONFIG.SWORDS[this.currentSwordIndex];
        this.attackDamage = swordData.damage;
        
        this.sword.geometry.dispose();
        this.sword.geometry = swordData.geometry;
        this.sword.material.color.setHex(swordData.color);
    }

    wearArmor() {
        if (this.armor) this.scene.remove(this.armor);
        
        const armorGeometry = new THREE.BoxGeometry(0.9, 0.2, 1.3);
        const armorMaterial = new THREE.MeshStandardMaterial({ color: CONFIG.COLORS.ARMOR });
        this.armor = new THREE.Mesh(armorGeometry, armorMaterial);
        
        // Position it on the back/top of the cat
        this.armor.position.set(0, 0.3, 0);
        this.armor.rotation.x = 0.2;
        this.armor.castShadow = true;
        this.scene.add(this.armor);
        console.log("Armure équipée !");
    }

    wearAccessory() {
        if (this.accessories.length > 0) {
            const acc = this.accessories.shift();
            this.scene.remove(acc);
        }
        
        const accGeometry = new THREE.SphereGeometry(0.1, 8, 8);
        const accMaterial = new THREE.MeshStandardMaterial({ color: CONFIG.COLORS.ACCESSORY });
        const acc = new THREE.Mesh(accGeometry, accMaterial);
        
        // Position it around the neck
        acc.position.set(0, 0.25, 0.3);
        acc.rotation.x = Math.PI / 2;
        acc.castShadow = true;
        this.scene.add(acc);
        this.accessories.push(acc);
        console.log("Accessoire équipé !");
    }

    changeSword() {
        this.currentSwordIndex = (this.currentSwordIndex + 1) % CONFIG.SWORDS.length;
        this.updateSword();
        console.log(`Épée changée : ${CONFIG.SWORDS[this.currentSwordIndex].name}`);
    }

    upgradeSword() {
        const cost = 100;
        if (this.gold >= cost) {
            this.gold -= cost;
            const swordData = CONFIG.SWORDS[this.currentSwordIndex];
            // Increase damage by 10%
            swordData.damage = Math.floor(swordData.damage * 1.1);
            this.updateSword();
            console.log(`Épée améliorée ! Nouveau dégât : ${this.attackDamage}`);
        } else {
            console.log("Pas assez d'or pour la forge !");
        }
    }

    gainXp(amount) {
        this.xp += amount;
        if (this.xp >= this.nextLevelXp) {
            this.level++;
            this.xp = 0;
            this.nextLevelXp = Math.floor(this.nextLevelXp * 1.5);
            this.maxHealth += 10;
            this.health = this.maxHealth;
            console.log(`Level Up! Level ${this.level}`);
        }
    }

    usePotion() {
        if (this.potions > 0) {
            this.potions--;
            this.health = Math.min(this.maxHealth, this.health + 25);
            this.particles.createExplosion(this.mesh.position.x, this.mesh.position.y, this.mesh.position.z, 0x00ff00, 10);
        }
    }

    upgrade(type) {
        if (this.xp >= CONFIG.UPGRADE_COST) {
            this.xp -= CONFIG.UPGRADE_COST;
            if (type === 'speed') this.speed += 0.02;
            if (type === 'health') {
                this.maxHealth += 20;
                this.health = Math.min(this.maxHealth, this.health + 20);
            }
            if (type === 'damage') this.attackDamage += 5;
            console.log(`Upgrade ${type} effectué !`);
        }
    }

    update(keys, deltaTime) {
        let dir = new THREE.Vector3(0, 0, 0);
        if (keys['KeyW']) dir.z -= 1;
        if (keys['KeyS']) dir.z += 1;
        if (keys['KeyA']) dir.x -= 1;
        if (keys['KeyD']) dir.x += 1;

        if (dir.length() > 0) {
            dir.normalize();
            this.mesh.position.x += dir.x * this.speed * deltaTime * 10;
            this.mesh.position.z += dir.z * this.speed * deltaTime * 10;
            
            const targetRotation = Math.atan2(dir.x, dir.z);
            this.mesh.rotation.y = targetRotation;
            this.state = 'walk';
            
            if (Math.random() < 0.1) {
                this.particles.createDust(this.mesh.position.x, 0.1, this.mesh.position.z);
            }
        } else {
            this.state = 'idle';
        }

        if (keys['KeyE']) {
            this.state = 'attack';
            this.sword.rotation.x = Math.sin(Date.now() * 0.02) * 0.8;
            this.sword.rotation.z = Math.sin(Date.now() * 0.02) * 0.5;
        } else {
            this.sword.rotation.x = 0;
            this.sword.rotation.z = 0;
        }

        if (this.flash > 0) {
            this.flash -= 0.1;
            this.material.emissive.setRGB(this.flash, this.flash, this.flash);
        } else {
            this.material.emissive.setRGB(0, 0, 0);
        }
    }

    get position() {
        return this.mesh.position;
    }

    collectItem(item) {
        if (item.type === 'gold') {
            this.gold += 10;
            console.log(`Collected 10 gold. Total: ${this.gold}`);
        } else if (item.type === 'potion') {
            this.potions += 1;
            console.log(`Collected a potion. Total: ${this.potions}`);
        }
        item.pickUp();
    }
}
