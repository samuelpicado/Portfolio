import { createHeartSound } from '../corazon/heart-sound.js';
import { paintLid } from './game-boxes.js';
import { choosePairs, createCards, hasMoment } from './game-cards.js';
import { createCheer } from './game-cheer.js';
import { createFour } from './game-four.js';
import { createPuzzle, readKept } from './game-puzzle.js';
import { createScore } from './game-score.js';
import { createTilt } from './heart-tilt.js';
import { createMoving } from './moving.js';
import { createPhotoView } from './photo-view.js';
import { EDGE, inCompany, loadPicture, movesOf, printRatio, readData, readDay, readPhotos, spread } from './photos.js';
import { requireInside } from './server.js';
import { createTable } from './table-play.js';

const FEW = 23;
const OPENING = 620;
const REHEARSING = 750;
const HEART = '<svg viewBox="-46 -44 92 84" aria-hidden="true"><path d="M0 34C-28 13-40-1-40-16C-40-29-31-37-20-37C-11-37-4-32 0-24C4-32 11-37 20-37C31-37 40-29 40-16C40-1 28 13 0 34Z"/></svg>';

const WHO = (versus, team, solo = 'Tú contra la web.') => ({
  name: 'mode', says: 'Quién juega', options: [['versus', 'Uno contra uno', versus], ...(team ? [['team', 'En equipo', team]] : []), ['solo', 'Solo yo', solo]],
});
const LEVEL = {
  name: 'level', says: 'Cómo juega la web', isFor: ({ mode }) => mode !== 'versus', options: [['easy', 'Distraída'], ['normal', 'Atenta'], ['hard', 'Sin piedad']],
};
const TOGETHER = 'Los dos contra la web: se turnan para mover las mismas piezas.';

