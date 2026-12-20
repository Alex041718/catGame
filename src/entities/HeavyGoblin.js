// Heavy goblin: slow, tough, hits hard (bigger screen shake via stats.SHAKE).
// Uses the default melee combat() of Goblin; only the stats and the look differ.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { Goblin } from './Goblin.js';

const HELMET_GEO = new THREE.BoxGeometry(0.54, 0.18, 0.5).translate(0, 1.38, 0);
const HORN_GEO = new THREE.ConeGeometry(0.06, 0.25, 4);
const METAL_MAT = new THREE.MeshLambertMaterial({ color: 0x78909c });

export class HeavyGoblin extends Goblin {
    constructor(scene, x, z, playerLevel = 1) {
        super(scene, x, z, playerLevel, CONFIG.ENEMIES.heavy);
        this.type = 'heavy';
    }

    decorate(model) {
        const helmet = new THREE.Mesh(HELMET_GEO, METAL_MAT);
        helmet.castShadow = true;
        model.add(helmet);
        for (const side of [-1, 1]) {
            const horn = new THREE.Mesh(HORN_GEO, METAL_MAT);
            horn.position.set(side * 0.22, 1.55, 0);
            model.add(horn);
        }
        this.weapon.scale.set(1.8, 1.8, 1.2); // bigger club
    }
}
