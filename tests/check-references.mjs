// Pemeriksa referensi file PRATAMA SPACE (tanpa dependensi).
// Jalankan dari root proyek:  node tests/check-references.mjs
// Memastikan semua jalur lokal di HTML, manifest, service worker, JS, dan workflow menunjuk ke file yang ada.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';

const root = process.cwd();
const skipDirs = new Set(['.git', 'node_modules']);
const walk = (dir) => readdirSync(dir).flatMap((name) => {
  if (skipDirs.has(name)) return [];
  const full = join(dir, name);
  return statSync(full).isDirectory() ? walk(full) : [full];
});
const files = walk(root).map((f) => f.slice(root.length + 1));
const problems = [];
const isExternal = (v) => /^(https?:|data:|mailto:|tel:|#|\/\/)/.test(v);
const check = (from, ref, base = dirname(from)) => {
  const clean = ref.split('#')[0].split('?')[0];
  if (!clean || isExternal(ref) || clean === './') return;
  if (!existsSync(join(root, base, clean))) problems.push(`${from}: tidak ditemukan -> ${ref}`);
};

for (const f of files.filter((f) => f.endsWith('.html'))) {
  const html = readFileSync(join(root, f), 'utf8');
  for (const m of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) check(f, m[1]);
}
const manifest = JSON.parse(readFileSync(join(root, 'manifest.webmanifest'), 'utf8'));
for (const i of manifest.icons) check('manifest.webmanifest', i.src);
check('manifest.webmanifest', manifest.start_url);
for (const s of manifest.shortcuts || []) check('manifest.webmanifest', s.url);

const sw = readFileSync(join(root, 'sw.js'), 'utf8');
const core = sw.match(/const CORE = \[([\s\S]*?)\n\];/)[1];
for (const m of core.matchAll(/'([^']+)'/g)) check('sw.js', m[1], '.');

// Jalur literal di JS yang dimuat dari halaman (relatif terhadap halaman di root).
const assetRef = /['"`]((?:assets|data|scripts|styles)\/[A-Za-z0-9_./-]+\.[a-z0-9]+)(?:\?[^'"`]*)?['"`]/g;
for (const f of files.filter((f) => f.startsWith('scripts/') && /\.(js)$/.test(f) && !f.includes('/automation/'))) {
  const js = readFileSync(join(root, f), 'utf8');
  for (const m of js.matchAll(assetRef)) check(f, m[1], '.');
}
for (const f of files.filter((f) => f.startsWith('.github/workflows/'))) {
  const yml = readFileSync(join(root, f), 'utf8');
  for (const m of yml.matchAll(/\b((?:scripts|data)\/[A-Za-z0-9_./-]+\.(?:py|mjs|json))/g)) check(f, m[1], '.');
}

// Berkas di root yang tidak lagi diharapkan (menjaga struktur tetap rapi).
const allowedRoot = new Set(['README.md', 'manifest.webmanifest', 'sw.js']);
for (const f of files.filter((f) => !f.includes('/'))) {
  if (!f.endsWith('.html') && !allowedRoot.has(f)) problems.push(`${f}: berkas di root seharusnya masuk folder`);
}

if (problems.length) { console.error(problems.join('\n')); console.error(`\n${problems.length} masalah.`); process.exit(1); }
console.log(`OK: ${files.length} berkas diperiksa, semua referensi lokal valid.`);
