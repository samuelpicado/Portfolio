import { createHeartSound } from '../../corazon/heart-sound.js';
import { createVolumeButton } from '../../corazon/volume-button.js';
import { fetchPicture, Trouble, writeCredit } from './rompecabezas/catalog.js';
import { paintLid, sideOf } from './base/game-boxes.js';
import { choosePairs, createCards, hasMoment, layCards, winnerOf } from './tableros/game-cards.js';
import { createCheer } from './base/game-cheer.js';
import { createLink } from './base/far-link.js';
import { createScript } from './base/far-script.js';
import { createShared } from './base/far-shared.js';
import { createFour, emptyCells } from './tableros/game-four.js';
import { createPuzzle } from './rompecabezas/game-puzzle.js';
import { createScore } from './base/game-score.js';
import { createShelfSong } from './base/shelf-song.js';
import { createTilt } from '../comun/heart-tilt.js';
import { seatPeople, tables } from '../comun/far-tables.js';
import { bringGames, dropGame, keepGame, readGame, sendGames } from './base/kept-games.js';
import { createMoving } from '../comun/moving.js';
import { createPhotoView } from '../comun/photo-view.js';
import { gridFor } from './rompecabezas/puzzle-cut.js';
import { dropGame as dropPuzzle, listKept, madeMark, madeOf } from './rompecabezas/puzzle-keep.js';
import { beginTable } from './rompecabezas/puzzle-share.js';
import { EDGE, findPhoto, inCompany, keyOf, loadPicture, movesOf, printRatio, readData, readDay, readPhotos, spread } from '../comun/photos.js';
import { requireInside } from '../comun/server.js';
import { createTable } from './base/table-play.js';

const FEW = 23;
const OPENING = 620;
const REHEARSING = 750;
const RACING = 100;
const LARGE = 300;
const SLOW = 1100;
const COUNTING = 750;
const PATIENCE = 1500;
const ARRIVING = 480;
const CALM = 30000;
const STUMBLES = 3;
const RESTING = 0.3;
const LOBBY = ['shelf', 'setup'];
const HEART = '<svg viewBox="-46 -44 92 84" aria-hidden="true"><path d="M0 34C-28 13-40-1-40-16C-40-29-31-37-20-37C-11-37-4-32 0-24C4-32 11-37 20-37C31-37 40-29 40-16C40-1 28 13 0 34Z"/></svg>';
const CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg>';

const WHO = (versus, team, solo = 'Tú contra la web.') => ({
  name: 'mode', says: 'Quién juega', options: [...(versus ? [['versus', 'Uno contra uno', versus]] : []), ...(team ? [['team', 'En equipo', team]] : []), ['solo', 'Solo yo', solo]],
});
const LEVEL = {
  name: 'level', says: 'Cómo juega la web', isFor: ({ mode }) => mode !== 'versus', options: [['easy', 'Distraída'], ['normal', 'Atenta'], ['hard', 'Sin piedad']],
};
const BOTH = ['versus', 'team'];
const PLACE = {
  name: 'place', says: 'Dónde', isFor: ({ mode }) => tables.now.isReady && (GAMES[chosen].farModes ?? ['versus']).includes(mode), options: [
    ['here', 'En esta pantalla', 'Los dos en el mismo teléfono o computadora.'], ['far', 'En dos pantallas', 'Cada quien en la suya, con su usuario. Al otro le llega la invitación aquí en la web.'],
  ],
};
const DUELS = ['chess', 'draughts', 'reversi', 'mancala'];
const TOGETHER = 'Los dos contra la web: se turnan para mover las mismas piezas.';

