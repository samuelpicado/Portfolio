import { SIZE, WAYS } from './rules-room.js';
import { ITEMS } from './room-items.js';
import { GLYPH_NAMES } from './room-locks.js';
import { hueName } from './room-parts.js';
import { THEMES } from './room-themes.js';

export const LOCK_NAMES = {
  chest: 'el cofre', safe: 'la caja fuerte', chimes: 'el xilófono', maze: 'la mesa del laberinto', drums: 'los tambores', books: 'el librero', keys: 'el tablero de llaves', levers: 'las palancas',
};
export const CLUE_NAMES = {
  vases: 'las macetas', clock: 'el reloj', board: 'la pizarra', dance: 'el cartel de baile', musicbox: 'la caja de música', plan: 'el plano', lantern: 'la linterna mágica', stars: 'la mesa de estrellas', pennants: 'los banderines', sketch: 'el dibujo', painting: 'el cuadro', dollhouse: 'la casita',
};
const EMBLEM_NAMES = {
  octopus: 'del pulpo', cat: 'del gato', moon: 'de la luna', anchor: 'del ancla', mushroom: 'del hongo', snail: 'del caracol', fish: 'del pez', butterfly: 'de la mariposa', owl: 'del búho', cactus: 'del cactus',
};
const BOW_NAMES = { heart: 'de corazón', clover: 'de trébol', ring: 'redondo', diamond: 'de rombo' };
const HOW = {
  vases: 'Al regar las macetas salen flores. Cuántas flores tiene cada color es el número de la rueda de ese mismo color.',
  clock: 'Las cuatro ruedas son la hora que quedó marcada: dos para la hora y dos para los minutos.',
  board: 'Con la linterna aparecen números de colores. Cada número va en la rueda de su color.',
  dance: 'Cada renglón del cartel es una vuelta de la perilla: cuántos pasos y hacia qué lado, en orden.',
  musicbox: 'Cada pájaro tiene el color de una lámina. Se tocan en el mismo orden en que ellos se asoman.',
  plan: 'La mesa tiene paredes que no se ven, y el plano las dibuja. La canica sale del aro blanco y llega al corazón. Los tres botones de colores sirven para ubicarse.',
  lantern: 'Las cuatro láminas, en orden, son los cuatro dibujos de los tambores.',
  stars: 'Cada dibujo escondido tiene al lado uno, dos, tres o cuatro puntos: es el número de su tambor.',
  pennants: 'Los banderines, de izquierda a derecha, dicen en qué orden se sacan los libros.',
  sketch: 'Al limpiar el polvo aparece una llave. En el tablero hay varias parecidas: cambian el ojo, los dientes o los anillos. El color del metal da igual.',
  painting: 'Con la lámpara encendida, cada ventana con luz es una palanca hacia arriba.',
  dollhouse: 'Cada ventana encendida de la casita es una palanca hacia arriba.',
};

