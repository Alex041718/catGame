// Small cube particles (bursts, dust, sparkles).
// One shared geometry; each particle has its own material so it can fade out.
// The material is disposed when the particle dies (no GPU leak).
import * as THREE from 'three';

const GEOMETRY = new THREE.BoxGeometry(0.12, 0.12, 0.12);
const MAX_PARTICLES = 300;
const GRAVITY = 9;

export class ParticleSystem {
    constructor(scene) {
        this.scene = scene;
        this.particles = [];
    }

    // Burst of `count` particles at (x, y, z).
    //   speed : initial speed in units/second
    //   life  : seconds
    burst(x, y, z, color, count = 10, { speed = 3, life = 0.6, gravity = true } = {}) {
        for (let i = 0; i < count && this.particles.length < MAX_PARTICLES; i++) {
            const material = new THREE.MeshBasicMaterial({ color, transparent: true });
            const mesh = new THREE.Mesh(GEOMETRY, material);
            mesh.position.set(x, y, z);
            const angle = Math.random() * Math.PI * 2;
            const s = speed * (0.4 + Math.random() * 0.6);
            this.particles.push({
                mesh,
                vx: Math.cos(angle) * s,
                vy: gravity ? 1.5 + Math.random() * speed : (Math.random() - 0.5) * speed,
                vz: Math.sin(angle) * s,
                life,
                maxLife: life,
                gravity,
            });
            this.scene.add(mesh);
        }
    }

    dust(x, z) {
        this.burst(x, 0.1, z, 0xc8b89a, 2, { speed: 0.8, life: 0.4, gravity: false });
    }

    update(dt) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.life -= dt;
            if (p.life <= 0) {
                this.scene.remove(p.mesh);
                p.mesh.material.dispose();
                this.particles.splice(i, 1); // safe: we iterate backwards
                continue;
            }
            if (p.gravity) p.vy -= GRAVITY * dt;
            p.mesh.position.x += p.vx * dt;
            p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * dt);
            p.mesh.position.z += p.vz * dt;
            const k = p.life / p.maxLife;
            p.mesh.material.opacity = k;
            p.mesh.scale.setScalar(0.5 + 0.5 * k);
        }
    }
}
