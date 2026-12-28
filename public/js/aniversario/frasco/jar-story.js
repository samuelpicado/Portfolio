import { readDay } from '../comun/photos.js';
import { ask, session } from '../comun/server.js';

const SHELF = 'frasco';
const LATE = 'frasco-pendiente';
export const LIMITS = { text: 280, lead: 150, end: 120 };

export const KINDS = {
  razon: { name: 'Razón', many: 'Razones', about: 'Algo que te gusta de la otra persona, dicho sin adornos.' },
  recuerdo: { name: 'Recuerdo', many: 'Recuerdos pequeños', about: 'Un momento corto, de los que casi nadie sabe.' },
  risa: { name: 'Chiste interno', many: 'Chistes internos', about: 'Algo que solo entienden ustedes. El final puede ir escondido bajo un doblez.', hasEnd: true },
  vale: { name: 'Vale', many: 'Vales', about: 'Algo que se canjea de verdad. Trae un cupón que se corta una sola vez.' },
};

const PLANS = {
  razon: [
    ['¿Qué gesto suyo te calma?', 'Uno pequeño, de los que tal vez hace sin darse cuenta.'],
    ['¿Qué admiras de cómo trata a los demás?', 'Piensa en una vez que lo viste.'],
    ['¿Qué te enseñó sin proponérselo?', 'Algo que ahora haces distinto.'],
    ['¿Qué te gusta de su forma de hablar?', 'Una palabra, un tono, cómo dice tu nombre.'],
    ['¿Qué hace mejor que nadie?', 'Vale cualquier cosa, también una muy rara.'],
    ['¿A qué hora del día piensas más en esa persona?', 'Y qué es lo que piensas.'],
    ['¿Qué notaste el primer día?', 'Lo primero que se te quedó.'],
    ['¿Qué manía suya te parece adorable?', 'Una que echarías de menos si la dejara.'],
    ['¿Cómo te cuida cuando estás mal?', 'Lo que hace, no lo que dice.'],
    ['¿Qué quieres que nunca cambie?', 'Una sola cosa.'],
    ['¿Qué te hace sentir orgullo?', 'Algo que logró o algo que intenta cada día.'],
    ['¿Qué te gusta de su risa?', 'Cómo suena o qué la provoca.'],
    ['¿En qué se parecen más de lo que creían?', 'O en qué se complementan.'],
    ['¿Por qué lo elegirías todo otra vez?', 'La respuesta corta.'],
  ],
  recuerdo: [
    ['¿Qué momento de cinco minutos guardas?', 'Uno que no salió en ninguna foto.'],
    ['¿Qué comida te lleva a un día con esa persona?', 'Dónde fue y qué pasó.'],
    ['¿Qué mensaje no has borrado?', 'O el que releíste más veces.'],
    ['¿Qué canción es de un día en concreto?', 'Cuál y qué estaban haciendo.'],
    ['¿Qué salió mal y terminó siendo lo mejor?', 'Un plan que se torció.'],
    ['¿Qué despedida recuerdas?', 'O qué reencuentro.'],
    ['¿Qué te contó que no le había contado a nadie?', 'Solo si se puede escribir aquí.'],
    ['¿Qué día normal repetirías entero?', 'Desde la mañana.'],
  ],
  risa: [
    ['¿Qué frase solo la entienden ustedes?', 'Empieza la frase y esconde el final.'],
    ['¿De qué se ríen siempre, aunque ya no tenga gracia?', 'Cuéntalo como si fuera la primera vez.'],
    ['¿Qué palabra inventaron?', 'Pon la palabra y, debajo del doblez, qué significa.'],
    ['¿Quién dijo la peor excusa?', 'La excusa arriba, quién fue abajo.'],
    ['¿Qué apodo no puede salir de aquí?', 'Escóndelo en el final.'],
    ['¿Qué discusión tonta sigue sin resolverse?', 'Escribe tu postura definitiva.'],
    ['¿Qué confundieron una vez?', 'Un lugar, una hora, una persona.'],
    ['¿Qué imita la otra persona sin saberlo?', 'Descríbelo para que lo imagine.'],
  ],
  vale: [
    ['¿Qué comida prepararías?', 'Di qué es y para cuándo sirve.'],
    ['¿Qué favor harías sin protestar?', 'Uno que normalmente cuesta.'],
    ['¿A dónde irían, sin poner excusas?', 'Un sitio que ya quiere conocer.'],
    ['¿Qué película verías aunque no la elegirías tú?', 'Sin quejas y con palomitas.'],
    ['¿Qué podría pedirte un día entero?', 'Pon las condiciones, si las hay.'],
    ['¿Qué regalo sirve cuando más falta haga?', 'Un abrazo, una llamada, una siesta juntos.'],
  ],
};
const ORDER = 'razon recuerdo risa razon vale razon recuerdo risa razon razon recuerdo vale risa razon razon recuerdo risa razon vale recuerdo razon risa razon razon vale recuerdo risa razon recuerdo razon risa vale razon recuerdo risa vale'.split(' ');

