const HIDDEN = /^(\.|~\$|desktop\.ini$|thumbs\.db$|ehthumbs)/i;
const COMPANION = /\.(json|aae|xmp|thm|lrv|html?|txt|ini|db|nomedia)$/i;
const TOLD = /\.json$/i;
const TAIL = /\.s[uplemntad-]*$/;
const EDITED = /-(?:edited|editad[ao])$/;
const HEAVIEST = 3e5;
const PATIENCE = 36 * 36e5;

const places = new WeakMap();
const pathOf = (file) => places.get(file) ?? file.webkitRelativePath ?? '';
export const folderOf = (file) => pathOf(file).split('/').slice(0, -1).join('/');
export const lastFolder = (file) => folderOf(file).split('/').at(-1);
export const topFolders = (files) => [...new Set(files.map((file) => pathOf(file).split('/')).filter(({ length }) => length > 1).map(([name]) => name))];

export async function filesOf(files, entries) {
  if (!entries.some(({ isDirectory }) => isDirectory)) return files;
  const open = async (entry) => {
    if (entry.isFile) {
      const file = await new Promise((resolve, reject) => { entry.file(resolve, reject); });
      places.set(file, entry.fullPath.slice(1));
      return [file];
    }
    const reader = entry.createReader();
    const inside = [];
    for (;;) {
      const some = await new Promise((resolve, reject) => { reader.readEntries(resolve, reject); });
      if (!some.length) break;
      inside.push(...some);
    }
    return openAll(inside);
  };
  const openAll = async (all) => (await Promise.all(all.map((entry) => open(entry).catch(() => [])))).flat();
  return openAll(entries);
}

export function sift(files) {
  const seen = files.filter(({ name }) => !HIDDEN.test(name));
  return { files: seen.filter((file) => !folderOf(file) || !COMPANION.test(file.name)), told: seen.filter(({ name }) => TOLD.test(name)) };
}

function nameParts(name) {
  const [, base, turn = ''] = name.toLowerCase().match(/^(.*?)(\(\d+\))?$/);
  return { base, turn };
}
function keyOf(file) {
  const [, stem, kind] = file.name.match(/^(.*?)(\.[^.]*)?$/);
  const { base, turn } = nameParts(stem);
  return `${folderOf(file)}/${base.replace(EDITED, '')}${(kind ?? '').toLowerCase()}${turn}`;
}

const localTime = (seconds) => {
  const date = new Date(seconds * 1000);
  return new Date(date - date.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
};

export async function readTold(told, files) {
  const notes = new Map();
  if (!told.length) return notes;
  const known = new Map();
  files.forEach((file) => {
    const key = keyOf(file);
    known.set(key, [...(known.get(key) ?? []), file]);
  });
  await Promise.all(told.filter(({ size }) => size < HEAVIEST).map(async (file) => {
    try {
      const { title, description, favorited, photoTakenTime } = JSON.parse(await file.text());
      const seconds = Number(photoTakenTime?.timestamp);
      if (!Number.isFinite(seconds)) return;
      const { base, turn } = nameParts(file.name.replace(TOLD, ''));
      const names = [base.replace(TAIL, ''), base, String(title ?? '').toLowerCase()];
      const own = names.map((name) => known.get(`${folderOf(file)}/${name}${turn}`)).find(Boolean) ?? [];
      own.forEach((one) => notes.set(one, { day: localTime(seconds), text: String(description ?? '').trim().slice(0, 900) || undefined, favorite: Boolean(favorited) }));
    } catch {}
  }));
  return notes;
}

export const surestDay = (own, told) => (own && told && Math.abs(new Date(own) - new Date(told)) < PATIENCE ? own : told ?? own);