export const capital = (text) => text[0].toUpperCase() + text.slice(1);
export const listed = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} y ${names.at(-1)}` : names[0]);
export const counted = (value, one, more) => `${value} ${value === 1 ? one : more}`;
export const placeOf = (file, room) => THEMES[file.places[room]].name;
export const emblemOf = (lock) => EMBLEM_NAMES[lock.emblem];
export const itemOf = (item) => ITEMS[item].name;
export const lockOf = (lock) => LOCK_NAMES[lock.kind];
export const clueOf = (lock) => CLUE_NAMES[lock.clue];
const isMany = (name) => /^l[oa]s /.test(name);
const isShe = (name) => /^las? /.test(name);

function steps({ route }) {
  const names = ['arriba', 'a la derecha', 'abajo', 'a la izquierda'];
  const runs = [];
  route.slice(1).forEach((at, i) => {
    const by = at - route[i];
    const way = WAYS.findIndex(([x, y]) => x + y * SIZE === by);
    if (runs.at(-1)?.way === way) runs.at(-1).many += 1;
    else runs.push({ way, many: 1 });
  });
  return runs.map(({ way, many }) => `${many} ${names[way]}`);
}
const ANSWERS = {
  chest: ({ digits, colors }) => `Los números son ${digits.join(' ')}, de izquierda a derecha.${colors ? ` Es decir: ${listed(digits.map((digit, i) => `${hueName[colors[i]]} ${digit}`))}.` : ''}`,
  safe: ({ turns }) => `La perilla se gira así: ${listed(turns.map(({ way, steps: many }) => `${many} a la ${way > 0 ? 'derecha' : 'izquierda'}`))}.`,
  chimes: ({ notes, colors }) => `Las láminas van así: ${listed(notes.map((note) => hueName[colors[note]]))}.`,
  maze: (answer) => `Desde donde sale la canica: ${listed(steps(answer))}.`,
  drums: ({ set, symbols }) => `Los tambores van así: ${listed(symbols.map((symbol) => GLYPH_NAMES[set[symbol]]))}.`,
  books: ({ order }) => `Los libros se sacan así: ${listed(order.map((color) => hueName[color]))}.`,
  keys: ({ keys, right }) => {
    const { bow, teeth, rings } = keys[right];
    return `Es la llave con ojo ${BOW_NAMES[bow]}, ${counted(teeth, 'diente', 'dientes')} y ${counted(rings, 'anillo', 'anillos')}. Está en la fila de ${right < 6 ? 'arriba' : 'abajo'}, ${(right % 6) + 1}.ª desde la izquierda.`;
  },
  levers: ({ on }) => {
    const row = (first) => on.slice(first, first + 4).flatMap((isOn, i) => (isOn ? [String(i + 1)] : []));
    const [top, low] = [row(0), row(4)];
    return `Van hacia arriba, contando desde la izquierda: ${[top.length && `en la fila de arriba, ${listed(top)}`, low.length && `en la de abajo, ${listed(low)}`].filter(Boolean).join('; ')}. Las demás, hacia abajo.`;
  },
};
export const answerOf = (lock) => ANSWERS[lock.kind](lock.answer);

export function hintFor(file, { sort, lock, item, giver, holder, room }, level) {
  if (sort === 'door') return { title: 'La puerta', text: 'Ya están las dos medias llaves. Hay que girarlas al mismo tiempo, una de cada lado.', isLast: true };
  if (sort === 'half') return { title: 'Falta media llave', text: holder === room ? `La de ${placeOf(file, room)} ya está aquí: va en el corazón de la puerta.` : `La de ${placeOf(file, room)} está del otro lado: se pasa por la ventanilla.`, isLast: true };
  const [name, clue] = [lockOf(lock), clueOf(lock)];
  const title = capital(name);
  if (sort === 'search') return { title: `Falta ${itemOf(item)}`, text: `Sin ${itemOf(item).replace(/^el |^la /, '')} no se puede con ${lock.need.isClue ? clue : name}. Está guardad${isShe(itemOf(item)) ? 'a' : 'o'} donde el candado ${emblemOf(giver)}: ${lockOf(giver)}, en ${placeOf(file, giver.room)}.`, isLast: true };
  if (sort === 'hand') return { title: capital(itemOf(item)), text: `Hace falta en ${placeOf(file, lock.need.room)} y está en ${placeOf(file, holder)}. Se pasa por la ventanilla que hay junto a la puerta.`, isLast: true };
  if (sort === 'fit') return { title: capital(itemOf(item)), text: `Va en ${lock.need.isClue ? clue : name}, en ${placeOf(file, lock.need.room)}.`, isLast: true };
  if (!level) return { title, text: `El candado ${emblemOf(lock)} está en ${placeOf(file, lock.room)}: ${isMany(name) ? 'son' : 'es'} ${name}. Su pista ${isMany(clue) ? 'son' : 'es'} ${clue}, en ${placeOf(file, 1 - lock.room)}.` };
  if (level === 1) return { title, text: HOW[lock.clue] };
  return { title, text: answerOf(lock), isLast: true };
}

const LOCK_TIPS = {
  chest: 'Desliza cada rueda hacia arriba o hacia abajo.',
  safe: 'Gira la perilla: al cambiar de lado empieza otro número. La palanca los borra.',
  drums: 'Desliza cada tambor hasta su dibujo.',
  books: 'Toca los libros en el orden correcto.',
  keys: 'Toca una llave para probarla.',
  levers: 'Toca una palanca para subirla o bajarla.',
  chimes: 'Toca las láminas en el orden correcto.',
  maze: 'Arrastra la canica casilla por casilla. Si choca, vuelve a empezar.',
};
const CLUE_TIPS = {
  vases: 'Toca una maceta para regarla.',
  board: 'Mueve la linterna por la pizarra.',
  musicbox: 'Dale vueltas a la manivela, o tócala para oírla entera.',
  lantern: 'Toca la linterna para cambiar la lámina.',
  stars: 'Gira la lupa por el mapa.',
  sketch: 'Pasa el plumero por el dibujo.',
  painting: 'Tira del cordón de la lámpara.',
  dollhouse: 'Toca la llave para darle cuerda.',
};
export function tipOf({ sort, lock }, { isBoth, canCross }) {
  if (sort === 'lock') return LOCK_TIPS[lock.kind];
  if (sort === 'clue') return CLUE_TIPS[lock.clue];
  if (sort !== 'door' || !isBoth) return undefined;
  return canCross ? 'Mantén el dedo en el corazón hasta que gire, y luego corre al otro lado.' : 'Mantengan el dedo en el corazón los dos a la vez.';
}