const GAMES = {
  puzzle: {
    name: 'Rompecabezas',
    pictures: [0],
    lines: ['Rompe', 'cabezas'],
    note: '12, 24 o 48 piezas',
    start: 'Abrir la caja',
    fields: [
      { name: 'mode', says: 'Cómo', options: [
        ['calm', 'Con calma', 'Solo o entre los dos, sin reloj.'],
        ['race', 'Carrera', 'Cada quien arma una foto sorpresa y gana el menor tiempo.'],
      ] },
      { name: 'count', says: 'Piezas', options: [['12', '12'], ['24', '24'], ['48', '48']] },
      { name: 'photo', says: 'La foto', isPhotos: true, isFor: ({ mode }) => mode === 'calm' },
    ],
    defaults: { mode: 'calm', count: '24', photo: 'surprise' },
  },
  cards: {
    name: 'Memorama',
    pictures: [1],
    lines: ['Memo', 'rama'],
    note: '6, 8 o 10 parejas',
    start: 'Repartir',
    fields: [
      { name: 'mode', says: 'Quién juega', options: [
        ['versus', 'Uno contra uno', 'Quien encuentra una pareja repite turno.'],
        ['team', 'En equipo', 'Uno destapa la primera y el otro busca la pareja.'],
        ['solo', 'Solo yo', 'Encuéntralas todas en los menos intentos posibles.'],
      ] },
      { name: 'kind', says: 'Qué se empareja', options: [
        ['same', 'Fotos iguales', 'Las dos cartas llevan la misma foto.'],
        ['moment', 'Foto y momento', 'Una carta lleva la foto y la otra, qué día fue.'],
      ] },
      { name: 'count', says: 'Parejas', options: [['6', '6'], ['8', '8'], ['10', '10']] },
    ],
    defaults: { mode: 'versus', kind: 'same', count: '8' },
  },
  four: {
    name: 'Cuatro en línea',
    pictures: [2],
    lines: ['Cuatro', 'en línea'],
    note: '42 fichas y una foto escondida',
    start: 'Poner el tablero',
    fields: [WHO('Gana quien junta cuatro fichas seguidas.', 'Los dos contra la web: se turnan y sus fichas suman.'), LEVEL],
    defaults: { mode: 'versus', level: 'normal' },
  },
  chess: {
    name: 'Ajedrez',
    lines: ['Ajedrez'],
    note: 'Jaque al rey de corazones',
    start: 'Poner las piezas',
    is3D: true,
    fields: [WHO('Empieza uno distinto en cada partida.', TOGETHER), LEVEL],
    defaults: { mode: 'versus', level: 'easy' },
    help: ['Toca una pieza para ver adónde puede ir, o arrástrala.', 'Gana quien da jaque mate: el rey está amenazado y no tiene escape.', 'Se puede enrocar, capturar al paso y elegir en qué se convierte un peón.', 'Quedan en tablas si quien mueve no tiene jugadas y no está en jaque, si la misma posición sale tres veces o tras cincuenta jugadas de cada quien sin capturas ni peones.'],
  },
  draughts: {
    name: 'Damas',
    lines: ['Damas'],
    note: 'Comer es obligatorio',
    start: 'Poner las fichas',
    is3D: true,
    fields: [WHO('Gana quien deja al otro sin fichas o sin jugadas.', TOGETHER), LEVEL],
    defaults: { mode: 'versus', level: 'normal' },
    help: ['Las fichas avanzan en diagonal y comen saltando hacia adelante.', 'Si puedes comer, tienes que hacerlo, y siempre por donde comas más.', 'Al llegar al fondo, la ficha se corona: la dama recorre toda la diagonal.', 'Quedan en tablas si la misma posición sale tres veces, tras cuarenta jugadas de damas sin comer, o si tres damas no ganan a una en trece jugadas.'],
  },
  reversi: {
    name: 'Reversi',
    lines: ['Reversi'],
    note: '64 fichas de dos caras',
    start: 'Poner el tablero',
    is3D: true,
    fields: [WHO('Gana quien termina con más fichas de su color.', TOGETHER), LEVEL],
    defaults: { mode: 'versus', level: 'normal' },
    help: ['Pon una ficha de modo que encierre fichas del otro entre dos tuyas: todas esas se voltean.', 'Si no puedes encerrar ninguna, pasas.', 'Las esquinas no se pueden voltear: valen oro.'],
  },
  mancala: {
    name: 'Mancala',
    lines: ['Mancala'],
    note: '48 piedras y mucha maña',
    start: 'Repartir las piedras',
    is3D: true,
    fields: [WHO('Gana quien guarda más piedras en su casa.', TOGETHER), LEVEL],
    defaults: { mode: 'versus', level: 'normal' },
    help: ['Toma las piedras de uno de tus hoyos y siémbralas de una en una hacia tu casa.', 'Si la última cae en tu casa, repites turno.', 'Si cae en un hoyo tuyo vacío y enfrente hay piedras, te llevas esa y las de enfrente.', 'Cuando un lado se queda vacío se acaba: cada quien guarda las piedras que le quedaban en el suyo.'],
  },
  path: {
    name: 'Nuestro camino',
    lines: ['Nuestro', 'camino'],
    note: '63 casillas con sus fotos',
    start: 'Empezar el camino',
    is3D: true,
    fields: [WHO('Con retos, fotos y dos besos para librarse de los castigos.', '', 'Tú contra la web, sin retos.')],
    defaults: { mode: 'versus' },
    help: ['Gana quien llega primero al corazón, con el número exacto. Si te pasas, rebotas.', 'En un corazón, un puente o los dados saltas al siguiente y tiras otra vez.', 'En las casillas con foto se recuerda ese día. En las de reto, si lo cumples avanzas dos.', 'El hotel, el pozo, la cárcel, el laberinto y el corazón roto te atrasan, menos si das un beso.'],
  },
  parchis: {
    name: 'Parchís',
    lines: ['Parchís'],
    note: 'Con un cinco se sale de casa',
    start: 'Poner las fichas',
    is3D: true,
    fields: [
      WHO('Cada quien lleva un color.', 'Rosa y plata contra dos colores de la web. Ganan cuando los dos terminan, y quien acaba primero ayuda al otro.'),
      { name: 'each', says: 'Fichas', options: [['2', '2, rápido'], ['4', '4, completo']] },
      LEVEL,
    ],
    defaults: { mode: 'versus', each: '4', level: 'normal' },
    help: ['Con un 5 sacas una ficha de casa. Con un 6 repites, y si ya sacaste todas vale 7.', 'Si caes donde hay una ficha del otro te la comes y cuentas 20. En las casillas con corazón nadie come, salvo quien sale de casa si ya había dos fichas.', 'Dos fichas iguales juntas son una barrera: nadie pasa.', 'Al meter una ficha en la meta cuentas 10. Con tres seises seguidos, la última que moviste vuelve a casa, si no estaba ya en el pasillo.'],
  },
  domino: {
    name: 'Dominó',
    lines: ['Dominó'],
    note: '28 fichas y un pozo',
    start: 'Revolver las fichas',
    is3D: true,
    fields: [
      WHO('Cada quien ve solo sus fichas: se pasan el turno.', 'Los dos contra la web: juegan la misma mano, una ficha cada uno.'),
      { name: 'goal', says: 'Hasta', options: [['0', 'Una mano'], ['50', '50 puntos'], ['100', '100 puntos']] },
      LEVEL,
    ],
    defaults: { mode: 'versus', goal: '0', level: 'normal' },
    help: ['Pon una ficha que tenga el mismo número que una de las dos puntas.', 'Si ninguna va, robas del pozo hasta que salga una. Sin pozo, pasas.', 'Gana la mano quien se queda sin fichas y suma los puntos que le quedaron al otro.', 'Si nadie puede seguir, el juego se cierra y gana quien tenga menos puntos en la mano.'],
  },
  fleet: {
    name: 'Batalla naval',
    lines: ['Batalla', 'naval'],
    note: 'Cinco barcos escondidos',
    start: 'Esconder los barcos',
    is3D: true,
    fields: [
      WHO('Cada quien esconde su flota mientras el otro mira para otro lado.', 'Los dos contra la web: comparten la flota y disparan por turnos.'),
      { name: 'again', says: 'Al acertar', options: [['yes', 'Otro tiro'], ['no', 'Cambia el turno']] },
      LEVEL,
    ],
    defaults: { mode: 'versus', again: 'yes', level: 'normal' },
    help: ['Arrastra tus barcos para esconderlos y tócalos para girarlos.', 'Para disparar, toca una casilla del mar del otro. Si mantienes el dedo puedes afinar la puntería.', 'Un aro blanco es agua y un corazón es un barco tocado. El barco se ve cuando se hunde.', 'Gana quien hunde los cinco barcos.'],
  },
  tower: {
    name: 'Jenga',
    lines: ['Jenga'],
    note: '54 bloques y buen pulso',
    start: 'Levantar la torre',
    is3D: true,
    fields: [
      WHO('Se turnan. Pierde quien tumbe la torre.', 'Los dos con la misma torre: a ver cuántos bloques aguanta.', 'Tú contra la web. Pierde quien tumbe la torre.'),
      { name: 'kind', says: 'Bloques', isFor: ({ mode }) => mode !== 'solo', options: [['plain', 'Clásicos'], ['dares', 'Con retos']] },
      { ...LEVEL, isFor: ({ mode }) => mode === 'solo' },
    ],
    defaults: { mode: 'versus', kind: 'plain', level: 'normal' },
    help: ['Arrastra un bloque para sacarlo y ponlo arriba de la torre.', 'Tócalo primero: si está flojo, se mueve un poco.', 'Arrastra el fondo para girar la torre. Con dos dedos o con la rueda del ratón te acercas.', 'No se saca del último piso completo ni de lo que haya encima.', 'Pierde quien la tumbe, aunque se caiga un solo bloque además del suyo.', 'Con retos, algunos bloques esconden uno: si no lo cumples, sacas otro bloque.'],
  },
  twentyone: {
    name: '21',
    lines: ['21'],
    note: 'Cuatro barajas y 100 fichas',
    start: 'Sentarse a la mesa',
    is3D: true,
    fields: [
      WHO('Los dos juegan contra la banca. Gana quien termine con más fichas.', 'Apuestan de las mismas fichas: a ver cuántas le quitan a la web.', 'Tú contra la banca, que es la web.'),
      { name: 'rounds', says: 'Rondas', options: [['5', '5'], ['10', '10'], ['15', '15']] },
      { name: 'tips', says: 'Consejos', options: [['off', 'Sin consejos'], ['on', 'Con consejos', 'En cada turno, la mesa dice qué jugada conviene más.']] },
    ],
    defaults: { mode: 'versus', rounds: '10', tips: 'off' },
    help: ['Le ganas a la web si te acercas más que ella a 21 sin pasarte.', 'Las figuras valen 10 y el as vale 1 u 11, lo que más convenga.', 'Toca tus fichas para apostar. Luego pides cartas hasta que decidas quedarte.', 'Doblar duplica la apuesta y te da una sola carta más.', 'Con dos cartas del mismo valor puedes separarlas y jugar dos manos, una vez por ronda.', 'Un as y una carta de 10 son blackjack: paga 3 a 2 y le gana a cualquier otro 21.', 'Si la web muestra un as, el seguro cuesta media apuesta y paga 2 a 1 si tiene blackjack.', 'La web pide hasta llegar a 17 y ahí se queda. Si empatan, recuperas tu apuesta.'],
  },
};
const KEPT = 'aniversario-partidas';

