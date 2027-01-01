import { keyOf, readDay } from '../comun/photos.js';
import { ask, session } from '../comun/server.js';
import { dateOf, nameOf, yearOf } from '../comun/years.js';
import { PLACES } from './lugares/places.js';

const YEARS = 3;
const SHELF = 'mapa';
const DAY = 864e5;
const LOOSE = 3;

export const IDEAS = [
  {
    id: 'idea-conocerse', year: -1, question: '¿Cómo se conocieron?', hint: 'Dónde estaban, quién habló primero y qué fue lo primero que se dijeron.', kind: 'chat',
  },
  {
    id: 'idea-primera-salida', year: -1, known: 'saliendo', question: '¿Cómo fue el primer día que salieron?', hint: 'A dónde fueron, qué hicieron y cómo terminó ese día.', kind: 'boleto',
  },
  {
    id: 'idea-en-serio', year: -1, question: '¿Cuándo sentiste que iba en serio?', hint: 'Un detalle pequeño vale: una frase, un gesto, una llamada.', kind: 'nota',
  },
  {
    id: 'idea-novios', year: 0, known: 'juntos', question: '¿Cómo empezaron a ser novios?', hint: 'Quién lo dijo, dónde estaban y qué respondió la otra persona.', kind: 'candado',
  },
  {
    id: 'idea-paseo-uno', year: 0, question: '¿A qué lugar fueron juntos ese primer año?', hint: 'Un paseo, un viaje o un sitio al que volvieron muchas veces.', kind: 'postal',
  },
  {
    id: 'idea-risa', year: 0, question: '¿Qué es lo que más los ha hecho reír?', hint: 'Cuéntalo como se lo contarías a alguien que no estaba.', kind: 'chat',
  },
  {
    id: 'idea-celebracion', year: 0, question: '¿Qué celebraron ese año?', hint: 'Un cumpleaños, una fiesta o una buena noticia.', kind: 'velas',
  },
  {
    id: 'idea-primer-aniversario', year: 1, known: 'juntos', add: 1, question: '¿Qué hicieron en su primer aniversario?', hint: 'El plan, el regalo o lo que salió distinto a lo planeado.', kind: 'velas',
  },
  {
    id: 'idea-costumbre', year: 1, question: '¿Qué costumbre es solo de ustedes?', hint: 'Una comida, una canción, una forma de saludarse.', kind: 'rasca',
  },
  {
    id: 'idea-salida', year: 1, question: '¿Qué salida repetirías igual?', hint: 'Cine, concierto, cena: qué vieron y qué pasó.', kind: 'boleto',
  },
  {
    id: 'idea-juego', year: 1, question: '¿Qué videojuego es especial para los dos?', hint: 'Cómo lo jugaron, dónde se atascaron y qué parte recuerdas. Puedes poner tus capturas.', kind: 'nota',
  },
  {
    id: 'idea-dificil', year: 1, question: '¿Qué momento difícil pasaron juntos?', hint: 'Solo si quieres contarlo. Cómo se acompañaron.', kind: 'nota',
  },
  {
    id: 'idea-segundo-aniversario', year: 2, known: 'juntos', add: 2, question: '¿Qué hicieron en su segundo aniversario?', hint: 'Dónde estaban y qué recuerdas mejor.', kind: 'postal',
  },
  {
    id: 'idea-noche', year: 2, question: '¿Qué noche no quieres olvidar?', hint: 'De qué hablaron, qué se veía, qué hora era.', kind: 'estrellas',
  },
  {
    id: 'idea-orgullo', year: 2, question: '¿Cuándo sentiste más orgullo?', hint: 'Algo que logró la otra persona y cómo lo viviste.', kind: 'rasca',
  },
  {
    id: 'idea-dia-normal', year: 2, question: '¿Cómo es un día normal con ustedes?', hint: 'El más corriente que recuerdes. Suelen ser los mejores.', kind: 'chat',
  },
];

export const NOTES = {
  inicio: { name: 'Al empezar', hint: 'Una frase debajo del título. Por ejemplo, para quién es este mapa.' },
  citas: { name: 'Primeros pasos', hint: 'Una frase que resuma esos meses.', year: -1 },
  uno: { name: 'Primer año', hint: 'Una frase que resuma ese año.', year: 0 },
  dos: { name: 'Segundo año', hint: 'Una frase que resuma ese año.', year: 1 },
  tres: { name: 'Tercer año', hint: 'Una frase que resuma ese año.', year: 2 },
  final: { name: 'Al llegar al final', hint: 'Lo último que se lee, junto al corazón.' },
};

export const placesOf = ({ lugares = [] }) => lugares.filter(({ id, desde }) => PLACES[id] && readDay(desde)).map(({ id, desde, hasta, dias, titulo }) => ({
  kind: 'place', id, title: titulo || PLACES[id].name, day: readDay(desde), until: readDay(hasta), days: dias, photos: [],
}));

const blank = () => ({ moments: {}, notes: {} });
function readShelf() {
  try {
    return { ...blank(), ...JSON.parse(localStorage.getItem(SHELF) ?? '{}') };
  } catch {
    return blank();
  }
}
const fromShelf = ({ moments, notes }) => ({
  isAuthor: true, moments: Object.entries(moments).map(([id, moment]) => ({ id, ...moment })), notes,
});

function writeShelf({ moment, drop, note }) {
  const whole = readShelf();
  if (moment) {
    const { id, ...rest } = moment;
    whole.moments[id] = rest;
  }
  if (drop?.startsWith('idea-')) whole.moments[drop] = { dropped: true };
  else delete whole.moments[drop];
  if (note?.text) whole.notes[note.name] = note.text;
  else if (note) delete whole.notes[note.name];
  localStorage.setItem(SHELF, JSON.stringify(whole));
  return fromShelf(whole);
}

