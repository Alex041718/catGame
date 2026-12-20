// =============================================================================
// Renderer.js — scene, isometric camera, lights, atmosphere, screen shake.
//
// The camera is ORTHOGRAPHIC and placed at focus + CAMERA.OFFSET (20,20,20),
// looking at the focus point. That alone gives the isometric view:
// the world itself stays flat (ground on the XZ plane, y = up).
// =============================================================================
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { damp } from '../core/math.js';
import { GLOBAL_UNIFORMS } from '../shaders/uniforms.js';

export class Renderer {
    constructor(container = document.body) {
        this.scene = new THREE.Scene();
        const atmo = CONFIG.ATMOSPHERE.forest;
        this.scene.background = new THREE.Color(atmo.color);
        this.scene.fog = new THREE.Fog(atmo.color, atmo.near, atmo.far);

        // ---- Camera ----
        this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
        this.offset = new THREE.Vector3(CONFIG.CAMERA.OFFSET.x, CONFIG.CAMERA.OFFSET.y, CONFIG.CAMERA.OFFSET.z);
        this.focus = new THREE.Vector3(0, 0, 0);
        this.shakeAmount = 0;

        // ---- WebGL ----
        this.renderer = new THREE.WebGLRenderer({ antialias: false });
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFShadowMap;
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
        container.appendChild(this.renderer.domElement);

        // ---- Lights ----
        this.hemiLight = new THREE.HemisphereLight(0xdfefff, 0x4a5a3a, 1.6);
        this.scene.add(this.hemiLight);

        this.sunOffset = new THREE.Vector3(14, 30, 8);
        this.sun = new THREE.DirectionalLight(0xfff0d0, 2.4);
        this.sun.castShadow = true;
        const sc = this.sun.shadow.camera;
        sc.left = -32; sc.right = 32; sc.top = 32; sc.bottom = -32; sc.near = 1; sc.far = 90;
        this.sun.shadow.mapSize.set(2048, 2048);
        this.sun.shadow.bias = -0.0005;
        this.sun.shadow.normalBias = 0.03;
        this.scene.add(this.sun);
        this.scene.add(this.sun.target); // the target must be in the scene to follow the focus

        this.onResize = this.onResize.bind(this);
        window.addEventListener('resize', this.onResize);
        this.onResize();
        this.updateCamera();
    }

    onResize() {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const aspect = w / h;
        const halfH = CONFIG.CAMERA.VIEW_HEIGHT / 2;
        // Orthographic frustum: the ASPECT only widens left/right, never top/bottom.
        this.camera.left = -halfH * aspect;
        this.camera.right = halfH * aspect;
        this.camera.top = halfH;
        this.camera.bottom = -halfH;
        this.camera.updateProjectionMatrix();

        // Render at a lower resolution and let CSS upscale it (image-rendering: pixelated).
        this.renderer.setPixelRatio((window.devicePixelRatio || 1) / CONFIG.PIXEL_SCALE);
        this.renderer.setSize(w, h);
    }

    add(object) {
        this.scene.add(object);
    }

    shake(amount = 0.3) {
        this.shakeAmount = Math.max(this.shakeAmount, amount);
    }

    // Smoothly moves the camera (and the shadow-casting sun) towards `target`.
    follow(target, dt, snap = false) {
        if (snap) {
            this.focus.set(target.x, 0, target.z);
        } else {
            const speed = CONFIG.CAMERA.FOLLOW_SPEED;
            this.focus.x = damp(this.focus.x, target.x, speed, dt);
            this.focus.z = damp(this.focus.z, target.z, speed, dt);
        }
        this.shakeAmount = damp(this.shakeAmount, 0, 10, dt);
        if (this.shakeAmount < 0.01) this.shakeAmount = 0;
        this.updateCamera();
    }

    updateCamera() {
        // Shake is an OFFSET recomputed every frame: the camera never drifts.
        const sx = (Math.random() - 0.5) * this.shakeAmount;
        const sz = (Math.random() - 0.5) * this.shakeAmount;
        this.camera.position.copy(this.focus).add(this.offset);
        this.camera.position.x += sx;
        this.camera.position.z += sz;
        this.camera.lookAt(this.focus.x + sx, 0, this.focus.z + sz);

        this.sun.position.copy(this.focus).add(this.sunOffset);
        this.sun.target.position.copy(this.focus);
    }

    // Blends fog and background towards the atmosphere of a biome ('forest' | 'swamp' | 'snow').
    setAtmosphere(biomeName, dt) {
        const target = CONFIG.ATMOSPHERE[biomeName] ?? CONFIG.ATMOSPHERE.forest;
        const t = 1 - Math.exp(-1.5 * dt);
        const targetColor = new THREE.Color(target.color);
        this.scene.fog.color.lerp(targetColor, t);
        this.scene.background.copy(this.scene.fog.color);
        this.scene.fog.near += (target.near - this.scene.fog.near) * t;
        this.scene.fog.far += (target.far - this.scene.fog.far) * t;
    }

    render(elapsedSeconds) {
        GLOBAL_UNIFORMS.uTime.value = elapsedSeconds;
        this.renderer.render(this.scene, this.camera);
    }
}
