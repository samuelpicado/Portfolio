import { seatPeople, tables } from '../comun/far-tables.js';
import { readData } from '../comun/photos.js';

const GAMES = {
  chess: 'ajedrez', draughts: 'damas', reversi: 'reversi', mancala: 'mancala', parchis: 'parchís', path: 'Nuestro camino', domino: 'dominó', fleet: 'batalla naval', tower: 'jenga', twentyone: '21', monopoly: 'Monopoly', culprit: 'Descubre al asesino', room: 'La habitación cerrada', golf: 'minigolf', pool: 'billar de corazones', sketch: 'Tú dibujas, yo adivino', cards: 'memorama', four: 'cuatro en línea', puzzle: 'rompecabezas',
};
const LASTS = 14000;
const ENTERING = { duration: 340, easing: 'cubic-bezier(.2, 0, 0, 1)', fill: 'backwards' };
const LEAVING = { duration: 150, easing: 'ease-out', fill: 'forwards' };

export async function setupInvitation({
  card, place, sound, visit,
}) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const [title, text, goButton, laterButton] = ['b', 'p span', '[data-act="go"]', '[data-act="later"]'].map((query) => card.querySelector(query));
  let names = [];
  let shown;
  let resting = 0;

  const noteOf = ({ id, step, over }) => `${id}/${over ? 'fin' : step}`;
  function describe(table) {
    const {
      id, game, seats, turn, step, over, seen, by, isMet = step > 1,
    } = table;
    const seat = seats.indexOf(tables.now.name);
    const name = seatPeople(tables.now.people, names).map((_, i) => names[i] ?? seats[i])[1 - seat];
    const play = GAMES[game];
    if (place.hidden || !play || seat < 0 || game === tables.playing || tables.hasNote(noteOf(table))) return undefined;
    if (over) return seen.includes(seats[seat]) ? undefined : { title: `Terminó la partida de ${play}`, text: `Mira cómo quedó con ${name}`, go: 'Ver' };
    if (by === seat) return undefined;
    if (!isMet && !tables.hasNote(id)) return { title: `${name} te invita a jugar`, text: `${play[0].toUpperCase()}${play.slice(1)}, en dos pantallas`, go: 'Jugar', isInvite: true };
    return turn === seat ? { title: `Te toca en ${play}`, text: `${name} ya movió`, go: 'Ir a la mesa' } : undefined;
  }

  async function hide() {
    if (!shown) return;
    clearTimeout(resting);
    shown = undefined;
    card.inert = true;
    await card.animate({ opacity: 0, ...(!reducedMotion.matches && { translate: '0 -12px' }) }, LEAVING).finished.catch(() => {});
    if (!shown) card.hidden = true;
  }

  function show(table, words) {
    const note = noteOf(table);
    const isSame = shown?.note === note;
    shown = { ...table, note, isInvite: words.isInvite };
    if (isSame) return;
    clearTimeout(resting);
    if (!words.isInvite) resting = setTimeout(dismiss, LASTS);
    [title.textContent, text.textContent, goButton.textContent] = [words.title, words.text, words.go];
    laterButton.textContent = words.isInvite ? 'Ahora no' : 'Luego';
    card.getAnimations().forEach((animation) => animation.cancel());
    card.hidden = false;
    card.inert = false;
    card.animate(reducedMotion.matches ? { opacity: [0, 1] } : { opacity: [0, 1], translate: ['0 -1.6rem', '0 0'], scale: [0.96, 1] }, ENTERING);
    if (!reducedMotion.matches) card.querySelector('svg').animate({ scale: [1, 1.32, 1, 1.22, 1] }, { duration: 820, delay: 260, easing: 'ease-in-out' });
    sound.play('beat');
    if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.([14, 110, 22]);
  }

  function dismiss() {
    if (!shown) return;
    const { note, id, game, isInvite } = shown;
    tables.addNote(note);
    if (isInvite) {
      tables.addNote(id);
      tables.order('feel', { game, id, touch: { isLater: true } }).catch(() => {});
    }
    hide().then(consider);
  }

  function consider() {
    const [first] = tables.now.games.map((table) => [table, describe(table)]).filter(([, words]) => words).sort(([one], [other]) => other.at - one.at);
    if (first) show(...first);
    else hide();
  }

  goButton.addEventListener('click', () => {
    if (!shown) return;
    const { game, note } = shown;
    tables.addNote(note);
    hide();
    visit(game);
  });
  laterButton.addEventListener('click', dismiss);
  card.addEventListener('keydown', (event) => { if (event.key === 'Escape') dismiss(); });

  names = (await readData()).nombres ?? [];
  tables.follow(consider);
  await tables.start();
  consider();
}