const GAMES = {
  puzzle: {
    name: 'Rompecabezas',
    pictures: [0],
    needs3D: true,
    lines: ['Rompe', 'cabezas'],
    note: 'De 12 a 1000 piezas',
    start: 'Abrir la caja',
    fields: [
      { name: 'mode', says: 'Cómo', options: [
        ['calm', 'Con calma', 'Solo o entre los dos, sin reloj.'],
        ['race', 'Carrera', 'Cada quien arma una foto sorpresa y gana el menor tiempo.'],
      ] },
      PLACE,
      { name: 'photo', says: 'La imagen', isPhotos: true, isFor: ({ mode }) => mode === 'calm' },
      {
        name: 'count', says: 'Piezas', options: ['12', '24', '48', '100', '200', '300', '500', '1000'].map((count) => [count, count]),
        isOpen: (count, { mode }) => mode === 'calm' || Number(count) <= RACING,
        tell: tellCount,
      },
    ],
    farModes: ['calm', 'race'],
    isTogether: () => true,
    deal: dealPuzzle,
    defaults: { mode: 'calm', place: 'here', count: '24', photo: 'surprise' },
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
      PLACE,
      { name: 'kind', says: 'Qué se empareja', options: [
        ['same', 'Fotos iguales', 'Las dos cartas llevan la misma foto.'],
        ['moment', 'Foto y momento', 'Una carta lleva la foto y la otra, qué día fue.'],
      ] },
      { name: 'count', says: 'Parejas', options: [['6', '6'], ['8', '8'], ['10', '10']] },
    ],
    defaults: { mode: 'versus', place: 'here', kind: 'same', count: '8' },
    farModes: BOTH,
    deal: ({ kind, count }, first) => ({
      cards: layCards(choosePairs(inCompany(photos), Number(count), kind === 'moment'), kind), player: first, pairs: [0, 0], tries: 0,
    }),
  },
  four: {
    name: 'Cuatro en línea',
    pictures: [2],
    lines: ['Cuatro', 'en línea'],
    note: '42 fichas y una foto escondida',
    start: 'Poner el tablero',
    fields: [WHO('Gana quien junta cuatro fichas seguidas.', 'Los dos contra la web: se turnan y sus fichas suman.'), PLACE, LEVEL],
    defaults: { mode: 'versus', place: 'here', level: 'normal' },
    farModes: BOTH,
    deal: (settings, first) => ({
      cells: emptyCells(), turn: 0, first, photo: keyOf(surprise(1)[0]),
    }),
  },
  chess: {
    name: 'Ajedrez',
    lines: ['Ajedrez'],
    note: 'Blancas contra negras',
    start: 'Poner las piezas',
    is3D: true,
    fields: [WHO('Empiezan las blancas, que cambian de dueño en cada partida.', TOGETHER), PLACE, LEVEL],
    defaults: { mode: 'versus', place: 'here', level: 'easy' },
    help: ['Toca una pieza para ver adónde puede ir, o arrástrala: los puntos son casillas libres y los aros, capturas.', 'Gana quien da jaque mate: el rey está amenazado y no tiene escape.', 'Se puede enrocar, capturar al paso y elegir en qué se convierte un peón.', 'Quedan en tablas si quien mueve no tiene jugadas y no está en jaque, si la misma posición sale tres veces o tras cincuenta jugadas de cada quien sin capturas ni peones.'],
  },
  draughts: {
    name: 'Damas',
    lines: ['Damas'],
    note: 'Comer es obligatorio',
    start: 'Poner las fichas',
    is3D: true,
    fields: [WHO('Gana quien deja al otro sin fichas o sin jugadas.', TOGETHER), PLACE, LEVEL],
    defaults: { mode: 'versus', place: 'here', level: 'normal' },
    help: ['Las fichas avanzan en diagonal y comen saltando hacia adelante.', 'Si puedes comer, tienes que hacerlo, y siempre por donde comas más.', 'Al llegar al fondo, la ficha se corona: la dama recorre toda la diagonal.', 'Quedan en tablas si la misma posición sale tres veces, tras cuarenta jugadas de damas sin comer, o si tres damas no ganan a una en trece jugadas.'],
  },
  reversi: {
    name: 'Reversi',
    lines: ['Reversi'],
    note: '64 fichas de dos caras',
    start: 'Poner el tablero',
    is3D: true,
    fields: [WHO('Gana quien termina con más fichas de su color.', TOGETHER), PLACE, LEVEL],
    defaults: { mode: 'versus', place: 'here', level: 'normal' },
    help: ['Pon una ficha de modo que encierre fichas del otro entre dos tuyas: todas esas se voltean.', 'Si no puedes encerrar ninguna, pasas.', 'Las esquinas no se pueden voltear: valen oro.'],
  },
  mancala: {
    name: 'Mancala',
    lines: ['Mancala'],
    note: '48 piedras y mucha maña',
    start: 'Repartir las piedras',
    is3D: true,
    fields: [WHO('Gana quien guarda más piedras en su casa.', TOGETHER), PLACE, LEVEL],
    defaults: { mode: 'versus', place: 'here', level: 'normal' },
    help: ['Toma las piedras de uno de tus hoyos y siémbralas de una en una hacia tu casa.', 'Si la última cae en tu casa, repites turno.', 'Si cae en un hoyo tuyo vacío y enfrente hay piedras, te llevas esa y las de enfrente.', 'Cuando un lado se queda vacío se acaba: cada quien guarda las piedras que le quedaban en el suyo.'],
  },
  path: {
    name: 'Nuestro camino',
    lines: ['Nuestro', 'camino'],
    note: '63 casillas con sus fotos',
    start: 'Empezar el camino',
    is3D: true,
    fields: [WHO('Con retos, fotos y dos besos para librarse de los castigos.', '', 'Tú contra la web, sin retos.'), PLACE],
    defaults: { mode: 'versus', place: 'here' },
    help: ['Gana quien llega primero al corazón, con el número exacto. Si te pasas, rebotas.', 'En un corazón, un puente o los dados saltas al siguiente y tiras otra vez.', 'En las casillas con foto se recuerda ese día. En las de reto, si lo cumples avanzas dos.', 'El hotel, el pozo, la cárcel, el laberinto y el corazón roto te atrasan, menos si das un beso.'],
  },
  parchis: {
    name: 'Parchís',
    lines: ['Parchís'],
    note: 'Con un cinco se sale de casa',
    start: 'Poner las fichas',
    is3D: true,
    fields: [
      WHO('Cada quien lleva un color.', 'Rojo y plata contra dos colores de la web. Ganan cuando los dos terminan, y quien acaba primero ayuda al otro.'),
      PLACE,
      { name: 'each', says: 'Fichas', options: [['2', '2, rápido'], ['4', '4, completo']] },
      LEVEL,
    ],
    defaults: { mode: 'versus', place: 'here', each: '4', level: 'normal' },
    farModes: BOTH,
    help: ['Con un 5 sacas una ficha de casa. Con un 6 repites, y si ya sacaste todas vale 7.', 'Si caes donde hay una ficha del otro te la comes y cuentas 20. En las casillas con corazón nadie come, salvo quien sale de casa si ya había dos fichas.', 'Dos fichas iguales juntas son una barrera: nadie pasa.', 'Al meter una ficha en la meta cuentas 10. Con tres seises seguidos, la última que moviste vuelve a casa, si no estaba ya en el pasillo.'],
  },
  domino: {
    name: 'Dominó',
    lines: ['Dominó'],
    note: '28 fichas y un pozo',
    start: 'Revolver las fichas',
    is3D: true,
    fields: [
      WHO('Cada quien ve solo sus fichas.', 'Los dos contra la web: juegan la misma mano, una ficha cada uno.'),
      PLACE,
      { name: 'goal', says: 'Hasta', options: [['0', 'Una mano'], ['50', '50 puntos'], ['100', '100 puntos']] },
      LEVEL,
    ],
    defaults: { mode: 'versus', place: 'here', goal: '0', level: 'normal' },
    farModes: BOTH,
    help: ['Pon una ficha que tenga el mismo número que una de las dos puntas.', 'Si ninguna va, robas del pozo hasta que salga una. Sin pozo, pasas.', 'Gana la mano quien se queda sin fichas y suma los puntos que le quedaron al otro.', 'Si nadie puede seguir, el juego se cierra y gana quien tenga menos puntos en la mano.'],
  },
  fleet: {
    name: 'Batalla naval',
    lines: ['Batalla', 'naval'],
    note: 'Cinco barcos escondidos',
    start: 'Esconder los barcos',
    is3D: true,
    fields: [
      WHO('Cada quien esconde su flota y la del otro no se ve.', 'Los dos contra la web: comparten la flota y disparan por turnos.'),
      PLACE,
      { name: 'again', says: 'Al acertar', options: [['yes', 'Otro tiro'], ['no', 'Cambia el turno']] },
      LEVEL,
    ],
    defaults: { mode: 'versus', place: 'here', again: 'yes', level: 'normal' },
    farModes: BOTH,
    isOpen: ({ mode }) => mode === 'versus',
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
      PLACE,
      { name: 'kind', says: 'Bloques', isFor: ({ mode }) => mode !== 'solo', options: [['plain', 'Clásicos'], ['dares', 'Con retos']] },
      { ...LEVEL, isFor: ({ mode }) => mode === 'solo' },
    ],
    farModes: BOTH,
    defaults: { mode: 'versus', place: 'here', kind: 'plain', level: 'normal' },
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
      PLACE,
      { name: 'rounds', says: 'Rondas', options: [['5', '5'], ['10', '10'], ['15', '15']] },
      { name: 'tips', says: 'Consejos', options: [['off', 'Sin consejos'], ['on', 'Con consejos', 'En cada turno, la mesa dice qué jugada conviene más.']] },
    ],
    defaults: { mode: 'versus', place: 'here', rounds: '10', tips: 'off' },
    farModes: BOTH,
    help: ['Le ganas a la web si te acercas más que ella a 21 sin pasarte.', 'Las figuras valen 10 y el as vale 1 u 11, lo que más convenga.', 'Toca tus fichas para apostar. Luego pides cartas hasta que decidas quedarte.', 'Doblar duplica la apuesta y te da una sola carta más.', 'Con dos cartas del mismo valor puedes separarlas y jugar dos manos, una vez por ronda.', 'Un as y una carta de 10 son blackjack: paga 3 a 2 y le gana a cualquier otro 21.', 'Si la web muestra un as, el seguro cuesta media apuesta y paga 2 a 1 si tiene blackjack.', 'La web pide hasta llegar a 17 y ahí se queda. Si empatan, recuperas tu apuesta.'],
  },
  monopoly: {
    name: 'Monopoly',
    lines: ['Mono', 'poly'],
    note: '28 calles y $1500 cada quien',
    start: 'Abrir el banco',
    is3D: true,
    fields: [
      WHO('Cada quien con su dinero y sus calles.', 'Los dos contra la web, con el mismo dinero: se turnan para tirar.'),
      PLACE,
      { name: 'guest', says: 'La web', isFor: ({ mode }) => mode === 'versus', options: [['no', 'Solo mira'], ['yes', 'Juega también']] },
      { name: 'rounds', says: 'Duración', options: [
        ['15', '15 turnos', 'Gana quien tenga más dinero y calles. Cada quien empieza con tres calles ya compradas.'],
        ['30', '30 turnos', 'Gana quien tenga más dinero y calles. Cada quien empieza con dos calles ya compradas.'],
        ['0', 'Completa', 'Se juega hasta que alguien quiebre. Puede tomar varias tardes: la partida se guarda sola.'],
      ] },
      { name: 'auction', says: 'Si nadie la compra al llegar', options: [['yes', 'Se subasta'], ['no', 'Queda libre']] },
      { ...LEVEL, isFor: ({ mode, guest }) => mode !== 'versus' || guest === 'yes' },
    ],
    farModes: BOTH,
    defaults: { mode: 'versus', place: 'here', guest: 'no', rounds: '30', auction: 'yes', level: 'normal' },
    help: ['Antes de empezar, cada quien toca la figura con la que quiere jugar. La web toma una de las que quedan.', 'Tira los dados y avanza. Si caes en una calle libre, puedes comprarla. Si es de otro, le pagas renta.', 'Toca cualquier calle del tablero para ver su renta y de quién es.', 'Con todas las calles de un color la renta se duplica y puedes construir, siempre parejo: hasta cuatro casas y luego un hotel.', 'En «Trato» puedes cambiar calles y dinero, en tu turno.', 'Si no te alcanza para pagar, vende casas o hipoteca calles. Una calle hipotecada da la mitad de su precio y no cobra renta; levantarla cuesta un 10 % más.', 'Con dobles tiras otra vez, pero con tres dobles seguidos vas a la cárcel.', 'De la cárcel se sale con dobles, pagando $50 o con una carta. Al tercer intento se paga.', 'Pierde quien no puede pagar. Al pasar por la Salida se cobran $200.'],
  },
  culprit: {
    name: 'Descubre al asesino',
    lines: ['Descubre', 'al asesino'],
    note: 'Doce lugares, casos sin fin',
    start: 'Abrir el caso',
    is3D: true,
    fields: [
      WHO('Por turnos, cada quien ubica a una persona. Acertar da un punto y descubrir al culpable da tres.', 'Resuelven el caso juntos, sin turnos y sin prisa.', 'Tú y el expediente, sin prisa.'),
      PLACE,
      { name: 'level', says: 'El caso', options: [
        ['easy', 'Fácil', '6 personas en un plano de 6 por 6.'], ['normal', 'Normal', '7 personas en un plano de 7 por 7.'], ['hard', 'Difícil', '8 personas en un plano de 8 por 8.'], ['expert', 'Experto', '9 personas en un plano de 9 por 9.'],
      ] },
      { name: 'help', says: 'Ayuda', options: [['yes', 'Con luz', 'Al elegir a alguien se iluminan los lugares que van con su pista.'], ['no', 'Sin luz', 'Solo ustedes, las pistas y el plano.']] },
    ],
    farModes: BOTH,
    isTogether: ({ mode }) => mode === 'team',
    defaults: { mode: 'team', place: 'here', level: 'easy', help: 'yes' },
    help: ['Cada persona tiene una pista de dónde estaba. Con las pistas se llega a un único lugar para cada una.', 'Hay exactamente una persona en cada fila y en cada columna.', 'Quien quedó a solas con la víctima en la misma zona es culpable.', 'Toca un retrato y luego el plano, o arrástralo hasta su lugar. Para quitar a alguien, tócalo dos veces.', 'Se puede estar sobre sillas, sofás, bancas, camas, alfombras, toallas, charcos, paja y dentro de la bañera. Los demás muebles estorban.', '«Junto a» es pegado por un lado, sin contar las diagonales, y en la misma zona.', 'Una esquina es donde se juntan dos paredes de la zona. Lo que hay en su fila o en su columna cuenta aunque haya paredes en medio.', 'Norte es hacia arriba del plano. «Al norte de Ana» es en cualquier fila más arriba que la de ella.', 'Con «Anotar» dejas letras de quién podría ir ahí y con «Tachar» marcas donde no va nadie. Puedes deslizar el dedo.'],
  },
  room: {
    name: 'La habitación cerrada',
    lines: ['La habitación', 'cerrada'],
    note: 'Dos cuartos y una puerta',
    start: 'Entrar',
    is3D: true,
    fields: [
      WHO(undefined, 'Cada quien ve lo que el otro necesita. La puerta se abre entre los dos.', 'Los dos cuartos para ti, yendo de uno al otro.'),
      PLACE,
      { name: 'level', says: 'Duración', options: [['short', 'Corta', 'Cuatro candados.'], ['normal', 'Normal', 'Seis candados.'], ['long', 'Larga', 'Ocho candados.']] },
    ],
    farModes: ['team'],
    isTogether: ({ mode }) => mode === 'team',
    defaults: { mode: 'team', place: 'here', level: 'normal' },
    help: ['Son dos cuartos separados por una puerta. En dos pantallas cada quien está en uno; en la misma pantalla van de un cuarto al otro.', 'Cada candado tiene un dibujo. Su pista está en el otro cuarto, junto al mismo dibujo: cuéntense lo que ven.', 'Toca un mueble para verlo de cerca. Con «Ver todo», o tocando fuera, se ve otra vez todo el cuarto.', 'Al abrir un candado aparece algo que hace falta en otro lado. Lo que sirve en el otro cuarto se pasa por la ventanilla que hay junto a la puerta.', 'En la misma pantalla puedes tomar foto de una pista para verla desde el otro cuarto.', '«Pista» ayuda poco a poco: primero dice dónde mirar, luego cómo se lee y al final la solución.', 'Los dos últimos candados dan media llave cada uno. Van en el corazón de la puerta y se giran las dos a la vez.'],
  },
  golf: {
    name: 'Minigolf',
    lines: ['Minigolf'],
    note: 'Un campo para cada lugar',
    start: 'Salir al campo',
    is3D: true,
    fields: [
      WHO('Cada quien con su pelota, un golpe por turno. Gana quien termine con menos golpes.', 'Una sola pelota y un golpe cada uno: a ver si bajan del par.', 'Tú y los hoyos, sin prisa.'),
      PLACE,
      {
        name: 'map', says: 'Campo', options: [
          ['garden', 'Jardín', 'El molino, el tren, los estanques y doce hoyos entre flores.'],
          ['beach', 'Playa', 'Muelles, castillos de arena, cangrejos y la marea.'],
          ['lights', 'Luces', 'Nieve, regalos, bastones y un árbol lleno de luces.'],
          ['concert', 'Concierto', 'La pasarela, la guitarra, el vinilo y los láseres.'],
          ['mix', 'Todos', 'Cada hoyo en un lugar distinto.'],
        ],
      },
      {
        name: 'holes', says: 'Hoyos', isFor: ({ map }) => map === 'garden' || map === 'mix', options: [['6', '6 hoyos'], ['12', '12 hoyos']],
        tell: ({ map, holes }) => (map === 'mix' ? 'Los lugares salen en un orden distinto cada vez.' : holes === '12' ? 'El jardín completo.' : 'Seis de los doce, distintos cada vez.'),
      },
      { name: 'guide', says: 'Guía', options: [['long', 'Larga', 'Los puntos enseñan también el primer rebote.'], ['short', 'Corta', 'Los puntos solo enseñan la salida.']] },
    ],
    farModes: BOTH,
    defaults: { mode: 'versus', place: 'here', map: 'garden', holes: '6', guide: 'long' },
    help: ['Arrastra hacia atrás desde cualquier parte y suelta. Cuanto más arrastres, más fuerte sale.', 'Si te arrepientes, vuelve al punto donde empezaste y suelta: no cuenta.', 'Si la pelota cae al agua, sumas un golpe y vuelve a donde estaba.', 'Puedes empujar la pelota del otro. Si la metes tú, a esa persona le cuenta como metida.', 'Al séptimo golpe sin meterla, se apunta un ocho y se pasa al siguiente hoyo.', 'El jardín tiene doce hoyos y los demás campos, seis. En «Todos» cada hoyo es de un lugar distinto.'],
  },
  pool: {
    name: 'Billar de corazones',
    lines: ['Billar de', 'corazones'],
    note: 'Quince bolas y la 8 al final',
    start: 'Armar el triángulo',
    is3D: true,
    fields: [
      WHO('Cada quien con su grupo, lisas o rayadas, y al final la 8.', 'Los dos contra la web: un tiro cada uno con las mismas bolas.'),
      PLACE, LEVEL,
      { name: 'guide', says: 'Guía', options: [['long', 'Larga', 'La línea enseña adónde van las dos bolas y el primer rebote.'], ['short', 'Corta', 'La línea solo enseña el golpe.']] },
      { name: 'call', says: 'La bola 8', options: [['free', 'Donde caiga', 'Vale en cualquier tronera.'], ['called', 'Cantada', 'Tiene que entrar en la tronera que marques.']] },
      { name: 'cloth', says: 'Paño', options: [['lagoon', 'Turquesa'], ['green', 'Verde'], ['night', 'Azul']] },
    ],
    farModes: BOTH,
    defaults: { mode: 'versus', place: 'here', level: 'normal', guide: 'long', call: 'free', cloth: 'lagoon' },
    help: ['En la computadora, mueve el ratón para apuntar, aprieta y jala hacia atrás: al soltar, tiras.', 'En el teléfono, gira el taco arrastrando el dedo por la mesa, y luego baja el corazón de la fuerza y suéltalo.', 'En la bola blanca del costado eliges dónde le pegas: arriba corre, abajo regresa y a los lados toma efecto.', 'La primera bola que metas después del saque decide tu grupo. Mientras metas de las tuyas, sigues tirando.', 'Si metes la blanca, no tocas primero una de las tuyas o ninguna bola llega a la banda, es falta: el otro pone la blanca donde quiera.', 'La 8 va al final. Si la metes antes de tiempo o junto con la blanca, pierdes.'],
  },
  sketch: {
    name: 'Tú dibujas, yo adivino',
    lines: ['Tú dibujas,', 'yo adivino'],
    note: 'Una libreta para los dos',
    start: 'Abrir la libreta',
    fields: [
      { name: 'mode', says: 'Quién juega', options: [['team', 'En equipo', 'Se turnan el lápiz y juntan corazones entre los dos.'], ['versus', 'Uno contra uno', 'Quien adivina gana hasta tres corazones; quien dibuja, uno si se entendió.']] },
      PLACE,
      { name: 'rounds', says: 'Dibujos', options: [['4', '4'], ['6', '6'], ['8', '8']] },
      { name: 'time', says: 'Tiempo por dibujo', options: [['60', '1 minuto'], ['90', '1 minuto y medio'], ['120', '2 minutos'], ['0', 'Sin reloj']] },
      { name: 'level', says: 'Palabras', options: [['easy', 'Fáciles', 'Cosas que se dibujan con cuatro trazos.'], ['normal', 'De todo', 'Una fácil y dos con más detalle en cada turno.'], ['hard', 'Difíciles', 'Ideas, momentos y cosas que no se dejan dibujar.']] },
    ],
    farModes: BOTH,
    isTogether: () => true,
    deal: (settings, first) => dealSketch(settings, first),
    defaults: { mode: 'team', place: 'here', rounds: '6', time: '90', level: 'normal' },
    help: ['Quien dibuja elige una de tres palabras y la dibuja sin letras ni números. El reloj empieza con el primer trazo.', 'En la misma pantalla se adivina en voz alta. En dos pantallas se ve el dibujo mientras nace y la respuesta se escribe; los acentos y las mayúsculas dan igual.', 'Cada palabra vale tres corazones. Se pierde uno por cada letra que se pida y otro si se tarda.', 'La acuarela pinta por dentro el hueco que toques. Al final están todos los dibujos, para verlos nacer otra vez y guardarlos.'],
  },
};

