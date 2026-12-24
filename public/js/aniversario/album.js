import { createHeartSound } from '../corazon/heart-sound.js';
import { createAdding } from './album-add.js';
import { pickLoose } from './album-loose.js';
import { arrange, isLeft, sheetsBefore } from './album-pages.js';
import { createTilt } from './heart-tilt.js';
import { createMoving } from './moving.js';
import { createPhotoView } from './photo-view.js';
import { AT_HOME, EDGE, inCompany, movesOf, printRatio, readData, readPhotos } from './photos.js';

// The album: a book that opens and whose pages are turned by hand. A page goes
// with the finger that drags it, a touch by the edge turns it too, the tabs go to
// each year and the ribbon to any page. A touch on a photo takes it off the paper.
// The live ones move on the page: each one once when the book gets there, and again
// under the mouse or under a finger that stays.

// How far a finger goes, in pixels, before it is not a tap
const TAP = 8;
const FLICK = 380;
// How much the edge of a page goes ahead of the rest
const LEAD = 0.5;
// Sheets that are seen turning when many of them go at once
const RIFFLE = 6;
const PEEK = 0.05;
const KEPT = 'album:page';
// How long a finger stays on a photo to see it move, and how long it takes to appear
const STAY = 240;
const APPEAR = 0.24;
// New prints that are seen arriving at their page
const ARRIVE = 4;

const album = document.querySelector('.album');
const canvas = album.querySelector('.album-canvas');
const step = album.querySelector('.album-open');
const addButton = document.querySelector('.album-add');
const spots = album.querySelector('.album-spots');
const tools = album.querySelector('.album-tools');
const ribbon = tools.querySelector('input');
const where = tools.querySelector('.album-where');
const marks = tools.querySelector('.album-marks');
const news = album.querySelector('[role="status"]');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const sound = createHeartSound();

// Open over the anniversary page, that page closes it. On its own after a
// reload, the Back button may only change the address.
const back = document.querySelector('.back-link');
const holder = window.frameElement?.matches('.room-frame') ? window.frameElement : null;
if (holder) {
  back.addEventListener('click', (event) => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.parent.dispatchEvent(new Event('room:leave'));
  });
} else {
  const here = location.pathname;
  const { href, pathname } = back;
  window.addEventListener('popstate', () => {
    if (location.pathname === here) return;
    if (location.pathname === pathname) history.replaceState(null, '', href);
    location.reload();
  });
}

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const monthOf = (day) => day.toLocaleDateString('es', { month: 'long', year: 'numeric' });
const dayOf = (day) => day.toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' });
const nameOf = ({ photo, day }) => [`${photo.video ? 'Video' : 'Foto'}: ${photo.title || 'sin título'}`, day && dayOf(day)].filter(Boolean).join(', ');

// A value that goes after another one with some weight
function spring(value, stiffness, damping) {
  return {
    value, target: value, speed: 0, stiffness, damping,
    follow(seconds) {
      if (reducedMotion.matches) {
        this.value = this.target;
        this.speed = 0;
        return;
      }
      for (let left = seconds; left > 0; left -= 1 / 120) {
        const slice = Math.min(left, 1 / 120);
        this.speed += ((this.target - this.value) * this.stiffness - this.speed * this.damping) * slice;
        this.value += this.speed * slice;
      }
      if (this.isCalm) this.jump(this.target);
    },
    jump(place) {
      this.value = place;
      this.target = place;
      this.speed = 0;
    },
    get isCalm() { return Math.abs(this.target - this.value) < 0.0006 && Math.abs(this.speed) < 0.004; },
  };
}

