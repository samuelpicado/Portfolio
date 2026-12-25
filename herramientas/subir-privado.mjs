import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FOLDER, isReady, kindOf, remove, TYPES, upload } from '../servidor/cloudinary.mjs';
import { read, write } from '../servidor/diary.mjs';
import './llaves.mjs';

const HOME = fileURLToPath(new URL('../public/assets/privado/', import.meta.url));
const SHELVES = { video: 'videos', audio: 'cancion', image: 'imagenes' };

if (!isReady()) {
  console.error('Falta CLOUDINARY_URL en el archivo .env, con la forma cloudinary://llave:secreto@nube.');
  process.exit(1);
}

const entries = await readdir(HOME, { recursive: true, withFileTypes: true });
const { pieces } = await read();
const problems = [];
for (const entry of entries.filter((some) => some.isFile() && !some.name.startsWith('.'))) {
  const path = join(entry.parentPath, entry.name);
  const name = relative(HOME, path).split(sep).join('/');
  const format = name.split('.').at(-1).toLowerCase();
  const bytes = await readFile(path);
  const way = kindOf(format, bytes.length);
  if (!way) {
    problems.push(name);
    continue;
  }
  const slug = name.slice(0, -format.length - 1).normalize('NFD').replace(/[^\w/-]+/g, '-').replaceAll('/', '-').slice(0, 80);
  const mark = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
  const id = `${FOLDER}/privado/${slug}-${mark}`;
  const old = pieces[name]?.file;
  if (old?.includes(`${id}.`)) {
    console.log(`Sin cambios   ${name}`);
    continue;
  }
  const file = await upload(way, id, new Blob([bytes], { type: TYPES[format] }), `${FOLDER}/privado/${SHELVES[TYPES[format].split('/')[0]] ?? 'datos'}`);
  await write({ pieces: { [name]: { at: Date.now(), file } } });
  if (old) await remove(old).catch(() => {});
  console.log(`Subido        ${name} (${(bytes.length / 1e6).toFixed(1)} MB)`);
}
if (problems.length) console.log(`No se pueden subir, por su tipo o su tamaño: ${problems.join(', ')}`);
console.log('Listo.');