const games = document.querySelector('.games');
const find = (query, from = games) => from.querySelector(query);
const [padCanvas, shelf, boxesPlace, setup, seat, fields, relay, ending, duel, count, says, sign] = [
  '.games-pad', '.shelf', '.shelf-boxes', '.setup', '.setup-seat', '.setup-fields', '.relay', '.ending', '.duel', '.games-count', '.games-says', '.turn-sign',
].map((query) => find(query));
const tables = { puzzle: find('.table-puzzle'), cards: find('.table-cards'), four: find('.table-four'), board: find('.table-board') };
const startButton = find('[type="submit"]', setup);
const resumeButton = find('[data-act="resume"]');
const [againButton, lookButton] = ['again', 'look'].map((name) => find(`[data-act="${name}"]`));
const prints = find('.ending-prints');
const dialog = document.querySelector('.tally');
const back = document.querySelector('.back-link');
const holder = window.frameElement?.matches('.room-frame') ? window.frameElement : null;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const sound = createHeartSound();
const tilt = createTilt();
const moving = createMoving();
const cheer = createCheer(find('.games-cheer'), reducedMotion);

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (part) => part * part * (3 - 2 * part);
const wait = (time) => new Promise((resolve) => { setTimeout(resolve, time); });
const clock = (time) => `${Math.floor(time / 60000)}:${String(Math.floor(time / 1000) % 60).padStart(2, '0')}`;
const many = (value, one, more) => `${value} ${value === 1 ? one : more}`;
const center = () => ({ x: games.clientWidth / 2, y: games.clientHeight / 2 });
const pickOne = (list) => list[Math.floor(Math.random() * list.length)];

let photos = [];
let data = {};
let score;
let four;
let table;
let has3D = true;
let stage = '';
let chosen;
let offered = [];
let running = 0;
let again = () => {};
let ticking = 0;
let pad;
let frame = 0;
let last = 0;
let starter = 0;
const boxes = {};
const look = { x: 0, y: 0, toX: 0, toY: 0 };
const pose = { rest: 0, toRest: 0, away: 0, toAway: 0, level: 0 };

const puzzle = createPuzzle(tables.puzzle, { sound, reducedMotion, say: tellPuzzle });
const cards = createCards(tables.cards, {
  sound, reducedMotion, cheer, showTurn, say: (text) => { if (text) says.textContent = text; }, openPhoto: (card) => view.open(card.isWords ? cards.cards.find(({ photo }) => photo === card.photo) : card),
});
const view = createPhotoView(document.body, {
  reducedMotion,
  sound,
  tilt: createTilt(),
  beside(print, way) {
    const all = chosen === 'cards' ? cards.cards : [...prints.querySelectorAll('.memory')];
    return all.length > 1 ? all[(all.indexOf(print) + way + all.length) % all.length] : null;
  },
  onClose() {},
});

const isTable = () => Boolean(GAMES[chosen]?.is3D);
let keptGames = {};
try { keptGames = JSON.parse(localStorage.getItem(KEPT)) ?? {}; } catch {}
function keepGame(game, state) {
  if (state) keptGames[game] = { ...state, settings: playedWith };
  else delete keptGames[game];
  try { localStorage.setItem(KEPT, JSON.stringify(keptGames)); } catch {}
}
let playedWith;

const belowShelf = () => (stage === 'shelf' ? shelf.scrollHeight - shelf.clientHeight - shelf.scrollTop : 0);
let sunk = 0;
let wasSunk = false;
function draw(time) {
  if (!pad) return;
  const { height, unit } = pad.view;
  const isUpright = pad.view.width < height * 0.85;
  const fit = isUpright ? 0.92 : 0.62;
  const home = height / 2 - unit * fit * (isUpright ? 0.36 : 0.27);
  const most = unit * fit * 1.15;
  if (stage === 'shelf') sunk = Math.min(most, belowShelf());
  if (stage === 'shelf' && pose.rest === 1 && sunk === most && wasSunk) return;
  wasSunk = sunk === most && pose.rest === 1;
  pad.pose({
    time, lookX: look.x, lookY: look.y, rest: smooth(pose.rest), lift: -(home + Math.max(sunk, smooth(pose.away) * unit * fit * 1.1)), fit, level: pose.level, still: reducedMotion.matches,
  });
  pad.render();
}

const isLively = () => ['', 'shelf', 'setup', 'leaving'].includes(stage) || pose.away < 1;
function tick(time) {
  frame = 0;
  if (document.hidden || !isLively()) return;
  const passed = last ? Math.min(0.05, (time - last) / 1000) : 1 / 60;
  last = time;
  const held = tilt.read(passed);
  if (held) [look.toX, look.toY] = held;
  const wasSeen = pose.away < 1;
  const follow = reducedMotion.matches ? 1 : 1 - Math.exp(-passed * 6);
  look.x += (look.toX - look.x) * follow;
  look.y += (look.toY - look.y) * follow;
  [['rest', 'toRest', 0.62], ['away', 'toAway', 0.42]].forEach(([own, goal, lasts]) => {
    const way = Math.sign(pose[goal] - pose[own]);
    pose[own] = reducedMotion.matches ? pose[goal] : way > 0 ? Math.min(pose[goal], pose[own] + passed / lasts) : Math.max(pose[goal], pose[own] - passed / lasts);
  });
  pose.level = Math.max(0, pose.level - passed * 0.5);
  games.style.setProperty('--look-x', look.x.toFixed(4));
  games.style.setProperty('--look-y', look.y.toFixed(4));
  if (wasSeen || pose.away < 1) draw(time);
  if (reducedMotion.matches && !pose.level) return;
  frame = requestAnimationFrame(tick);
}
function stir() {
  if (frame || document.hidden || !isLively()) return;
  last = 0;
  if (!reducedMotion.matches) tilt.start();
  frame = requestAnimationFrame(tick);
}

const spot = (element) => {
  let [x, y] = [0, 0];
  for (let some = element; some && some !== games; some = some.offsetParent) {
    x += some.offsetLeft - (some === element ? 0 : some.scrollLeft);
    y += some.offsetTop - (some === element ? 0 : some.scrollTop);
  }
  return { x: x + element.offsetWidth / 2, y: y + element.offsetHeight / 2, width: element.offsetWidth };
};

function moveBox(box, goal) {
  if (!goal) {
    box.style.translate = '';
    box.style.scale = '';
    return;
  }
  const from = spot(box);
  box.style.translate = `${(goal.x - from.x).toFixed(1)}px ${(goal.y - from.y).toFixed(1)}px`;
  box.style.scale = (goal.width / from.width).toFixed(4);
}

