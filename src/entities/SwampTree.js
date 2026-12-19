import * as THREE from 'three';
import { CONFIG } from '../config.js';

export class SwampTree {
    constructor(scene, x, z) {
        this.scene = scene;
        
        // Trunk
        const trunkGeometry = new THREE.CylinderGeometry(0.4, 0.6, 2.5, 8);
        const trunkMaterial = new THREE.MeshStandardMaterial({ 
            map: new THREE.TextureLoader().load('textures/wood.png'),
            flatShading: true 
        });
        const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
        trunk.position.set(x * CONFIG.TILE_SIZE, 1.2, z * CONFIG.TILE_SIZE);
        
        // Branches (More irregular for swamp)
        const treeGeometry = new THREE.SphereGeometry(2, 8, 8);
        const treeMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x1a331a,
            flatShading: true 
        });
        const tree = new THREE.Mesh(treeGeometry, treeMaterial);
        tree.position.set(x * CONFIG.TILE_SIZE, 3.0, z * CONFIG.TILE_SIZE);
        
        trunk.castShadow = true;
        trunk.receiveShadow = true;
        tree.castShadow = true;
        tree.receiveShadow = true;

        this.scene.add(trunk);
        this.scene.add(tree);
    }
}
