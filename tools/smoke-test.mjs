// =============================================================================
// Smoke test — runs the REAL game in headless Chrome and reports what happened.
//   node tools/smoke-test.mjs                 (or: npm run smoke)
//   node tools/smoke-test.mjs --screenshot    also saves smoke-screenshot.png
//   node tools/smoke-test.mjs --no-autotest   only loads the page (autostart) for 6 s
//   node tools/smoke-test.mjs --no-autotest --screenshot --eval "game.spawnEnemy('heavy', game.player.position.x + 3, game.player.position.z)"
//        runs a JS expression in the page after 3 s, then screenshots 2 s later
//   CHROME_PATH=/path/to/chrome node tools/smoke-test.mjs
//
// It opens index.html?autotest=1&seed=42, collects console messages,
// uncaught exceptions and failed requests through the Chrome DevTools
// Protocol (no npm dependency: uses Node's built-in WebSocket, Node >= 22),
// and exits with code 0 on "[AUTOTEST] PASS", 1 otherwise.
// Needs internet access the first time (three.js is loaded from unpkg).
// =============================================================================
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const args = new Set(argv);
const evalIndex = argv.indexOf('--eval');
const evalCode = evalIndex >= 0 ? argv[evalIndex + 1] : null;
const TIMEOUT_MS = 120_000;

function findChrome() {
    const candidates = [
        process.env.CHROME_PATH,
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        '/Applications/Chromium.app/Contents/MacOS/Chromium',
        '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
        '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    ];
    return candidates.find((p) => p && fs.existsSync(p));
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
    if (typeof WebSocket === 'undefined') throw new Error('Node >= 22 is required (built-in WebSocket).');
    const chromePath = findChrome();
    if (!chromePath) throw new Error('Chrome not found. Set CHROME_PATH=/path/to/chrome');

    const server = createServer();
    await new Promise((r) => server.listen(0, r));
    const port = server.address().port;
    const autotest = !args.has('--no-autotest');
    const url = `http://localhost:${port}/index.html?seed=42&debug=1${autotest ? '&autotest=1' : '&autostart=1'}`;

    const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'catgame-chrome-'));
    const chrome = spawn(chromePath, [
        '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
        '--no-first-run', '--no-default-browser-check', '--window-size=1280,720',
        '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
        '--autoplay-policy=no-user-gesture-required', 'about:blank',
    ], { stdio: 'ignore' });

    const cleanup = async () => {
        const exited = new Promise((r) => chrome.once('exit', r));
        chrome.kill();
        await Promise.race([exited, sleep(3000)]);
        server.close();
        try {
            fs.rmSync(profile, { recursive: true, force: true });
        } catch {
            // Chrome may still hold files: the OS temp dir is cleaned eventually.
        }
    };

    try {
        // Chrome writes the debugging port in DevToolsActivePort.
        const portFile = path.join(profile, 'DevToolsActivePort');
        for (let i = 0; i < 100 && !fs.existsSync(portFile); i++) await sleep(100);
        const debugPort = fs.readFileSync(portFile, 'utf8').split('\n')[0];
        let page;
        for (let i = 0; i < 50 && !page; i++) {
            const targets = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
            page = targets.find((t) => t.type === 'page');
            if (!page) await sleep(100);
        }

        const ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
        let id = 0;
        const pending = new Map();
        const send = (method, params = {}) => new Promise((resolve) => {
            const msgId = ++id;
            pending.set(msgId, resolve);
            ws.send(JSON.stringify({ id: msgId, method, params }));
        });

        const errors = [];
        let verdict = null;
        const logLine = (text) => {
            console.log(text);
            if (text.includes('[AUTOTEST] PASS')) verdict = 'pass';
            if (text.includes('[AUTOTEST] FAIL')) verdict = 'fail';
        };

        ws.onmessage = (event) => {
            const msg = JSON.parse(event.data);
            if (msg.id && pending.has(msg.id)) {
                pending.get(msg.id)(msg.result);
                pending.delete(msg.id);
                return;
            }
            if (msg.method === 'Runtime.consoleAPICalled') {
                const text = msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ');
                const type = msg.params.type;
                if (type === 'error') errors.push(text);
                logLine(`  [console.${type}] ${text}`);
            } else if (msg.method === 'Runtime.exceptionThrown') {
                const d = msg.params.exceptionDetails;
                const text = `${d.exception?.description ?? d.text} (${d.url ?? ''}:${d.lineNumber + 1})`;
                errors.push(text);
                console.log(`  [EXCEPTION] ${text}`);
            } else if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
                const e = msg.params.entry;
                errors.push(`${e.text} ${e.url ?? ''}`);
                console.log(`  [browser error] ${e.text} ${e.url ?? ''}`);
            }
        };

        await send('Runtime.enable');
        await send('Log.enable');
        await send('Page.enable');
        console.log(`Opening ${url}`);
        await send('Page.navigate', { url });

        const start = Date.now();
        const limit = autotest ? TIMEOUT_MS : 6000;
        if (evalCode) {
            await sleep(3000);
            const res = await send('Runtime.evaluate', { expression: evalCode, returnByValue: true });
            const value = res.exceptionDetails ? `ERROR ${res.exceptionDetails.exception?.description}` : JSON.stringify(res.result.value);
            console.log(`  [eval] ${evalCode}\n  [eval result] ${value}`);
            if (res.exceptionDetails) errors.push(`eval failed: ${value}`);
            await sleep(2000);
        }
        while (!verdict && Date.now() - start < limit) await sleep(200);

        if (args.has('--screenshot')) {
            const shot = await send('Page.captureScreenshot', { format: 'png' });
            const out = path.join(ROOT, 'smoke-screenshot.png');
            fs.writeFileSync(out, Buffer.from(shot.data, 'base64'));
            console.log(`Screenshot saved: ${out}`);
        }
        ws.close();

        console.log('');
        if (autotest && !verdict) {
            console.log(`✗ SMOKE FAILED: no autotest verdict after ${TIMEOUT_MS / 1000}s`);
            return 1;
        }
        if (errors.length) {
            console.log(`✗ SMOKE FAILED: ${errors.length} error(s)`);
            errors.forEach((e) => console.log(`  - ${e}`));
            return 1;
        }
        if (verdict === 'fail') {
            console.log('✗ SMOKE FAILED: autotest failed (see [AUTOTEST] lines above)');
            return 1;
        }
        console.log('✓ SMOKE PASSED');
        return 0;
    } finally {
        await cleanup();
    }
}

main().then((code) => process.exit(code), (err) => {
    console.error(`✗ SMOKE ERROR: ${err.message}`);
    process.exit(1);
});