let seatWidth = 0;
function placeBoxes() {
  if (stage === 'setup') seatWidth = seat.offsetWidth;
  Object.entries(boxes).forEach(([name, box]) => {
    const isChosen = name === chosen;
    box.toggleAttribute('data-chosen', isChosen);
    if (isChosen && stage === 'setup') moveBox(box, spot(seat));
    else if (isChosen) moveBox(box, { ...center(), width: seatWidth });
    else moveBox(box);
  });
}

function go(name) {
  stage = name;
  games.dataset.stage = name;
  games.dataset.game = chosen ?? '';
  sign.hidden = true;
  shelf.inert = name !== 'shelf';
  setup.hidden = name !== 'setup';
  relay.hidden = name !== 'relay';
  ending.hidden = name !== 'ending';
  Object.entries(tables).forEach(([game, place]) => { place.hidden = game !== (isTable() ? 'board' : chosen) || !['playing', 'ending'].includes(name); });
  const isGrown = name === '' || name === 'leaving';
  pose.toRest = isGrown ? 0 : 1;
  pose.toAway = isGrown || name === 'shelf' ? 0 : 1;
  placeBoxes();
  stir();
  if (!isLively()) tilt.stop();
}

function showDuel({ values, active, isButton = false } = {}) {
  duel.hidden = !values && active === undefined;
  if (duel.hidden) return;
  duel.disabled = !isButton;
  if (duel.childElementCount !== 2) {
    duel.innerHTML = [0, 1].map((who) => `<span class="duelist" data-who="${who}"><span class="duel-heart">${HEART}<b></b></span><span class="duel-name"></span></span>`).join('');
  }
  [...duel.children].forEach((duelist, who) => {
    const number = find('b', duelist);
    const text = values ? String(values[who]) : '';
    if (number.textContent && number.textContent !== text && !reducedMotion.matches) {
      number.parentElement.animate({ scale: [1, 1.35, 1] }, { duration: 420, easing: 'cubic-bezier(.3, 0, .2, 1)' });
    }
    number.textContent = text;
    find('.duel-name', duelist).textContent = score.names[who];
    duelist.toggleAttribute('data-active', active === who);
    duelist.toggleAttribute('data-idle', active !== undefined && active !== who);
  });
  const [one, other] = score.names;
  if (isButton) duel.setAttribute('aria-label', `Marcador: ${one} ${values[0]}, ${other} ${values[1]}. Ver cómo van en cada juego`);
  else duel.removeAttribute('aria-label');
}

function showTurn({ mode, player, isSecond, pairs, tries, found, total }) {
  if (mode === 'solo') {
    showDuel();
    count.textContent = `${found} de ${total}, ${many(tries, 'intento', 'intentos')}`;
    return;
  }
  showDuel({ values: mode === 'versus' ? pairs : undefined, active: player });
  count.textContent = mode === 'team' ? `${score.names[player]} ${isSecond ? 'busca la pareja' : 'destapa una'}` : '';
  if (!isSecond) says.textContent = `Le toca a ${score.names[player]}.`;
}

find('.turn-heart', sign).innerHTML = HEART;
function showSign(who, text, note) {
  const isNew = sign.hidden || sign.dataset.who !== String(who);
  const [head, aside] = [find('b', sign), find('p span', sign)];
  sign.hidden = false;
  sign.dataset.who = who;
  head.textContent = text;
  aside.textContent = note;
  if (!isNew) return;
  if (reducedMotion.matches) {
    sign.animate({ opacity: [0, 1] }, { duration: 200, easing: 'ease-out' });
    return;
  }
  sign.animate({ opacity: [0, 1], scale: [0.82, 1], translate: ['0 -10px', '0 0'] }, { duration: 340, easing: 'cubic-bezier(.2, 0, 0, 1)' });
  find('svg', sign).animate({ scale: [1, 1.4, 1, 1.28, 1] }, { duration: 760, delay: 200, easing: 'ease-in-out' });
}

function signEnd() {
  const wasHidden = sign.hidden;
  sign.hidden = false;
  const { bottom } = sign.getBoundingClientRect();
  sign.hidden = wasHidden;
  return bottom;
}

function showSideTurn({
  mode, who, title, note = '', isBig = false,
}) {
  sign.hidden ||= !isBig;
  if (who === undefined) {
    count.textContent = '';
    sign.hidden = true;
    return;
  }
  if (mode === 'solo') showDuel();
  else showDuel({ active: who });
  const isWeb = who === 2;
  if (isBig) {
    count.textContent = '';
    showSign(who, title ?? (isWeb ? 'Le toca a la web' : mode === 'solo' ? 'Te toca' : `Le toca a ${score.names[who]}`), note);
    return;
  }
  count.textContent = note || (isWeb ? 'Le toca a la web' : mode === 'solo' ? 'Te toca' : '');
}

let placedText = '';
let hasClock = false;
function tellPuzzle(text, isNews) {
  if (isNews) says.textContent = text;
  placedText = text;
  showProgress();
}
function showProgress() {
  count.textContent = hasClock ? `${clock(puzzle.spent)}, ${placedText}` : placedText;
}
function runClock(value) {
  hasClock = value;
  clearInterval(ticking);
  if (value) ticking = setInterval(showProgress, 250);
}

function stopAll() {
  puzzle.stop();
  cards.stop();
  four?.stop();
  table?.stop();
  moving.stop();
  runClock(false);
}

function showShelf() {
  running += 1;
  stopAll();
  const from = chosen;
  chosen = undefined;
  count.textContent = '';
  showDuel({ values: score.wins, isButton: true });
  markKept();
  Object.values(boxes).forEach((box) => { delete box.dataset.open; });
  go('shelf');
  if (from) boxes[from].focus({ preventScroll: true });
}

function markKept() {
  const kept = readKept(photos);
  Object.entries(boxes).forEach(([game, box]) => {
    const text = game === 'puzzle' ? kept && `A medias: ${kept.done} de ${kept.count}` : keptGames[game] && 'A medias';
    const badge = find('.box-badge', box);
    badge.hidden = !text;
    badge.textContent = text || '';
    box.setAttribute('aria-label', [GAMES[game].name, text].filter(Boolean).join('. '));
  });
}

function offerPhotos() {
  offered = spread(photos).sort(() => (photos.length > FEW ? Math.random() - 0.5 : 0)).slice(0, FEW);
}

function radio(game, field, [value, text, hint], isOn) {
  const label = document.createElement('label');
  const input = document.createElement('input');
  Object.assign(input, { type: 'radio', name: field, value, checked: isOn });
  input.dataset.hint = hint ?? '';
  label.append(input);
  label.insertAdjacentHTML('beforeend', '<span></span>');
  label.lastElementChild.textContent = text;
  return label;
}

