import * as THREE from 'three';
import { waterVertexShader, waterFragmentShader } from '../shaders/water.js';
import { CONFIG } from '../config.js';
import { PineTree } from '../entities/PineTree.js';
import { SwampTree } from '../entities/SwampTree.js';
import { Mountain } from '../entities/Mountain.js';

export class WorldGenerator {
    constructor(scene) {
        this.scene = scene;
        this.grid = [];
        this.generate();
    }

    generate() {
        for (let x = 0; x < CONFIG.WORLD_SIZE; x++) {
            this.grid[x] = [];
            for (let z = 0; z < CONFIG.WORLD_SIZE; z++) {
                let type = 0; // Grass
                const rand = Math.random();
                
                if (z > CONFIG.WORLD_SIZE * 0.7) {
                    type = 5; // Mountain
                } else if (x < CONFIG.WORLD_SIZE * 0.2) {
                    type = 4; // Swamp
                } else if (rand < 0.12) {
                    type = 1; // River
                } else if (rand < 0.4) {
                    type = 3; // Pine Tree
                }
                
                this.grid[x][z] = type;
            }
        }

        this.buildWorld();
    }

    buildWorld() {
        for (let x = 0; x < CONFIG.WORLD_SIZE; x++) {
            for (let z = 0; z < CONFIG.WORLD_SIZE; z++) {
                const type = this.grid[x][z];
                
                if (type === 3) {
                    this.createPineTree(x, z);
                } else if (type === 4) {
                    this.createSwampTree(x, z);
                } else if (type === 5) {
                    this.createMountain(x, z);
                } else if (type === 1) {
                    const adjacentLand = this.checkAdjacentLand(x, z);
                    if (adjacentLand && Math.random() < 0.5) {
                        this.createBridge(x, z);
                    } else {
                        const biomeX = x < CONFIG.WORLD_SIZE * 0.2;
                        const biomeZ = z > CONFIG.WORLD_SIZE * 0.7;
                        let color = CONFIG.COLORS.RIVER;
                        if (biomeX) color = CONFIG.COLORS.SWAMP_RIVER;
                        if (biomeZ) color = CONFIG.COLORS.FROZEN_RIVER;
                        
                        this.createRiverTile(x, z, color);
                    }
                }
            }
        }

        // Add a "Sun" light for the "Beau Temps" atmosphere
        const sunLight = new THREE.DirectionalLight(0xffffff, 1.2);
        sunLight.position.set(50, 100, 50);
        sunLight.castShadow = true;
        this.scene.add(sunLight);

        // Add an ambient light
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
        this.scene.add(ambientLight);
    }

    checkAdjacentLand(x, z) {
        const neighbors = [[0,1], [0,-1], [1,0], [-1,0]];
        for (let [dx, dz] of neighbors) {
            const nx = x + dx;
            const nz = z + dz;
            if (nx >= 0 && nx < CONFIG.WORLD_SIZE && nz >= 0 && nz < CONFIG.WORLD_SIZE) {
                if (this.grid[nx][nz] === 0) return true;
            }
        }
        return false;
    }

    createPineTree(x, z) {
        new PineTree(this.scene, x, z);
    }

    createSwampTree(x, z) {
        new SwampTree(this.scene, x, z);
    }

    createMountain(x, z) {
        new Mountain(this.scene, x, z);
    }

    createRiverTile(x, z, color) {
        const geometry = new THREE.PlaneGeometry(CONFIG.TILE_SIZE, CONFIG.TILE_SIZE);
        const material = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
                uColor: { value: new THREE.Color(color) }
            },
            vertexShader: waterVertexShader,
            fragmentShader: waterFragmentShader,
            transparent: true,
            opacity: 0.8
        });
        const river = new THREE.Mesh(geometry, material);
        
        river.rotation.x = -Math.PI / 4;
        river.position.set(x * CONFIG.TILE_SIZE, -0.1, z * CONFIG.TILE_SIZE);
        
        this.scene.add(river);
    }

    createBridge(x, z) {
        const geometry = new THREE.BoxGeometry(CONFIG.TILE_SIZE, 0.5, CONFIG.TILE_SIZE);
        const texture = new THREE.TextureLoader().load('textures/wood.png');
        const material = new THREE.MeshStandardMaterial({ map: texture });
        const bridge = new THREE.Mesh(geometry, material);
        
        bridge.rotation.x = -Math.PI / 4;
        bridge.position.set(x * CONFIG.TILE_SIZE, 0, z * CONFIG.TILE_SIZE);
        
        this.scene.add(bridge);
    }
}
