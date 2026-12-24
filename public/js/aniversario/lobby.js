import { arrange } from './album-pages.js';
import { createTilt } from './heart-tilt.js';
import { createWall } from './lobby-wall.js';
import { createPhotoView } from './photo-view.js';
import { inCompany, movesOf, readData, readPhotos, spread } from './photos.js';
import { AT_HOME, inside, isInside } from './server.js';

// The lobby: the screen under the film. The heart is in the middle and the
// parts of the web go around it, each one as the thing it keeps. Whoever is
// here turns them, and the one at the front opens. Behind, the wall of photos
// never stops, and a button leaves it alone.
//
// The doors are real links and buttons, one for each thing: the one at the front
// can be seen under it, and the keyboard goes through all of them.

const ART = ['sides', 'front', 'flap', 'creases', 'wax', 'stamped'];

// Pixels a finger goes before it is not a tap
const TAP = 8;
const PULL = 34;
const DRAG = 11.4;
// How long a finger stays on a photo to see it move
const STAY = 260;
const FASTEST = 15;
const AWAY = 0.62;
const GROWING = 0.72;
const BEAT = 1.45;
const RIPPLE = 1300;

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const wrap = (value, size) => ((value % size) + size) % size;

// How long since that day, the way people say it
function countFrom(start, now) {
  let months = (now.getFullYear() - start.getFullYear()) * 12 + now.getMonth() - start.getMonth();
  const after = (count) => {
    const day = new Date(start);
    day.setDate(1);
    day.setMonth(start.getMonth() + count);
    const last = new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate();
    day.setDate(Math.min(start.getDate(), last));
    return day;
  };
  if (after(months) > now) months -= 1;
  const left = Math.floor((now - after(months)) / 1000);
  return {
    years: Math.floor(months / 12),
    months: months % 12,
    days: Math.floor(left / 86400),
    clock: [Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60]
      .map((value) => String(value).padStart(2, '0')).join(':'),
  };
}

const many = (count, one, more) => `${count} ${count === 1 ? one : more}`;

