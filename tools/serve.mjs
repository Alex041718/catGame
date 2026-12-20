// Minimal static file server (no dependencies).
//   node tools/serve.mjs          -> http://localhost:8000
//   PORT=9000 node tools/serve.mjs
// ES modules and textures do NOT load from file:// — always use a server.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json',
    '.png': 'image/png',
    '.md': 'text/markdown; charset=utf-8',
};

export function createServer() {
    return http.createServer((req, res) => {
        const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
        const file = path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath);
        if (!file.startsWith(ROOT)) {
            res.writeHead(403).end();
            return;
        }
        fs.readFile(file, (err, data) => {
            if (err) {
                res.writeHead(404, { 'Content-Type': 'text/plain' }).end(`404: ${urlPath}`);
                return;
            }
            res.writeHead(200, {
                'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream',
                'Cache-Control': 'no-store',
            }).end(data);
        });
    });
}

// Run directly (not when imported by smoke-test.mjs)
if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const port = Number(process.env.PORT ?? 8000);
    createServer().listen(port, () => {
        console.log(`Le Chat Chevalier: http://localhost:${port}`);
        console.log(`Debug overlay:     http://localhost:${port}/?debug=1`);
        console.log(`Self-test:         http://localhost:${port}/?autotest=1&seed=42`);
    });
}