function photoChoices(group, now) {
  const row = document.createElement('div');
  row.className = 'choice-photos';
  const surprise = radio('puzzle', 'photo', ['surprise', 'Sorpresa'], true);
  surprise.className = 'choice-surprise';
  surprise.insertAdjacentHTML('beforeend', HEART);
  row.append(surprise, ...offered.map((photo, i) => {
    const label = radio('puzzle', 'photo', [String(i), photo.title || readDay(photo.date)?.toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }) || `Foto ${i + 1}`], now === String(i));
    const picture = new Image();
    Object.assign(picture, { alt: '', loading: 'lazy', src: photo.small, width: Math.round((photo.width / photo.height) * 76), height: 76 });
    label.append(picture);
    return label;
  }));
  if (photos.length > FEW) {
    const other = document.createElement('button');
    Object.assign(other, { type: 'button', className: 'games-plain', textContent: 'Ver otras' });
    other.addEventListener('click', () => {
      offerPhotos();
      row.replaceWith(photoChoices(group, 'surprise'));
    });
    row.append(other);
  }
  return row;
}

function fillSetup() {
  const game = GAMES[chosen];
  find('.setup-title').textContent = game.name;
  startButton.textContent = game.start;
  fields.replaceChildren(...game.fields.map((field) => {
    const group = document.createElement('fieldset');
    const legend = document.createElement('legend');
    legend.textContent = field.says;
    const now = field.isPhotos ? 'surprise' : score.choice(chosen, field.name) ?? game.defaults[field.name];
    group.dataset.field = field.name;
    group.append(legend);
    if (field.isPhotos) {
      offerPhotos();
      group.append(photoChoices(group, now));
      return group;
    }
    const options = document.createElement('div');
    options.className = 'choice';
    options.append(...field.options.map((option) => radio(chosen, field.name, option, option[0] === now)));
    group.append(options);
    if (field.options.some(([, , hint]) => hint)) group.insertAdjacentHTML('beforeend', '<p class="choice-hint"></p>');
    return group;
  }));
  if (game.help) {
    const help = document.createElement('details');
    help.className = 'setup-help';
    help.innerHTML = '<summary>Cómo se juega</summary><ul></ul>';
    help.lastElementChild.append(...game.help.map((text) => Object.assign(document.createElement('li'), { textContent: text })));
    fields.append(help);
  }
  resumeButton.hidden = !(chosen === 'puzzle' ? readKept(photos) : keptGames[chosen]);
  refreshSetup();
}

const choices = () => Object.fromEntries(new FormData(setup));
function refreshSetup() {
  fields.querySelectorAll('fieldset').forEach((group) => {
    const hint = find('.choice-hint', group);
    if (hint) hint.textContent = find('input:checked', group)?.dataset.hint ?? '';
  });
  const now = choices();
  GAMES[chosen].fields.filter(({ isFor }) => isFor).forEach(({ name, isFor }) => { find(`[data-field="${name}"]`, fields).hidden = !isFor(now); });
  if (stage === 'setup') placeBoxes();
}
fields.addEventListener('change', () => {
  sound.play('pick');
  refreshSetup();
});

function choose(name) {
  if (stage !== 'shelf') return;
  chosen = name;
  sound.wake();
  sound.play('paper', 0.26, 0.5);
  count.textContent = '';
  setup.hidden = false;
  if (isTable()) rehearse(name);
  fillSetup();
  go('setup');
  startButton.focus({ preventScroll: true });
}

async function rehearse(name) {
  await Promise.all([table.preload(name), wait(REHEARSING)]);
  if (stage !== 'setup' || chosen !== name) return;
  const settings = choices();
  await table.rehearse(name, { ...settings, settings, data, photos: spread(inCompany(photos)).filter(({ video }) => !video), pictures: pictures.filter(Boolean) });
}

async function openBox(work) {
  go('opening');
  duel.hidden = true;
  const box = boxes[chosen];
  const own = running;
  await wait(reducedMotion.matches ? 0 : 330);
  if (own !== running) return undefined;
  box.dataset.open = '';
  sound.play('press', 0.24);
  const [result] = await Promise.all([work, wait(reducedMotion.matches ? 120 : OPENING * 0.62)]);
  return result;
}

function memory(photo, picture, words, who) {
  const figure = document.createElement('figure');
  const print = document.createElement('button');
  print.type = 'button';
  print.className = 'memory';
  print.setAttribute('aria-label', `Ver la foto: ${photo.title || 'sin título'}`);
  print.append(picture);
  print.style.setProperty('--ratio', printRatio({ width: picture.naturalWidth, height: picture.naturalHeight }).toFixed(4));
  Object.assign(print, { photo, lean: 0 });
  print.addEventListener('click', () => {
    moving.stop();
    view.open(print);
  });
  figure.append(print);
  if (words) {
    const caption = document.createElement('figcaption');
    caption.innerHTML = who === undefined ? '' : `<span class="coat-heart" data-who="${who}">${HEART}</span>`;
    caption.append(words);
    figure.append(caption);
  }
  return figure;
}