export const IDEAS = (() => {
  const next = {};
  return ORDER.map((kind, i) => {
    next[kind] = (next[kind] ?? -1) + 1;
    const [question, hint] = PLANS[kind][next[kind]] ?? PLANS.razon[PLANS.razon.length - 1];
    return { id: `p${String(i + 1).padStart(2, '0')}`, kind, question, hint };
  });
})();
export const ideaOf = (id) => IDEAS.find((idea) => idea.id === id);

export const idsIn = ({ isAuthor, notes }) => (isAuthor ? IDEAS : notes.filter(({ text }) => text)).map(({ id }) => id);

export function monthOf(id, start) {
  const day = readDay(start);
  const own = Number(id.slice(1)) - 1;
  if (!day || !(own >= 0)) return '';
  return `por ${new Date(day.getFullYear(), day.getMonth() + own, 1, 12).toLocaleDateString('es', { month: 'long', year: 'numeric' })}`;
}

const readJson = (name, blank) => {
  try {
    return { ...blank, ...JSON.parse(localStorage.getItem(name) ?? '{}') };
  } catch {
    return blank;
  }
};
const fromShelf = ({ notes }) => ({
  isAuthor: true, notes: Object.entries(notes).map(([id, note]) => ({ id, ...note })), read: {}, used: {},
});
function writeShelf({ note, drop }) {
  const whole = readJson(SHELF, { notes: {} });
  if (note) {
    const { id, ...rest } = note;
    whole.notes[id] = rest;
  }
  delete whole.notes[drop];
  localStorage.setItem(SHELF, JSON.stringify(whole));
  return fromShelf(whole);
}

const change = async (what) => ((await session()).hasServer ? ask('frasco', what) : writeShelf(what));
export const keepNote = (note) => change({ note });
export const dropNote = (id) => change({ drop: id });

let sending = Promise.resolve();
const readLate = () => readJson(LATE, { open: [], use: [] });
function putLate(late) {
  try {
    if (late.open.length || late.use.length) localStorage.setItem(LATE, JSON.stringify(late));
    else localStorage.removeItem(LATE);
  } catch (problem) {
    console.warn(problem);
  }
}
function sendLate() {
  sending = sending.catch(() => {}).then(async () => {
    const late = readLate();
    if (!late.open.length && !late.use.length) return undefined;
    const story = await ask('frasco', late, true);
    const now = readLate();
    putLate({ open: now.open.filter((id) => !late.open.includes(id)), use: now.use.filter((id) => !late.use.includes(id)) });
    return story;
  });
  return sending;
}
export function mark(way, id) {
  const late = readLate();
  if (!late[way].includes(id)) late[way].push(id);
  putLate(late);
  return sendLate();
}

export async function readStory() {
  if (!(await session()).hasServer) return fromShelf(readJson(SHELF, { notes: {} }));
  const story = await ask('frasco');
  if (story.isAuthor) return story;
  const late = readLate();
  const now = Date.now();
  late.open.forEach((id) => { story.read[id] ??= now; });
  late.use.forEach((id) => { story.used[id] ??= now; });
  sendLate().catch(() => {});
  return story;
}

export const sayDay = (time) => new Date(time).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' });
