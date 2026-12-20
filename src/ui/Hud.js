// =============================================================================
// Hud.js — every DOM access of the game goes through this class.
//
// Rule: an element id used here MUST exist in index.html.
// `npm run check` verifies it (tools/check.mjs).
// =============================================================================
import { CONFIG } from '../config.js';

function $(id) {
    const el = document.getElementById(id);
    if (!el) throw new Error(`[Hud] Missing element #${id} in index.html`);
    return el;
}

// Writes text only when it changed (avoids useless DOM work every frame).
function setText(el, text) {
    const value = String(text);
    if (el.textContent !== value) el.textContent = value;
}

export class Hud {
    constructor() {
        this.el = {
            healthFill: $('health-fill'),
            healthText: $('health-text'),
            xpFill: $('xp-fill'),
            level: $('level-display'),
            skillPoints: $('skill-points'),
            gold: $('gold-display'),
            potions: $('potion-display'),
            sword: $('sword-display'),
            armor: $('armor-display'),
            toast: $('toast'),
            startScreen: $('start-screen'),
            startButton: $('start-btn'),
            pauseMenu: $('pause-menu'),
            pauseStats: $('pause-stats'),
            resumeButton: $('resume-btn'),
            quitButton: $('quit-btn'),
            gameOver: $('game-over'),
            gameOverStats: $('game-over-stats'),
            restartButton: $('restart-btn'),
            inventory: $('inventory'),
            inventoryList: $('inventory-list'),
            fade: $('fade'),
            debug: $('debug'),
        };
        this.toastTimer = null;
    }

    // Called every frame while playing.
    update(player) {
        const e = this.el;
        e.healthFill.style.width = `${(player.health / player.maxHealth) * 100}%`;
        setText(e.healthText, `${Math.ceil(player.health)} / ${player.maxHealth}`);
        e.xpFill.style.width = `${(player.xp / player.nextLevelXp) * 100}%`;
        setText(e.level, `Niveau ${player.level}`);
        setText(e.skillPoints, player.skillPoints > 0 ? `${player.skillPoints} point(s) — touches 1/2/3` : '');
        setText(e.gold, `Or : ${player.gold}`);
        setText(e.potions, `Potions : ${player.potions}`);
        setText(e.sword, `${player.sword.name} (${player.attackDamage} dégâts)`);
        setText(e.armor, player.hasArmor ? 'Armure : oui' : 'Armure : non');
        if (this.isInventoryOpen) this.renderInventory(player);
    }

    // ------------------------------------------------------------- screens

    showStart(visible) {
        this.el.startScreen.classList.toggle('hidden', !visible);
    }

    showPause(visible, player) {
        this.el.pauseMenu.classList.toggle('hidden', !visible);
        if (visible) this.el.pauseStats.innerHTML = this._statsHtml(player);
    }

    showGameOver(player) {
        this.el.gameOverStats.innerHTML = this._statsHtml(player);
        this.el.gameOver.classList.remove('hidden');
    }

    get isInventoryOpen() {
        return !this.el.inventory.classList.contains('hidden');
    }

    toggleInventory(player) {
        this.el.inventory.classList.toggle('hidden');
        if (this.isInventoryOpen) this.renderInventory(player);
    }

    renderInventory(player) {
        const swords = CONFIG.SWORDS.map((s, i) => {
            const current = i === player.swordIndex ? ' ◀' : '';
            if (!player.isSwordUnlocked(i)) return `<li class="locked">${s.name} — niveau ${s.unlockLevel}</li>`;
            return `<li>${s.name} — forge +${player.forgeLevels[i]}${current}</li>`;
        }).join('');
        const html = `
            <li>Or : ${player.gold}</li>
            <li>Potions : ${player.potions}</li>
            <li>Armure : ${player.hasArmor ? 'équipée' : 'aucune'}</li>
            <li class="section">Épées</li>${swords}
            <li class="section">Forge (K) : ${CONFIG.FORGE.COST} or</li>`;
        if (this.el.inventoryList.innerHTML !== html) this.el.inventoryList.innerHTML = html;
    }

    _statsHtml(player) {
        return `Niveau ${player.level}<br>Santé ${Math.ceil(player.health)} / ${player.maxHealth}<br>`
            + `XP ${player.xp} / ${player.nextLevelXp}<br>Ennemis vaincus ${player.kills}<br>`
            + `Or ${player.gold} · Potions ${player.potions}<br>${player.sword.name}`;
    }

    // ------------------------------------------------------------- effects

    // Short message at the top of the screen.
    toast(message, seconds = 2) {
        if (!message) return;
        setText(this.el.toast, message);
        this.el.toast.classList.add('visible');
        clearTimeout(this.toastTimer);
        this.toastTimer = setTimeout(() => this.el.toast.classList.remove('visible'), seconds * 1000);
    }

    // Fades the black overlay to `opacity` (0 = clear, 1 = black) in `seconds`.
    fade(opacity, seconds = 1) {
        this.el.fade.style.transition = `opacity ${seconds}s`;
        this.el.fade.style.opacity = String(opacity);
    }

    setDebug(text) {
        this.el.debug.classList.remove('hidden');
        setText(this.el.debug, text);
    }
}