export const readStory = async () => ((await session()).hasServer ? ask('mapa') : fromShelf(readShelf()));
const change = async (what) => ((await session()).hasServer ? ask('mapa', what) : writeShelf(what));
export const keepMoment = (moment) => change({ moment });
export const dropMoment = (id) => change({ drop: id });
export const keepNote = (name, text) => change({ note: { name, text } });

const addYears = (day, years, days = 0) => new Date(day.getFullYear() + years, day.getMonth(), day.getDate() + days, 12);
export const stampOf = (day) => `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
const daysBetween = (from, to) => Math.round((to - from) / DAY);

export function ideaDay({ known, add = 0 }, data) {
  const day = known && readDay(data[known]);
  return day ? stampOf(addYears(day, add)) : '';
}

export function saySpan({ day, until, days = 1 }) {
  const [first, last] = [day, until ?? day].map(stampOf);
  if (first === last || days < 2) return sayDay(first);
  const isPair = days === 2 && first.slice(0, 7) === last.slice(0, 7);
  return isPair ? `${day.getDate()} y ${sayDay(last)}` : `Desde el ${sayDay(first)}`;
}

export function sayDay(date, loose) {
  const day = readDay(date);
  if (!day) return '';
  const said = day.toLocaleDateString('es', loose ? { month: 'long', year: 'numeric' } : { day: 'numeric', month: 'long', year: 'numeric' });
  return loose ? said.replace(/^./, (letter) => letter.toUpperCase()) : said;
}

function chapterOf(year, start, dates) {
  const [from, to] = !start ? [] : year === -1 ? [dates, addYears(start, 0, -1)] : [addYears(start, year), addYears(start, year + 1, -1)];
  return {
    kind: 'chapter', year, ...nameOf(year, start), from, to, days: from && to && daysBetween(from, to) + 1,
  };
}

const isBefore = (one, other) => (one ?? Infinity) - (other ?? Infinity);

function chooseLoose(stops, photos) {
  const used = new Set(stops.flatMap((stop) => stop.photos ?? []).map(keyOf));
  const free = photos.filter((photo) => !photo.isSample && !used.has(keyOf(photo)))
    .map((photo) => ({ photo, day: readDay(photo.date) })).filter(({ day }) => day).sort((a, b) => a.day - b.day);
  const days = stops.map(({ from, day }) => day ?? from);
  return stops.slice(0, -1).map((stop, i) => {
    const [since, until] = [i ? days[i] : -Infinity, days[i + 1] ?? Infinity];
    if (since === undefined) return [];
    const own = free.filter(({ day }) => day >= since && day < until);
    const best = own.filter(({ photo }) => photo.favorite);
    const chosen = own.length <= LOOSE ? own : [...best, ...own.filter(({ photo }) => !photo.favorite)
      .filter((_, k, rest) => k % Math.max(1, Math.floor(rest.length / LOOSE)) === 0)].slice(0, LOOSE);
    return chosen.sort((a, b) => a.day - b.day).map(({ photo }) => photo);
  });
}

export function arrangeStory({ moments, notes }, photos, data) {
  const start = readDay(data.juntos);
  const dates = readDay(data.saliendo);
  const early = readDay(data.pasos?.desde) ?? dates;
  const known = new Map(photos.map((photo) => [keyOf(photo), photo]));
  const shown = moments.filter(({ ready, dropped }) => ready && !dropped).map((moment, i) => ({
    ...moment, kind: 'moment', i, day: readDay(moment.date), keys: moment.photos, photos: moment.photos.map((key) => known.get(key)).filter(Boolean),
  })).map((moment) => ({ ...moment, year: yearOf(moment.day, start, early) }))
    .sort((a, b) => isBefore(a.day, b.day) || a.i - b.i);
  const sites = placesOf(data).map((site) => ({ ...site, year: yearOf(site.day, start, early), note: notes[site.id] }));
  const own = photos.filter(({ isSample }) => !isSample);
  const years = new Set([...shown, ...sites].map(({ year }) => year));
  if (start) for (let year = early && early < start ? -1 : 0; year < YEARS; year += 1) years.add(year);
  const noteOf = (year) => notes[Object.keys(NOTES).find((name) => NOTES[name].year === year)];

  const stops = [{ kind: 'start', note: notes.inicio, from: dates && dates < start ? dates : start, isFirst: !(early < dates) }];
  [...years].sort((a, b) => a - b).forEach((year) => {
    const chapter = chapterOf(year, start, early);
    if (year === -1 && data.pasos?.dice) Object.assign(chapter, { says: data.pasos.dice, days: undefined });
    const count = own.filter(({ date }) => date && yearOf(readDay(date), start, early) === year).length;
    stops.push({ ...chapter, note: noteOf(year), count }, ...[...sites, ...shown].filter((stop) => stop.year === year).sort((a, b) => isBefore(a.day, b.day)));
  });
  const end = start && addYears(start, YEARS);
  stops.push({
    kind: 'end',
    note: notes.final,
    day: end,
    facts: { days: end && daysBetween(start, end), all: end && dates && dates < start ? daysBetween(dates, end) : undefined, photos: own.length, moments: shown.length },
  });
  return { stops, loose: chooseLoose(stops, photos), school: data.colegio };
}

export function leftToWrite({ moments }) {
  const taken = new Set(moments.map(({ id }) => id));
  return IDEAS.filter(({ id }) => !taken.has(id));
}

export { dateOf, readDay };
