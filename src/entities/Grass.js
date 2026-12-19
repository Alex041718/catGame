import * as THREE from 'three';
import { CONFIG } from '../config.js';

export class GrassField {
    constructor(scene, count) {
        const geometry = new THREE.PlaneGeometry(0.4, 0.4);
        const texture = new THREE.TextureLoader().load('textures/grass.png');
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(1, 1);
        
        const material = new THREE.MeshStandardMaterial({ 
            map: texture,
            side: THREE.DoubleSide 
        });

        this.mesh = new THREE.InstancedMesh(geometry, material, count);
        this.mesh.rotation.x = -Math.PI / 4;
        this.mesh.castShadow = false;
        this.mesh.receiveShadow = false;
        
        scene.add(this.mesh);

        this.instances = [];
        const dummy = new THREE.Object3D();

        for (let i = 0; i < count; i++) {
            const x = Math.random() * 80 - 40;
            const z = Math.random() * 80 - 40;
            
            // Simple avoidance logic
            if (Math.abs(x - 10) > 8 && Math.abs(z - 10) > 8) {
                dummy.position.set(x, 0.1, z);
                dummy.updateMatrix();
                this.mesh.setMatrixAt(i, dummy.matrix);
                this.instances.push({
                    x,
                    z,
                    offset: Math.random() * Math.PI * 2
                });
            }
        }
    }

    update(time) {
        const dummy = new THREE.Object3D();
        for (let i = 0; i < this.mesh.count; i++) {
            if (this.instances[i]) {
                const inst = this.instances[i];
                const wind = Math.sin(time + inst.x + inst.offset) * 0.1;
                
                dummy.position.set(inst.x, 0.1, inst.z);
                dummy.rotation.set(-Math.PI / 4, 0, wind);
                dummy.updateMatrix();
                this.mesh.setMatrixAt(i, dummy.matrix);
            }
        }
        this.mesh.instanceMatrix.needsUpdate = true;
    }
}