function mount({ createAlbumScene }, book, loose) {
  let { pages, chapters, places, sheets } = book;
  let last = pages.length - 1;
  const cover = spring(0, 27, 9.6);
  const side = spring(1, 58, 14.5);
  const look = [spring(0, 50, 14), spring(0, 50, 14)];
  const rise = spring(0, 190, 21);
  const tilt = createTilt();

  // The sheets that are moving, by their number, and how many are at the left
  // once all of them have landed
  const leaves = new Map();
  let turned = 0;
  let raised = null;
  // The prints that are not on their page
  const gone = new Set();
  let grip = null;
  let hurry = false;
  let frame = 0;
  let lastTime = 0;
  let now = 0;
  let idleSince = 0;
  let visible = false;
  let settled = true;
  let hasTurned = false;
  let closing = null;

  // -------------------------------------------------------------------------
  // Where we are
  // -------------------------------------------------------------------------
  const isSingle = () => scene.view.single;
  const isOpen = () => cover.target === 1;
  const page = () => (isSingle() ? clamp(turned * 2 + (side.target < 0 ? -1 : 0), 0, last) : clamp(turned * 2, 0, last));
  const inView = () => (isSingle() ? [page()] : [turned * 2, turned * 2 - 1]).filter((number) => pages[number]);
  const isMoving = () => [...leaves.values()].some(({ calm }) => !calm);

  function describe() {
    const [number] = [...inView()].sort((a, b) => a - b).filter((some) => pages[some].kind !== 'last' || inView().length === 1);
    const { kind, chapter, prints } = pages[number];
    if (kind === 'first') return 'La primera página';
    if (kind === 'last') return 'La última página';
    const day = prints?.find((print) => print.day)?.day ?? pages[number].from;
    return day && !chapter.name.includes(day.getFullYear()) ? `${chapter.name}, ${monthOf(day)}` : day ? monthOf(day).replace(/^./, (letter) => letter.toUpperCase()) : chapter.name;
  }

  function tell() {
    ribbon.max = isSingle() ? last : sheets;
    ribbon.value = isSingle() ? page() : turned;
    const words = describe();
    ribbon.setAttribute('aria-valuetext', words);
    where.textContent = words;
    ribbon.style.setProperty('--at', ribbon.max > 0 ? ribbon.value / ribbon.max : 0);
    tools.style.setProperty('--at', ribbon.max > 0 ? ribbon.value / ribbon.max : 0);
    tools.querySelector('[data-way="1"]').setAttribute('aria-disabled', String(page() === last || turned === sheets));
  }

  function mark() {
    marks.replaceChildren(...chapters.map((chapter) => {
      const dot = document.createElement('span');
      dot.style.setProperty('--place', isSingle() ? chapter.page / last : sheetsBefore(chapter.page) / sheets);
      return dot;
    }));
  }

  // The pages to have ready, the closest ones first
  function prepare() {
    const base = turned * 2;
    const around = isSingle()
      ? [0, 1, -1, 2, -2, 3, -3, 4].map((far) => page() + far)
      : [base, base - 1, base + 2, base + 1, base - 3, base - 2, base + 4, base + 3];
    scene.press.want(around);
  }

  // -------------------------------------------------------------------------
  // Time to paint: whatever is in sight goes first, and the rest waits until
  // nothing moves.
  // -------------------------------------------------------------------------
  let patient = [];
  const rested = () => new Promise((resolve) => {
    requestAnimationFrame(() => (window.requestIdleCallback ?? ((then) => setTimeout(then, 30)))(resolve, { timeout: 300 }));
  });
  async function calm(number) {
    while (!inView().includes(number) && (!settled || grip)) await new Promise((resolve) => { patient.push(resolve); });
    await rested();
  }
  const scene = createAlbumScene(canvas, book, loose, { calm, onReady: () => invalidate() });

  // -------------------------------------------------------------------------
  // Turning
  // -------------------------------------------------------------------------
  function take(index, part) {
    let leaf = leaves.get(index);
    if (!leaf) {
      leaf = { index, part, target: part, speed: 0, lead: 0, curl: 0, skew: 0, tip: 0, delay: 0, way: part ? -1 : 1, held: false, calm: false };
      leaf.lead = leaf.way * LEAD;
      leaves.set(index, leaf);
    }
    leaf.calm = false;
    settled = false;
    return leaf;
  }

  function send(leaf, target) {
    leaf.target = target;
    leaf.way = target ? 1 : -1;
    leaf.held = false;
    leaf.calm = false;
    settled = false;
  }

  function begin() {
    raised = null;
    rise.jump(0);
    settle();
    freeze();
    hideSpots();
    idleSince = now;
    start();
  }

  function turn(way) {
    begin();
    send(way > 0 ? take(turned, 0) : take(turned - 1, 1), way > 0 ? 1 : 0);
    turned += way;
    hasTurned = true;
    sound.play('paper', 0.4, 0.62);
    arrive();
  }

  // A reload opens the album where it was.
  function keep(number) {
    try {
      if (number === null) sessionStorage.removeItem(KEPT);
      else sessionStorage.setItem(KEPT, number);
    } catch { /* Private window */ }
  }

  function arrive() {
    tell();
    prepare();
    keep(page());
    if (reducedMotion.matches) canvas.animate({ opacity: [0.2, 1] }, { duration: 200, easing: 'ease-out' });
  }

  function pan(to) {
    begin();
    settled = false;
    side.target = to;
    arrive();
  }

  // Many sheets at once: only some of them are seen.
  function riffle(to, quick = false) {
    if (to === turned) return;
    const way = to > turned ? 1 : -1;
    begin();
    leaves.forEach((leaf) => send(leaf, leaf.index < to ? 1 : 0));
    const count = Math.abs(to - turned);
    const seen = Math.min(count, quick ? 4 : RIFFLE);
    for (let i = 0; i < seen; i += 1) {
      const far = seen > 1 ? Math.round((i * (count - 1)) / (seen - 1)) : 0;
      const leaf = way > 0 ? take(turned + far, 0) : take(turned - 1 - far, 1);
      send(leaf, way > 0 ? 1 : 0);
      leaf.delay = i * (quick ? 0.035 : 0.065);
      if (i % 2 === 0) setTimeout(() => sound.play('paper', 0.24, 0.5), leaf.delay * 1000);
    }
    turned = to;
    hasTurned = true;
  }

  function goTo(number) {
    const goal = clamp(number, 0, last);
    if (goal === page() && isOpen()) return;
    riffle(sheetsBefore(goal));
    side.target = isLeft(goal) ? -1 : 1;
    settled = false;
    if (!isOpen()) open();
    arrive();
    start();
  }

  function open() {
    begin();
    cover.target = 1;
    settled = false;
    sound.play('paper', 0.55, 0.6);
    album.dataset.stage = 'open';
    step.classList.add('is-away');
    step.setAttribute('aria-disabled', 'true');
    // Whoever opened it with the keyboard goes on from the next page.
    if (document.activeElement === step) tools.querySelector('[data-way="1"]').focus({ preventScroll: true });
    arrive();
  }

  function close(quick = false) {
    const inside = [tools, spots].some((part) => part.contains(document.activeElement));
    begin();
    if (turned) riffle(0, quick);
    side.target = 1;
    cover.target = 0;
    hurry = quick;
    settled = false;
    sound.play('paper', 0.5, 0.5);
    album.dataset.stage = 'closed';
    step.classList.remove('is-away');
    step.setAttribute('aria-disabled', 'false');
    if (inside) step.focus({ preventScroll: true });
    focused = null;
    woken = '';
    tell();
    keep(null);
    return new Promise((resolve) => { closing = resolve; });
  }

  // One page, or one spread, further or back
  function go(way) {
    if (!isOpen()) {
      if (way > 0) open();
      return;
    }
    if (isSingle()) {
      if (way > 0 && page() === last) return;
      if (way > 0 && side.target < 0) pan(1);
      else if (way > 0) {
        side.target = -1;
        turn(1);
      } else if (side.target < 0) {
        side.target = 1;
        turn(-1);
      } else if (turned) pan(-1);
      else close();
    } else if (way > 0 && turned < sheets) turn(1);
    else if (way < 0 && turned) turn(-1);
    else if (way < 0) close();
  }

  // The corner of the next page comes up a little.
  let peeking = null;
  function peek(way, tip = 1) {
    const index = way > 0 ? turned : turned - 1;
    if (peeking && (!way || peeking.index !== index)) {
      if (!peeking.held && leaves.get(peeking.index) === peeking && peeking.peek) send(peeking, peeking.target > 0.5 ? 1 : 0);
      peeking.peek = false;
      peeking = null;
      start();
    }
    if (!way || peeking || leaves.size || index < 0 || index >= sheets || !isOpen()) return;
    peeking = take(index, way > 0 ? 0 : 1);
    Object.assign(peeking, { target: way > 0 ? PEEK : 1 - PEEK, tip, skew: tip, peek: true });
    start();
  }

  // -------------------------------------------------------------------------
  // The photos
  // -------------------------------------------------------------------------
  const boxOf = ({ page: number, print }) => scene.boxOf(number, print);
  const inHand = new Map();
  function printOf(place) {
    if (!inHand.has(place)) {
      inHand.set(place, {
        place,
        photo: place.print.photo,
        get lean() { return boxOf(place).lean; },
        get offsetWidth() { return boxOf(place).width; },
        getBoundingClientRect() {
          const { x, y, width, height } = boxOf(place);
          return { left: x - width / 2, top: y - height / 2, width, height };
        },
        style: {
          set visibility(value) {
            if (value) gone.add(place);
            else gone.delete(place);
            invalidate();
          },
        },
      });
    }
    return inHand.get(place);
  }
  const photo = createPhotoView(document.body, {
    reducedMotion,
    sound,
    tilt: createTilt(),
    // The book turns under the photo, to keep up with it.
    beside(print, way) {
      const place = places[(places.indexOf(print.place) + way + places.length) % places.length];
      goTo(place.page);
      return printOf(place);
    },
    onEdit: AT_HOME ? (chosen) => adding.edit(chosen) : undefined,
    onClose() {
      raised = null;
      rise.jump(0);
      idleSince = now;
      showSpots();
      start();
    },
  });
  function openPhoto(place) {
    raised = null;
    settle();
    freeze();
    hideSpots();
    photo.open(printOf(place));
  }

  // -------------------------------------------------------------------------
  // The live photos: one at a time, and nothing is drawn but for each new picture
  // of the film.
  // -------------------------------------------------------------------------
  const film = document.createElement('video');
  Object.assign(film, { muted: true, playsInline: true, preload: 'auto', disableRemotePlayback: true });
  let alive = null;
  let queue = [];
  let waking = 0;

  function follow() {
    if (!alive) return;
    alive.target = 1;
    alive.isSeen = true;
    invalidate();
    if (film.requestVideoFrameCallback) film.requestVideoFrameCallback(follow);
    else if (!film.paused) requestAnimationFrame(follow);
  }
  function enliven(place, again) {
    clearTimeout(waking);
    if (alive?.print === place.print && !film.ended && !film.paused) {
      film.loop = again;
      return;
    }
    freeze(false);
    alive = { ...place, film, level: 0, target: 0 };
    film.loop = again;
    film.src = movesOf(place.print.photo);
    // Its first picture is what brings it to the page.
    const own = alive;
    if (film.requestVideoFrameCallback) film.requestVideoFrameCallback(() => { if (own === alive) follow(); });
    else film.addEventListener('playing', () => { if (own === alive) follow(); }, { once: true });
    film.play().catch(() => { if (own === alive) freeze(); });
  }
  // At once, because the page is about to move
  function freeze(all = true) {
    clearTimeout(waking);
    if (all) queue = [];
    if (!alive) return;
    alive = null;
    film.pause();
    invalidate();
  }
  function calmDown() {
    clearTimeout(waking);
    if (!alive?.isSeen) {
      freeze();
      return;
    }
    film.loop = false;
    alive.target = 0;
    film.pause();
    start();
  }
  function nextAlive(after) {
    clearTimeout(waking);
    if (!queue.length || reducedMotion.matches) return;
    waking = setTimeout(() => {
      if (settled && !busy() && !grip && !document.hidden && !alive) enliven(queue.shift(), false);
    }, after);
  }
  film.addEventListener('ended', () => {
    if (!alive) return;
    alive.target = 0;
    alive.isSeen = true;
    start();
  });

  // Buttons over the photos and the tabs, for the keyboard and for whoever
  // listens to the page. The mouse and the fingers go through them.
  let focused = null;
  function hideSpots() {
    if (!spots.hidden) focused = spots.contains(document.activeElement) ? document.activeElement.dataset.of : null;
    spots.hidden = true;
  }
  function showSpots() {
    if (!isOpen() || busy()) return;
    const seen = inView().sort((a, b) => a - b);
    const make = (words, of, act) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'album-spot';
      button.dataset.of = of;
      button.setAttribute('aria-label', words);
      button.addEventListener('click', act);
      return button;
    };
    const photos = places.filter(({ page: number }) => seen.includes(number)).map((place) => {
      const button = make(nameOf(place.print), 'foto', () => openPhoto(place));
      const { x, y, width, height, lean } = boxOf(place);
      button.style.cssText = `left:${x - width / 2}px;top:${y - height / 2}px;width:${width}px;height:${height}px;rotate:${lean}deg`;
      return button;
    });
    spots.replaceChildren(...photos, ...chapters.map((chapter) => (
      make(`Ir a ${chapter.name}`, chapter.name, () => goTo(chapter.page))
    )));
    spots.hidden = false;
    if (focused) (spots.querySelector(`[data-of="${focused}"]`) ?? spots.firstElementChild)?.focus({ preventScroll: true });
    focused = null;
  }

  // -------------------------------------------------------------------------
  // Every frame
  // -------------------------------------------------------------------------
  function move(leaf, seconds) {
    if (leaf.delay > 0) {
      leaf.delay -= seconds;
      return;
    }
    const before = leaf.part;
    if (reducedMotion.matches) leaf.part = leaf.target;
    else if (leaf.held) {
      leaf.part += (leaf.target - leaf.part) * (1 - Math.exp(-seconds * 26));
      leaf.speed += ((leaf.part - before) / seconds - leaf.speed) * (1 - Math.exp(-seconds * 14));
    } else {
      const [stiffness, damping] = hurry ? [92, 17] : leaf.peek ? [90, 14] : [44, 11.6];
      for (let left = seconds; left > 0; left -= 1 / 120) {
        const slice = Math.min(left, 1 / 120);
        leaf.speed += ((leaf.target - leaf.part) * stiffness - leaf.speed * damping) * slice;
        leaf.part += leaf.speed * slice;
      }
    }
    leaf.part = clamp(leaf.part);
    if (leaf.part === 0 || leaf.part === 1) leaf.speed = 0;
    const follow = 1 - Math.exp(-seconds * 10);
    leaf.lead += (leaf.way * LEAD - leaf.lead) * follow;
    leaf.curl += (clamp(-leaf.speed * 0.13, -0.5, 0.5) - leaf.curl) * follow;
    leaf.skew += (leaf.tip - leaf.skew) * follow;
    leaf.calm = !leaf.held && Math.abs(leaf.target - leaf.part) < 0.0012 && Math.abs(leaf.speed) < 0.02;
    if (leaf.calm) {
      leaf.part = leaf.target;
      leaf.curl = 0;
    }
  }

  function step120(seconds) {
    const order = [...leaves.values()].sort((a, b) => a.index - b.index);
    let limit = 1;
    order.forEach((leaf) => {
      move(leaf, seconds);
      // No sheet goes through the one before.
      leaf.part = Math.min(leaf.part, limit);
      limit = leaf.part;
    });
    // What has landed under something else is not needed any more.
    const down = order.filter((leaf) => leaf.calm && leaf.target === 1);
    down.slice(0, -1).forEach(({ index }) => leaves.delete(index));
    order.filter((leaf) => leaf.calm && leaf.target === 0).slice(1).forEach(({ index }) => leaves.delete(index));
    if ([...leaves.values()].every((leaf) => leaf.calm && !leaf.peek)) leaves.clear();
    // The cover pushes the pages, and never goes through them.
    const highest = Math.max(0, ...[...leaves.values()].map(({ part }) => part));
    if (cover.target === 0) cover.value = Math.max(cover.value, highest);
  }

  function inSight() {
    const order = [...leaves.values()].sort((a, b) => a.index - b.index);
    const [first, final] = [order[0], order.at(-1)];
    const still = (index, part) => ({ index, part, lead: 0, curl: 0, skew: 0 });
    const list = [...order];
    if (!first) {
      if (turned) list.push(still(turned - 1, 1));
      if (turned < sheets) list.push(still(turned, 0));
      return list;
    }
    if (first.part < 1 && first.index) list.unshift(still(first.index - 1, 1));
    if (final.part > 0 && final.index < sheets - 1) list.push(still(final.index + 1, 0));
    return list;
  }

  // The new prints fall on the page, each one in its place.
  let arriving = [];
  function land(some) {
    some.slice(0, ARRIVE).forEach((place, i) => {
      const { x, y, width, height, lean } = boxOf(place);
      const { photo: own } = place.print;
      const print = document.createElement('div');
      const picture = new Image();
      print.className = 'album-landing';
      print.style.cssText = `left:${x - width / 2}px;top:${y - height / 2}px;width:${width}px;height:${height}px;--edge:${height * EDGE}`;
      picture.src = own.medium;
      picture.alt = '';
      print.append(picture);
      album.append(print);
      const away = `translate(${view().width / 2 - x}px, ${view().height * 0.62 - y}px) rotate(${lean + (i % 2 ? 7 : -7)}deg) scale(${Math.min(2.1, (view().height * 0.62) / height)})`;
      const fall = print.animate(
        [{ opacity: 0, transform: away }, { opacity: 1, transform: away, offset: 0.22 }, { opacity: 1, transform: `rotate(${lean}deg)` }],
        { duration: 980, delay: 120 + i * 260, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'both' },
      );
      const done = () => {
        gone.delete(place);
        arriving = arriving.filter((other) => other !== item);
        invalidate();
        // What is under it has to be painted first.
        requestAnimationFrame(() => requestAnimationFrame(() => print.remove()));
        if (!arriving.length && settled) wakePage(700);
      };
      const item = { finish: () => { fall.onfinish = null; done(); print.remove(); } };
      arriving.push(item);
      fall.onfinish = () => {
        sound.play('press', 0.4);
        done();
      };
    });
  }
  const view = () => scene.view;
  // Whoever goes on before they arrive finds them already there.
  function settle() {
    arriving.forEach((item) => item.finish());
    arriving = [];
  }
  // Each time the book gets to a page, and not each time a corner of it moves
  let woken = '';
  function wakePage(after) {
    const seen = inView().sort((a, b) => a - b);
    if (seen.join() === woken) return;
    woken = seen.join();
    queue = places.filter(({ page: number, print }) => seen.includes(number) && print.photo.live);
    nextAlive(after);
  }

  // Whoever does nothing for a while sees that the book can be opened, and then
  // that its pages can be turned.
  function invite() {
    if (reducedMotion.matches || grip || busy()) return 0;
    const part = ((now - idleSince - 2.2) % 5.2) / 1.7;
    if (!isOpen()) return cover.isCalm && part > 0 && part < 1 ? Math.sin(part * Math.PI) ** 2 * 0.13 : 0;
    if (!hasTurned && settled && !peeking && part > 0 && part < 0.6) peek(1, 1);
    else if (!hasTurned && peeking && part > 0.7) peek(0);
    return 0;
  }

  function draw() {
    scene.pose({
      cover: cover.value,
      leaves: inSight(),
      side: side.value,
      lookX: look[0].value,
      lookY: look[1].value,
      raise: raised && { ...raised, level: rise.value },
      gone: [...gone],
      alive,
      breath: invite(),
    });
    scene.render();
  }

  function rest() {
    settled = true;
    hurry = false;
    const waiting = patient;
    patient = [];
    waiting.forEach((resolve) => resolve());
    if (isOpen()) {
      showSpots();
      if (!busy()) {
        news.textContent = describe();
        const arrived = [...gone].filter(({ page: number }) => inView().includes(number));
        if (arrived.length && !reducedMotion.matches) land(arrived);
        else {
          gone.clear();
          wakePage(900);
        }
      }
    }
    closing?.();
    closing = null;
  }

  function tick(time) {
    frame = 0;
    if (!visible || document.hidden) return;
    const seconds = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 1 / 60;
    lastTime = time;
    now += seconds;
    const held = busy() ? null : tilt.read(seconds);
    if (held) [look[0].target, look[1].target] = held;
    const before = cover.value;
    if (hurry) [cover.stiffness, cover.damping] = [62, 15];
    else [cover.stiffness, cover.damping] = [27, 9.6];
    if (!grip?.leaf || grip.kind !== 'cover') cover.follow(seconds);
    else cover.value += (cover.target - cover.value) * (1 - Math.exp(-seconds * 24));
    cover.value = clamp(cover.value);
    if (cover.target === 0 && before > 0.02 && cover.value <= 0.02) sound.play('press', 0.34);
    step120(seconds);
    [side, rise, ...look].forEach((part) => part.follow(seconds));
    if (alive) {
      alive.level += clamp(alive.target - alive.level, -seconds / APPEAR, seconds / APPEAR);
      if (alive.isSeen && !alive.target && alive.level < 0.001) {
        alive = null;
        nextAlive(450);
      }
    }
    draw();
    const done = !isMoving() && cover.isCalm && side.isCalm && !grip?.leaf;
    if (done && !settled) rest();
    const still = settled && rise.isCalm && look.every(({ isCalm }) => isCalm) && !held && (!alive || alive.level === alive.target);
    // With nothing to do it only wakes up to call.
    if (!still || (!reducedMotion.matches && (!isOpen() || !hasTurned) && !busy())) start(true);
  }

  function start(goesOn) {
    if (frame || !visible || document.hidden) return;
    if (!goesOn) lastTime = 0;
    frame = requestAnimationFrame(tick);
  }
  const invalidate = () => start();

  // -------------------------------------------------------------------------
  // Hands
  // -------------------------------------------------------------------------
  const placeAt = (spot) => {
    if (spot?.page === undefined) return null;
    return places.find(({ page: number, print }) => {
      if (number !== spot.page) return false;
      const [dx, dy] = [spot.x - print.x, spot.y - print.y];
      const [cos, sin] = [Math.cos(print.lean), Math.sin(print.lean)];
      return Math.abs(dx * cos + dy * sin) < print.width / 2 + 4 && Math.abs(dy * cos - dx * sin) < print.height / 2 + 4;
    }) ?? null;
  };
  function raise(place) {
    if (place === raised) return;
    if (place) {
      raised = place;
      rise.jump(0);
      rise.target = 1;
    } else rise.target = 0;
    start();
  }
  // Looked at, it moves again and again.
  function lookAt(place) {
    if (place === raised && (place || !alive || !film.loop)) return;
    raise(place);
    if (place && movesOf(place.print.photo) && !reducedMotion.matches) {
      queue = [];
      enliven(place, true);
    } else if (alive && film.loop) calmDown();
  }

  function grab(event, dx) {
    const forwards = dx < 0;
    const { unit } = scene.view;
    if (!isOpen() || (!forwards && !turned && (!isSingle() || side.target > 0))) {
      if (!isOpen() && !forwards && cover.value < 0.02) return false;
      begin();
      grip.kind = 'cover';
      grip.leaf = true;
      grip.from = cover.value;
      grip.span = unit * 1.15;
      settled = false;
      return true;
    }
    if (isSingle() && ((forwards && side.target < 0) || (!forwards && side.target > 0))) {
      if (forwards && page() === last) return false;
      begin();
      settled = false;
      Object.assign(grip, { kind: 'pan', leaf: true, from: side.value, span: unit * scene.view.shift });
      return true;
    }
    if (forwards ? turned >= sheets : !turned) return false;
    begin();
    const leaf = forwards ? take(turned, 0) : take(turned - 1, 1);
    Object.assign(leaf, { held: true, peek: false, delay: 0, way: forwards ? 1 : -1 });
    const [x, y] = scene.reach(grip.x, grip.y);
    const own = forwards ? x > 0 : x < 0;
    const distance = clamp(own ? Math.abs(x) : 0.64, 0.3, 0.746);
    leaf.tip = clamp(-y) * leaf.way * 0.9;
    Object.assign(grip, { kind: 'turn', leaf, forwards, x0: x, from: leaf.part, distance, gain: own ? 1 : 1.25, width: unit * 1.02 });
    grip.table = scene.journey(leaf.index, distance)(leaf.way * LEAD);
    sound.play('paper', 0.3, 0.42);
    return true;
  }

  function drag(event) {
    const dx = event.clientX - grip.x;
    if (grip.kind === 'cover') cover.target = clamp(grip.from - dx / grip.span);
    else if (grip.kind === 'pan') side.target = clamp(grip.from - dx / grip.span, -1, 1);
    else if (isSingle()) {
      grip.leaf.target = clamp(grip.from - dx / grip.width);
      side.target = 1 - 2 * grip.leaf.target;
    } else {
      const { table, from, gain, x0 } = grip;
      const [x] = scene.reach(event.clientX, event.clientY);
      const start0 = table[Math.round(from * (table.length - 1))];
      const goal = start0 + (x - x0) * gain;
      let i = table.findIndex((place) => place <= goal);
      if (i < 0) i = table.length - 1;
      const part = i ? (i - 1 + (table[i - 1] - goal) / Math.max(1e-5, table[i - 1] - table[i])) / (table.length - 1) : 0;
      grip.leaf.target = clamp(part);
    }
    start();
  }

  function release(cancelled) {
    const { kind, leaf, speed, forwards } = grip;
    const thrown = cancelled ? 0 : speed;
    if (kind === 'cover') {
      const opens = thrown < -FLICK || (thrown < FLICK && cover.value > (isOpen() ? 0.6 : 0.3));
      grip = null;
      if (opens) open();
      else close();
      return;
    }
    if (kind === 'pan') {
      const goal = thrown < -FLICK ? 1 : thrown > FLICK ? -1 : Math.sign(side.value) || 1;
      side.target = goal;
      grip = null;
      arrive();
      start();
      return;
    }
    const goes = forwards
      ? thrown < -FLICK || (thrown < FLICK && leaf.part > 0.4)
      : thrown > FLICK || (thrown > -FLICK && leaf.part < 0.6);
    leaf.tip = 0;
    send(leaf, forwards === goes ? 1 : 0);
    if (goes) {
      turned += forwards ? 1 : -1;
      hasTurned = true;
      sound.play('paper', 0.32, 0.6);
    }
    if (isSingle()) side.target = leaf.target ? -1 : 1;
    grip = null;
    arrive();
    start();
  }

  function tap(event) {
    const spot = scene.hit(event.clientX, event.clientY);
    if (!isOpen()) {
      if (spot) open();
      return;
    }
    if (!spot) return;
    if (spot.chapter) {
      // The tab of the year that is open goes back to where the album was.
      goTo(spot.chapter.page);
      return;
    }
    const place = settled ? placeAt(spot) : null;
    if (place) openPhoto(place);
    else if (AT_HOME && settled && pages[spot.page]?.kind === 'last' && Math.abs(spot.x - 500) < 390) adding.open();
    else go(isSingle() ? (event.clientX > scene.view.width * 0.42 ? 1 : -1) : scene.reach(event.clientX, event.clientY)[0] > 0 ? 1 : -1);
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (grip || event.button || busy()) return;
    const spot = scene.hit(event.clientX, event.clientY);
    sound.wake();
    idleSince = now;
    if (!spot && !isSingle()) return;
    canvas.setPointerCapture(event.pointerId);
    grip = {
      id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp, lastX: event.clientX, lastTime: event.timeStamp, speed: 0, moved: 0, kind: '', leaf: null,
    };
    if (settled) {
      const place = placeAt(spot);
      raise(place);
      const own = grip;
      if (place && movesOf(place.print.photo) && event.pointerType !== 'mouse' && !reducedMotion.matches) {
        own.staying = setTimeout(() => {
          if (grip !== own || own.kind) return;
          own.stayed = true;
          queue = [];
          enliven(place, true);
        }, STAY);
      }
    }
    start();
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!grip) {
      if (event.pointerType === 'mouse') hover(event);
      return;
    }
    if (event.pointerId !== grip.id) return;
    const dx = event.clientX - grip.x;
    grip.moved = Math.max(grip.moved, Math.hypot(dx, event.clientY - grip.y));
    const seconds = Math.max(0.001, (event.timeStamp - grip.lastTime) / 1000);
    grip.speed += ((event.clientX - grip.lastX) / seconds - grip.speed) * 0.45;
    grip.lastX = event.clientX;
    grip.lastTime = event.timeStamp;
    if (!grip.kind && Math.abs(dx) > TAP) {
      raise(null);
      canvas.style.cursor = 'grabbing';
      if (!grab(event, dx)) grip.kind = 'none';
      else grip.x += Math.sign(dx) * TAP;
    }
    if (grip.leaf) drag(event);
  });

  function letGo(event) {
    if (!grip || event.pointerId !== grip.id) return;
    // A finger that stopped before leaving is not throwing anything.
    if (event.timeStamp - grip.lastTime > 90) grip.speed = 0;
    idleSince = now;
    canvas.style.cursor = '';
    clearTimeout(grip.staying);
    if (grip.leaf) {
      release(event.type === 'pointercancel');
      return;
    }
    const { moved, time, stayed } = grip;
    grip = null;
    if (event.type === 'pointerup' && moved <= TAP && event.timeStamp - time < (stayed ? 420 : 700)) tap(event);
    else {
      raise(null);
      if (stayed) calmDown();
    }
    start();
  }
  canvas.addEventListener('pointerup', letGo);
  canvas.addEventListener('pointercancel', letGo);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  function hover(event) {
    look[0].target = (event.clientX / window.innerWidth) * 2 - 1;
    look[1].target = (event.clientY / window.innerHeight) * 2 - 1;
    start();
    if ((!settled && !peeking) || busy()) return;
    const spot = scene.hit(event.clientX, event.clientY);
    canvas.style.cursor = spot ? 'pointer' : '';
    if (!isOpen()) return;
    const place = placeAt(spot);
    lookAt(place);
    const edge = !place && spot?.page !== undefined && (isLeft(spot.page) ? spot.x < 130 : spot.x > 870);
    if (edge) peek(isLeft(spot.page) ? -1 : 1, (spot.y > 623 ? 1 : -1) * (isLeft(spot.page) ? -1 : 1));
    else if (hasTurned) peek(0);
  }
  document.documentElement.addEventListener('pointerleave', () => {
    look.forEach((part) => { part.target = 0; });
    lookAt(null);
    peek(0);
    start();
  });

  let rolled = 0;
  let quiet = 0;
  canvas.addEventListener('wheel', (event) => {
    if (event.ctrlKey) return;
    event.preventDefault();
    if (event.timeStamp < quiet) return;
    rolled += (Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY) * (event.deltaMode ? 32 : 1);
    if (Math.abs(rolled) < 60) return;
    sound.wake();
    go(Math.sign(rolled));
    rolled = 0;
    quiet = event.timeStamp + 420;
  }, { passive: false });

  step.addEventListener('click', () => {
    sound.wake();
    if (!isOpen()) open();
  });
  tools.querySelectorAll('button').forEach((button) => button.addEventListener('click', () => {
    sound.wake();
    go(Number(button.dataset.way));
  }));
  ribbon.addEventListener('input', () => {
    sound.wake();
    const value = Number(ribbon.value);
    if (isSingle()) goTo(value);
    else goTo(value >= sheets ? last : value * 2);
  });
  document.addEventListener('keydown', (event) => {
    if (busy() || event.altKey || event.ctrlKey || event.metaKey) return;
    const inRibbon = event.target === ribbon;
    const act = {
      ArrowRight: () => go(1), ArrowLeft: () => go(-1), PageDown: () => go(1), PageUp: () => go(-1), Home: () => goTo(0), End: () => goTo(last), Escape: () => { if (isOpen()) close(); },
    }[event.key];
    if (!act || (inRibbon && event.key !== 'Escape')) return;
    event.preventDefault();
    sound.wake();
    act();
  });

  // -------------------------------------------------------------------------
  // Window
  // -------------------------------------------------------------------------
  function layOut() {
    const before = page();
    const wasSingle = isSingle();
    scene.resize();
    if (wasSingle !== isSingle()) {
      leaves.clear();
      turned = sheetsBefore(before);
      side.jump(isLeft(before) ? -1 : 1);
      // The last page is at the left of nothing: with both in sight it stays.
      prepare();
    }
    mark();
    tell();
  }
  let resizing = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizing);
    resizing = requestAnimationFrame(() => {
      layOut();
      if (!visible) return;
      draw();
      if (settled) showSpots();
    });
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      tilt.stop();
      freeze();
    } else {
      tilt.start();
      start();
    }
  });
  canvas.addEventListener('webglcontextlost', (event) => event.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => {
    scene.press.renew();
    start();
  });

  // The page that takes it back waits until it is closed as it was.
  window.tidyRoom = async () => {
    if (photo.isOpen) await photo.close();
    addButton.hidden = true;
    look.forEach((part) => { part.target = 0; });
    tools.hidden = true;
    step.hidden = true;
    if (cover.value > 0.001) await close(true);
  };

  // -------------------------------------------------------------------------
  // Other photos in the same book: it goes where they are, and they arrive.
  // -------------------------------------------------------------------------
  const busy = () => photo.isOpen || Boolean(adding?.isOpen);
  onChange = (next, ids, pictures) => {
    const anchor = places.find(({ page: number }) => inView().includes(number))?.print.photo.id;
    const [wasOpen, before] = [isOpen(), page()];
    freeze();
    settle();
    woken = '';
    gone.clear();
    inHand.clear();
    leaves.clear();
    hideSpots();
    ({ pages, chapters, places, sheets } = next);
    last = pages.length - 1;
    scene.change(next, pictures);
    // Where it was, in the new book
    const same = places.find(({ print }) => print.photo.id === anchor && anchor)?.page ?? clamp(before, 0, last);
    turned = wasOpen ? sheetsBefore(same) : 0;
    side.jump(wasOpen && isLeft(same) ? -1 : 1);
    mark();
    settled = false;
    const arrived = places.filter(({ print }) => ids.includes(print.photo.id));
    const [goal] = arrived;
    if (!goal) {
      if (wasOpen) arrive();
      start();
      return;
    }
    // Together on the same spread, they fall one after another.
    const there = arrived.filter(({ page: number }) => (isSingle() ? number === goal.page : sheetsBefore(number) === sheetsBefore(goal.page)));
    there.slice(0, ARRIVE).forEach((place) => gone.add(place));
    if (wasOpen && goal.page === page()) arrive();
    else goTo(goal.page);
    start();
  };

  layOut();
  // After a reload, the page there was
  let kept = null;
  try { kept = performance.getEntriesByType('navigation')[0]?.type === 'reload' && !holder ? sessionStorage.getItem(KEPT) : null; } catch { /* Private window */ }
  if (kept !== null && pages[Number(kept)]) {
    turned = sheetsBefore(Number(kept));
    side.jump(isLeft(Number(kept)) ? -1 : 1);
    cover.jump(1);
    album.dataset.stage = 'open';
    step.classList.add('is-away');
    hasTurned = true;
    settled = false;
    tell();
  }
  draw();
  // Over the lobby, which already showed its own photos, this page is not seen
  // while it gets ready, and it would be of no use.
  const isHidden = holder && 'grown' in holder.dataset;
  // One of each shape, because they are not drawn in the same way
  const all = places.map(({ print }) => print.photo);
  const shapes = [all.find(({ width, height }) => width > height), all.find(({ width, height }) => width <= height)].filter(Boolean);
  return Promise.race([
    Promise.all([scene.compile().catch(() => {}), !isHidden && photo.rehearse(shapes)]),
    new Promise((resolve) => { setTimeout(resolve, 4000); }),
  ]).then(() => {
    visible = true;
    draw();
    step.hidden = false;
    tools.hidden = false;
    addButton.hidden = !AT_HOME;
    album.classList.add('is-ready');
    tilt.start();
    start();
    const wake = () => {
      prepare();
      setTimeout(() => sound.prepare(), 900);
    };
    if (isHidden) window.addEventListener('room:shown', wake, { once: true });
    else wake();
  });
}