const games = document.querySelector('.games');
const find = (query, from = games) => from.querySelector(query);
const [padCanvas, shelf, boxesPlace, setup, seat, fields, relay, ending, duel, count, says, sign] = [
  '.games-pad', '.shelf', '.shelf-boxes', '.setup', '.setup-seat', '.setup-fields', '.relay', '.ending', '.duel', '.games-count', '.games-says', '.turn-sign',
].map((query) => find(query));
const places = { puzzle: find('.table-puzzle'), cards: find('.table-cards'), four: find('.table-four'), board: find('.table-board'), sketch: find('.table-sketch') };
const startButton = find('[type="submit"]', setup);
const [resumeButton, dropButton, rejoinButton, partButton] = ['resume', 'drop', 'rejoin', 'part'].map((name) => find(`[data-act="${name}"]`));
const [againButton, lookButton] = ['again', 'look'].map((name) => find(`[data-act="${name}"]`));
const prints = find('.ending-prints');
const dialog = document.querySelector('.tally');
const back = document.querySelector('.back-link');
const holder = window.frameElement?.matches('.room-frame') ? window.frameElement : null;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const sound = createHeartSound('table');
let song;
const tone = (level) => { if (!song?.isOn) sound.play('gauge', level); };
const volumeButton = createVolumeButton(document.querySelector('.corner-volume'), { sample: tone, isBusy: () => song?.isBusy });
const tilt = createTilt();
const moving = createMoving();
const cheer = createCheer(find('.games-cheer'), reducedMotion);

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (part) => part * part * (3 - 2 * part);
const wait = (time) => new Promise((resolve) => { setTimeout(resolve, time); });
const clock = (time) => {
  const [hours, minutes, seconds] = [Math.floor(time / 3600000), Math.floor(time / 60000) % 60, Math.floor(time / 1000) % 60];
  return `${hours ? `${hours}:` : ''}${hours ? String(minutes).padStart(2, '0') : minutes}:${String(seconds).padStart(2, '0')}`;
};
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
let clashes = [];
let link;
let script;
let isSure = false;
const boxes = {};
const coats = {};
const look = { x: 0, y: 0, toX: 0, toY: 0 };
const pose = { rest: 0, toRest: 0, away: 0, toAway: 0, level: 0 };

