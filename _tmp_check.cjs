const fs = require('fs');
const path = require('path');
const root = 'C:/Users/alex/Documents/jeu';
const files = [];
(function walk(d){ for (const e of fs.readdirSync(d,{withFileTypes:true})) { const p = path.join(d,e.name); if (e.isDirectory()) walk(p); else if (p.endsWith('.js')||p.endsWith('.mjs')) files.push(p); } })(path.join(root,'src'));
files.push(path.join(root,'tools/check.mjs'));
let bad = 0;
for (const f of files) {
  try { new Function(fs.readFileSync(f,'utf8')); } catch (e) { console.error('FAIL', f, e.message); bad++; }
}
console.log(bad ? bad + ' file(s) failed' : 'syntax OK: ' + files.length + ' files');