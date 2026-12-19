const vertexShader = `
    varying vec2 vUv;
    varying float vDist;
    uniform float uTime;
    uniform float uWindStrength;

    void main() {
        vUv = uv;
        vec3 pos = position;
        
        // Only move top part of the grass
        float wave = sin(pos.x * 2.0 + uTime * 2.0) * cos(pos.z * 2.0 + uTime * 1.5) * uWindStrength;
        pos.x += wave * (pos.y > 0.0 ? 1.0 : 0.0);
        
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
`;

const fragmentShader = `
    varying vec2 vUv;
    void main() {
        gl_FragColor = vec4(0.2, 0.6, 0.2, 1.0); // Green
    }
`;
