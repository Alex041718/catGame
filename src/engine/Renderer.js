import * as THREE from 'three';
import { waterVertexShader, waterFragmentShader } from '../shaders/water.js';

export class Renderer {
    constructor() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x1a2a1a);
        this.scene.fog = new THREE.Fog(0x1a2a1a, 20, 100);
        
        const aspect = window.innerWidth / window.innerHeight;
        this.camera = new THREE.OrthographicCamera(
            -aspect * 10, aspect * 10, 
            aspect * 10, -aspect * 10, 
            0.1, 1000
        );
        
        this.camera.position.set(20, 20, 20);
        this.camera.lookAt(0, 0, 0);
        
        this.renderer = new THREE.WebGLRenderer({ antialias: false });
        this.renderer.setPixelRatio(1);
        document.body.appendChild(this.renderer.domElement);

        // FIX: Ensure the renderer size is set correctly on init
        this.onWindowResize();

        this.ambientLight = new THREE.AmbientLight(0x404040, 1.0);
        this.scene.add(this.ambientLight);

        this.sunLight = new THREE.DirectionalLight(0xfff5e0, 1.5);
        this.sunLight.position.set(10, 30, 10);
        this.sunLight.castShadow = true;
        
        this.sunLight.shadow.camera.left = -50;
        this.sunLight.shadow.camera.right = 50;
        this.sunLight.shadow.camera.top = 50;
        this.sunLight.shadow.camera.bottom = -50;
        this.sunLight.shadow.mapSize.width = 1024;
        this.sunLight.shadow.mapSize.height = 1024;
        
        this.scene.add(this.sunLight);

        this.clock = new THREE.Clock();
        
        // Camera Shake state
        this.shakeIntensity = 0;

        // Fade Effect - Removed for debugging
    }

    shake() {
        this.shakeIntensity = 0.5;
    }

    shake() {
        this.shakeIntensity = 0.5;
    }

    onWindowResize() {
        const aspect = window.innerWidth / window.innerHeight;
        this.camera.left = -aspect * 10;
        this.camera.right = aspect * 10;
        this.camera.top = aspect * 10;
        this.camera.bottom = -aspect * 10;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    add(obj) {
        this.scene.add(obj);
    }

    render() {
        const elapsed = this.clock.getElapsedTime();
        
        // Handle Camera Shake
        if (this.shakeIntensity > 0) {
            this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
            this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity;
            this.shakeIntensity *= 0.9; // Decay
            if (this.shakeIntensity < 0.01) this.shakeIntensity = 0;
        }

        this.scene.traverse((obj) => {
            if (obj.material && obj.material.type === 'ShaderMaterial' && obj.material.uniforms && obj.material.uniforms.uTime) {
                obj.material.uniforms.uTime.value = elapsed;
            }
        });

        this.renderer.render(this.scene, this.camera);
    }
}
