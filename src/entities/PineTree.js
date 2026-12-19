import * as THREE from 'three';
import { CONFIG } from '../config.js';

export class PineTree {
    constructor(scene, x, z) {
        this.scene = scene;
        
        // Trunk
        const trunkGeometry = new THREE.CylinderGeometry(0.3, 0.4, 2, 8);
        const trunkMaterial = new THREE.MeshStandardMaterial({ 
            map: new THREE.TextureLoader().load('textures/wood.png'),
            flatShading: true 
        });
        const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
        trunk.position.set(x * CONFIG.TILE_SIZE, 1, z * CONFIG.TILE_SIZE);
        
        // Branches
        const treeGeometry = new THREE.ConeGeometry(1.5, 5, 8);
        const treeMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x224422,
            flatShading: true 
        });
        const tree = new THREE.Mesh(treeGeometry, treeMaterial);
        tree.position.set(x * CONFIG.TILE_SIZE, 3.5, z * CONFIG.TILE_SIZE);
        
        // Snow
        const snowGeometry = new THREE.ConeGeometry(1.5, 5, 8);
        const snowMaterial = new THREE.MeshStandardMaterial({ 
            color: 0xffffff,
            transparent: true,
            opacity: 0.6,
            flatShading: true 
        });
        const snow = new THREE.Mesh(snowGeometry, snowMaterial);
        snow.position.set(x * CONFIG.TILE_SIZE, 3.5, z * CONFIG.TILE_SIZE);
        
        // Variations
        tree.scale.set(1, 1, 1);
        snow.scale.set(1, 1, 1);
        
        trunk.castShadow = true;
        trunk.receiveShadow = true;
        tree.castShadow = true;
        tree.receiveShadow = true;
        snow.castShadow = true;
        snow.receiveShadow = true;

        this.scene.add(trunk);
        this.scene.add(tree);
        this.scene.add(snow);
    }
}