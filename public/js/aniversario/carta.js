import { createHeartSound } from '../corazon/heart-sound.js';
import { createTilt } from './heart-tilt.js';
import { loadArt, paintPanel, readWords } from './letter-paint.js';
import { fileOf, requireInside } from './server.js';

// The letter: turn the envelope any way, hold the wax until it breaks in two,
// lift the flap, pull the paper out and read it. Every step follows the finger, and the
// button under the envelope does it for whoever prefers to press.

const STEPS = {
  front: 'Dale la vuelta',
  sealed: 'Mantén pulsado el sello',
  unsealed: 'Levanta la solapa',
  open: 'Saca la carta',
};
// The wax cracks three times, one for each year, and then it breaks.
const HOLDING = 1.7;
const CRACKS = [[0.05, 0.3], [0.36, 0.6], [0.68, 0.87]];
const AJAR = 0.13;
// How far a finger goes, in pixels, before it is not a tap
const TAP = 8;
const ADDRESS = { to: 'Para mi vida entera', from: 'Samuel' };
const UNFOLDING = 2.3;
const FOLDING = 1.7;

const mail = document.querySelector('.mail');
const canvas = mail.querySelector('.mail-canvas');
const step = mail.querySelector('.mail-step');
const news = mail.querySelector('[role="status"]');
const reader = mail.querySelector('.reader');
const sheet = mail.querySelector('.sheet');
const end = sheet.querySelector('.sheet-end');
const closeButton = mail.querySelector('.reader-close');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const sound = createHeartSound();

// Open over the anniversary page, that page closes it. On its own after a
// reload, the Back button may only change the address.
const back = document.querySelector('.back-link');
const holder = window.frameElement?.matches('.room-frame') ? window.frameElement : null;
if (holder) {
  // Its envelope is already there, under this page.
  mail.classList.toggle('is-grown', 'grown' in holder.dataset);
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

// `carta.txt` has what goes on the envelope, a line with ---, and the letter,
// with an empty line between paragraphs.
async function readLetter() {
  const address = { ...ADDRESS };
  try {
    const file = await fileOf('carta.txt');
    const response = file && await fetch(file, { cache: 'no-cache' });
    if (!response?.ok) return address;
    const [, head, body] = (await response.text()).replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '')
      .match(/^([\s\S]*?)\n-{3,}[ \t]*\n([\s\S]*)$/) ?? [];
    const paragraphs = body?.trim().split(/\n\s*\n/).filter(Boolean) ?? [];
    if (!paragraphs.length) return address;
    head.split('\n').forEach((line) => {
      const [, name, value] = line.match(/^\s*(sobre|de)\s*:\s*(.*?)\s*$/i) ?? [];
      if (name) address[name.toLowerCase() === 'de' ? 'from' : 'to'] = value;
    });
    address.to ||= ADDRESS.to;
    const write = (text) => {
      const paragraph = document.createElement('p');
      paragraph.textContent = text;
      return paragraph;
    };
    // The goodbye goes next to the flowers.
    const goodbye = paragraphs.pop();
    sheet.querySelectorAll(':scope > p').forEach((paragraph) => paragraph.remove());
    end.before(...paragraphs.map(write));
    end.querySelector('p').replaceWith(write(goodbye));
  } catch {
    // Without the file, or without a connection, the sample stays.
  }
  return address;
}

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
    },
  };
}

