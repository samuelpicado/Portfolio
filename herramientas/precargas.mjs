import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PAGES = [
  { page: 'aniversario/album/index.html', starts: ['js/aniversario/album/album.js', 'js/aniversario/album/album-scene.js'] },
  { page: 'aniversario/mapa/index.html', starts: ['js/aniversario/mapa/mapa.js', 'js/aniversario/mapa/map-scene.js'] },
  { page: 'aniversario/frasco/index.html', starts: ['js/aniversario/frasco/frasco.js', 'js/aniversario/frasco/jar-scene.js'] },
];
const IMPORT = /^(?:import|export)\s(?:[^;'"]*?\sfrom\s)?['"](\.[^'"]+)['"]/gm;
const LINK = /^ *<link rel="modulepreload"[^\n]*\n/gm;
const SCRIPT = /^ *<script type="module"/m;

const site = fileURLToPath(new URL('../public/', import.meta.url));

function modulesOf(starts) {
  const found = new Set();
  let level = starts;
  while (level.length) {
    level.forEach((file) => found.add(file));
    level = [...new Set(level.flatMap((file) => (
      [...readFileSync(path.join(site, file), 'utf8').matchAll(IMPORT)].map(([, name]) => path.posix.join(path.posix.dirname(file), name))
    )))].filter((file) => !found.has(file));
  }
  return [...found];
}

PAGES.forEach(({ page, starts }) => {
  const address = path.join(site, page);
  const before = readFileSync(address, 'utf8');
  const end = before.includes('\r\n') ? '\r\n' : '\n';
  const modules = modulesOf(starts);
  const links = modules.map((file) => `  <link rel="modulepreload" href="${path.posix.relative(path.posix.dirname(page), file)}">\n`).join('');
  const after = before.replaceAll('\r\n', '\n').replace(LINK, '').replace(SCRIPT, (script) => links + script).replaceAll('\n', end);
  if (after !== before) writeFileSync(address, after);
  console.log(`${page}: ${modules.length} archivos${after === before ? ', sin cambios' : ''}`);
});