function enliven(print) {
  const film = movesOf(print.photo);
  if (reducedMotion.matches) return;
  if (film) moving.start(print, film, true);
  else find('img', print).animate({ scale: [1, 1.07] }, { duration: 9000, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' });
}

async function land(print, box, isFaded = false) {
  if (reducedMotion.matches || !box) return;
  const now = print.getBoundingClientRect();
  const move = [box.left + box.width / 2 - now.left - now.width / 2, box.top + box.height / 2 - now.top - now.height / 2];
  await print.animate(
    { transform: [`translate(${move[0]}px, ${move[1]}px) scale(${box.width / now.width})`, 'none'], ...(isFaded && { opacity: [0, 1, 1] }) },
    { duration: 720, easing: 'cubic-bezier(.3, 0, .1, 1)', fill: 'backwards' },
  ).finished.catch(() => {});
}

function finish({ title, text, main, look: lookText, onAgain, figures = [] }) {
  find('#ending-title').textContent = title;
  find('.ending-text').textContent = text;
  againButton.textContent = main;
  lookButton.hidden = !lookText;
  lookButton.textContent = lookText ?? '';
  again = onAgain;
  count.textContent = '';
  prints.replaceChildren(...figures);
  ending.dataset.game = chosen;
  ending.dataset.prints = figures.length;
  ending.toggleAttribute('data-panel', chosen === 'cards' || isTable());
  delete ending.dataset.folded;
  go('ending');
  againButton.focus({ preventScroll: true });
}

async function playPuzzle(settings, kept) {
  running += 1;
  const own = running;
  const total = Number(settings.count);
  if (settings.mode === 'race' && !kept) {
    race(total);
    return;
  }
  const photo = kept?.photo ?? (settings.photo === 'surprise' ? surprise(1)[0] : offered[Number(settings.photo)]);
  const picture = await openBox(loadPicture(photo.source));
  if (own !== running || !picture) return;
  go('playing');
  showDuel();
  const playing = puzzle.play({ photo, picture, count: kept?.count ?? total, from: center(), kept, isKept: true });
  tables.puzzle.querySelector('canvas').focus({ preventScroll: true });
  const result = await playing;
  if (own !== running || !result) return;
  const { isNew, before } = score.isBest(`puzzle-${result.count}`, Math.round(result.time));
  const day = readDay(photo.date)?.toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' });
  const told = isNew ? 'Es su mejor tiempo.' : before ? `Su mejor tiempo es ${clock(before)}.` : '';
  const figure = memory(photo, picture);
  finish({
    title: photo.title || day || 'Completo',
    text: [photo.title && day && `${day}.`, `${result.count} piezas en ${clock(result.time)}.`, told].filter(Boolean).join(' '),
    main: 'Otra foto',
    look: photo.text && !photo.isSample ? 'Leer la historia' : 'Ver la foto',
    onAgain: () => playPuzzle({ ...settings, photo: 'surprise', count: String(result.count) }),
    figures: [figure],
  });
  await cheerFor(figure.firstElementChild, result.box);
}

async function cheerFor(print, box) {
  const own = running;
  const { left, top, width, height } = box ?? print.getBoundingClientRect();
  cheer({ x: left + width / 2, y: top + height / 2, wide: width, count: 34, force: 1.25 });
  await land(print, box);
  if (own === running && stage === 'ending' && !view.isOpen) enliven(print);
}

let shown = [];
function surprise(number) {
  const list = photos.filter((photo) => !shown.includes(photo));
  const pool = list.length >= number ? list : photos;
  const found = [];
  while (found.length < number) {
    const photo = pickOne(pool.filter((some) => !found.includes(some)));
    if (!photo) break;
    found.push(photo);
  }
  shown = [...shown, ...found].slice(-Math.floor(photos.length / 2));
  return found;
}

function handOver(who, text) {
  relay.dataset.who = who;
  find('.relay-heart').innerHTML = HEART;
  find('#relay-title').textContent = `Le toca a ${score.names[who]}`;
  find('p', relay).textContent = text;
  go('relay');
  const button = find('button', relay);
  button.focus({ preventScroll: true });
  return new Promise((resolve) => { button.addEventListener('click', resolve, { once: true }); });
}

async function race(total) {
  running += 1;
  const own = running;
  const two = surprise(2);
  const pictures = two.map((photo) => loadPicture(photo.source));
  const order = [starter, 1 - starter];
  starter = 1 - starter;
  const results = [];
  showDuel();
  count.textContent = '';
  for (const [i, who] of order.entries()) {
    await handOver(who, i ? `${score.names[order[0]]} tardó ${clock(results[order[0]].time)}. A ver si lo mejoras con otra foto.` : `${total} piezas y una foto sorpresa. El reloj empieza al tocar el botón.`);
    if (own !== running) return;
    sound.wake();
    const picture = await pictures[i];
    if (own !== running) return;
    go('playing');
    runClock(true);
    const result = await puzzle.play({ photo: two[i], picture, count: total, from: center() });
    if (own !== running || !result) return;
    runClock(false);
    results[who] = { ...result, picture };
    if (i === 0) await wait(reducedMotion.matches ? 300 : 700);
    if (own !== running) return;
  }
  puzzle.stop();
  const apart = Math.abs(Math.floor(results[0].time / 1000) - Math.floor(results[1].time / 1000));
  const winner = results[0].time <= results[1].time ? 0 : 1;
  score.win('puzzle', winner);
  finish({
    title: `Gana ${score.names[winner]}`,
    text: `Por ${apart ? many(apart, 'segundo', 'segundos') : 'menos de un segundo'}.`,
    main: 'Revancha',
    onAgain: () => race(total),
    figures: results.map((result, who) => memory(result.photo, result.picture, clock(result.time), who)),
  });
  showDuel({ values: score.wins });
  const print = prints.children[winner].firstElementChild;
  const { left, top, width, height } = print.getBoundingClientRect();
  cheer({ x: left + width / 2, y: top + height / 2, wide: width, count: 34, coat: winner ? 'chrome' : 'pink' });
  sound.play('arrive');
  if (!reducedMotion.matches) {
    [...prints.children].forEach((figure, i) => figure.animate({ opacity: [0, 1], translate: ['0 14px', '0 0'] }, { duration: 420, delay: i * 90, easing: 'ease-out', fill: 'backwards' }));
  }
  enliven(print);
}

async function playCards(settings) {
  running += 1;
  const own = running;
  const { mode, kind } = settings;
  const all = inCompany(photos);
  const pairs = choosePairs(all, Number(settings.count), kind === 'moment');
  const isFirst = stage === 'setup';
  const ready = Promise.race([Promise.allSettled(pairs.map((photo) => loadPicture(photo.medium ?? photo.small))), wait(5000)]);
  if (isFirst) await openBox(ready);
  else await ready;
  if (own !== running) return;
  const first = mode === 'solo' ? 0 : starter;
  starter = 1 - starter;
  go('playing');
  const result = await cards.play({ photos: pairs, mode, kind, from: center(), first });
  if (own !== running || !result) return;
  const replay = () => playCards(settings);
  if (mode === 'versus') {
    const [one, other] = result.pairs;
    const winner = one === other ? undefined : Number(other > one);
    if (winner !== undefined) score.win('cards', winner);
    finish({
      title: winner === undefined ? 'Empate' : `Gana ${score.names[winner]}`,
      text: winner === undefined ? `${many(one, 'pareja', 'parejas')} cada quien. Se decide con un beso.` : `${many(result.pairs[winner], 'pareja', 'parejas')} contra ${result.pairs[1 - winner]}.`,
      main: 'Revancha', look: 'Ver las fotos', onAgain: replay,
    });
    showDuel({ values: score.wins });
    celebrate(winner);
    return;
  }
  const { isNew, before } = score.isBest(`cards-${mode}-${kind}-${result.total}`, result.tries);
  const told = isNew ? 'Es la mejor marca.' : before ? `La mejor marca es ${before}.` : '';
  finish({
    title: mode === 'team' ? 'Buen equipo' : 'Las encontraste todas',
    text: `${result.total} parejas en ${result.tries} intentos. ${told}`.trim(),
    main: 'Otra vez', look: 'Ver las fotos', onAgain: replay,
  });
  if (mode === 'solo') showDuel();
  else showDuel({ values: score.wins });
  celebrate();
}

function winnerTitle(mode, winner) {
  if (winner === undefined) return 'Empate';
  if (mode === 'versus') return `Gana ${score.names[winner]}`;
  if (winner !== 0) return 'Ganó la web';
  return mode === 'team' ? 'Le ganaron a la web' : 'Le ganaste a la web';
}

async function playFour(settings) {
  running += 1;
  const own = running;
  const { mode, level } = settings;
  const [photo] = surprise(1);
  const ready = loadPicture(photo.source);
  const picture = stage === 'setup' ? await openBox(ready) : await ready;
  if (own !== running || !picture) return;
  const first = starter;
  starter = 1 - starter;
  go('playing');
  const result = await four.play({ picture, mode, level, first });
  if (own !== running || !result) return;
  const { winner, count: discs, box } = result;
  const isWon = winner === 0 || (winner === 1 && mode === 'versus');
  const day = readDay(photo.date)?.toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' });
  const hidden = photo.title ? `La foto escondida: ${photo.title}${day ? `, ${day}` : ''}.` : day ? `La foto escondida es del ${day}.` : '';
  if (mode === 'versus' && isWon) score.win('four', winner);
  const figure = memory(photo, picture);
  finish({
    title: winnerTitle(mode, winner),
    text: [winner === undefined ? 'El tablero se llenó sin cuatro seguidas.' : `Cuatro seguidas con ${discs} fichas.`, hidden].filter(Boolean).join(' '),
    main: 'Revancha',
    look: photo.text && !photo.isSample ? 'Leer la historia' : 'Ver la foto',
    onAgain: () => playFour(settings),
    figures: [figure],
  });
  if (mode === 'solo') showDuel();
  else showDuel({ values: score.wins });
  const print = figure.firstElementChild;
  const edge = 1 + EDGE * 2;
  await land(print, { ...box, left: box.left - (box.width * (edge - 1)) / 2, top: box.top - (box.height * (edge - 1)) / 2, width: box.width * edge, height: box.height * edge }, true);
  if (own === running && stage === 'ending' && !view.isOpen) enliven(print);
}

async function playTable(settings, kept) {
  running += 1;
  const own = running;
  const game = chosen;
  const { mode, level } = settings;
  const some = spread(photos).filter(({ video }) => !video);
  const faces = [...(some.length > 3 ? some : inCompany(photos))].sort(() => Math.random() - 0.5).slice(0, 8);
  const work = Promise.all([table.prepare(game), Promise.race([Promise.all(faces.map((photo) => loadPicture(photo.medium).catch(() => null))), wait(2500).then(() => [])])]);
  const [, pictures] = (stage === 'setup' ? await openBox(work) : await work) ?? [];
  if (own !== running || !pictures) return;
  const first = starter;
  if (!kept) starter = 1 - starter;
  playedWith = settings;
  keepGame(game);
  go('playing');
  const result = await table.play(game, { mode, level, first, settings, kept, data, photos: spread(inCompany(photos)).filter(({ video }) => !video), pictures: pictures.filter(Boolean) });
  if (own !== running || !result) return;
  keepGame(game);
  const {
    winner, at, title, mark, markOf,
  } = result;
  let { text } = result;
  if (mark) {
    const { isNew, before } = score.isBest([game, mode, markOf].filter(Boolean).join('-'), -mark);
    const own = mode === 'solo' ? 'tu' : 'su';
    text += isNew ? ` Es ${own} mejor marca.` : before ? ` ${own === 'tu' ? 'Tu' : 'Su'} mejor marca es ${-before}.` : '';
  }
  const isWon = winner === 0 || (winner === 1 && mode === 'versus');
  if (mode === 'versus' && isWon) score.win(game, winner);
  finish({
    title: title ?? winnerTitle(mode, winner),
    text,
    main: 'Revancha',
    look: 'Ver el tablero',
    onAgain: () => playTable(settings),
  });
  if (mode === 'solo') showDuel();
  else showDuel({ values: score.wins });
  if (!isWon && winner !== undefined) {
    sound.play('beat');
    return;
  }
  sound.play('arrive');
  if (winner !== undefined) navigator.vibrate?.([12, 70, 18]);
  const from = table.spotOf(at);
  cheer({ ...from, wide: 160, count: 34, force: 1.2, coat: winner === 1 ? 'chrome' : 'pink' });
  if (winner === undefined) cheer({ ...from, wide: 160, count: 18, force: 1.2, coat: 'chrome' });
}

function celebrate(winner) {
  sound.play('arrive');
  const { x, y } = center();
  cheer({ x, y, wide: 300, count: 40, force: 1.4, coat: winner === 1 ? 'chrome' : 'pink' });
  if (winner === undefined) cheer({ x, y, wide: 300, count: 20, force: 1.4, coat: 'chrome' });
}

const PLAYS = { puzzle: playPuzzle, cards: playCards, four: playFour };
setup.addEventListener('submit', (event) => {
  event.preventDefault();
  if (stage !== 'setup') return;
  sound.wake();
  const settings = choices();
  const { photo, ...lasting } = settings;
  score.choose(chosen, lasting);
  (PLAYS[chosen] ?? playTable)(settings);
});
resumeButton.addEventListener('click', () => {
  sound.wake();
  if (isTable()) {
    const kept = keptGames[chosen];
    playTable(kept.settings, kept);
    return;
  }
  const kept = readKept(photos);
  if (kept) playPuzzle({ mode: 'calm', count: String(kept.count) }, kept);
});
againButton.addEventListener('click', () => {
  sound.wake();
  moving.stop();
  again();
});
lookButton.addEventListener('click', () => {
  if (!ending.hasAttribute('data-panel')) {
    prints.querySelector('.memory').click();
    return;
  }
  ending.dataset.folded = '';
  if (chosen === 'cards') cards.cards[0].focus({ preventScroll: true });
  else againButton.focus({ preventScroll: true });
});
ending.addEventListener('click', (event) => { if ('folded' in ending.dataset && event.target.closest('.ending-side')) delete ending.dataset.folded; }, true);
find('[data-act="shelf"]').addEventListener('click', showShelf);

const clearButton = find('[data-act="clear"]', dialog);
function fillTally() {
  const { wins, names } = score;
  const apart = Math.abs(wins[0] - wins[1]);
  find('.tally-says', dialog).textContent = !wins.some(Boolean) ? 'Todavía no hay partidas ganadas.'
    : apart ? `${names[Number(wins[1] > wins[0])]} va ganando por ${apart}.` : 'Van empatados.';
  dialog.querySelectorAll('thead th').forEach((head, who) => {
    head.innerHTML = `<span class="coat-heart" data-who="${who}">${HEART}</span><span></span>`;
    head.lastElementChild.textContent = names[who];
  });
  find('tbody', dialog).replaceChildren(...Object.entries(GAMES).map(([game, { name }]) => {
    const row = document.createElement('tr');
    row.innerHTML = '<th scope="row"></th><td></td><td></td>';
    row.firstElementChild.textContent = name;
    score.winsIn(game).forEach((value, who) => { row.children[who + 1].textContent = value; });
    return row;
  }));
  dialog.querySelectorAll('tfoot td').forEach((cell, who) => { cell.textContent = wins[who]; });
  clearButton.hidden = !wins.some(Boolean);
  clearButton.textContent = 'Poner a cero';
  delete clearButton.dataset.sure;
}
duel.addEventListener('click', () => {
  sound.wake();
  sound.play('paper', 0.3, 0.45);
  fillTally();
  dialog.showModal();
});
dialog.addEventListener('click', (event) => { if (event.target === dialog || event.target.closest('[data-act="close"]')) dialog.close(); });
clearButton.addEventListener('click', () => {
  if (!('sure' in clearButton.dataset)) {
    clearButton.dataset.sure = '';
    clearButton.textContent = 'Toca otra vez para borrarlo';
    return;
  }
  score.clear();
  fillTally();
  find('[data-act="close"]', dialog).focus();
  showDuel({ values: score.wins, isButton: true });
});

games.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse') return;
  look.toX = clamp((event.clientX / window.innerWidth) * 2 - 1, -1, 1);
  look.toY = clamp((event.clientY / window.innerHeight) * 2 - 1, -1, 1);
  stir();
});
shelf.addEventListener('scroll', () => {
  wasSunk = false;
  stir();
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => Object.assign(look, { toX: 0, toY: 0 }));
games.addEventListener('click', (event) => {
  if (stage !== 'shelf' || event.target.closest('button') || !pad?.spot(event.clientX, event.clientY)) return;
  pose.level = 1;
  sound.wake();
  sound.play('beat');
  navigator.vibrate?.([14, 110, 22]);
  stir();
});

function leave() {
  if (['shelf', ''].includes(stage)) return true;
  sound.play('paper', 0.2, 0.4);
  showShelf();
  return false;
}
back.addEventListener('click', (event) => {
  if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (!leave()) {
    event.preventDefault();
    return;
  }
  if (!holder) return;
  event.preventDefault();
  window.parent.dispatchEvent(new Event('room:leave'));
});
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !dialog.open && !view.isOpen && stage !== 'shelf') leave(); });

