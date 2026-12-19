import * as THREE from 'three';

export class Projectile {
    constructor(scene, x, z, targetPos) {
        // Stone geometry
        const geometry = new THREE.SphereGeometry(0.2, 8, 8);
        const material = new THREE.MeshStandardMaterial({ color: 0x888888 });
        this.mesh = new THREE.Mesh(geometry, material);
        
        this.mesh.position.set(x, 0.5, z);
        this.scene.add(this.mesh);

        // Calculate trajectory
        const dir = new THREE.Vector3().subVectors(targetPos, this.mesh.position).normalize();
        this.velocity = dir.multiplyScalar(0.3);
        this.life = 100;
    }

    update() {
        this.mesh.position.add(this.velocity);
        this.life--;
        
        if (this.life <= 0) {
            this.scene.remove(this.mesh);
        }
    }
}
