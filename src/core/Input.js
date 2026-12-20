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
// Cursor closer than this (pixels) to the cat produces no movement.
const MOUSE_DEAD_ZONE_SQ = 24 * 24;

export class Input {
    constructor(target = window) {
        this.down = new Set();
        this.pressed = new Set();

        // Mouse state (screen pixels; sy grows downward).
        this.mouseX = 0;
        this.mouseY = 0;
        this.mouseRight = false;   // right button held -> move the cat
        this.mouseLeftJustPressed = false; // left click -> attack (one frame)
        // Player position on screen in pixels; set by Game every frame.
        this.playerScreen = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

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

        // ---- Mouse ----
        // Hold the right button and move the mouse: the cat walks towards the cursor.
        // Left click: attack.
        window.addEventListener('mousemove', (e) => {
            this.mouseX = e.clientX;
            this.mouseY = e.clientY;
        });
        window.addEventListener('mousedown', (e) => {
            if (e.button === 2) this.mouseRight = true;
            if (e.button === 0) this.mouseLeftJustPressed = true;
        });
        window.addEventListener('mouseup', (e) => {
            if (e.button === 2) this.mouseRight = false;
        });
        // The right button would otherwise open the browser context menu.
        window.addEventListener('contextmenu', (e) => e.preventDefault());
        window.addEventListener('blur', () => { this.mouseRight = false; });
    }

    // Returns the world movement direction produced by the mouse, or null when
    // there is no mouse movement (cursor inside the dead zone around the cat).
    // Uses the same screen-relative basis as getMoveVector():
    //   screen right = world (+1, -1)/sqrt(2), screen up = world (-1, -1)/sqrt(2)
    mouseMoveVector() {
        if (!this.mouseRight) return null;
        // Offset from the cat on screen; sy grows downward so "up" = -dy.
        const dx = this.mouseX - this.playerScreen.x;
        const dy = this.mouseY - this.playerScreen.y;
        if (dx * dx + dy * dy < MOUSE_DEAD_ZONE_SQ) return null;
        const right = dx;
        const up = -dy;
        let x = right - up;
        let z = -right - up;
        const len = Math.sqrt(x * x + z * z);
        return { x: x / len, z: z / len };
    }

    isDown(...codes) {
        return codes.some((code) => this.down.has(code));
    }

    wasPressed(...codes) {
        return codes.some((code) => this.pressed.has(code));
    }

    endFrame() {
        this.pressed.clear();
        this.mouseLeftJustPressed = false;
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