function mount({ createLetterScene, LETTER: shape }, { createSpin }, address, art) {
  const scene = createLetterScene(canvas, address, art);
  // The one that comes from the lobby is already showing the seal.
  const spin = createSpin(reducedMotion, mail.classList.contains('is-grown') ? 'seal' : 'address');
  const flap = spring(0, 60, 11);
  const pull = spring(0, 75, 14);
  const apart = spring(0, 190, 15);
  const look = [spring(0, 50, 14), spring(0, 50, 14)];
  const tilt = createTilt();

  // 'sealed', 'unsealed', 'open', 'reading' (out of the envelope) and 'closing'
  let stage = 'sealed';
  // How long the wax has been held, from 0 to 1, by the finger or by itself
  let held = 0;
  let holding = '';
  let cracks = 0;
  let crack = 0;
  let strain = 0;
  let healing = false;
  let read = 0;
  let direction = 0;
  let live = false;
  let grip = null;
  let idleSince = 0;
  let frame = 0;
  let last = 0;
  let visible = false;
  let now = 0;

  // -------------------------------------------------------------------------
  // Words
  // -------------------------------------------------------------------------
  let shown = '';
  const isBusy = () => direction || live || healing || holding || pull.target === 1
    || (stage === 'unsealed' && flap.target === 1);
  function tell() {
    let name = stage;
    if (spin.isAway && isFree()) name = 'front';
    // Nothing to say while it is being done
    const words = isBusy() || spin.isFree || grip?.moved > TAP ? '' : STEPS[name] ?? '';
    mail.dataset.stage = name;
    if (words === shown) return;
    shown = words;
    // Still there for the keyboard, which would lose its place
    step.classList.toggle('is-away', !words);
    step.setAttribute('aria-disabled', !words);
    if (!words) return;
    step.textContent = words;
    news.textContent = words;
  }

  // -------------------------------------------------------------------------
  // The real text, and its copy on the 3D paper
  // -------------------------------------------------------------------------
  let sheetWidth = 0;
  let count = 0;
  function layOut(force) {
    scene.resize();
    const width = sheet.offsetWidth;
    const panel = width * shape.fold;
    if (force || width !== sheetWidth) {
      sheetWidth = width;
      sheet.style.setProperty('--panels', 0);
      count = Math.max(2, Math.ceil(sheet.offsetHeight / panel - 0.01));
      sheet.classList.toggle('is-odd', count % 2 === 1);
      sheet.style.setProperty('--panel', `${panel}px`);
      sheet.style.setProperty('--panels', count);
    } else if (!force) {
      placeLetter();
      return;
    }
    // Only the folds that fit on the window need their words.
    const words = readWords(sheet);
    // As many pixels as the screen has: the real text looks the same.
    const density = Math.min(window.devicePixelRatio || 1, 2);
    const needed = Math.min(count, Math.ceil(window.innerHeight / panel) + 1);
    placeLetter(Array.from({ length: needed }, (_, i) => (
      paintPanel(art, words, { width, height: panel, density }, i, count)
    )));
  }
  let pictures = [];
  function placeLetter(fresh) {
    if (fresh) pictures = fresh;
    const box = sheet.getBoundingClientRect();
    scene.setSheet({ left: box.left, top: box.top + reader.scrollTop, width: box.width }, pictures, count);
  }

  // -------------------------------------------------------------------------
  // Steps
  // -------------------------------------------------------------------------
  function unseal() {
    stage = 'unsealed';
    holding = '';
    spin.settle('seal');
    crack = 1;
    apart.target = 1;
    flap.target = AJAR;
    flap.speed = 0.9;
    if (!reducedMotion.matches) scene.burst();
    sound.play('unseal');
    navigator.vibrate?.(45);
  }

  function turnOver() {
    spin.turnOver();
    sound.play('paper', 0.42, 0.6);
  }

  function openFlap() {
    flap.target = 1;
    sound.play('paper', 0.5, 0.9);
  }

  function pullOut() {
    pull.target = 1;
    spin.settle('seal');
    sound.play('paper', 0.6, 0.8);
  }

  function act() {
    idleSince = now;
    if (isBusy() || grip?.kind) return;
    if (spin.isAway) turnOver();
    else if (stage === 'sealed') holding = 'alone';
    else if (stage === 'unsealed') openFlap();
    else if (stage === 'open') pullOut();
  }

  function startReading() {
    stage = 'reading';
    direction = 1;
    sound.play('unfold', UNFOLDING);
  }

  function showText() {
    direction = 0;
    live = true;
    reader.classList.add('is-live');
    reader.focus({ preventScroll: true });
    news.textContent = '';
    // The 3D one rests once it is covered.
    setTimeout(() => { if (live) canvas.style.visibility = 'hidden'; }, 260);
  }

  async function putAway() {
    if (!live) return;
    if (reader.scrollTop > 0) {
      reader.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
      const limit = performance.now() + 900;
      while (reader.scrollTop > 0.5 && performance.now() < limit) {
        await new Promise((resolve) => { requestAnimationFrame(resolve); });
      }
      reader.scrollTop = 0;
    }
    if (!live) return;
    live = false;
    canvas.style.visibility = '';
    scene.render();
    reader.classList.remove('is-live');
    stage = 'closing';
    direction = -1;
    sound.play('unfold', FOLDING);
    start();
    step.focus({ preventScroll: true });
  }

  // -------------------------------------------------------------------------
  // Every frame
  // -------------------------------------------------------------------------
  // The cracks stay when the finger leaves: it goes on from there.
  function press(seconds) {
    if (healing) {
      held = Math.max(0, held - seconds * 2.4);
      crack = held;
      if (!held) {
        healing = false;
        cracks = 0;
      }
    }
    if (stage !== 'sealed' || spin.isAway) holding = '';
    if (holding && !healing) held = clamp(held + seconds / HOLDING);
    if (holding && cracks < CRACKS.length && held >= CRACKS[cracks][0]) {
      sound.play('crack', 0.6 + cracks * 0.2);
      navigator.vibrate?.(14);
      cracks += 1;
      strain = 1.6;
    }
    // Each crack runs at once, and then creeps on.
    if (cracks && !healing && stage === 'sealed') {
      const goal = CRACKS[cracks - 1][1] + 0.08 * held;
      crack += (goal - crack) * (1 - Math.exp(-seconds * 22));
    }
    strain += ((holding ? 0.75 + held * 0.25 : 0) - strain) * (1 - Math.exp(-seconds * 13));
    if (holding && held === 1) unseal();
  }

  function advance(seconds) {
    if (direction) {
      const speed = reducedMotion.matches ? Infinity : 1 / (direction > 0 ? UNFOLDING : FOLDING);
      read = clamp(read + direction * speed * seconds);
      if (direction > 0 && read === 1) showText();
      else if (direction < 0 && read === 0) {
        direction = 0;
        pull.target = 0;
        sound.play('paper', 0.45, 0.7);
      }
    }
    if (stage === 'unsealed' && flap.target === 1 && flap.value > 0.72) {
      stage = 'open';
      pull.target = 0.055;
    }
    if (stage === 'open' && pull.target === 1 && pull.value > 0.975) startReading();
    if (stage === 'closing' && !direction) {
      if (pull.target === 0 && pull.value < 0.04 && flap.target === 1) {
        flap.target = 0;
        sound.play('paper', 0.4, 0.8);
      }
      if (flap.target === 0 && flap.value < 0.012) {
        // Pressed again, the wax is one piece.
        stage = 'sealed';
        flap.speed = 0;
        apart.target = 0;
        held = 1;
        healing = true;
        strain = 1.8;
        sound.play('press', 0.5);
      }
    }
  }

  // Whoever does not touch it for a while sees that it can be turned any way.
  function invite() {
    if (stage !== 'sealed' || held || grip || spin.isFree || reducedMotion.matches) return [0, 0];
    const part = ((now - idleSince - 4) % 7) / 1.9;
    if (part < 0 || part > 1) return [0, 0];
    const much = Math.sin(part * Math.PI) ** 2;
    return [Math.sin(part * Math.PI * 2) * much * 0.3, much * 0.4];
  }

  function pose(time) {
    const still = reducedMotion.matches;
    const [lookX, lookY] = look.map(({ value }) => value);
    const flutter = !still && stage === 'unsealed' && !grip && flap.target === AJAR ? Math.sin(now * 2.3) * 0.014 : 0;
    const peek = !still && stage === 'open' && !grip && pull.target < 1 ? Math.sin(now * 2) * 0.012 : 0;
    scene.pose({
      time,
      spin: spin.now,
      nod: invite(),
      lookX,
      lookY,
      crack,
      apart: apart.value,
      strain,
      flap: Math.max(0, flap.value + flutter),
      curl: clamp(flap.speed * 0.06, -0.3, 0.3),
      pull: pull.value + peek,
      read,
      still,
    });
  }

  function draw(time) {
    pose(time);
    scene.render();
  }

  function tick(time) {
    frame = 0;
    if (live || !visible || document.hidden) return;
    const seconds = last ? Math.min((time - last) / 1000, 0.05) : 1 / 60;
    last = time;
    now += seconds;
    const held = tilt.read(seconds);
    if (held) [look[0].target, look[1].target] = held;
    press(seconds);
    advance(seconds);
    [spin, flap, pull, apart, ...look].forEach((part) => part.follow(seconds));
    scene.moveCrumbs(seconds);
    tell();
    draw(time);
    if (!live) frame = requestAnimationFrame(tick);
    else frame = 0;
  }

  function start() {
    if (frame || live || !visible || document.hidden) return;
    last = 0;
    tilt.start();
    frame = requestAnimationFrame(tick);
  }

  // -------------------------------------------------------------------------
  // Hands
  // -------------------------------------------------------------------------
  const isFree = () => !direction && !live && !healing && (stage === 'sealed' || stage === 'unsealed' || stage === 'open');

  canvas.addEventListener('pointerdown', (event) => {
    if (!isFree() || grip || event.button) return;
    const place = scene.spot(event.clientX, event.clientY, flap.value, pull.value);
    if (!place) return;
    sound.wake();
    idleSince = now;
    canvas.setPointerCapture(event.pointerId);
    // A finger stops it while it spins.
    const caught = spin.isFree;
    if (caught) spin.grab();
    grip = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      time: event.timeStamp,
      // What the hand is doing: 'turn', 'lift' (the flap, or the letter) or nothing yet
      kind: caught ? 'turn' : '',
      flap: flap.value,
      pull: pull.value,
      moved: 0,
      speed: 0,
      lastY: event.clientY,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      wax: place === 'seal' && stage === 'sealed' && !caught && !spin.isAway && spin.facing > 0.5,
    };
    if (grip.wax) holding = 'held';
    canvas.classList.add('is-held');
    hover(place);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!grip) {
      if (event.pointerType === 'mouse') {
        look[0].target = (event.clientX / window.innerWidth) * 2 - 1;
        look[1].target = (event.clientY / window.innerHeight) * 2 - 1;
        hover(isFree() ? scene.spot(event.clientX, event.clientY, flap.value, pull.value) : null);
      }
      return;
    }
    if (event.pointerId !== grip.id) return;
    const dx = event.clientX - grip.x;
    const dy = grip.y - event.clientY;
    grip.moved = Math.max(grip.moved, Math.hypot(dx, dy));
    const seconds = Math.max(0.001, (event.timeStamp - grip.lastTime) / 1000);
    const right = event.clientX - grip.lastX;
    const down = event.clientY - grip.lastY;
    grip.speed += (-down / seconds - grip.speed) * 0.4;
    grip.lastX = event.clientX;
    grip.lastY = event.clientY;
    grip.lastTime = event.timeStamp;

    // A finger that slides off the wax wants to turn the envelope.
    if (!grip.kind && grip.moved > (grip.wax ? 34 : TAP)) {
      // Up is for the flap and for the letter, once they can move.
      const lifts = !spin.isAway && stage !== 'sealed' && (pull.target === 1 || dy > Math.abs(dx) * 0.7);
      grip.kind = lifts ? 'lift' : 'turn';
      grip.wax = false;
      if (!lifts) {
        holding = '';
        spin.grab();
      }
    }
    if (grip.kind === 'turn') {
      const { unit } = scene.view;
      spin.roll((right / unit) * 1.15, (down / unit) * 1.15);
    } else if (grip.kind === 'lift' && stage === 'unsealed') {
      flap.target = clamp(scene.flapFrom(Math.max(grip.flap, AJAR), (dy / scene.view.unit) * 1.25), 0.03, 0.99);
    } else if (grip.kind === 'lift' && stage === 'open') {
      pull.target = clamp(grip.pull + ((dy / scene.view.unit) * 1.25) / scene.travel, 0, 0.99);
    }
  });

  function letGo(event) {
    if (!grip || event.pointerId !== grip.id) return;
    const { kind, wax, speed, time } = grip;
    grip = null;
    canvas.classList.remove('is-held');
    if (holding === 'held') holding = '';
    idleSince = now;
    if (kind === 'turn') {
      if (spin.release()) sound.play('paper', 0.35, 0.5);
      return;
    }
    if (!isFree()) return;
    const cancelled = event.type === 'pointercancel';
    if (!kind) {
      if (!cancelled && !wax && event.timeStamp - time < 500) act();
      return;
    }
    if (stage === 'unsealed') {
      if (flap.target > 0.55 || speed > 700) openFlap();
      else flap.target = AJAR;
    } else if (pull.target > 0.36 || speed > 500) pullOut();
    else pull.target = 0.055;
  }
  canvas.addEventListener('pointerup', letGo);
  canvas.addEventListener('pointercancel', letGo);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  function hover(place) {
    if (!place) canvas.style.cursor = '';
    else if (grip) canvas.style.cursor = 'grabbing';
    else canvas.style.cursor = place === 'seal' && stage === 'sealed' && !spin.isAway ? 'pointer' : 'grab';
  }

  document.documentElement.addEventListener('pointerleave', () => look.forEach((part) => { part.target = 0; }));
  step.addEventListener('click', () => {
    sound.wake();
    act();
  });
  closeButton.addEventListener('click', putAway);
  // The way back does not get over the words.
  reader.addEventListener('scroll', () => {
    document.body.classList.toggle('is-down', reader.scrollTop > 12);
  }, { passive: true });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') putAway();
  });

  // -------------------------------------------------------------------------
  // Window
  // -------------------------------------------------------------------------
  let resizing = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizing);
    resizing = requestAnimationFrame(() => {
      layOut();
      if (!live && visible) draw(performance.now());
    });
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      tilt.stop();
    } else start();
  });
  canvas.addEventListener('webglcontextlost', () => {
    // The letter can still be read.
    cancelAnimationFrame(frame);
    live = true;
    mail.classList.remove('has-3d');
    step.hidden = true;
  });

  if (reducedMotion.matches) spin.follow(0);
  layOut(true);
  pose(performance.now());
  // Shaders compile in the background: waiting for them would freeze the page.
  return Promise.race([
    scene.compile().catch(() => {}),
    new Promise((resolve) => { setTimeout(resolve, 4000); }),
  ]).then(() => {
    visible = true;
    draw(performance.now());
    step.hidden = false;
    mail.classList.add('is-ready');
    start();
    setTimeout(() => sound.prepare(), 900);
  });
}

await requireInside();
const address = await readLetter();
// Before the page is laid out for the 3D, to know if there will be any
const probe = document.createElement('canvas').getContext('webgl2');
probe?.getExtension('WEBGL_lose_context')?.loseContext();
if (probe) {
  try {
    const [letterScene, letterSpin, art] = await Promise.all([
      import('./letter-scene.js'),
      import('./letter-spin.js'),
      loadArt(),
      end.querySelector('img').decode(),
      ...['italic 400 24px "Instrument Serif"', '400 24px "Archivo Black"'].map((face) => document.fonts.load(face)),
    ]);
    mail.classList.add('has-3d');
    await mount(letterScene, letterSpin, address, art);
  } catch (problem) {
    console.error(problem);
    mail.classList.remove('has-3d');
    step.hidden = true;
  }
}
if (holder) requestAnimationFrame(() => window.parent.dispatchEvent(new Event('room:ready')));
