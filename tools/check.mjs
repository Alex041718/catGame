// =============================================================================
// Static checks — catches the bugs that broke this project before.
//   node tools/check.mjs     (or: npm run check)
//
//  1. Syntax of every .js file (node --check)
//  2. Every relative import points to an existing file
//  3. Every imported name is really exported by that file
//  4. A file using `THREE.` imports three
//  5. `new SomeClass(` is imported or declared in the file
//  6. Every getElementById('x') / $('x') id exists in index.html
//  7. Files in src/ do not import from tools/ or debug code from game code
// Exit code 1 if anything fails.
// =============================================================================
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');

const GLOBAL_CLASSES = new Set([
    'Set', 'Map', 'WeakMap', 'Error', 'Promise', 'Date', 'URL', 'URLSearchParams',
    'Uint8Array', 'Float32Array', 'Array', 'Object', 'Function', 'RegExp', 'WebSocket',
    'AudioCtx', 'AudioContext', 'Image', 'Event', 'CustomEvent',
]);

const problems = [];
const fail = (file, msg) => problems.push(`${path.relative(ROOT, file)}: ${msg}`);

function listJs(dir) {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
        const p = path.join(dir, d.name);
        if (d.isDirectory()) return listJs(p);
        return d.name.endsWith('.js') || d.name.endsWith('.mjs') ? [p] : [];
    });
}

function stripComments(code) {
    return code
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
}

function exportsOf(file) {
    const code = stripComments(fs.readFileSync(file, 'utf8'));
    const names = new Set();
    for (const m of code.matchAll(/export\s+(?:async\s+)?(?:const|let|var|function\*?|class)\s+([A-Za-z_$][\w$]*)/g)) names.add(m[1]);
    for (const m of code.matchAll(/export\s*\{([^}]*)\}/g)) {
        for (const part of m[1].split(',')) {
            const name = part.trim().split(/\s+as\s+/).pop().trim();
            if (name) names.add(name);
        }
    }
    if (/export\s+default/.test(code)) names.add('default');
    return names;
}

const files = [...listJs(SRC), ...listJs(path.join(ROOT, 'tools'))];
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const htmlIds = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));

for (const file of files) {
    // 1. syntax
    try {
        execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
    } catch (err) {
        fail(file, `syntax error\n${err.stderr.toString().trim()}`);
        continue;
    }

    const code = stripComments(fs.readFileSync(file, 'utf8'));
    const imported = new Set();
    const inSrc = file.startsWith(SRC);

    // 2 + 3. imports
    for (const m of code.matchAll(/import\s+([\s\S]*?)\s+from\s+['"]([^'"]+)['"]/g)) {
        const [, clause, spec] = m;
        const ns = clause.match(/\*\s+as\s+([\w$]+)/);
        if (ns) imported.add(ns[1]);
        const def = clause.match(/^([\w$]+)\s*(,|$)/);
        if (def) imported.add(def[1]);
        const named = clause.match(/\{([^}]*)\}/);
        const names = named
            ? named[1].split(',').map((s) => s.trim()).filter(Boolean).map((s) => {
                const [orig, alias] = s.split(/\s+as\s+/).map((x) => x.trim());
                imported.add(alias ?? orig);
                return orig;
            })
            : [];

        if (!spec.startsWith('.')) continue; // 'three', 'node:fs'...
        const target = path.resolve(path.dirname(file), spec);
        if (!fs.existsSync(target)) {
            fail(file, `imports missing file "${spec}"`);
            continue;
        }
        if (inSrc && !target.startsWith(SRC)) fail(file, `game code must not import outside src/: "${spec}"`);
        const exported = exportsOf(target);
        for (const name of names) {
            if (!exported.has(name)) fail(file, `"${name}" is not exported by ${spec}`);
        }
        if (def && !exported.has('default')) fail(file, `${spec} has no default export`);
    }

    if (!inSrc) continue;

    // 4. THREE usage
    if (/\bTHREE\./.test(code) && !imported.has('THREE')) {
        fail(file, "uses THREE.* but has no `import * as THREE from 'three'`");
    }

    // 5. new X( must be known
    const declared = new Set([...code.matchAll(/(?:class|function|const|let|var)\s+([A-Z][\w$]*)/g)].map((m) => m[1]));
    for (const m of code.matchAll(/new\s+([A-Z][\w$]*)\s*\(/g)) {
        const name = m[1];
        if (!imported.has(name) && !declared.has(name) && !GLOBAL_CLASSES.has(name)) {
            fail(file, `"new ${name}(" but ${name} is neither imported nor declared`);
        }
    }

    // 6. DOM ids
    for (const m of code.matchAll(/(?:getElementById|\$)\(\s*['"]([^'"]+)['"]\s*\)/g)) {
        if (!htmlIds.has(m[1])) fail(file, `element #${m[1]} does not exist in index.html`);
    }

    // 7. game code must not depend on the autotest (dynamic import from main.js is allowed)
    if (!file.includes(`${path.sep}debug${path.sep}`) && /from\s+['"][^'"]*debug\//.test(code)) {
        fail(file, 'static import of debug code: use a dynamic import() behind ?autotest');
    }
}

// Every module in src/ must be reachable from main.js (dead files confuse readers).
const reachable = new Set();
(function walk(file) {
    if (reachable.has(file)) return;
    reachable.add(file);
    const code = stripComments(fs.readFileSync(file, 'utf8'));
    for (const m of code.matchAll(/(?:from\s+|import\()\s*['"](\.[^'"]+)['"]/g)) {
        const target = path.resolve(path.dirname(file), m[1]);
        if (fs.existsSync(target)) walk(target);
    }
})(path.join(SRC, 'main.js'));
for (const file of listJs(SRC)) {
    if (!reachable.has(file)) fail(file, 'is never imported (dead file): import it or delete it');
}

if (problems.length) {
    console.error(`✗ ${problems.length} problem(s):\n`);
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
}
console.log(`✓ check passed (${files.length} files, ${htmlIds.size} HTML ids)`);