window.tidyRoom = async () => {
  running += 1;
  stopAll();
  table?.empty();
  if (dialog.open) dialog.close();
  chosen = undefined;
  games.classList.remove('is-awake');
  Object.assign(look, { toX: 0, toY: 0 });
  if (pose.away > 0.5) pose.rest = 0.6;
  go('leaving');
  await wait(reducedMotion.matches ? 0 : 640);
};

async function buildBoxes(pictures) {
  const shown = Object.entries(GAMES).filter(([, { is3D }]) => has3D || !is3D);
  for (const [name, { name: title, lines, note, pictures: own = [] }] of shown) {
    const box = document.createElement('button');
    box.type = 'button';
    box.className = 'box';
    box.dataset.game = name;
    box.setAttribute('aria-label', title);
    box.innerHTML = `<span class="box-body">
      <span class="box-tray"></span>
      <span class="box-lid"><i data-side="top"></i><i data-side="right"></i><i data-side="bottom"></i><i data-side="left"></i></span>
    </span><span class="box-badge" hidden></span>`;
    find('.box-lid', box).prepend(paintLid(name, own.map((which) => pictures[which]), lines, note));
    box.addEventListener('click', () => choose(name));
    boxes[name] = box;
    boxesPlace.append(box);
    await wait(0);
  }
}

