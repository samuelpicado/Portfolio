import { createMoving } from '../../comun/moving.js';
import { keyOf, movesOf, readDay } from '../../comun/photos.js';

const RATIO = 0.82;
const WIDEST = 5;
const TURN = 460;
const DEAL = 520;
const REST = { same: 1000, moment: 1700 };

const pause = (time) => new Promise((resolve) => { setTimeout(resolve, time); });
const HEART = '<svg viewBox="-46 -44 92 84" aria-hidden="true"><path d="M0 34C-28 13-40-1-40-16C-40-29-31-37-20-37C-11-37-4-32 0-24C4-32 11-37 20-37C31-37 40-29 40-16C40-1 28 13 0 34Z"/></svg>';

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const k = Math.floor(Math.random() * (i + 1));
    [list[i], list[k]] = [list[k], list[i]];
  }
  return list;
}

const inWords = (photo, options) => readDay(photo.date)?.toLocaleDateString('es', options);
const momentOf = (photo) => {
  const day = inWords(photo, { day: 'numeric', month: 'long', year: 'numeric' });
  return photo.title ? { title: photo.title, when: inWords(photo, { month: 'short', year: 'numeric' }) ?? '' } : { title: day, when: '' };
};
export const hasMoment = (photo) => Boolean(photo.title || readDay(photo.date));

export function choosePairs(photos, count, isMoment) {
  const chosen = [];
  const days = new Set();
  const words = new Set();
  const list = shuffle(photos.filter((photo) => !isMoment || hasMoment(photo)));
  for (const isStrict of [true, false]) {
    for (const photo of list) {
      if (chosen.length === count) return chosen;
      const day = (photo.date ?? photo.source).slice(0, 10);
      const word = isMoment ? momentOf(photo).title.toLocaleLowerCase('es') : '';
      if (chosen.includes(photo) || (isStrict && days.has(day)) || (isMoment && words.has(word))) continue;
      chosen.push(photo);
      days.add(day);
      words.add(word);
    }
  }
  return chosen;
}

