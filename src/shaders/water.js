const waterVertexShader = `
    varying vec2 vUv;
    void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

const waterFragmentShader = `
    varying vec2 vUv;
    uniform float uTime;
    uniform vec3 uColor;

    void main() {
        // Création de caustiques simples par interférences de sinus
        float caustic = sin(vUv.x * 10.0 + uTime) * cos(vUv.y * 10.0 + uTime);
        caustic += sin(vUv.x * 20.0 - uTime) * 0.5;
        
        float finalColor = 0.8 + caustic * 0.2;
        gl_FragColor = vec4(uColor * finalColor, 0.8);
    }
`;

export { waterVertexShader, waterFragmentShader };
