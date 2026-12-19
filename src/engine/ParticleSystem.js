import * as THREE from 'three';

export class ParticleSystem {
    constructor(scene) {
        this.scene = scene;
        this.particles = [];
        this.maxParticles = 200;
    }

    createExplosion(x, y, z, color, count = 10) {
        for (let i = 0; i < count; i++) {
            const geometry = new THREE.BoxGeometry(0.1, 0.1, 0.1);
            const material = new THREE.MeshBasicMaterial({ color: color });
            const particle = new THREE.Mesh(geometry, material);
            
            particle.position.set(x, y, z);
            
            // Random velocity
            particle.velocity = new THREE.Vector3(
                (Math.random() - 0.5) * 0.2,
                (Math.random() - 0.5) * 0.2,
                (Math.random() - 0.5) * 0.2
            );
            
            particle.life = 1.0;
            particle.decay = 0.02 + Math.random() * 0.03;
            
            this.scene.add(particle);
            this.particles.push(particle);
        }
    }

    createDust(x, z) {
        // Small dust cloud for movement
        for (let i = 0; i < 2; i++) {
            const geometry = new THREE.SphereGeometry(0.1, 4, 4);
            const material = new THREE.MeshBasicMaterial({ color: 0xaaaaaa, transparent: true, opacity: 0.5 });
            const particle = new THREE.Mesh(geometry, material);
            
            particle.position.set(x, 0.1, z);
            particle.velocity = new THREE.Vector3((Math.random() - 0.5) * 0.05, 0, (Math.random() - 0.5) * 0.05);
            particle.life = 1.0;
            particle.decay = 0.05;
            
            this.scene.add(particle);
            this.particles.push(particle);
        }
    }

    update() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.position.add(p.velocity);
            p.life -= p.decay;
            p.scale.setScalar(p.life);
            
            if (p.life <= 0) {
                this.scene.remove(p);
                this.particles.splice(i, 1);
            }
        }
    }
}
