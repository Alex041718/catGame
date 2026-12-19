import * as THREE from 'three';
import { CONFIG } from '../config.js';

export class Mountain {
    constructor(scene, x, z) {
        this.scene = scene;
        
        // Mountain Body
        const geometry = new THREE.ConeGeometry(10, 15, 4);
        const material = new THREE.MeshStandardMaterial({ 
            color: CONFIG.COLORS.STONE,
            flatShading: true 
        });
        const mountain = new THREE.Mesh(geometry, material);
        
        mountain.position.set(x * CONFIG.TILE_SIZE, 7.5, z * CONFIG.TILE_SIZE);
        mountain.castShadow = true;
        mountain.receiveShadow = true;
        
        this.scene.add(mountain);
    }
}