const puzzle = createPuzzle(places.puzzle, { sound, reducedMotion, say: tellPuzzle });
const cards = createCards(places.cards, {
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

let sketch;
let bringing;
function bringSketch() {
  bringing ??= import('./dibujo/play-sketch.js').then(({ createSketch }) => {
    sketch = createSketch(places.sketch, {
      sound, reducedMotion, cheer, names: score.names, showTurn: showSketch, say: (text) => { says.textContent = text; },
    });
    return sketch;
  }, (problem) => {
    bringing = undefined;
    throw problem;
  });
  return bringing;
}

const isTable = () => Boolean(GAMES[chosen]?.is3D);
let playedWith;
function keep(game, state) {
  if (state) keepGame(game, { ...state, settings: playedWith });
  else dropGame(game);
}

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

const isShown = () => Math.min(pose.away, pose.rest) < 1;
const isLively = () => ['', 'shelf', 'setup', 'leaving'].includes(stage) || isShown();
function tick(time) {
  frame = 0;
  if (document.hidden || !isLively()) return;
  const passed = last ? Math.min(0.05, (time - last) / 1000) : 1 / 60;
  last = time;
  const held = tilt.read(passed);
  if (held) [look.toX, look.toY] = held;
  const wasShown = isShown();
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
  if (wasShown || isShown()) draw(time);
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
  song?.follow(LOBBY.includes(name));
  shelf.inert = name !== 'shelf';
  setup.hidden = name !== 'setup';
  relay.hidden = name !== 'relay';
  ending.hidden = name !== 'ending';
  Object.entries(places).forEach(([game, place]) => { place.hidden = game !== (isTable() ? 'board' : chosen) || !['playing', 'ending'].includes(name); });
  const isGrown = name === '' || name === 'leaving';
  pose.toRest = isGrown ? 0 : 1;
  pose.toAway = isGrown || name === 'shelf' ? 0 : 1;
  placeBoxes();
  stir();
  if (!isLively()) tilt.stop();
}

function showDuel({
  values, active, white, away, isButton = false,
} = {}) {
  if (white === undefined) delete duel.dataset.white;
  else duel.dataset.white = white;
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
    duelist.toggleAttribute('data-away', away === who);
  });
  const [one, other] = score.names;
  if (isButton) duel.setAttribute('aria-label', `Marcador: ${one} ${values[0]}, ${other} ${values[1]}. Ver cómo van en cada juego`);
  else duel.removeAttribute('aria-label');
}

function showTurn({
  mode, player, isSecond, pairs, tries, found, total, note, away,
}) {
  if (mode === 'solo') {
    showDuel();
    count.textContent = `${found} de ${total}, ${many(tries, 'intento', 'intentos')}`;
    return;
  }
  showDuel({ values: mode === 'versus' ? pairs : undefined, active: player, away });
  count.textContent = note ?? (mode === 'team' ? `${score.names[player]} ${isSecond ? 'busca la pareja' : 'destapa una'}` : '');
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
  mode, who, title, note = '', isBig = false, white, away,
}) {
  sign.hidden ||= !isBig;
  if (who === undefined) {
    count.textContent = '';
    sign.hidden = true;
    return;
  }
  if (mode === 'solo') showDuel();
  else showDuel({ active: who, white, away });
  const isWeb = who === 2;
  if (isBig) {
    count.textContent = '';
    showSign(who, title ?? (isWeb ? 'Le toca a la web' : mode === 'solo' ? 'Te toca' : `Le toca a ${score.names[who]}`), note);
    return;
  }
  count.textContent = note || (isWeb ? 'Le toca a la web' : mode === 'solo' ? 'Te toca' : '');
}

let placedText = '';
let asideText = '';
let hasClock = false;
function tellPuzzle(text, isNews) {
  if (isNews) says.textContent = text;
  placedText = text;
  showProgress();
}
function showProgress() {
  const text = hasClock ? `${clock(puzzle.spent)}, ${placedText}` : placedText;
  count.textContent = [text, asideText].filter(Boolean).join('. ');
}
function showPair({ note, away, values }) {
  asideText = note;
  showDuel({ values: values?.() ?? ['', ''], away });
  showProgress();
}
function showSketch({ who, note, away, values }) {
  showDuel({ active: who, values, away });
  count.textContent = note;
}
function runClock(value) {
  hasClock = value;
  clearInterval(ticking);
  if (value) ticking = setInterval(showProgress, 250);
}

function hangUp() {
  script?.flush();
  link?.close();
  [link, script] = [undefined, undefined];
}

function stopAll() {
  puzzle.stop();
  hangUp();
  [placedText, asideText] = ['', ''];
  cards.stop();
  four?.stop();
  sketch?.stop();
  table?.stop();
  moving.stop();
  runClock(false);
  sendGames();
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
  bring();
  tables.look();
}

function tellKept() {
  const [kept, ...others] = listKept(photos);
  if (!kept) return '';
  return others.length ? `${others.length + 1} a medias` : `A medias: ${kept.done} de ${kept.total}`;
}
const rivalOf = ({ seats }) => score.names[1 - seats.indexOf(tables.now.name)];
function tellFar(game) {
  const found = tables.find(game);
  if (!found || (found.over && found.seen.includes(tables.now.name))) return '';
  if (found.over) return 'Terminó';
  if (found.turn === null) return 'A medias';
  return found.seats[found.turn] === tables.now.name ? 'Te toca' : `Le toca a ${rivalOf(found)}`;
}
function markKept() {
  Object.entries(boxes).forEach(([game, box]) => {
    const text = tellFar(game) || (game === 'puzzle' ? tellKept() : readGame(game) && 'A medias');
    const badge = find('.box-badge', box);
    badge.hidden = !text;
    badge.textContent = text || '';
    box.setAttribute('aria-label', [GAMES[game].name, text].filter(Boolean).join('. '));
  });
}

