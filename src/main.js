import { Renderer } from './engine/Renderer.js';
import { WorldGenerator } from './world/WorldGenerator.js';
import { Player } from './entities/Player.js';
import { Goblin } from './entities/Goblin.js';
import { ArcherGoblin } from './entities/ArcherGoblin.js';
import { HeavyGoblin } from './entities/HeavyGoblin.js';
import { GrassField } from './entities/Grass.js';
import { AudioManager } from './engine/AudioManager.js';
import { ParticleSystem } from './engine/ParticleSystem.js';
import { CONFIG } from './config.js';
import * as THREE from 'three';
import { Item } from './entities/Item.js';

console.log("Game Initialization Started...");
const rendererEngine = new Renderer();
console.log("Renderer Initialized.");
const audio = new AudioManager();
console.log("Audio Initialized.");
const particles = new ParticleSystem(rendererEngine.scene);

// World Configuration
console.log("Generating World...");
const world = new WorldGenerator(rendererEngine.scene);
console.log("World Generated.");

// Ground
const groundGeometry = new THREE.PlaneGeometry(CONFIG.WORLD_SIZE * 2, CONFIG.WORLD_SIZE * 2);
const groundMaterial = new THREE.MeshStandardMaterial({ 
    color: CONFIG.COLORS.GRASS, 
    flatShading: true
});
const ground = new THREE.Mesh(groundGeometry, groundMaterial);
ground.rotation.x = -Math.PI / 4;
ground.receiveShadow = true;
rendererEngine.add(ground);

// Player
const player = new Player(rendererEngine.scene, particles);
player.mesh.position.set(10, 0.25, 10);

// Enemies
const enemies = [];
for (let i = 0; i < 15; i++) {
    const gx = Math.random() * 80 - 40;
    const gz = Math.random() * 80 - 40;
    if (Math.abs(gx - 10) > 8 && Math.abs(gz - 10) > 8) {
        const rand = Math.random();
        if (rand < 0.2) {
            enemies.push(new ArcherGoblin(rendererEngine.scene, gx, gz));
        } else if (rand < 0.4) {
            enemies.push(new HeavyGoblin(rendererEngine.scene, gx, gz));
        } else {
            enemies.push(new Goblin(rendererEngine.scene, gx, gz));
        }
    }
}

// Grass
const grassField = new GrassField(rendererEngine.scene, 300);

// UI Elements
const healthFill = document.getElementById('health-fill');
const gameOverScreen = document.getElementById('game-over');

// New UI Elements
const xpFill = document.getElementById('xp-fill');
const levelDisplay = document.getElementById('level-display');
const upgradeSpeedBtn = document.getElementById('upgrade-speed');
const upgradeHealthBtn = document.getElementById('upgrade-health');
const upgradeDamageBtn = document.getElementById('upgrade-damage');
const pauseMenu = document.getElementById('pause-menu');
const goldDisplay = document.getElementById('gold-display');
const potionDisplay = document.getElementById('potion-display');
const pauseLevel = document.getElementById('pause-level');
const pauseHealth = document.getElementById('pause-health');
const pauseXp = document.getElementById('pause-xp');
const pauseGold = document.getElementById('pause-gold');
const pausePotions = document.getElementById('pause-potions');
const swordDisplay = document.getElementById('sword-display');

// State Management
let currentGameState = 'PLAYING';

// Input
const keys = {};
const resumeBtn = document.getElementById('resume-btn');
if (resumeBtn) {
    resumeBtn.addEventListener('click', () => {
        currentGameState = 'PLAYING';
        pauseMenu.style.display = 'none';
        audio.resume();
    });
}

window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'Escape' || e.code === 'KeyP') {
        if (currentGameState === 'PLAYING') {
            currentGameState = 'PAUSED';
            pauseMenu.style.display = 'flex';
            audio.pause();
        } else if (currentGameState === 'PAUSED') {
            currentGameState = 'PLAYING';
            pauseMenu.style.display = 'none';
            audio.resume();
        }
    }
    if (e.code === 'KeyF') {
        player.usePotion();
    }
    if (e.code === 'KeyG') {
        player.changeSword();
    }
    if (e.code === 'KeyK') {
        player.upgradeSword();
    }
});
window.addEventListener('keyup', (e) => keys[e.code] = false);