// Without 3D: the photos of each year, one after the other
function list(book) {
  const sheet = album.querySelector('.album-list');
  const moving = createMoving();
  let cards = [];
  const photo = createPhotoView(document.body, {
    reducedMotion,
    sound,
    tilt: createTilt(),
    beside: (card, way) => {
      const next = cards[(cards.indexOf(card) + way + cards.length) % cards.length];
      next.scrollIntoView({ block: 'nearest' });
      return next;
    },
    onEdit: AT_HOME ? (chosen) => adding.edit(chosen) : undefined,
    onClose() {},
  });
  const fill = ({ chapters, places }) => sheet.replaceChildren(...chapters.map((chapter) => {
    const part = document.createElement('section');
    const title = document.createElement('h2');
    title.textContent = chapter.name;
    const row = document.createElement('div');
    row.className = 'album-row';
    row.append(...places.filter(({ page }) => page > chapter.page && page < (chapters[chapters.indexOf(chapter) + 1]?.page ?? Infinity)).map(({ print }) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'album-card';
      card.style.setProperty('--ratio', printRatio(print.photo));
      card.setAttribute('aria-label', nameOf(print));
      const picture = document.createElement('img');
      Object.assign(picture, { src: print.photo.small, alt: '', loading: 'lazy', decoding: 'async' });
      card.append(picture);
      card.photo = print.photo;
      card.lean = 0;
      card.addEventListener('click', () => {
        sound.wake();
        moving.stop();
        photo.open(card);
      });
      if (movesOf(print.photo)) {
        card.addEventListener('pointerenter', ({ pointerType }) => {
          if (pointerType === 'mouse' && !reducedMotion.matches) moving.start(card, movesOf(print.photo), true);
        });
        card.addEventListener('pointerleave', moving.stop);
      }
      cards.push(card);
      return card;
    }));
    part.append(title, row);
    return part;
  }));
  fill(book);
  sheet.hidden = false;
  addButton.hidden = !AT_HOME;
  onChange = (next, [id]) => {
    cards = [];
    fill(next);
    cards.find((card) => card.photo.id === id)?.scrollIntoView({ block: 'center' });
  };
}

