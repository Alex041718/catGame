import * as THREE from 'three';

export class Item {
    static droppedItems = [];

    constructor(scene, x, z, type) {
        this.scene = scene;
        this.type = type; // 'gold' or 'potion'
        this.collected = false;

        // Geometry
        let geometry;
        if (type === 'gold') {
            geometry = new THREE.SphereGeometry(0.2, 8, 8);
        } else {
            geometry = new THREE.BoxGeometry(0.3, 0.3, 0.3);
        }

        const material = new THREE.MeshStandardMaterial({ 
            color: type === 'gold' ? 0xffcc00 : 0xff0000,
            emissive: type === 'gold' ? 0x222200 : 0x330000
        });

        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.position.set(x, 0.2, z);
        this.mesh.castShadow = false;
        this.mesh.receiveShadow = false;
        
        scene.add(this.mesh);

        // Random floating animation
        this.offset = Math.random() * Math.PI * 2;
    }

    update() {
        if (this.collected) return;
        // Simple floating animation
        this.mesh.position.y = 0.2 + Math.sin(Date.now() * 0.005 + this.offset) * 0.05;
    }

    pickUp() {
        if (this.collected) return this;
        this.collected = true;
        this.scene.remove(this.mesh);
        return this;
    }
}
