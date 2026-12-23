// The portfolio changes theme with a circle that grows from its button. Here
// the circle grows from the open heart and its edge is made of hearts: each
// one rides it for a moment, comes loose, floats up and fades away.

const TAU = Math.PI * 2;
export const GROWTH = 1150;

// Coming out slowly, crossing the screen and slowing down at the corners
const ease = (t) => (t < 0.45 ? 0.45 * (t / 0.45) ** 1.7 : 1 - 0.55 * ((1 - t) / 0.55) ** 1.6);
const smooth = (t) => t * t * (3 - 2 * t);
const within = (value) => Math.min(1, Math.max(0, value));

// The page's own heart, in the pinks that read on both sides of the edge
const tints = [
  ['#ff34e0', '#ff08c4', '#ff0a9c'],
  ['#ff9fe0', '#ff6fca', '#ff52b8'],
  ['#fff0f9', '#ffcdea', '#ffa8d9'],
];
export function paintHearts(size) {
  const [body, lights] = ['fb-heart', 'fb-lights']
    .map((id) => new Path2D(document.getElementById(id).getAttribute('d')));
  return tints.map((stops) => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    const scale = size / 312;
    context.setTransform(scale, 0, 0, scale, size / 2 - 264 * scale, size / 2 - 273 * scale);
    const fill = context.createLinearGradient(0, 140, 0, 406);
    stops.forEach((color, i) => fill.addColorStop(i * 0.5, color));
    context.fillStyle = fill;
    context.fill(body);
    context.lineWidth = 5;
    context.strokeStyle = 'rgba(255, 214, 240, .8)';
    context.stroke(body);
    context.translate(110, 120);
    context.scale(0.25, 0.25);
    context.fillStyle = '#fff';
    context.fill(lights);
    return canvas;
  });
}