export function createCards(table, { sound, reducedMotion, cheer, showTurn, say, openPhoto }) {
  const felt = table.querySelector('.cards-felt');
  const moving = createMoving();
  let game;

  function shape(count) {
    const { clientWidth: width, clientHeight: height } = felt;
    let best = { size: 0 };
    for (let columns = 2; columns <= WIDEST; columns += 1) {
      if (count % columns) continue;
      const rows = count / columns;
      const gap = Math.max(7, Math.min(16, Math.min(width / columns, height / rows) * 0.09));
      const wide = Math.min((width - gap * (columns - 1)) / columns, ((height - gap * (rows - 1)) / rows) * RATIO, 176);
      if (wide > best.size) best = { size: wide, columns, gap };
    }
    felt.style.setProperty('--wide', `${best.size.toFixed(2)}px`);
    felt.style.setProperty('--columns', best.columns);
    felt.style.setProperty('--gap', `${best.gap.toFixed(1)}px`);
    game.columns = best.columns;
  }

  function make(photo, isWords, place) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'card';
    card.innerHTML = `<span class="card-body"><span class="card-back">${HEART}</span><span class="card-face"></span></span>`;
    const face = card.querySelector('.card-face');
    if (isWords) {
      const { title, when } = momentOf(photo);
      const [name, day] = [document.createElement('strong'), document.createElement('small')];
      name.textContent = title;
      day.textContent = when;
      const longest = Math.max(...title.split(/\s+/).map(({ length }) => length));
      name.style.setProperty('--letters', Math.min(1, 7 / longest, Math.sqrt(24 / title.length)).toFixed(3));
      face.dataset.words = '';
      face.append(name, day);
    } else {
      const picture = new Image();
      picture.alt = '';
      picture.draggable = false;
      picture.src = photo.medium ?? photo.small;
      face.append(picture);
    }
    Object.assign(card, { photo, isWords, place, lean: (Math.random() - 0.5) * 2.4 });
    card.style.setProperty('--lean', `${card.lean.toFixed(2)}deg`);
    name(card);
    return card;
  }

  function name(card) {
    const words = card.isWords ? `${momentOf(card.photo).title}. ${momentOf(card.photo).when}` : `Foto: ${card.photo.title || inWords(card.photo, { day: 'numeric', month: 'long', year: 'numeric' }) || 'sin título'}`;
    card.setAttribute('aria-label', card.isUp ? words : `Carta ${card.place + 1}, boca abajo`);
  }

  async function turn(card, isUp) {
    card.isUp = isUp;
    name(card);
    sound.play('flip', isUp);
    const body = card.firstElementChild;
    const [from, to] = isUp ? ['0deg', '180deg'] : ['180deg', '0deg'];
    card.toggleAttribute('data-up', isUp);
    if (reducedMotion.matches) {
      await body.animate({ opacity: [0.2, 1] }, 160).finished.catch(() => {});
      return;
    }
    await body.animate([
      { transform: `translateY(0) scale(1) rotateY(${from})` },
      { transform: 'translateY(-7%) scale(1.09) rotateY(90deg)', offset: 0.45 },
      { transform: `translateY(0) scale(1) rotateY(${to})` },
    ], { duration: TURN, easing: 'cubic-bezier(.4, 0, .2, 1)' }).finished.catch(() => {});
  }

  const middleOf = (card) => {
    const { left, top, width, height } = card.getBoundingClientRect();
    return { x: left + width / 2, y: top + height / 2, wide: width };
  };

  async function meet([one, other]) {
    const own = game;
    const by = own.player;
    own.found += 1;
    own.pairs[by] += 1;
    [one, other].forEach((card) => {
      card.isFound = true;
      card.dataset.by = own.mode === 'versus' ? by : 0;
      if (!reducedMotion.matches) {
        card.animate({ scale: [1, 1.1, 1] }, { duration: 460, easing: 'cubic-bezier(.3, 0, .2, 1)' });
      }
      cheer({ ...middleOf(card), count: 9, force: 0.55, coat: own.mode === 'versus' && by ? 'chrome' : 'pink' });
    });
    sound.play('landing');
    navigator.vibrate?.([10, 60, 14]);
    const alive = [one, other].find((card) => !card.isWords && movesOf(card.photo));
    if (alive && !reducedMotion.matches) moving.start(alive.querySelector('.card-face'), movesOf(alive.photo), false);
    tell(`Pareja: ${one.photo.title || 'encontrada'}.`);
    if (own.found < own.total) {
      save();
      return;
    }
    own.isOn = false;
    own.keep();
    await pause(reducedMotion.matches ? 300 : 1100);
    if (game !== own) return;
    table.toggleAttribute('data-done', true);
    felt.querySelectorAll('.card').forEach((card) => { card.disabled = false; });
    own.resolve({ pairs: own.pairs, tries: own.tries, time: performance.now() - own.since, total: own.total });
  }

  function save(player = game.player) {
    game.keep({
      cards: [...felt.children].map(({ photo, isWords, isFound, dataset }) => [keyOf(photo), Number(isWords), ...(isFound ? [Number(dataset.by)] : [])]),
      player, pairs: game.pairs, tries: game.tries,
    });
  }

  async function miss(cards) {
    const own = game;
    save(own.mode === 'versus' ? 1 - own.player : own.player);
    let hurry;
    own.hurry = new Promise((resolve) => { hurry = resolve; });
    own.hasten = hurry;
    if (!reducedMotion.matches) {
      cards.forEach((card) => card.animate({ translate: ['0px', '-5px', '4px', '-2px', '0px'] }, { duration: 340, delay: 60, easing: 'ease-out' }));
    }
    await Promise.race([pause(REST[own.kind]), own.hurry]);
    own.hasten = undefined;
    if (game !== own) return;
    if (own.mode === 'versus') own.player = 1 - own.player;
    tell(own.mode === 'versus' ? 'No es pareja.' : 'No es pareja. Otra vez.');
    await Promise.all(cards.map((card) => turn(card, false)));
  }

  function tell(before = '') {
    const { mode, player, up, tries, found, total } = game;
    const next = mode === 'team' ? (player + up.length) % 2 : player;
    showTurn({ mode, player: next, isSecond: up.length === 1, pairs: [...game.pairs], tries, found, total });
    say(before);
  }

  async function pick(card) {
    if (!game?.isOn) {
      if (table.hasAttribute('data-done')) openPhoto(card);
      return;
    }
    const own = game;
    if (own.hasten) {
      own.hasten();
      return;
    }
    if (own.isBusy || card.isUp) return;
    own.up.push(card);
    const turning = turn(card, true);
    if (own.up.length === 1) {
      tell();
      return;
    }
    own.isBusy = true;
    own.tries += 1;
    const pair = own.up;
    await turning;
    if (game !== own) return;
    own.up = [];
    if (pair[0].photo === pair[1].photo) {
      if (own.mode === 'team') own.player = 1 - own.player;
      await meet(pair);
    } else {
      if (own.mode === 'team') own.player = 1 - own.player;
      await miss(pair);
    }
    own.isBusy = false;
  }

  felt.addEventListener('click', (event) => {
    const card = event.target.closest('.card');
    sound.wake();
    if (card) pick(card);
    else game?.hasten?.();
  });
  felt.addEventListener('keydown', (event) => {
    const way = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -game?.columns, ArrowDown: game?.columns }[event.key];
    const card = event.target.closest('.card');
    if (!way || !card || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    felt.children[card.place + way]?.focus();
  });
  new ResizeObserver(() => { if (game) shape(game.total * 2); }).observe(felt);

  async function deal(cards, from) {
    if (reducedMotion.matches) return;
    sound.play('deal', cards.length, 42);
    await Promise.all(cards.map((card, i) => {
      const { x, y } = middleOf(card);
      return card.animate([
        { transform: `translate(${from.x - x}px, ${from.y - y}px) rotate(${(Math.random() - 0.5) * 50}deg) scale(.7)`, opacity: 0 },
        { opacity: 1, offset: 0.12 },
        { transform: 'none', opacity: 1 },
      ], { duration: DEAL, delay: i * 42, easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'backwards' }).finished.catch(() => {});
    }));
  }

  return {
    get cards() { return [...felt.children].filter(({ isWords }) => !isWords); },
    async play({ photos, mode, kind, from, first = 0, kept, keep }) {
      this.stop();
      table.removeAttribute('data-done');
      const own = {
        mode, kind, keep, total: photos.length, player: kept?.player ?? first, up: [], pairs: [...kept?.pairs ?? [0, 0]], tries: kept?.tries ?? 0, found: 0, isOn: false, isBusy: false, since: 0,
      };
      game = own;
      const done = new Promise((resolve) => { own.resolve = resolve; });
      const places = kept ? kept.cards.map(([key, isWords, by]) => [photos.find((photo) => keyOf(photo) === key), Boolean(isWords), by])
        : shuffle(photos.flatMap((photo) => [[photo, false], [photo, kind === 'moment']]));
      const cards = places.map(([photo, isWords, by], place) => {
        const card = make(photo, isWords, place);
        if (by === undefined) return card;
        Object.assign(card, { isUp: true, isFound: true });
        card.dataset.by = by;
        card.dataset.up = '';
        name(card);
        own.found += 0.5;
        return card;
      });
      felt.replaceChildren(...cards);
      shape(cards.length);
      tell();
      await deal(cards, from);
      if (game !== own) return done;
      own.isOn = true;
      own.since = performance.now();
      return done;
    },
    stop() {
      if (!game) return;
      moving.stop();
      const old = game;
      game = undefined;
      old.hasten?.();
      old.resolve(null);
    },
    clear: () => felt.replaceChildren(),
  };
}