function update() {
    if (currentGameState !== 'PLAYING') {
        particles.update();
        rendererEngine.render();
        requestAnimationFrame(update);
        return;
    }

    if (player.health <= 0) {
        gameOverScreen.style.display = 'block';
        rendererEngine.fadeOut(); // Fade to black on death
        return;
    }

    player.update(keys);

    // Handle Upgrades
    if (keys['Digit1'] && player.xp >= CONFIG.UPGRADE_COST) {
        player.upgrade('speed');
        player.xp -= CONFIG.UPGRADE_COST;
    } else if (keys['Digit2'] && player.xp >= CONFIG.UPGRADE_COST) {
        player.upgrade('health');
        player.xp -= CONFIG.UPGRADE_COST;
    } else if (keys['Digit3'] && player.xp >= CONFIG.UPGRADE_COST) {
        player.upgrade('damage');
        player.xp -= CONFIG.UPGRADE_COST;
    }

    // Update Enemies
    enemies.forEach(enemy => {
        enemy.update(player.position, player.level);
        
        if (keys['KeyE'] && player.mesh.position.distanceTo(enemy.mesh.position) < CONFIG.ATTACK_RANGE) {
            if (!enemy.isDead) {
                enemy.health -= player.attackDamage;
                if (enemy.health <= 0) enemy.die();
                audio.playAttack();
                particles.createExplosion(enemy.mesh.position.x, enemy.mesh.position.y, enemy.mesh.position.z, 0xffccaa, 12);
                rendererEngine.shake();
                player.flash = 1.0;
            }
        }
    });

    // Update Projectiles
    enemies.forEach(enemy => {
        if (enemy.projectiles) {
            enemy.projectiles.forEach((p, idx) => {
                p.update();
                if (p.mesh.position.distanceTo(player.mesh.position) < 1.0) {
                    player.health -= 5;
                    rendererEngine.scene.remove(p.mesh);
                    enemy.projectiles.splice(idx, 1);
                    particles.createExplosion(player.mesh.position.x, player.mesh.position.y, player.mesh.position.z, 0x888888, 8);
                    rendererEngine.shake();
                    player.flash = 1.0;
                }
            });
        }
    });

    // Item Collection
    Item.droppedItems.forEach((item, index) => {
        if (!item.collected && player.mesh.position.distanceTo(item.mesh.position) < 1.5) {
            player.collectItem(item);
            Item.droppedItems.splice(index, 1);
        }
    });

    // Update UI
    healthFill.style.width = player.health + '%';
    xpFill.style.width = (player.xp / player.nextLevelXp * 100) + '%';
    levelDisplay.innerText = `Level: ${player.level}`;
    
    if (goldDisplay) goldDisplay.innerText = `Or: ${player.gold}`;
    if (potionDisplay) potionDisplay.innerText = `Potions: ${player.potions}`;
    if (pauseLevel) pauseLevel.innerText = player.level;
    if (pauseHealth) pauseHealth.innerText = Math.max(0, player.health);
    if (pauseXp) pauseXp.innerText = player.xp;
    if (pauseGold) pauseGold.innerText = player.gold;
    if (pausePotions) pausePotions.innerText = player.potions;
    if (swordDisplay) swordDisplay.innerText = `Épée: ${player.swords[player.currentSwordIndex].name}`;

    // Wind Simulation
    const time = Date.now() * 0.002;
    rendererEngine.scene.traverse((obj) => {
        if (obj.geometry && obj.geometry.type === 'ConeGeometry') {
            obj.rotation.z = Math.sin(time + obj.position.x) * 0.03;
            obj.rotation.x = Math.cos(time + obj.position.z) * 0.03;
        }
    });

    grassField.update(time);

    particles.update();
    rendererEngine.render();
    requestAnimationFrame(update);
}

// Start Sequence
rendererEngine.fadeOut(); // Start black
setTimeout(() => {
    rendererEngine.fadeIn(); // Fade to clear
    update();
}, 2000);

audio.startWind();