async function bring() {
  const isNew = await bringGames();
  if (!isNew || !['shelf', 'setup'].includes(stage)) return;
  markKept();
  if (stage !== 'setup') return;
  offerKept();
  fields.querySelectorAll('.choice-photos label').forEach(markMade);
}
async function catchUp() {
  const [game, own, id] = [chosen, running, puzzle.id];
  const latest = () => (game === 'puzzle' ? listKept(photos).find((kept) => kept.id === id) : readGame(game));
  const before = latest()?.at;
  if (!before || !await bringGames() || own !== running || stage !== 'playing') return;
  const now = latest();
  if (now?.at === before) return;
  if (game === 'puzzle') puzzle.forget();
  if (!now) {
    backToSetup();
    tellGone();
  } else if (game === 'puzzle') playPuzzle({ mode: 'calm', count: String(now.size) }, now);
  else (PLAYS[game] ?? playTable)(now.settings, now);
}
async function newest(game) {
  await Promise.race([bringGames(), wait(PATIENCE)]);
  return game === 'puzzle' ? listKept(photos) : readGame(game);
}
function tellGone() {
  offerKept();
  markKept();
  tellTrouble('Esa partida ya se terminó o se quitó desde otro dispositivo.');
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

let picked;
let catalog;
let opening;
async function openCatalog() {
  opening ??= import('./rompecabezas/catalog-view.js').then(({ createCatalog }) => createCatalog(document.body, {
    sound,
    tone,
    reducedMotion,
    ours: () => [...photos].sort((one, other) => (other.date ?? '').localeCompare(one.date ?? '')),
    onPick(photo) {
      picked = photo;
      fetchPicture(photo.source, photo.page).catch(() => {});
      if (stage === 'setup' && chosen === 'puzzle') showPicked();
    },
  }));
  try {
    catalog = await opening;
    if (stage === 'setup' && chosen === 'puzzle') catalog.open();
  } catch (problem) {
    console.error(problem);
    opening = undefined;
    tellTrouble('El catálogo no se pudo abrir. Vuelve a intentarlo.');
  }
}
function showPicked() {
  const group = find('[data-field="photo"]', fields);
  find('.choice-photos', group).replaceWith(photoChoices('picked'));
  refreshSetup();
  find('.choice-photos', group).scrollLeft = 0;
  startButton.focus({ preventScroll: true });
}

function smallOf(photo, picture = new Image()) {
  if (photo.page) picture.crossOrigin = 'anonymous';
  picture.addEventListener('error', () => picture.removeAttribute('src'));
  return Object.assign(picture, { alt: '', loading: 'lazy', src: photo.small, width: Math.round((photo.width / photo.height) * 76), height: 76 });
}
const nameOf = (photo) => photo.title || readDay(photo.date)?.toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' });
const photoOf = ({ photo }) => (photo === 'picked' ? picked : offered[Number(photo)]);
function tellCount(now) {
  const photo = now.mode === 'calm' && photoOf(now);
  if (!photo) return '';
  const { columns, rows } = gridFor(Number(now.count), photo.width / photo.height);
  return columns * rows === Number(now.count) ? '' : `Con esta imagen salen ${columns * rows}, para que las piezas queden parejas.`;
}

function markMade(label) {
  const size = label.photo && madeOf(label.photo);
  find('.made', label)?.remove();
  if (!size) return;
  label.append(madeMark(size));
  find('span', label).textContent = `${nameOf(label.photo) || 'Foto sin título'}. Completado con ${size} piezas`;
}

function photoChoices(now) {
  const row = document.createElement('div');
  row.className = 'choice-photos';
  const offer = (value, photo, name) => {
    const label = radio('puzzle', 'photo', [value, name], now === value);
    label.append(smallOf(photo));
    label.photo = photo;
    markMade(label);
    return label;
  };
  const browse = document.createElement('button');
  Object.assign(browse, { type: 'button', className: 'choice-catalog', innerHTML: '<b>Catálogo</b><span>Pulpos, paisajes, flores y miles más</span>' });
  browse.addEventListener('click', () => {
    sound.wake();
    openCatalog();
  });
  const surprise = radio('puzzle', 'photo', ['surprise', 'Sorpresa'], now === 'surprise');
  surprise.className = 'choice-surprise';
  surprise.insertAdjacentHTML('beforeend', HEART);
  row.append(browse, ...(picked ? [offer('picked', picked, picked.title || 'La que elegiste')] : []), surprise, ...offered.map((photo, i) => offer(String(i), photo, nameOf(photo) || `Foto ${i + 1}`)));
  if (photos.length > FEW) {
    const other = document.createElement('button');
    Object.assign(other, { type: 'button', className: 'games-plain', textContent: 'Ver otras' });
    other.addEventListener('click', () => {
      offerPhotos();
      row.replaceWith(photoChoices('surprise'));
      refreshSetup();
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
    const last = score.choice(chosen, field.name);
    const now = field.options?.some(([value]) => value === last) || (last && !field.options) ? last : game.defaults[field.name];
    group.dataset.field = field.name;
    group.append(legend);
    if (field.isPhotos) {
      offerPhotos();
      group.append(photoChoices(picked ? 'picked' : 'surprise'));
      group.insertAdjacentHTML('beforeend', '<p class="choice-hint choice-credit"></p>');
      return group;
    }
    const options = document.createElement('div');
    options.className = 'choice';
    options.append(...field.options.map((option) => radio(chosen, field.name, option, option[0] === now)));
    group.append(options);
    if (field.tell || field.options.some(([, , hint]) => hint)) group.insertAdjacentHTML('beforeend', '<p class="choice-hint"></p>');
    return group;
  }));
  if (game.help) {
    const help = document.createElement('details');
    help.className = 'setup-help';
    help.innerHTML = '<summary>Cómo se juega</summary><ul></ul>';
    help.lastElementChild.append(...game.help.map((text) => Object.assign(document.createElement('li'), { textContent: text })));
    fields.append(help);
  }
  offerKept();
  tellTrouble('');
  refreshSetup();
}

function askTwice(button, onSure) {
  const rest = () => {
    delete button.dataset.sure;
    button.innerHTML = CROSS;
  };
  rest();
  button.addEventListener('blur', rest);
  button.addEventListener('click', () => {
    if (!('sure' in button.dataset)) {
      button.dataset.sure = '';
      button.textContent = '¿Quitar?';
      return;
    }
    sound.play('paper', 0.24, 0.4);
    rest();
    onSure();
  });
}
function offerKept() {
  find('.kept', fields)?.remove();
  if (chosen === 'puzzle') fields.prepend(...keptChoices());
  resumeButton.parentElement.hidden = chosen === 'puzzle' || !readGame(chosen);
  offerFar();
}
function offerFar() {
  const found = tables.find(chosen);
  const turn = tellFar(chosen);
  rejoinButton.parentElement.hidden = !turn;
  if (!turn) return;
  const isEnd = Boolean(found.over);
  rejoinButton.textContent = isEnd ? 'Ver cómo terminó' : `Seguir con ${rivalOf(found)}`;
  rejoinButton.setAttribute('aria-label', isEnd ? rejoinButton.textContent : `${rejoinButton.textContent}, en dos pantallas. ${turn}`);
  partButton.setAttribute('aria-label', `Quitar la partida con ${rivalOf(found)}`);
}

function tellTrouble(text) {
  const place = find('.setup-trouble');
  place.textContent = text;
  place.hidden = !text;
}

function keptChoices() {
  const all = listKept(photos);
  if (!all.length) return [];
  const group = document.createElement('section');
  group.className = 'kept';
  group.innerHTML = '<h3>A medias</h3><ul></ul>';
  group.lastElementChild.append(...all.map((kept) => {
    const { photo, done, total } = kept;
    const item = document.createElement('li');
    const name = nameOf(photo) || 'Foto sin título';
    item.innerHTML = '<button class="kept-game" type="button"><img alt=""><span></span><i></i></button><button class="kept-drop" type="button"></button>';
    const [resume, drop] = item.children;
    smallOf(photo, find('img', resume));
    find('span', resume).textContent = `${done} de ${total}`;
    resume.style.setProperty('--done', (done / total).toFixed(4));
    resume.setAttribute('aria-label', `Seguir ${name}: ${done} de ${total} piezas`);
    resume.addEventListener('click', async () => {
      sound.wake();
      const now = (await newest('puzzle')).find(({ id }) => id === kept.id);
      if (stage !== 'setup') return;
      const { place } = choices();
      if (now && place === 'far' && tables.now.isReady) askFar({ mode: 'calm', place, count: String(now.size) }, { photo: now.photo, kept: now });
      else if (now) playPuzzle({ mode: 'calm', count: String(now.size) }, now);
      else tellGone();
    });
    drop.setAttribute('aria-label', `Quitar ${name}, ${done} de ${total} piezas`);
    askTwice(drop, () => {
      dropPuzzle(kept.id);
      const next = item.nextElementSibling ?? item.previousElementSibling;
      item.remove();
      if (next) next.lastElementChild.focus({ preventScroll: true });
      else {
        group.remove();
        startButton.focus({ preventScroll: true });
      }
    });
    return item;
  }));
  return [group];
}

const choices = () => Object.fromEntries(new FormData(setup));
function refreshSetup() {
  let now = choices();
  GAMES[chosen].fields.filter(({ isOpen }) => isOpen).forEach(({ name, isOpen }) => {
    const options = [...fields.querySelectorAll(`[name="${name}"]`)];
    const open = options.filter((option) => isOpen(option.value, now));
    options.forEach((option) => { option.parentElement.hidden = !open.includes(option); });
    if (!open.some(({ checked }) => checked)) open.at(-1).checked = true;
  });
  now = choices();
  GAMES[chosen].fields.forEach(({ name, isFor, tell, isPhotos }) => {
    const group = find(`[data-field="${name}"]`, fields);
    const hint = find('.choice-hint', group);
    if (isFor) group.hidden = !isFor(now);
    if (isPhotos) {
      const photo = photoOf(now);
      writeCredit(hint, photo ?? {});
      dressBox(now.mode === 'calm' ? photo : undefined);
    } else if (hint) hint.textContent = tell ? tell(now) : find('input:checked', group)?.dataset.hint ?? '';
  });
  const title = find('.kept h3', fields);
  if (title) title.textContent = now.place === 'far' && PLACE.isFor(now) ? 'A medias: toca uno para seguirlo en dos pantallas' : 'A medias';
  if (stage === 'setup') placeBoxes();
}
fields.addEventListener('change', () => {
  sound.play('pick');
  tellTrouble('');
  isSure = false;
  refreshSetup();
});

let dressed;
async function dressBox(photo) {
  if (dressed === photo) return;
  dressed = photo;
  const lid = find('.box-lid', boxes.puzzle);
  const { lines, note } = GAMES.puzzle;
  let coat = coats.puzzle;
  if (photo) {
    const picture = await fetchPicture(photo.medium, photo.page).catch(() => null);
    if (dressed !== photo || !picture) return;
    coat = paintLid('puzzle', [picture], lines, note);
  }
  const top = [...lid.querySelectorAll('canvas')].at(-1);
  if (coat === top) return;
  top.after(coat);
  if (!reducedMotion.matches && stage === 'setup') await coat.animate({ opacity: [0, 1] }, { duration: 260, easing: 'ease-out' }).finished.catch(() => {});
  lid.querySelectorAll('canvas').forEach((some) => { if (some !== coat && dressed === photo) some.remove(); });
}

function choose(name) {
  if (stage !== 'shelf') return;
  chosen = name;
  isSure = false;
  sound.wake();
  sound.play('paper', 0.26, 0.5);
  count.textContent = '';
  setup.hidden = false;
  if (isTable()) rehearse(name);
  else if (name === 'sketch') bringSketch().catch(() => {});
  else if (name === 'puzzle') wait(REHEARSING).then(() => { if (stage === 'setup' && chosen === name) puzzle.prepare(); });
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

function backToSetup(text = '') {
  running += 1;
  stopAll();
  count.textContent = '';
  delete boxes[chosen].dataset.open;
  if (chosen === 'puzzle') fillSetup();
  tellTrouble(text);
  go('setup');
  startButton.focus({ preventScroll: true });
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

function finish({ title, text, main, look: lookText, onAgain, figures = [], photo = {} }) {
  find('#ending-title').textContent = title;
  writeCredit(find('.ending-credit'), photo);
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

async function unpack(photo) {
  const own = running;
  const slow = setTimeout(() => { if (own === running && stage === 'opening') count.textContent = 'Trayendo la imagen…'; }, SLOW);
  try {
    return await openBox(fetchPicture(photo.source, photo.page));
  } catch (problem) {
    if (own !== running) return undefined;
    if (!(problem instanceof Trouble)) console.error(problem);
    backToSetup(problem instanceof Trouble ? problem.message : 'La imagen no se pudo abrir. Prueba con otra.');
    return undefined;
  } finally {
    clearTimeout(slow);
  }
}
const largerOf = (photo, total) => (photo.large && photo.large !== photo.source && total >= LARGE && Math.min(window.innerWidth, window.innerHeight) >= 600 ? fetchPicture(photo.large, true) : undefined);

function showMade(result, photo, picture, onAgain) {
  const { isNew, before } = score.isBest(`puzzle-${result.size}`, Math.round(result.time));
  const day = readDay(photo.date)?.toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' });
  const told = isNew ? 'Es su mejor tiempo.' : before ? `Su mejor tiempo es ${clock(before)}.` : '';
  const figure = memory(photo.page ? { ...photo, text: `${photo.credit ? `Foto de ${photo.credit}, en` : 'Está en'} Wikimedia Commons.` } : photo, picture);
  if (picked?.id === photo.id) picked = undefined;
  finish({
    title: photo.title || day || 'Completo',
    text: [photo.title && day && `${day}.`, `${result.count} piezas en ${clock(result.time)}.`, told].filter(Boolean).join(' '),
    main: photo.page ? 'Elegir otra' : 'Otra foto',
    look: photo.text && !photo.isSample ? 'Leer la historia' : 'Ver la foto',
    onAgain: () => {
      if (!photo.page || (link && link.match.id !== finished)) {
        onAgain();
        return;
      }
      backToSetup();
      openCatalog();
    },
    figures: [figure],
    photo,
  });
  return figure;
}

async function playPuzzle(settings, kept) {
  if (link) {
    playPair(settings, kept);
    return;
  }
  running += 1;
  const own = running;
  const total = Number(settings.count);
  if (settings.mode === 'race' && !kept) {
    race(total);
    return;
  }
  const photo = kept?.photo ?? photoOf(settings) ?? surprise(1)[0];
  const picture = await unpack(photo);
  if (own !== running || !picture) return;
  navigator.storage?.persist?.().catch(() => {});
  go('playing');
  showDuel();
  const playing = puzzle.play({
    photo, picture, count: kept?.size ?? total, from: center(), kept, isKept: true, larger: largerOf(photo, kept?.total ?? total),
  });
  places.puzzle.querySelector('canvas').focus({ preventScroll: true });
  const result = await playing;
  if (own !== running || !result) return;
  const figure = showMade(result, photo, picture, () => playPuzzle({ ...settings, photo: 'surprise', count: String(result.size) }));
  await cheerFor(figure.firstElementChild, result.box);
}

function dealPuzzle({ count: size }, first, { photo = surprise(1)[0], kept } = {}) {
  const { columns, rows } = kept ?? gridFor(Number(size), photo.width / photo.height);
  return beginTable({
    photo: photo.page ? photo : keyOf(photo), size: Number(size), columns, rows, seed: kept?.seed ?? 1 + Math.floor(Math.random() * 2e9), kept,
  });
}

async function playPair({ mode }, match) {
  running += 1;
  const own = running;
  const { kept: begun, tools } = script;
  const photo = typeof begun.photo === 'string' ? (await photosFor([begun.photo]))[0] : begun.photo;
  if (own !== running) return;
  if (!photo) {
    tellLost('puzzle');
    return;
  }
  const picture = await unpack(photo);
  if (own !== running || !picture) return;
  const total = begun.columns * begun.rows;
  const { over } = link.match;
  if (over && mode === 'race') {
    showRace(photo, picture, match, over);
    return;
  }
  if (over) {
    showPairMade({ size: begun.size, count: total, time: begun.spent }, photo, picture, match);
    return;
  }
  if (mode === 'race') {
    raceFar(photo, picture, match);
    return;
  }
  go('playing');
  tools.showTurn({ who: tools.seat, note: '', isBig: true });
  const playing = puzzle.play({
    photo, picture, count: begun.size, from: center(), far: { ...tools }, larger: largerOf(photo, total),
  });
  places.puzzle.querySelector('canvas').focus({ preventScroll: true });
  const result = await untilBroken(playing);
  if (own !== running || !result || isBroken(result)) return;
  showPairMade(result, photo, picture, match);
}
function showPairMade(result, photo, picture, match) {
  countWin('puzzle', 'calm', undefined, match);
  const figure = showMade(result, photo, picture, rematch);
  waitRematch();
  showDuel();
  cheerFor(figure.firstElementChild, result.box);
}

async function meet({ shared, seat, friend }, total) {
  const own = running;
  const isReady = (who) => Boolean(shared.read()[`r${who}`]);
  const [title, text, button] = [find('#relay-title'), find('p', relay), find('button', relay)];
  const told = `${total} piezas de la misma foto, los dos a la vez. Gana quien termine primero.`;
  relay.dataset.who = seat;
  find('.relay-heart').innerHTML = HEART;
  title.textContent = 'Carrera';
  const both = new Promise((resolve) => {
    const refresh = () => {
      text.textContent = isReady(1 - seat) && !isReady(seat) ? `${told} ${friend} ya tocó «Listo».` : told;
      button.disabled = isReady(seat);
      button.textContent = isReady(seat) ? `Falta que ${friend} toque «Listo»` : 'Listo';
      if (isReady(0) && isReady(1)) resolve();
    };
    shared.follow({ changed: refresh });
    button.onclick = () => {
      sound.wake();
      shared.put({ [`r${seat}`]: 1 });
      refresh();
    };
    refresh();
  });
  go('relay');
  button.focus({ preventScroll: true });
  const problem = await untilBroken(both);
  button.onclick = null;
  button.disabled = false;
  if (own !== running || problem) return problem ?? undefined;
  button.hidden = true;
  text.textContent = '';
  for (let i = 3; i && own === running; i -= 1) {
    title.textContent = i;
    sound.play('pick');
    if (!reducedMotion.matches) title.animate({ scale: [1.6, 1], opacity: [0, 1] }, { duration: 260, easing: 'cubic-bezier(.2, 0, 0, 1)' });
    await wait(COUNTING);
  }
  button.hidden = false;
  button.textContent = 'Empezar';
  return undefined;
}

async function raceFar(photo, picture, match) {
  const own = running;
  const { tools } = script;
  const { shared, seat } = tools;
  const { columns, rows, seed, size } = shared.read();
  const total = columns * rows;
  const mine = `b${seat}`;
  const doneOf = (who) => shared.read()[`b${who}`]?.done ?? 0;
  const tell = () => tools.showTurn({
    who: seat, note: '', isBig: true, values: () => [doneOf(0), doneOf(1)],
  });
  tell();
  if (!shared.read()[mine]) {
    const problem = await meet(tools, total);
    if (own !== running || (problem && isBroken(problem))) return;
  }
  go('playing');
  runClock(true);
  tell();
  let isBeaten = false;
  shared.follow({
    changed(flat) {
      tell();
      if (!shared.isEnded || flat[mine]?.time || isBeaten) return;
      isBeaten = true;
      runClock(false);
      puzzle.complete();
    },
  });
  const begun = shared.read()[mine];
  if (!begun) shared.put({ [mine]: { done: 0, spent: 0 } });
  const playing = puzzle.play({
    photo, picture, count: size, from: center(), lots: { columns, rows, seed }, kept: begun?.groups && begun,
    store: ({ done, spent, home, groups, box }) => shared.put({ [mine]: { columns, rows, seed, done, spent, home, groups, box } }),
    onDone: (time) => shared.end({ [mine]: { done: total, time: Math.round(time) } }, seat),
  });
  places.puzzle.querySelector('canvas').focus({ preventScroll: true });
  const result = await untilBroken(playing);
  runClock(false);
  if (own !== running || !result || isBroken(result)) return;
  if (!shared.isEnded) await Promise.race([script.failure, new Promise((resolve) => { shared.follow({ changed: () => { if (shared.isEnded) resolve(); } }); })]);
  if (own !== running) return;
  showRace(photo, picture, match, { winner: shared.winner ?? seat }, result.box);
}
function showRace(photo, picture, match, { winner }, box) {
  const now = script.tools.shared.read();
  const total = now.columns * now.rows;
  const missing = Math.max(1, total - (now[`b${1 - winner}`]?.done ?? 0));
  countWin('puzzle', 'versus', winner, match);
  const figure = memory(photo, picture);
  finish({
    title: `Gana ${score.names[winner]}`,
    text: [`${total} piezas en ${clock(now[`b${winner}`]?.time ?? 0)}.`, `A ${score.names[1 - winner]} le ${missing === 1 ? 'faltaba una' : `faltaban ${missing}`}.`].join(' '),
    main: 'Revancha',
    look: photo.text && !photo.isSample ? 'Leer la historia' : 'Ver la foto',
    onAgain: rematch,
    figures: [figure],
    photo,
  });
  waitRematch();
  showDuel({ values: score.wins });
  cheerFor(figure.firstElementChild, box);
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

async function playCards(settings, kept) {
  running += 1;
  const own = running;
  const { mode, kind } = settings;
  const past = link ? script.kept : kept;
  const pairs = past ? await photosFor([...new Set(past.cards.map(([key]) => key))])
    : choosePairs(inCompany(photos), Number(settings.count), kind === 'moment');
  if (own !== running) return;
  if (!pairs.every(Boolean)) {
    tellLost('cards');
    return;
  }
  const isFirst = stage === 'setup';
  const ready = Promise.race([Promise.allSettled(pairs.map((photo) => loadPicture(photo.medium ?? photo.small))), wait(5000)]);
  if (isFirst) await openBox(ready);
  else await ready;
  if (own !== running) return;
  const first = mode === 'solo' ? 0 : starter;
  begin('cards', settings, kept);
  const result = await untilBroken(cards.play({
    photos: pairs, mode, kind, from: center(), first, kept: past, tools: script?.tools, keep: script?.tools.keep ?? ((state) => keep('cards', state)),
  }));
  if (own !== running || !result || isBroken(result)) return;
  const replay = () => (link ? rematch() : playCards(settings));
  if (mode === 'versus') {
    const winner = winnerOf(result.pairs);
    countWin('cards', mode, winner, kept);
    finish({
      title: winner === undefined ? 'Empate' : `Gana ${score.names[winner]}`,
      text: winner === undefined ? `${many(result.pairs[0], 'pareja', 'parejas')} cada quien. Se decide con un beso.` : `${many(result.pairs[winner], 'pareja', 'parejas')} contra ${result.pairs[1 - winner]}.`,
      main: 'Revancha', look: 'Ver las fotos', onAgain: replay,
    });
    waitRematch();
    showDuel({ values: score.wins });
    celebrate(winner);
    return;
  }
  countWin('cards', mode, undefined, kept);
  const { isNew, before } = score.isBest(`cards-${mode}-${kind}-${result.total}`, result.tries);
  const told = isNew ? 'Es la mejor marca.' : before ? `La mejor marca es ${before}.` : '';
  finish({
    title: mode === 'team' ? 'Buen equipo' : 'Las encontraste todas',
    text: `${result.total} parejas en ${result.tries} intentos. ${told}`.trim(),
    main: 'Otra vez', look: 'Ver las fotos', onAgain: replay,
  });
  waitRematch();
  if (mode === 'solo') showDuel();
  else showDuel({ values: score.wins });
  celebrate();
}

async function photosFor(keys) {
  const find = () => keys.map((key) => findPhoto(key, photos));
  if (find().every(Boolean)) return find();
  photos = await readPhotos(data.fotos).catch(() => photos);
  return find();
}
function tellLost(game) {
  const isFar = Boolean(link);
  if (isFar) hangUp();
  else keep(game);
  if (stage !== 'setup') backToSetup();
  offerKept();
  markKept();
  tellTrouble(`Una foto de esa partida ya no está en el álbum. ${isFar ? 'Quítenla y empiecen' : 'Empieza'} una nueva.`);
}

function winnerTitle(mode, winner) {
  if (winner === undefined) return 'Empate';
  if (mode === 'versus') return `Gana ${score.names[winner]}`;
  if (winner !== 0) return 'Ganó la web';
  return mode === 'team' ? 'Le ganaron a la web' : 'Le ganaste a la web';
}

async function playFour(settings, kept) {
  running += 1;
  const own = running;
  const { mode, level } = settings;
  const past = link ? script.kept : kept;
  const photo = (past && (await photosFor([past.photo]))[0]) ?? surprise(1)[0];
  if (own !== running) return;
  const ready = loadPicture(photo.source);
  const picture = stage === 'setup' ? await openBox(ready) : await ready;
  if (own !== running || !picture) return;
  const first = past?.first ?? starter;
  const store = script?.tools.keep ?? ((state) => keep('four', state));
  begin('four', settings, kept);
  const result = await untilBroken(four.play({
    picture, mode, level, first, kept: past, tools: script?.tools, keep: (state) => store(state && { ...state, photo: past?.photo ?? keyOf(photo) }),
  }));
  if (own !== running || !result || isBroken(result)) return;
  const { winner, count: discs, box } = result;
  const isWon = winner === 0 || (winner === 1 && mode === 'versus');
  const day = readDay(photo.date)?.toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' });
  const hidden = photo.title ? `La foto escondida: ${photo.title}${day ? `, ${day}` : ''}.` : day ? `La foto escondida es del ${day}.` : '';
  countWin('four', mode, winner, kept);
  const figure = memory(photo, picture);
  finish({
    title: winnerTitle(mode, winner),
    text: [winner === undefined ? 'El tablero se llenó sin cuatro seguidas.' : `Cuatro seguidas con ${discs} fichas.`, hidden].filter(Boolean).join(' '),
    main: 'Revancha',
    look: photo.text && !photo.isSample ? 'Leer la historia' : 'Ver la foto',
    onAgain: () => (link ? rematch() : playFour(settings)),
    figures: [figure],
  });
  waitRematch();
  if (mode === 'solo') showDuel();
  else showDuel({ values: score.wins });
  const print = figure.firstElementChild;
  const edge = 1 + EDGE * 2;
  await land(print, { ...box, left: box.left - (box.width * (edge - 1)) / 2, top: box.top - (box.height * (edge - 1)) / 2, width: box.width * edge, height: box.height * edge }, true);
  if (own === running && stage === 'ending' && !view.isOpen) enliven(print);
}

const dealSketch = async (settings, first) => (await import('./dibujo/rules-sketch.js')).beginSketch(settings, first, data.palabras, Math.random);
async function playSketch(settings, kept) {
  running += 1;
  const own = running;
  const past = link ? undefined : kept;
  const work = Promise.all([bringSketch(), past ?? (link ? undefined : dealSketch(settings, starter))]);
  const [, flat] = (stage === 'setup' ? await openBox(work).catch((problem) => tellBroken(problem, own)) : await work) ?? [];
  if (own !== running || !sketch) return;
  begin('sketch', settings, kept);
  const result = await untilBroken(sketch.play({ flat, tools: script?.tools, keep: (state) => keep('sketch', state) }));
  if (own !== running || !result || isBroken(result)) return;
  if (!link) keep('sketch');
  showSketches(result, settings, kept);
}
function tellBroken(problem, own) {
  console.error(problem);
  if (own === running) backToSetup('El juego no se pudo abrir. Vuelve a intentarlo.');
}
function showSketches(result, settings, kept) {
  const {
    mode, winner, works, hits, rounds, total, points,
  } = result;
  const most = rounds * 3;
  countWin('sketch', mode, winner, kept);
  const { isNew, before } = mode === 'team' ? score.isBest(`sketch-${settings.level}-${settings.rounds}-${settings.time}`, most - total) : {};
  const told = isNew ? 'Es su mejor marca.' : before === undefined ? '' : `Su mejor marca es ${most - before}.`;
  finish({
    title: mode === 'team' ? (hits === rounds ? 'Se entienden sin hablar' : hits ? 'Buen equipo' : 'Arte incomprendido') : winner === undefined ? 'Empate' : `Gana ${score.names[winner]}`,
    text: mode === 'team' ? `${hits === rounds ? 'Adivinaron todos los dibujos' : `Adivinaron ${hits} de ${rounds} dibujos`} y juntaron ${many(total, 'corazón', 'corazones')} de ${most}. ${told}`.trim()
      : winner === undefined ? `${many(points[0], 'corazón', 'corazones')} cada quien.` : `${many(points[winner], 'corazón', 'corazones')} contra ${points[1 - winner]}.`,
    main: mode === 'team' ? 'Otra vez' : 'Revancha',
    look: 'Ver los dibujos',
    onAgain: () => (link ? rematch() : playSketch(settings)),
    figures: sketch.prints(works),
  });
  waitRematch();
  showDuel({ values: score.wins });
  if (!reducedMotion.matches) {
    [...prints.children].forEach((figure, i) => figure.animate(
      { opacity: [0, 1], translate: ['0 22px', '0 0'], rotate: [`${(i % 3) * 5 - 5}deg`, '0deg'] },
      { duration: 380, delay: 60 + i * 70, easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'backwards' },
    ));
  }
  if (hits) celebrate(winner);
}

function begin(game, settings, kept) {
  playedWith = settings;
  if (!kept) {
    starter = 1 - starter;
    keep(game);
  }
  go('playing');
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
  const first = link ? kept.first : starter;
  begin(game, settings, kept);
  const result = await untilBroken(table.play(game, {
    mode, level, first, settings, kept: script ? script.kept : kept, link, tools: script?.tools, data, photos: spread(inCompany(photos)).filter(({ video }) => !video), pictures: pictures.filter(Boolean),
  }));
  if (own !== running || !result || isBroken(result)) return;
  if (!link) keep(game);
  const {
    winner, at, title, mark, markOf,
  } = result;
  let { text } = result;
  if (mark) {
    const { isNew, before } = score.isBest([game, mode, markOf].filter(Boolean).join('-'), -mark);
    const own = mode === 'solo' ? 'tu' : 'su';
    text += isNew ? ` Es ${own} mejor marca.` : before ? ` ${own === 'tu' ? 'Tu' : 'Su'} mejor marca es ${Math.abs(before)}.` : '';
  }
  if (result.time) {
    const isAlone = mode === 'solo';
    const { isNew, before } = result.isClean ? score.isBest([game, 'time', result.timeOf].join('-'), result.time) : {};
    text += ` ${isAlone ? 'Tardaste' : 'Tardaron'} ${clock(result.time)}, ${result.aid}.`;
    if (isNew) text += ` Es ${isAlone ? 'tu' : 'su'} mejor tiempo.`;
    else if (before) text += ` ${isAlone ? 'Tu' : 'Su'} mejor tiempo es ${clock(before)}.`;
  }
  const isWon = winner === 0 || (winner === 1 && mode === 'versus');
  countWin(game, mode, winner, kept);
  finish({
    title: title ?? winnerTitle(mode, winner),
    text,
    main: result.again ?? 'Revancha',
    look: result.look ?? 'Ver el tablero',
    onAgain: () => (link ? rematch() : playTable(settings)),
  });
  waitRematch();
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

const untilBroken = (playing) => (script ? Promise.race([playing, script.failure]) : playing);
function isBroken({
  isGone, isStale, isClash, by, match,
}) {
  if (isGone) {
    backToSetup(by === tables.now.name ? 'Quitaste esta partida desde otro dispositivo.' : 'Esta partida ya no está: se quitó desde la otra pantalla.');
    offerKept();
  } else if (isStale) comeBack(chosen, isClash);
  else if (match) playFar(match);
  return Boolean(isGone || isStale || match);
}
async function comeBack(game, isClash) {
  const own = running;
  const now = Date.now();
  if (isClash) clashes = [...clashes, now].filter((at) => at > now - CALM);
  if (isClash && clashes.length > STUMBLES) {
    backToSetup('Las dos pantallas no se ponen de acuerdo. Vuelvan a cargar la página en las dos y sigan donde iban.');
    return;
  }
  const { match } = await tables.order('join', { game }).catch(() => link);
  if (own !== running) return;
  if (match) playFar(match);
  else isBroken({ isGone: true });
}

function countWin(game, mode, winner, match) {
  const isVersus = mode === 'versus';
  script?.finish(winner);
  if (link) countFar(game, match.id, isVersus && winner < 2 ? winner : undefined);
  else if (isVersus && winner < 2) score.win(game, winner);
}
function countFar(game, id, winner = null) {
  finished = id;
  [...link.match.results.filter((some) => some.id !== id), { id, winner }].forEach((some) => {
    const note = `${some.id}/contada`;
    if (tables.hasNote(note)) return;
    tables.addNote(note);
    if (some.winner !== null) score.win(game, some.winner);
  });
}

function playFar(match) {
  hangUp();
  link = createLink(match);
  if ('base' in match) {
    script = (GAMES[match.game].isTogether?.(match.settings) ? createShared : createScript)(link, {
      names: score.names, showTurn: { cards: showTurn, puzzle: showPair, sketch: showSketch }[chosen] ?? showSideTurn, say: (text) => { says.textContent = text; }, sound, mode: match.settings.mode,
    });
  }
  return (PLAYS[match.game] ?? playTable)(match.settings, match);
}

async function dealFar(game, settings, first, more) {
  const {
    deal, isOpen, isTogether, is3D,
  } = GAMES[game];
  if (!DUELS.includes(game)) return { turn: isOpen?.(settings) || isTogether?.(settings) ? null : first, state: deal ? await deal(settings, first, more) : is3D ? await table.deal(game, settings, first) : undefined };
  const { rules } = await table.prepare(game);
  const state = rules.begin({ first });
  return {
    state, turns: 0, played: [], turn: rules.seatOf?.(state, state.side) ?? state.side,
  };
}
async function startFar(settings, { first, replaces, ...more }) {
  const [own, game] = [running, chosen];
  startButton.disabled = true;
  againButton.disabled = true;
  try {
    const { match } = await tables.order('start', {
      game, first, replaces, settings, seats: seatPeople(tables.now.people, score.names), ...await dealFar(game, settings, first, more),
    });
    if (own !== running || chosen !== game) return;
    tables.learn(game, match);
    if (more.kept && match.settings.count === settings.count && match.state?.seed === more.kept.seed) dropPuzzle(more.kept.id);
    playFar(match);
  } catch (problem) {
    if (own !== running || chosen !== game) return;
    if (stage !== 'setup') backToSetup();
    tellTrouble(problem.message);
  } finally {
    startButton.disabled = false;
    againButton.disabled = false;
  }
}

function askFar(settings, more) {
  const found = tables.find(chosen);
  if (found && !found.over && !isSure) {
    isSure = true;
    tellTrouble('Ya tienen una partida a medias en dos pantallas. Toca otra vez para empezar otra y quitar esa.');
    return;
  }
  starter = 1 - starter;
  startFar(settings, { ...more, first: starter, replaces: found?.id });
}

let finished;
function waitRematch() {
  if (!link) return;
  link.follow(offerRematch);
  offerRematch();
}
function offerRematch() {
  if (stage !== 'ending' || link.match.id === finished) return;
  const isCalm = link.match.settings.mode === 'calm';
  find('.ending-text').textContent = `${rivalOf(link.match)} ${isCalm ? 'abrió otro rompecabezas' : 'quiere la revancha'}.`;
  againButton.textContent = isCalm ? 'Armarlo también' : 'Jugar la revancha';
}
function rematch() {
  const { match } = link;
  if (match.id === finished) startFar(match.settings, { first: 1 - match.first, replaces: finished });
  else playFar(match);
}

async function enterFar(game) {
  if (!GAMES[game]?.fields.includes(PLACE) || (link && chosen === game)) return;
  if (dialog.open) dialog.close();
  if (view.isOpen) view.close();
  catalog?.close();
  if (stage !== 'setup' || chosen !== game) {
    if (stage !== 'shelf') showShelf();
    choose(game);
  }
  const own = running;
  const [answer] = await Promise.all([
    tables.order('join', { game }).catch((problem) => ({ problem })), wait(reducedMotion.matches ? 0 : ARRIVING),
  ]);
  if (own !== running || stage !== 'setup' || chosen !== game) return;
  if (answer.match) playFar(answer.match);
  else {
    if (!answer.problem) tables.learn(game, null);
    offerKept();
    tellTrouble(answer.problem?.message ?? 'Esa partida ya no está: se quitó desde la otra pantalla.');
  }
}

function celebrate(winner) {
  sound.play('arrive');
  const { x, y } = center();
  cheer({ x, y, wide: 300, count: 40, force: 1.4, coat: winner === 1 ? 'chrome' : 'pink' });
  if (winner === undefined) cheer({ x, y, wide: 300, count: 20, force: 1.4, coat: 'chrome' });
}

const PLAYS = {
  puzzle: playPuzzle, cards: playCards, four: playFour, sketch: playSketch,
};
setup.addEventListener('submit', (event) => {
  event.preventDefault();
  if (stage !== 'setup') return;
  sound.wake();
  const settings = choices();
  const { photo, ...lasting } = settings;
  tellTrouble('');
  score.choose(chosen, lasting);
  if (settings.place === 'far' && PLACE.isFor(settings)) askFar(lasting, chosen === 'puzzle' ? { photo: photoOf(settings) } : undefined);
  else (PLAYS[chosen] ?? playTable)(settings);
});
resumeButton.addEventListener('click', async () => {
  sound.wake();
  const game = chosen;
  const kept = await newest(game);
  if (stage !== 'setup' || chosen !== game) return;
  if (kept) (PLAYS[game] ?? playTable)(kept.settings, kept);
  else tellGone();
});
askTwice(dropButton, () => {
  dropGame(chosen);
  offerKept();
  markKept();
  startButton.focus({ preventScroll: true });
});
rejoinButton.addEventListener('click', () => {
  sound.wake();
  enterFar(chosen);
});
askTwice(partButton, () => {
  const [game, found] = [chosen, tables.find(chosen)];
  tables.order('drop', { game, id: found?.id }).then(() => tables.learn(game, null), (problem) => { if (chosen === game) tellTrouble(problem.message); });
  startButton.focus({ preventScroll: true });
});
const stopFollowing = tables.follow(() => {
  if (stage === 'shelf') markKept();
  if (stage !== 'setup') return;
  offerFar();
  refreshSetup();
});
window.addEventListener('room:visit', ({ detail }) => enterFar(detail.replace('mesa-', '')));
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
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !dialog.open && !catalog?.isOpen && !view.isOpen && !sketch?.isOpen && stage !== 'shelf') leave(); });

['pointerup', 'touchend', 'click', 'keydown'].forEach((name) => window.addEventListener(name, () => song?.wake(), { capture: true, passive: true }));
window.addEventListener('room:rest', () => song?.follow(false, RESTING));

window.tidyRoom = async () => {
  running += 1;
  stopAll();
  table?.empty();
  if (dialog.open) dialog.close();
  catalog?.close();
  chosen = undefined;
  games.classList.remove('is-awake');
  Object.assign(look, { toX: 0, toY: 0 });
  if (pose.away > 0.5) pose.rest = 0.6;
  go('leaving');
  await wait(reducedMotion.matches ? 0 : 640);
};

async function buildBoxes(pictures) {
  const shown = Object.entries(GAMES).filter(([, { is3D, needs3D }]) => has3D || !(is3D || needs3D));
  for (const [name, { name: title, lines, note, pictures: own = [] }] of shown) {
    const box = document.createElement('button');
    box.type = 'button';
    box.className = 'box';
    box.dataset.game = name;
    box.style.setProperty('--coat', sideOf(name));
    box.setAttribute('aria-label', title);
    box.innerHTML = `<span class="box-body">
      <span class="box-tray"></span>
      <span class="box-lid"><i data-side="top"></i><i data-side="right"></i><i data-side="bottom"></i><i data-side="left"></i></span>
    </span><span class="box-badge" hidden></span>`;
    coats[name] = paintLid(name, own.map((which) => pictures[which]), lines, note);
    find('.box-lid', box).prepend(coats[name]);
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
    const { createGamePad } = await import('./base/game-pad.js');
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
  tables.start().then(() => { if (asked && tables.find(asked)) enterFar(asked); });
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
    sendGames({ isLast: true });
    return;
  }
  stir();
  if (stage === 'playing' && !link) catchUp();
  else if (['shelf', 'setup'].includes(stage)) bring();
});
window.addEventListener('pagehide', () => {
  sendGames({ isLast: true });
  hangUp();
  stopFollowing();
});

const [, asked] = location.hash.match(/^#mesa-([a-z]+)$/) ?? [];
go('');
await requireInside();
data = await readData();
photos = await readPhotos(data.fotos);
score = createScore(data.nombres);
if (data.cancionJuegos) song = createShelfSong(data.cancionJuegos, { voice: holder?.voice, onHush: volumeButton.block });
four = createFour(places.four, {
  sound, reducedMotion, cheer, names: score.names, showTurn: showSideTurn, say: (text) => { says.textContent = text; },
});
table = createTable(places.board, {
  sound, reducedMotion, cheer, names: score.names, showTurn: showSideTurn, say: (text) => { says.textContent = text; }, keep, signEnd,
});
const lids = spread(photos).filter(({ video }) => !video);
const faces = lids.length > 2 ? lids : inCompany(photos);
const [pictures] = await Promise.all([
  Promise.all([1, 2, 4].map((i) => loadPicture(faces[i % faces.length].medium))),
  buildPad(),
  Promise.race([bringGames(), wait(PATIENCE * 2)]),
  ...['400 24px "Archivo Black"', '600 24px Bricolage', 'italic 400 24px "Instrument Serif"'].map((face) => document.fonts.load(face)),
]);
await buildBoxes(pictures);
if (!photos.some(hasMoment)) GAMES.cards.fields = GAMES.cards.fields.filter(({ name }) => name !== 'kind');
if (holder) games.classList.toggle('is-grown', 'grown' in holder.dataset);
draw(performance.now());
games.classList.add('is-ready');
stir();
if (holder && 'grown' in holder.dataset) window.addEventListener('room:shown', wake, { once: true });
else wake();
if (holder) requestAnimationFrame(() => window.parent.dispatchEvent(new Event('room:ready')));