// The part where photos are added. What has it changed is read again, and the book,
// or the list, takes it from there.
let onChange = () => {};
const loadLoose = (photos) => Promise.all(pickLoose(inCompany(photos)).map(async ({ small }) => {
  const picture = new Image();
  picture.src = small;
  await picture.decode();
  return picture;
}));
const data = await readData();
const photos = await readPhotos(data.fotos);
const adding = AT_HOME ? createAdding(document.body, {
  reducedMotion,
  sound,
  async onKept(ids) {
    const now = await readPhotos(data.fotos);
    onChange(arrange(now, data.juntos), ids, await loadLoose(now));
    if (holder) window.parent.dispatchEvent(new Event('photos:changed'));
  },
}) : null;
addButton.addEventListener('click', () => {
  sound.wake();
  adding?.open();
});
const book = arrange(photos, data.juntos);
const probe = document.createElement('canvas').getContext('webgl2');
probe?.getExtension('WEBGL_lose_context')?.loseContext();
let has3d = false;
if (probe) {
  try {
    const [scene, loose] = await Promise.all([
      import('./album-scene.js'),
      loadLoose(photos),
      ...['italic 400 24px "Instrument Serif"', '400 24px "Archivo Black"', '600 24px Bricolage'].map((face) => document.fonts.load(face)),
    ]);
    album.classList.add('has-3d');
    await mount(scene, book, loose);
    has3d = true;
  } catch (problem) {
    console.error(problem);
    album.classList.remove('has-3d');
  }
}
if (!has3d) list(book);
if (holder) requestAnimationFrame(() => window.parent.dispatchEvent(new Event('room:ready')));
