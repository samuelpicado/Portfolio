const PLACE = new URL('../../../../assets/catalogo/', import.meta.url);
const FILES = 'https://upload.wikimedia.org/wikipedia/commons/';
const PAGES = 'https://commons.wikimedia.org/wiki/File:';
const ASK = 'https://commons.wikimedia.org/w/api.php';
const KNOW = 'https://www.wikidata.org/w/api.php';
const STEPS = [250, 330, 500, 960, 1280, 1920, 3840];
const BEST = 'incategory:"Quality images|Featured pictures on Wikimedia Commons"';
const PATIENCE = 25000;
const WIDE = 2200;
const TALL = 1400;
const FEWEST = 1000;
const WIDEST = 2.1;
const TALLEST = 0.56;
const LONGEST = 150;
const APART = /nude|naked|desnud|corpse|cad[aá]ver|execut|genital|penis|vagina|autops|surgery|copulat|mating|\bdead\b|muert/i;

export class Trouble extends Error {}

const slim = (name) => encodeURIComponent(name.replaceAll(' ', '_')).replaceAll('%2C', ',').replaceAll('%3A', ':');
const titleOf = (name) => name.replace(/\.\w+$/, '').replaceAll('_', ' ').trim();

function toPhoto({
  name, spot, width, height, author, licence, title, theme,
}) {
  const own = slim(name);
  const folder = `${spot[0]}/${spot}/`;
  const at = (most) => {
    const step = STEPS.findLast((wide) => wide < width && wide <= most && (wide * height) / width <= most * 1.02) ?? STEPS[0];
    return `${FILES}thumb/${folder}${own}/${step}px-${own}`;
  };
  return {
    id: `commons:${name}`,
    source: at(1920),
    large: at(3840),
    medium: at(1000),
    small: at(window.devicePixelRatio > 1.4 ? 510 : 340),
    width,
    height,
    title: title || titleOf(name),
    credit: [author || 'autor desconocido', licence].filter(Boolean).join(', '),
    page: PAGES + own,
    theme,
  };
}

async function readJson(address, signal) {
  let response;
  try {
    response = await fetch(address, { signal });
  } catch (problem) {
    if (signal?.aborted) throw problem;
    throw new Trouble('No hay conexión. Revisa tu internet y vuelve a intentarlo.');
  }
  if (response.status === 429 || response.status === 503) throw new Trouble('Wikimedia está muy ocupado. Espera un minuto y vuelve a buscar.');
  if (!response.ok) throw new Trouble('El catálogo no responde. Vuelve a intentarlo en un momento.');
  return response.json();
}

export function writeCredit(place, photo) {
  const link = document.createElement('a');
  Object.assign(link, { href: photo.page, target: '_blank', rel: 'noopener', textContent: 'Wikimedia Commons' });
  place.replaceChildren(...(photo.page ? [photo.credit ? `Foto de ${photo.credit}, en ` : 'Está en ', link, '.'] : []));
  place.hidden = !photo.page;
}

const shelves = new Map();
function once(key, get) {
  if (!shelves.has(key)) {
    const work = get();
    shelves.set(key, work);
    work.catch(() => shelves.delete(key));
  }
  return shelves.get(key);
}

export const readThemes = () => once('indice', () => readJson(new URL('indice.json', PLACE)));
export const readTheme = (theme) => once(theme, async () => {
  const [{ licences }, list] = await Promise.all([readThemes(), readJson(new URL(`${theme}.json`, PLACE))]);
  return list.map(([name, spot, width, height, author, licence, title]) => toPhoto({
    name, spot, width, height, author, licence: licences[licence], title, theme,
  }));
});

const asking = (address, fields, signal) => {
  const query = new URL(address);
  Object.entries({ origin: '*', format: 'json', formatversion: 2, ...fields }).forEach(([key, value]) => query.searchParams.set(key, value));
  return readJson(query, signal);
};
const plain = (markup = '') => new DOMParser().parseFromString(markup, 'text/html').body.textContent.replace(/\s+/g, ' ').trim();

async function meaningOf(words, signal) {
  try {
    const { search } = await asking(KNOW, { action: 'wbsearchentities', search: words, language: 'es', uselang: 'es', limit: 1 }, signal);
    return search?.[0]?.id;
  } catch (problem) {
    if (signal?.aborted) throw problem;
    return undefined;
  }
}

export async function searchPhotos(words, signal) {
  const meaning = await meaningOf(words, signal);
  const ways = [
    ...(meaning ? [`${BEST} haswbstatement:P180=${meaning}`] : []),
    `${BEST} ${words}`,
    `filemime:image/jpeg filew:>${WIDE} fileh:>${TALL} ${words}`,
  ];
  const seen = new Set();
  let next = {};

  async function ask() {
    const found = await asking(ASK, {
      action: 'query', generator: 'search', gsrnamespace: 6, gsrlimit: 50, prop: 'imageinfo', iiprop: 'size|mime|url|extmetadata', iiurlwidth: 330, iiextmetadatafilter: 'Artist|LicenseShortName', gsrsearch: ways[0], ...next,
    }, signal);
    if (found.error) throw new Trouble('El buscador de Wikimedia está muy ocupado. Espera un minuto y vuelve a intentarlo.');
    next = found.continue ?? {};
    if (!found.continue) ways.shift();
    return (found.query?.pages ?? []).sort((one, other) => one.index - other.index).flatMap(({ title, imageinfo: [info] = [] }) => {
      const name = title.slice(title.indexOf(':') + 1);
      const [, spot] = /\/thumb\/\w\/(\w\w)\//.exec(info?.thumburl ?? '') ?? [];
      const ratio = info ? info.width / info.height : 0;
      if (!spot || seen.has(name) || new Blob([name]).size > LONGEST || info.mime !== 'image/jpeg' || info.width < FEWEST || ratio > WIDEST || ratio < TALLEST || APART.test(name)) return [];
      seen.add(name);
      return [toPhoto({
        name, spot, width: info.width, height: info.height, author: plain(info.extmetadata?.Artist?.value).slice(0, 60), licence: info.extmetadata?.LicenseShortName?.value,
      })];
    });
  }

  return async function more() {
    while (ways.length) {
      const photos = await ask();
      if (photos.length) return photos;
    }
    return [];
  };
}

export async function fetchPicture(address, isFar) {
  for (const rest of [0, 900]) {
    if (rest) await new Promise((resolve) => { setTimeout(resolve, rest); });
    const picture = new Image();
    if (isFar) picture.crossOrigin = 'anonymous';
    picture.src = address;
    const isHere = await Promise.race([picture.decode().then(() => true, () => false), new Promise((resolve) => { setTimeout(resolve, PATIENCE, false); })]);
    if (isHere) return picture;
  }
  throw new Trouble(navigator.onLine ? 'Esta imagen no se pudo cargar. Prueba con otra.' : 'No hay conexión. Revisa tu internet y vuelve a intentarlo.');
}
