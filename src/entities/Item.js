// Item lying on the ground (dropped by enemies). Game handles the pickup.
// To add a new item type: add it to ITEM_LOOKS here, to CONFIG.LOOT.TABLE,
// and handle it in Player.collect(). See docs/RECIPES.md.
import * as THREE from 'three';
import { CONFIG } from '../config.js';

const ITEM_LOOKS = {
    gold: {
        geometry: new THREE.CylinderGeometry(0.2, 0.2, 0.06, 10).rotateX(Math.PI / 2),
        material: new THREE.MeshLambertMaterial({ color: 0xffcc00, emissive: 0x443300 }),
    },
    potion: {
        geometry: new THREE.OctahedronGeometry(0.2, 0),
        material: new THREE.MeshLambertMaterial({ color: 0xff3355, emissive: 0x440011 }),
    },
    armor: {
        geometry: new THREE.BoxGeometry(0.4, 0.15, 0.35),
        material: new THREE.MeshLambertMaterial({ color: 0xc0c8d0, emissive: 0x222833 }),
    },
};

export class Item {
    constructor(scene, x, z, type) {
        const look = ITEM_LOOKS[type];
        if (!look) throw new Error(`[Item] Unknown item type "${type}". Add it to ITEM_LOOKS.`);
        this.scene = scene;
        this.type = type;
        this.age = 0;
        this.collected = false;
        this.phase = Math.random() * Math.PI * 2;

        this.mesh = new THREE.Mesh(look.geometry, look.material);
        this.mesh.position.set(x, 0.4, z);
        this.mesh.castShadow = true;
        this.scene.add(this.mesh);
    }

    get position() { return this.mesh.position; }

    // True when the item should be removed without being collected.
    get expired() { return this.age > CONFIG.LOOT.DESPAWN_TIME; }

    update(dt) {
        this.age += dt;
        this.mesh.position.y = 0.4 + Math.sin(this.age * 4 + this.phase) * 0.1;
        this.mesh.rotation.y += dt * 2;
        // Blink during the last 5 seconds.
        const remaining = CONFIG.LOOT.DESPAWN_TIME - this.age;
        this.mesh.visible = remaining > 5 || Math.floor(remaining * 6) % 2 === 0;
    }

    dispose() {
        this.scene.remove(this.mesh); // shared geometry/material: not disposed
    }
}
