// Keyboard input.
//
// We use KeyboardEvent.code (PHYSICAL key position), not .key (character).
// So 'KeyW' is the key at the W position on QWERTY = the Z key on AZERTY.
// => ZQSD on AZERTY and WASD on QWERTY both work with the same code.
//
//   input.isDown('KeyE')      -> true while the key is held
//   input.wasPressed('KeyF')  -> true only on the frame the key went down
//   input.endFrame()          -> must be called once at the END of every frame

const PREVENT_DEFAULT = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

export class Input {
    constructor(target = window) {
        this.down = new Set();
        this.pressed = new Set();

        target.addEventListener('keydown', (e) => {
            if (PREVENT_DEFAULT.has(e.code)) e.preventDefault();
            if (!e.repeat) this.pressed.add(e.code);
            this.down.add(e.code);
        });
        target.addEventListener('keyup', (e) => {
            this.down.delete(e.code);
        });
        // Releasing keys while the tab is unfocused would leave them "stuck".
        target.addEventListener('blur', () => this.down.clear());
    }

    isDown(...codes) {
        return codes.some((code) => this.down.has(code));
    }

    wasPressed(...codes) {
        return codes.some((code) => this.pressed.has(code));
    }

    endFrame() {
        this.pressed.clear();
    }

    // Simulated input (used by src/debug/autotest.js).
    press(code) {
        this.down.add(code);
        this.pressed.add(code);
    }

    release(code) {
        this.down.delete(code);
    }

    // Returns the movement direction ON THE GROUND (world x/z), length 0 or 1.
    // Movement is screen-relative: "up" moves the cat towards the top of the screen.
    // The camera looks from (+x, +y, +z), so on the ground:
    //   screen up    = world (-1, -1) / sqrt(2)
    //   screen right = world (+1, -1) / sqrt(2)
    getMoveVector() {
        let right = 0;
        let up = 0;
        if (this.isDown('KeyW', 'ArrowUp')) up += 1;
        if (this.isDown('KeyS', 'ArrowDown')) up -= 1;
        if (this.isDown('KeyD', 'ArrowRight')) right += 1;
        if (this.isDown('KeyA', 'ArrowLeft')) right -= 1;
        if (right === 0 && up === 0) return { x: 0, z: 0 };

        let x = right - up;
        let z = -right - up;
        const len = Math.sqrt(x * x + z * z);
        return { x: x / len, z: z / len };
    }
}
