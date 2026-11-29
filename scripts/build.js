// Prepara la carpeta dist/ con SOLO lo que necesita la web (así no se publican supabase/, README, scripts…).
// Uso: npm run build   ·   En Cloudflare Pages: comando `npm run build`, directorio de salida `dist`.
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'dist');
const INCLUDE = ['index.html', 'privacidad.html', 'tailwind.css', 'styles.css', '_headers', 'manifest.webmanifest', 'icons', 'js'];

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
for (const name of INCLUDE) {
  const from = path.join(ROOT, name);
  if (!fs.existsSync(from)) { if (name === '_headers') continue; console.error(`Falta ${name}`); process.exit(1); }
  fs.cpSync(from, path.join(OUT, name), { recursive: true });
}

// Comprobación: todo lo que carga index.html (scripts y estilos locales) tiene que estar en dist/
const html = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
const refs = [...html.matchAll(/(?:src|href)="([^"#?]+)"/g)].map(m => m[1]).filter(r => !/^(https?:)?\/\//.test(r) && !r.startsWith('data:'));
const missing = refs.filter(r => !fs.existsSync(path.join(OUT, r)));
if (missing.length) { console.error('index.html usa archivos que no están en dist/: ' + missing.join(', ')); process.exit(1); }

// Service worker: se le añade la lista de archivos y una versión (cambia sola si cambia cualquier archivo → los móviles se actualizan)
const crypto = require('crypto');
const walk = (dir, base = '') => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name), base + e.name + '/') : [base + e.name]);
const files = walk(OUT).filter(f => f !== '_headers').sort();
const hash = crypto.createHash('sha1'); files.forEach(f => { hash.update(f); hash.update(fs.readFileSync(path.join(OUT, f))); });
let sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
sw = sw.replace(/const VERSION = '[^']*'; \/\/ @VERSION/, `const VERSION = '${hash.digest('hex').slice(0, 10)}'; // @VERSION`)
       .replace(/const CORE = \[[^\n]*\]; \/\/ @CORE/, `const CORE = ${JSON.stringify(['./', ...files])}; // @CORE`);
fs.writeFileSync(path.join(OUT, 'sw.js'), sw);

const count = dir => fs.readdirSync(dir, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? count(path.join(dir, e.name)) : 1), 0);
console.log(`dist/ listo: ${count(OUT)} archivos (${refs.length} referencias comprobadas)`);