// The circle is painted along with its hearts, on a canvas behind the words of
// `screen`: clipping the page itself makes some phones stop for a moment.
// `ready` settles once everything has been drawn too faint to be seen, so that
// nothing is new when it moves. `reveal` then fills the window from the point
// (x, y) and settles when it is covered; the last hearts go on rising.
export function prepareHeartReveal(screen) {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const size = Math.min(46, Math.max(28, Math.min(width, height) * 0.058));
  const density = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3.4e6 / (width * height)));

  const canvas = document.createElement('canvas');
  canvas.className = 'heart-edge';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  const context = canvas.getContext('2d');
  const sprites = paintHearts(Math.ceil(size * 1.35 * density));
  screen.prepend(canvas);
  screen.dataset.preparing = '';
  screen.hidden = false;
  const paper = getComputedStyle(screen).getPropertyValue('--inside');

  let settle;
  const covered = new Promise((resolve) => { settle = resolve; });
  let x = 0;
  let y = 0;
  let reach = 0;
  let hearts = [];
  let start = 0;
  let last = 0;
  let frame = 0;

  const seen = (px, py) => px > -size && py > -size && px < width + size && py < height + size;

  // A free spot on the part of the edge that can be seen, away from the others
  function freeAngle(arc, riding) {
    let best = 0;
    let room = -1;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const angle = arc[Math.floor(Math.random() * arc.length)] + (Math.random() - 0.5) * (TAU / 96);
      let nearest = TAU;
      for (const other of riding) {
        const apart = Math.abs(((angle - other.angle + Math.PI * 3) % TAU) - Math.PI);
        if (apart < nearest) nearest = apart;
      }
      if (nearest > room) {
        room = nearest;
        best = angle;
      }
    }
    return best;
  }

  function letGo(heart, now, radius, speed) {
    heart.free = now;
    heart.x = x + Math.cos(heart.angle) * (radius + heart.offset);
    heart.y = y + Math.sin(heart.angle) * (radius + heart.offset);
    heart.pushX = Math.cos(heart.angle) * speed * 0.1;
    heart.pushY = Math.sin(heart.angle) * speed * 0.06;
  }

  function feed(now, radius, speed) {
    const riding = hearts.filter((heart) => !heart.free);
    const arc = [];
    for (let i = 0; i < 96; i += 1) {
      const angle = (i / 96) * TAU;
      if (seen(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius)) arc.push(angle);
    }
    if (!arc.length) return;
    const wanted = Math.min(230, Math.ceil(((arc.length / 96) * TAU * radius) / (size * 0.4)) + 3);
    while (riding.length < wanted) {
      const heart = {
        angle: freeAngle(arc, riding),
        born: now,
        until: now + 90 + Math.random() * 230,
        free: 0,
        offset: (Math.random() - 0.5) * size * 0.45,
        size: size * (0.62 + Math.random() * 0.7),
        sprite: sprites[Math.random() < 0.5 ? 0 : 1 + Math.round(Math.random())],
        lean: (Math.random() - 0.5) * 0.9,
        spin: (Math.random() - 0.5) * 1.1,
        rise: 90 + Math.random() * 170,
        sway: Math.random() * TAU,
        life: 750 + Math.random() * 750,
      };
      riding.push(heart);
      hearts.push(heart);
    }
    for (const heart of riding) if (now >= heart.until) letGo(heart, now, radius, speed);
  }

  function disc(radius, color, alpha = 1) {
    if (alpha <= 0) return;
    context.setTransform(density, 0, 0, density, x * density, y * density);
    context.globalAlpha = alpha;
    context.fillStyle = color;
    context.beginPath();
    context.arc(0, 0, radius, 0, TAU);
    context.fill();
  }

  function draw(now, radius) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    // The light of the heart comes first and the colour of the screen after it.
    if (!grown) disc(radius, paper);
    disc(radius, '#ffcfeb', 1 - within((now - start - 100) / 620) ** 2);
    hearts = hearts.filter((heart) => !heart.free || now - heart.free < heart.life);
    for (const heart of hearts) {
      let scale = 0.35 + 0.65 * smooth(within((now - heart.born) / 110));
      let px = x + Math.cos(heart.angle) * (radius + heart.offset);
      let py = y + Math.sin(heart.angle) * (radius + heart.offset);
      let lean = heart.lean;
      let alpha = 1;
      if (heart.free) {
        const time = (now - heart.free) / 1000;
        const age = (now - heart.free) / heart.life;
        const drag = (1 - Math.exp(-4 * time)) / 4;
        px = heart.x + heart.pushX * drag + (Math.sin(heart.sway + time * 4) - Math.sin(heart.sway)) * 9;
        py = heart.y + heart.pushY * drag - heart.rise * time - 95 * time * time;
        lean += heart.spin * time;
        alpha = 1 - smooth(within((age - 0.3) / 0.7));
        scale *= 1 - 0.35 * age;
      }
      if (!seen(px, py)) continue;
      const span = heart.size * 1.35 * scale;
      const cos = Math.cos(lean) * density;
      const sin = Math.sin(lean) * density;
      context.globalAlpha = alpha;
      context.setTransform(cos, sin, -sin, cos, px * density, py * density);
      context.drawImage(heart.sprite, -span / 2, -span / 2, span, span);
    }
    context.globalAlpha = 1;
  }

  function finish() {
    cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange', onHidden);
    delete screen.dataset.preparing;
    delete screen.dataset.arriving;
    canvas.remove();
    settle();
  }
  // Frames stop in a hidden tab, so the screen is simply left uncovered.
  function onHidden() {
    if (document.hidden) finish();
  }

  let grown = false;
  function tick(now) {
    start ||= now;
    const progress = within((now - start) / GROWTH);
    const radius = ease(progress) * reach;
    if (!grown) {
      const speed = ((radius - last) / Math.max(8, now - (tick.at ?? now - 16))) * 1000;
      feed(now, radius, speed);
      if (progress === 1) {
        grown = true;
        screen.dataset.arriving = 'covered';
        for (const heart of hearts) if (!heart.free) letGo(heart, now, radius, speed);
        settle();
      }
    }
    last = radius;
    tick.at = now;
    draw(now, radius);
    if (grown && !hearts.length) finish();
    else frame = requestAnimationFrame(tick);
  }

  disc(height / 3, '#ffcfeb', 0.004);
  sprites.forEach((sprite) => {
    context.rotate(0.3);
    context.drawImage(sprite, 0, 0);
  });
  const ready = new Promise((resolve) => {
    let frames = 4;
    const wait = () => { if (frames -= 1) requestAnimationFrame(wait); else resolve(); };
    requestAnimationFrame(wait);
    setTimeout(resolve, 400);
  });

  return {
    ready,
    reveal(from) {
      delete screen.dataset.preparing;
      ({ x, y } = from);
      reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) + size;
      screen.dataset.arriving = '';
      document.addEventListener('visibilitychange', onHidden);
      if (document.hidden) finish();
      else frame = requestAnimationFrame(tick);
      return covered;
    },
    // Leaves the picture as it is, for the tunnel to close over it.
    hold() {
      cancelAnimationFrame(frame);
      screen.getAnimations({ subtree: true }).forEach((animation) => animation.pause());
      document.removeEventListener('visibilitychange', onHidden);
    },
    cancel: finish,
  };
}
