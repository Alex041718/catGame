// Stone thrown by an ArcherGoblin. Flies in a straight line at constant speed.
// Game checks the collision with the player and removes dead projectiles.
import * as THREE from 'three';

const GEOMETRY = new THREE.IcosahedronGeometry(0.15, 0);
const MATERIAL = new THREE.MeshLambertMaterial({ color: 0x9e9e9e, flatShading: true });
const FLIGHT_HEIGHT = 0.8;
const MAX_RANGE = 14;

export class Projectile {
    // from, to: {x, z}. speed in units/second.
    constructor(scene, from, to, damage, speed) {
        this.scene = scene;
        this.damage = damage;
        this.dead = false;

        const dx = to.x - from.x;
        const dz = to.z - from.z;
        const len = Math.sqrt(dx * dx + dz * dz) || 1;
        this.vx = (dx / len) * speed;
        this.vz = (dz / len) * speed;
        this.life = MAX_RANGE / speed; // seconds

        this.mesh = new THREE.Mesh(GEOMETRY, MATERIAL);
        this.mesh.position.set(from.x, FLIGHT_HEIGHT, from.z);
        this.mesh.castShadow = true;
        this.scene.add(this.mesh);
    }

    get position() { return this.mesh.position; }

    update(dt, world) {
        if (this.dead) return;
        this.mesh.position.x += this.vx * dt;
        this.mesh.position.z += this.vz * dt;
        this.mesh.rotation.x += dt * 10;
        this.life -= dt;
        if (this.life <= 0 || !world.isProjectilePassable(this.mesh.position.x, this.mesh.position.z)) {
            this.dead = true;
        }
    }

    dispose() {
        this.scene.remove(this.mesh); // geometry & material are shared: not disposed
    }
}