export function createLobby(screen, sound) {
  const place = screen.querySelector('.beyond');
  const stage = place.querySelector('.lobby');
  const canvas = place.querySelector('.lobby-canvas');
  const list = place.querySelector('.lobby-doors');
  const onlyButton = place.querySelector('.lobby-only');
  const news = place.querySelector('.lobby-news');
  const turns = place.querySelectorAll('.lobby-turns button');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const wall = createWall(place.querySelector('.wall'), reducedMotion);
  const tilt = createTilt();

  const doors = [...list.children].filter((item) => {
    if (item.hasAttribute('data-soon') && !AT_HOME) item.remove();
    return item.isConnected;
  }).map((item) => ({ item, name: item.dataset.thing, button: item.firstElementChild, soon: item.hasAttribute('data-soon') }));
  const step = (Math.PI * 2) / doors.length;

  let scene;
  let since;
  let preparing;
  // How much of it is in sight, and whether something else has the window
  let seen = 0;
  let held = false;
  let covered = false;
  // How far the things have gone around, and where they are going
  let turn = 0;
  let speed = 0;
  let goal = 0;
  let grip;
  let facing = 0;
  let passedAt = 0;
  let photosOnly = false;
  let away = 0;
  let opening = -1;
  let grown = 0;
  let growing = 0;
  let settled;
  let beat = 0;
  let beatAt = 0;
  let written = '';
  let frame = 0;
  let last = 0;
  const levels = doors.map(() => 0);
  const touched = doors.map(() => 0);
  const look = { x: 0, y: 0, toX: 0, toY: 0 };
  let under = null;
  let pressed = null;

  const photo = createPhotoView(screen, {
    reducedMotion,
    sound,
    tilt,
    beside: wall.beside,
    onClose: () => {
      held = false;
      sync();
    },
  });

  // -------------------------------------------------------------------------
  // The words on the heart
  // -------------------------------------------------------------------------
  function write() {
    let lines;
    if (since) {
      const { years, months, days, clock } = countFrom(since, new Date());
      const rest = [months && many(months, 'mes', 'meses'), days && many(days, 'día', 'días')].filter(Boolean).join(' y ');
      lines = [
        { text: many(years, 'año', 'años'), size: 186 },
        { text: rest || '¡hoy!', size: 92, serif: true, gap: 34 },
        { text: clock, size: 84, gap: 36 },
      ];
    } else lines = [{ text: '3 años', size: 206, gap: 40 }, { text: 'y contando', size: 118, serif: true, gap: 40 }];
    const now = lines.map(({ text }) => text).join();
    if (now === written) return;
    written = now;
    scene.write(lines);
  }

  // -------------------------------------------------------------------------
  // Going around
  // -------------------------------------------------------------------------
  const frontOf = (value) => wrap(-Math.round(value / step), doors.length);

  // The shortest way for a thing to be at the front
  function wayTo(i, from = goal) {
    const apart = wrap(-i * step - from + Math.PI, Math.PI * 2) - Math.PI;
    return Math.round((from + apart) / step) * step;
  }

  // The new name comes from the side the things come from, and the old one goes
  // on to the other.
  function show(i) {
    const way = Math.sign(speed) * 18;
    doors.forEach(({ item }, k) => {
      const before = item.hasAttribute('data-front');
      if (before === (k === i)) return;
      item.toggleAttribute('data-front', !before);
      if (!scene || seen < 0.5) return;
      const aside = reducedMotion.matches ? '0 -50%' : `${before ? way : -way}px -50%`;
      const there = [{ opacity: 0, translate: aside }, { opacity: 1, translate: '0 -50%' }];
      item.animate(before ? there.reverse() : there, { duration: before ? 130 : 240, easing: 'cubic-bezier(.2, 0, 0, 1)' });
    });
  }

  function meet() {
    const now = frontOf(turn);
    if (now === facing) return;
    facing = now;
    show(now);
    const time = performance.now();
    if (seen > 0.5 && time - passedAt > 70) {
      passedAt = time;
      sound.play('pass', 2 + now, clamp(1.1 - Math.abs(speed) * 0.05, 0.4, 1));
    }
  }

  function go(to) {
    goal = to;
    if (reducedMotion.matches) {
      turn = goal;
      speed = 0;
    }
    if (photosOnly) setPhotos(false);
    sync();
  }

  // -------------------------------------------------------------------------
  // One frame
  // -------------------------------------------------------------------------
  function advance(seconds, time) {
    if (!grip?.turning) {
      // A spring that lands on the closest place
      for (let left = seconds; left > 0; left -= 1 / 120) {
        const slice = Math.min(left, 1 / 120);
        speed += ((goal - turn) * PULL - speed * DRAG) * slice;
        turn += speed * slice;
      }
    } else speed *= Math.exp(-seconds * 9);
    meet();

    const quiet = Math.abs(speed) < 1.2 && !photosOnly && opening < 0;
    doors.forEach((_, i) => {
      levels[i] += ((quiet && i === facing && seen > 0.7 ? 1 : 0) - levels[i]) * (1 - Math.exp(-seconds * 5));
      const press = pressed === i && !grip?.moved ? -0.8 : Number(under === i);
      touched[i] += (press - touched[i]) * (1 - Math.exp(-seconds * 16));
    });

    const lean = tilt.read(seconds);
    if (lean) [look.toX, look.toY] = lean;
    const follow = 1 - Math.exp(-seconds * 6);
    look.x += (look.toX - look.x) * follow;
    look.y += (look.toY - look.y) * follow;

    away = clamp(away + ((photosOnly ? 1 : -1) * seconds) / AWAY);
    grown = clamp(grown + (growing * seconds) / GROWING);
    if (settled && (growing > 0 ? grown === 1 : grown === 0)) {
      settled();
      settled = undefined;
    }

    // Two beats and a rest
    const pulse = ((time / 1000) % BEAT) / BEAT;
    beat = Math.exp(-(((pulse - 0.08) * 16) ** 2)) * 0.34 + Math.exp(-(((pulse - 0.25) * 16) ** 2)) * 0.2;
    const since2 = (time - beatAt) / 1000;
    if (since2 < 0.7) beat += Math.sin(Math.min(1, since2 / 0.7) * Math.PI) * 1.7 * Math.exp(-since2 * 3);
  }

  const poseAt = (time) => ({
    time,
    turn,
    speed,
    away,
    rise: reducedMotion.matches ? 1 : seen,
    lookX: look.x,
    lookY: look.y,
    beat: reducedMotion.matches ? 0 : beat,
    wave: reducedMotion.matches || !beatAt ? 0 : clamp((time - beatAt) / RIPPLE),
    opening,
    grown,
    levels,
    touched,
    still: reducedMotion.matches,
  });

  function draw(time) {
    if (!scene) return;
    write();
    scene.pose(poseAt(time));
    scene.render(Math.abs(speed) < 0.6 && seen > 0.99 && opening < 0 && away === 0);
  }

  const inSight = () => seen > 0.004 && !held && !covered && !document.hidden;

  function run(time) {
    frame = 0;
    if (!inSight()) return;
    const seconds = Math.min(0.05, last ? (time - last) / 1000 : 1 / 60);
    last = time;
    const rolling = wall.step(seconds);
    advance(seconds, time);
    // With only the photos left, the browser moves them by itself.
    const alone = photosOnly && away === 1;
    if (!alone || canvas.style.visibility !== 'hidden') {
      scene?.moveSparks(seconds);
      draw(time);
      canvas.style.visibility = alone ? 'hidden' : '';
    }
    if (alone && !rolling && !grip) return;
    // Nothing moves by itself for who asked for less motion.
    if (reducedMotion.matches && !rolling && !grip && away === (photosOnly ? 1 : 0) && !settled) return;
    frame = requestAnimationFrame(run);
  }

  // Starts or stops everything that moves, after any change
  function sync() {
    const on = inSight();
    wall.run(on && opening < 0);
    if (!on) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      tilt.stop();
      return;
    }
    if (!reducedMotion.matches) tilt.start();
    if (reducedMotion.matches) {
      away = photosOnly ? 1 : 0;
      doors.forEach((_, i) => { levels[i] = i === frontOf(goal) ? 0.6 : 0; });
    }
    if (!frame) {
      last = 0;
      frame = requestAnimationFrame(run);
    }
  }

  // -------------------------------------------------------------------------
  // Only the photos
  // -------------------------------------------------------------------------
  function setPhotos(value, quiet = false) {
    if (value === photosOnly || opening >= 0) return;
    photosOnly = value;
    screen.toggleAttribute('data-photos', value);
    onlyButton.lastElementChild.textContent = value ? 'Mostrar todo' : 'Solo fotos';
    list.inert = value;
    if (!quiet) {
      news.textContent = value ? 'Solo se ven las fotos' : 'Vuelven el corazón y sus objetos';
      sound.play('part', !value);
    }
    wall.hover();
    wall.wake(value);
    sync();
  }

  // -------------------------------------------------------------------------
  // Hands
  // -------------------------------------------------------------------------
  const spotAt = (event) => {
    if (!scene || photosOnly) return null;
    const box = canvas.getBoundingClientRect();
    return scene.spot(event.clientX - box.left, event.clientY - box.top);
  };
  const reach = () => (scene?.plan.reachX ?? 240) * 1.05;

  function pickPhoto({ clientX, clientY }) {
    const print = wall.pick(clientX, clientY);
    if (!print) return;
    held = true;
    wall.hover();
    sync();
    photo.open(print);
  }

  function touch(event) {
    const spot = spotAt(event);
    if (spot === 'heart') {
      beatAt = performance.now();
      sound.play('beat');
      navigator.vibrate?.([14, 110, 22]);
      if (!reducedMotion.matches) scene.burst();
      sync();
    } else if (spot === null) pickPhoto(event);
    else if (spot === facing) doors[spot].button.click();
    else go(wayTo(spot));
  }

  stage.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button || opening >= 0 || event.target.closest('a, button')) return;
    sound.wake();
    grip = { id: event.pointerId, x: event.clientX, y: event.clientY, last: event.clientX, time: event.timeStamp, speed: 0 };
    if (photosOnly) wall.grab(event.clientY);
    else pressed = spotAt(event);
    // A finger that stays on a photo sees it move, as the mouse does.
    if (event.pointerType !== 'mouse' && pressed === null) {
      const own = grip;
      const { clientX, clientY } = event;
      own.staying = setTimeout(() => {
        const print = grip === own && !own.moved && wall.pick(clientX, clientY);
        if (!print || !movesOf(print.photo) || reducedMotion.matches) return;
        own.stayed = true;
        wall.hover(print);
      }, STAY);
    }
    sync();
  });
  stage.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'mouse') {
      look.toX = clamp((event.clientX / window.innerWidth) * 2 - 1, -1, 1);
      look.toY = clamp((event.clientY / window.innerHeight) * 2 - 1, -1, 1);
      if (!grip) {
        const spot = event.target.closest('a, button') ? null : spotAt(event);
        under = typeof spot === 'number' ? spot : null;
        const print = photosOnly || spot === null ? event.target.closest('.photo') : null;
        wall.hover(print);
        stage.style.cursor = spot !== null || print ? 'pointer' : '';
      }
    }
    if (event.pointerId !== grip?.id) return;
    if (!grip.moved && Math.abs(event.clientX - grip.x) < TAP) return;
    if (!grip.moved) {
      // From here on it is a drag, wherever it goes.
      grip.moved = true;
      if (grip.stayed) wall.hover();
      grip.turning = !photosOnly;
      grip.last = event.clientX;
      stage.setPointerCapture(grip.id);
      stage.style.cursor = 'grabbing';
      under = null;
      return;
    }
    const distance = event.clientX - grip.last;
    const seconds = Math.max(0.004, (event.timeStamp - grip.time) / 1000);
    grip.last = event.clientX;
    grip.time = event.timeStamp;
    if (photosOnly) {
      wall.drag(distance);
      grip.speed += (distance / seconds - grip.speed) * 0.45;
    } else {
      turn += distance / reach();
      grip.speed += (distance / seconds / reach() - grip.speed) * 0.45;
      speed = grip.speed;
    }
  });
  const letGo = (event) => {
    if (event.pointerId !== grip?.id) return;
    const { moved, speed: thrown, time, staying, stayed } = grip;
    clearTimeout(staying);
    if (stayed) wall.hover();
    grip = undefined;
    pressed = null;
    stage.style.cursor = '';
    // Stopped before letting go
    const force = event.timeStamp - time > 90 ? 0 : thrown;
    if (photosOnly) wall.release(moved ? force : 0);
    else {
      speed = moved ? clamp(force, -FASTEST, FASTEST) : 0;
      goal = Math.round((turn + speed * 0.3) / step) * step;
      if (reducedMotion.matches) {
        turn = goal;
        speed = 0;
      }
    }
    if (event.type === 'pointerup' && !moved && !(stayed && event.timeStamp - time > 480)) touch(event);
    sync();
  };
  stage.addEventListener('pointerup', letGo);
  stage.addEventListener('pointercancel', letGo);
  stage.addEventListener('pointerleave', () => {
    under = null;
    wall.hover();
    look.toX = 0;
    look.toY = 0;
  });
  // Two fingers to the side on a touchpad
  let wheeled = 0;
  stage.addEventListener('wheel', (event) => {
    if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) || photosOnly || opening >= 0) return;
    event.preventDefault();
    turn -= event.deltaX / reach() / 1.6;
    speed = 0;
    goal = turn;
    clearTimeout(wheeled);
    wheeled = setTimeout(() => { goal = Math.round(turn / step) * step; }, 90);
    sync();
  }, { passive: false });

  onlyButton.addEventListener('click', () => setPhotos(!photosOnly));
  turns.forEach((button) => button.addEventListener('click', () => go(goal + Number(button.dataset.way) * step)));

  doors.forEach(({ button, soon, item }, i) => {
    button.addEventListener('focus', () => {
      if (facing !== i && !grip && button.matches(':focus-visible')) go(wayTo(i));
    });
    if (!soon) return;
    const name = button.textContent;
    let timer = 0;
    button.addEventListener('click', () => {
      clearTimeout(timer);
      item.dataset.told = '';
      button.textContent = 'Lo estoy preparando';
      sound.play('pass', 0, 1.4);
      timer = setTimeout(() => {
        delete item.dataset.told;
        button.textContent = name;
      }, 1700);
    });
  });

  screen.querySelector('.film-view').addEventListener('keydown', (event) => {
    if (seen < 0.6 || opening >= 0 || photo.isOpen || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape' && photosOnly) setPhotos(false);
    const side = { ArrowLeft: 1, ArrowRight: -1 }[event.key];
    if (!side || photosOnly) return;
    event.preventDefault();
    go(goal + side * step);
    if (list.contains(document.activeElement)) doors[frontOf(goal)].button.focus({ preventScroll: true });
  });

  // -------------------------------------------------------------------------
  // The window
  // -------------------------------------------------------------------------
  function measure() {
    wall.resize();
    const width = stage.clientWidth || window.innerWidth;
    const height = stage.clientHeight || window.innerHeight;
    if (!scene) return;
    scene.resize(width, height);
    stage.style.setProperty('--name', `${scene.plan.name}px`);
    if (!frame) draw(performance.now());
  }

  // -------------------------------------------------------------------------
  // Getting ready, while the form is being filled in
  // -------------------------------------------------------------------------
  const breathe = () => new Promise((resolve) => {
    if (window.requestIdleCallback) requestIdleCallback(() => resolve(), { timeout: 160 });
    else setTimeout(resolve, 20);
  });

  let calm;
  const calmed = new Promise((resolve) => { calm = resolve; });

  // What is private about the two of them: the day it all began, and the photos
  async function read() {
    const data = await readData();
    const photos = await readPhotos(data.fotos);
    const day = data.juntos && new Date(data.juntos.length > 10 ? data.juntos : `${data.juntos}T00:00`);
    if (day && !Number.isNaN(day.getTime()) && day < new Date()) since = day;
    return { all: inCompany(photos), book: arrange(photos, data.juntos) };
  }
  async function change({ all, book }) {
    wall.change(spread(all));
    await scene?.change(all, book);
  }

  async function build() {
    // Before the padlock opens nothing private can be read: everything is built with
    // the drawings, and the photos take their place once the film is on.
    const isEarly = !(await isInside());
    const { all, book } = isEarly ? { all: inCompany([]), book: arrange(inCompany([])) } : await read();
    wall.prepare(spread(all));
    if (isEarly) inside.then(read).then((found) => Promise.all([calmed, preparing]).then(() => change(found))).catch(() => {});
    // Somebody has added some, from the album.
    window.addEventListener('photos:changed', () => read().then(change).catch(() => {}));

    const probe = document.createElement('canvas').getContext('webgl2');
    probe?.getExtension('WEBGL_lose_context')?.loseContext();
    if (!probe) throw new Error('Sin WebGL');
    const [{ createLobbyScene }, { loadArt }] = await Promise.all([
      import('./lobby-scene.js'),
      import('./letter-paint.js'),
      ...['italic 400 24px "Instrument Serif"', '400 24px "Archivo Black"'].map((face) => document.fonts.load(face)),
    ]);
    const art = await loadArt(ART);
    await breathe();
    const built = await createLobbyScene(canvas, doors.map(({ name }) => name), art, all, book, breathe);
    built.resize(stage.clientWidth || window.innerWidth, stage.clientHeight || window.innerHeight);
    await built.warm({ ...poseAt(0), rise: 1 });
    scene = built;
    measure();
    // The first one takes the longest.
    draw(performance.now());
    place.dataset.ready = '';
    new ResizeObserver(measure).observe(stage);
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      scene = undefined;
      flatten();
    });
    sync();
  }

  // Without 3D there is still a heart, and a list of doors.
  function flatten() {
    delete place.dataset.ready;
    place.dataset.flat = '';
  }

  show(0);

  return {
    prepare() {
      preparing ??= build().catch((problem) => {
        console.warn(problem);
        flatten();
      });
    },

    // The film is on, and nothing else moves.
    settle() { calm(); },

    // From 0, all film, to 1, all lobby
    follow(part) {
      const before = seen;
      seen = part;
      if (seen < 0.3 && photosOnly) {
        setPhotos(false, true);
        away = 0;
      }
      if (before > 0.004 !== seen > 0.004 || (reducedMotion.matches && seen > 0.004)) sync();
    },

    // The tunnel, the letter and other things that need the whole window
    rest(value) {
      covered = value;
      sync();
    },

    // The thing of that name takes the window and everything else leaves. Says
    // if it could.
    async enter(name) {
      const i = doors.findIndex((door) => door.name === name);
      if (!scene || reducedMotion.matches || seen < 0.97 || photosOnly || opening >= 0 || i !== facing || !inSight()) return false;
      opening = i;
      growing = 1;
      place.dataset.opening = '';
      sound.play('part', false);
      sync();
      await new Promise((resolve) => { settled = resolve; });
      return true;
    },
    leave() {
      if (opening < 0) return;
      growing = -1;
      delete place.dataset.opening;
      settled?.();
      settled = () => {
        opening = -1;
        growing = 0;
        sync();
      };
      sync();
    },

    reset() {
      if (photo.isOpen) photo.close();
      setPhotos(false, true);
      delete place.dataset.opening;
      settled?.();
      settled = undefined;
      [opening, growing, grown, away, speed, turn, goal, seen] = [-1, 0, 0, 0, 0, 0, 0, 0];
      covered = false;
      meet();
      sync();
    },
  };
}