async function buildPad() {
  const probe = document.createElement('canvas').getContext('webgl2');
  probe?.getExtension('WEBGL_lose_context')?.loseContext();
  if (!probe) {
    has3D = false;
    return;
  }
  try {
    const { createGamePad } = await import('./game-pad.js');
    let isLost = false;
    padCanvas.addEventListener('webglcontextlost', () => {
      isLost = true;
      pad = undefined;
    });
    const built = await createGamePad(padCanvas);
    built.resize();
    await Promise.race([built.compile().catch(() => {}), wait(4000)]);
    if (!isLost) pad = built;
  } catch (problem) {
    console.error(problem);
    pad = undefined;
  }
}

function wake() {
  games.classList.add('is-awake');
  showShelf();
  Object.values(boxes).forEach((box, i) => box.animate(
    reducedMotion.matches ? { opacity: [0, 1] } : { opacity: [0, 1], translate: ['0 3rem', '0 0'] },
    { duration: 460, delay: 120 + Math.min(i, 8) * 60, easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'backwards' },
  ));
  setTimeout(() => sound.prepare(), 900);
}

let resizing = 0;
window.addEventListener('resize', () => {
  cancelAnimationFrame(resizing);
  resizing = requestAnimationFrame(() => {
    pad?.resize();
    table?.resize();
    placeBoxes();
    draw(performance.now());
  });
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    cancelAnimationFrame(frame);
    frame = 0;
    tilt.stop();
  } else stir();
});

go('');
await requireInside();
data = await readData();
photos = await readPhotos(data.fotos);
score = createScore(data.nombres);
four = createFour(tables.four, {
  sound, reducedMotion, cheer, names: score.names, showTurn: showSideTurn, say: (text) => { says.textContent = text; },
});
table = createTable(tables.board, {
  sound, reducedMotion, cheer, names: score.names, showTurn: showSideTurn, say: (text) => { says.textContent = text; }, keep: keepGame, signEnd,
});
const lids = spread(photos).filter(({ video }) => !video);
const faces = lids.length > 2 ? lids : inCompany(photos);
const [pictures] = await Promise.all([
  Promise.all([1, 2, 4].map((i) => loadPicture(faces[i % faces.length].medium))),
  buildPad(),
  ...['400 24px "Archivo Black"', '600 24px Bricolage', 'italic 400 24px "Instrument Serif"'].map((face) => document.fonts.load(face)),
]);
await buildBoxes(pictures);
if (!photos.some(hasMoment)) GAMES.cards.fields.splice(1, 1);
if (holder) games.classList.toggle('is-grown', 'grown' in holder.dataset);
draw(performance.now());
games.classList.add('is-ready');
stir();
if (holder && 'grown' in holder.dataset) window.addEventListener('room:shown', wake, { once: true });
else wake();
if (holder) requestAnimationFrame(() => window.parent.dispatchEvent(new Event('room:ready')));
