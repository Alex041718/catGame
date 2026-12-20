// =============================================================================
// AudioManager.js — 100% procedural sound (Web Audio API, no audio files).
//
// Browsers forbid audio before a user gesture. So the AudioContext is created
// in unlock(), which Game calls from the click / key press on the start screen.
// Every play*() method is a safe no-op until then.
// =============================================================================
import { CONFIG } from '../config.js';

export class AudioManager {
    constructor() {
        this.ctx = null;
        this.master = null;
        this.windStarted = false;
    }

    get ready() {
        return this.ctx !== null;
    }

    // Must be called from a user gesture (click / keydown handler).
    unlock() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            this.ctx = new AudioCtx();
            this.master = this.ctx.createGain();
            this.master.gain.value = CONFIG.AUDIO.MASTER_VOLUME;
            this.master.connect(this.ctx.destination);
        }
        this.ctx.resume();
        this.startWind();
    }

    pause() {
        if (this.ctx) this.ctx.suspend();
    }

    resume() {
        if (this.ctx) this.ctx.resume();
    }

    // ------------------------------------------------------------ primitives

    // Oscillator with a pitch glide and a volume envelope.
    _tone({ type = 'sine', from = 440, to = from, duration = 0.15, volume = 0.2, delay = 0 }) {
        if (!this.ctx) return;
        const t0 = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(from, t0);
        osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + duration);
        gain.gain.setValueAtTime(volume, t0);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(t0);
        osc.stop(t0 + duration + 0.02);
    }

    // Short filtered noise burst.
    _noise({ duration = 0.08, frequency = 800, volume = 0.15, filter = 'bandpass' }) {
        if (!this.ctx) return;
        const t0 = this.ctx.currentTime;
        const length = Math.floor(this.ctx.sampleRate * duration);
        const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;
        const biquad = this.ctx.createBiquadFilter();
        biquad.type = filter;
        biquad.frequency.value = frequency;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(volume, t0);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
        src.connect(biquad);
        biquad.connect(gain);
        gain.connect(this.master);
        src.start(t0);
    }

    // --------------------------------------------------------------- ambience

    // Looping white noise through a low-pass filter whose cutoff is slowly modulated.
    startWind() {
        if (!this.ctx || this.windStarted) return;
        this.windStarted = true;
        const length = 2 * this.ctx.sampleRate;
        const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 400;

        const lfo = this.ctx.createOscillator();
        lfo.frequency.value = 0.15;
        const lfoGain = this.ctx.createGain();
        lfoGain.gain.value = 200;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);

        const volume = this.ctx.createGain();
        volume.gain.value = CONFIG.AUDIO.WIND_VOLUME;

        noise.connect(filter);
        filter.connect(volume);
        volume.connect(this.master);
        noise.start();
        lfo.start();
    }

    // ------------------------------------------------------------------ SFX

    playSwing() { this._noise({ duration: 0.12, frequency: 1800, volume: 0.12, filter: 'highpass' }); }
    playHit() { this._tone({ type: 'square', from: 220, to: 80, duration: 0.1, volume: 0.15 }); }
    playEnemyDeath() { this._tone({ type: 'triangle', from: 300, to: 60, duration: 0.35, volume: 0.25 }); }
    playHurt() { this._tone({ type: 'sawtooth', from: 160, to: 70, duration: 0.2, volume: 0.2 }); }
    playShoot() { this._tone({ type: 'triangle', from: 600, to: 300, duration: 0.08, volume: 0.08 }); }
    playStep() { this._noise({ duration: 0.04, frequency: 300, volume: 0.05 }); }
    playPotion() { this._tone({ type: 'sine', from: 300, to: 900, duration: 0.3, volume: 0.15 }); }

    playPickup() {
        this._tone({ type: 'square', from: 880, to: 880, duration: 0.06, volume: 0.08 });
        this._tone({ type: 'square', from: 1320, to: 1320, duration: 0.08, volume: 0.08, delay: 0.06 });
    }

    playLevelUp() {
        [523, 659, 784, 1047].forEach((f, i) =>
            this._tone({ type: 'square', from: f, to: f, duration: 0.12, volume: 0.1, delay: i * 0.1 }));
    }

    playError() { this._tone({ type: 'square', from: 120, to: 100, duration: 0.12, volume: 0.08 }); }
}
