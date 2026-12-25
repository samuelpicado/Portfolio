import { carve, castShadow, cutPieces, gridFor, MARGIN } from './puzzle-cut.js';
import { EDGE } from './photos.js';
import { inkDensity } from './sharpness.js';

const NEAR = 0.3;
const FINGER = 30;
const SPILL = 640;
const SETTLE = 130;
const RAISED = { blur: 17, drop: 15, color: 'rgba(92, 16, 64, .4)' };
const SHINE = 1150;
const KEPT = 'aniversario-rompecabezas';

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const out = (part) => 1 - (1 - part) ** 3;
const mix = (from, to, part) => from + (to - from) * part;
const wait = (time) => new Promise((resolve) => { setTimeout(resolve, time); });

export const keyOf = (photo) => photo.id ?? photo.source;

export function readKept(photos) {
  try {
    const kept = JSON.parse(localStorage.getItem(KEPT));
    const photo = kept && photos.find((some) => keyOf(some) === kept.photo);
    return photo ? { ...kept, photo } : undefined;
  } catch {
    return undefined;
  }
}
export function forget() {
  try { localStorage.removeItem(KEPT); } catch {}
}

export function createPuzzle(table, { sound, reducedMotion, say }) {
  const canvas = table.querySelector('.puzzle-canvas');
  const tools = table.querySelector('.puzzle-tools');
  const [tidyButton, peekButton] = tools.querySelectorAll('button');
  const context = canvas.getContext('2d');
  const still = document.createElement('canvas');
  const under = still.getContext('2d');

  let game;
  let density = 1;
  let stage = { width: 1, height: 1 };
  let isStale = true;
  let frame = 0;
  let last = 0;
  const hands = new Map();

  const centerOf = (piece, group) => [
    game.board.x + piece.x + game.cut.wide / 2 + group.x,
    game.board.y + piece.y + game.cut.tall / 2 + group.y,
  ];
  const isMoving = (group) => group.held || group.lift > 0.001 || Boolean(group.move);

  function layBoard(ratio) {
    const { width, height } = stage;
    const isUpright = width < height * 0.9;
    const area = width * height * 0.31;
    let wide = Math.sqrt(area * ratio);
    wide = Math.min(wide, width * (isUpright ? 0.9 : 0.6), height * (isUpright ? 0.6 : 0.9) * ratio);
    const tall = wide / ratio;
    return {
      width: wide, height: tall, isUpright,
      x: (width - wide) / 2,
      y: isUpright ? Math.max(12, Math.min(26, height * 0.03)) : (height - tall) / 2,
    };
  }

  async function carveAll() {
    const { pieces } = game.cut;
    const { width, height } = game.board;
    const own = game;
    const scaled = document.createElement('canvas');
    scaled.width = Math.round(width * density);
    scaled.height = Math.round(height * density);
    const brush = scaled.getContext('2d');
    brush.imageSmoothingQuality = 'high';
    const { naturalWidth, naturalHeight } = game.picture;
    const zoom = Math.max(scaled.width / naturalWidth, scaled.height / naturalHeight);
    const [wide, tall] = [scaled.width / zoom, scaled.height / zoom];
    brush.drawImage(game.picture, (naturalWidth - wide) / 2, (naturalHeight - tall) / 2, wide, tall, 0, 0, scaled.width, scaled.height);
    own.scaled = scaled;
    for (let i = 0; i < pieces.length; i += 1) {
      Object.assign(pieces[i], carve(pieces[i], { ...own.cut, picture: scaled, width, height, density }));
      if (i % 6 === 5) await new Promise((resolve) => { requestAnimationFrame(resolve); });
      if (game !== own) return;
    }
  }

  function gridIn({ x, y, width, height }, count) {
    const { wide, tall, unit } = game.cut;
    const room = [width - wide - unit * 0.5 - 6, height - tall - unit * 0.6 - 6];
    let best;
    for (let columns = 1; columns <= count; columns += 1) {
      const rows = Math.ceil(count / columns);
      const steps = [columns > 1 ? room[0] / (columns - 1) : Infinity, rows > 1 ? room[1] / (rows - 1) : Infinity];
      const apart = Math.min(steps[0] / wide, steps[1] / tall);
      if (!best || apart > best.apart) best = { apart, columns, rows, steps };
    }
    const { columns, rows } = best;
    const [stepX, stepY] = [Math.min(best.steps[0], wide * 1.7), Math.min(best.steps[1], tall * 1.7)];
    const start = [x + (width - (columns > 1 ? stepX * (columns - 1) : 0)) / 2, y + (height - (rows > 1 ? stepY * (rows - 1) : 0)) / 2];
    return {
      apart: Math.min(best.apart, 1.7),
      places: Array.from({ length: count }, (_, i) => [
        start[0] + (columns > 1 ? (i % columns) * stepX : 0), start[1] + (rows > 1 ? Math.floor(i / columns) * stepY : 0),
      ]),
    };
  }

  function slots(count) {
    const { board, rim } = game;
    const { width, height } = stage;
    const low = board.y + board.height + rim;
    const areas = board.isUpright
      ? [gridIn({ x: 0, y: low, width, height: height - low }, count)]
      : [Math.ceil(count / 2), Math.floor(count / 2)].filter(Boolean).map((half, i) => gridIn({
        x: i ? board.x + board.width + rim : 0, y: 0, width: board.x - rim, height,
      }, half));
    return { places: areas.flatMap(({ places }) => places), spare: Math.max(0, Math.min(...areas.map(({ apart }) => apart)) - 1) };
  }

  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i -= 1) {
      const k = Math.floor(Math.random() * (i + 1));
      [list[i], list[k]] = [list[k], list[i]];
    }
    return list;
  }

  function scatter(groups, { isTidy } = {}) {
    const { places, spare } = slots(groups.length);
    const { wide, tall } = game.cut;
    const chosen = isTidy ? places.slice(0, groups.length) : shuffle([...places]).slice(0, groups.length);
    return groups.map((group, i) => {
      const [x, y] = chosen[i % chosen.length];
      const [first] = group.pieces;
      const loose = isTidy ? 0 : spare * 0.5 + 0.08;
      const at = [x + (Math.random() - 0.5) * wide * loose, y + (Math.random() - 0.5) * tall * loose];
      return {
        x: at[0] - game.board.x - first.x - wide / 2,
        y: at[1] - game.board.y - first.y - tall / 2,
        turn: isTidy ? 0 : (Math.random() - 0.5) * 0.3,
      };
    });
  }

  function send(group, goal, time, late = 0) {
    if (reducedMotion.matches || !time) {
      Object.assign(group, goal);
      group.move = undefined;
      stir();
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      group.move = { from: { x: group.x, y: group.y, turn: group.turn }, goal, time, at: -late, resolve };
      stir();
    });
  }

  function paintTray(brush) {
    const { x, y, width, height } = game.board;
    const rim = game.rim;
    brush.save();
    brush.fillStyle = '#fffaf5';
    brush.shadowColor = 'rgba(92, 16, 64, .3)';
    brush.shadowBlur = 20 * density;
    brush.shadowOffsetY = 7 * density;
    brush.beginPath();
    brush.roundRect(x - rim, y - rim, width + rim * 2, height + rim * 2, 5);
    brush.fill();
    brush.restore();
    brush.save();
    brush.beginPath();
    brush.rect(x, y, width, height);
    brush.clip();
    brush.fillStyle = '#f4bcd2';
    brush.fillRect(x, y, width, height);
    if (game.peek > 0) {
      brush.globalAlpha = 0.55 * game.peek;
      brush.drawImage(game.scaled, x, y, width, height);
      brush.globalAlpha = 1;
    }
    brush.shadowColor = 'rgba(92, 16, 64, .6)';
    brush.shadowBlur = 9 * density;
    brush.shadowOffsetY = 2 * density;
    brush.lineWidth = 6;
    brush.strokeStyle = '#d98fb0';
    brush.strokeRect(x - 3, y - 3, width + 6, height + 6);
    brush.restore();
  }

  function paintGroup(brush, group) {
    const { board, cut } = game;
    const rise = group.lift * 7;
    brush.save();
    brush.translate(board.x + group.x, board.y + group.y - rise);
    if (group.pieces.length === 1 && (group.turn || group.lift)) {
      const [{ x, y }] = group.pieces;
      const [middleX, middleY] = [x + cut.wide / 2, y + cut.tall / 2];
      brush.translate(middleX, middleY);
      brush.rotate(group.turn);
      brush.scale(1 + group.lift * 0.05, 1 + group.lift * 0.05);
      brush.translate(-middleX, -middleY);
    }
    if (group.lift > 0.01 && group.shade) {
      const { canvas: shade, x, y, scale } = group.shade;
      brush.globalAlpha = group.lift;
      brush.drawImage(shade, x, y + rise, shade.width / scale, shade.height / scale);
      brush.globalAlpha = 1;
    }
    ['board', 'face'].forEach((layer) => group.pieces.forEach(({ [layer]: own, margin, x, y }) => {
      if (own) brush.drawImage(own, x - margin, y - margin, own.width / density, own.height / density);
    }));
    brush.restore();
  }

  function paintShine(brush) {
    const { board, shine } = game;
    const { x, y, width, height } = board;
    brush.save();
    brush.beginPath();
    brush.rect(x, y, width, height);
    brush.clip();
    brush.globalAlpha = clamp((shine - 0.3) / 0.7);
    brush.drawImage(game.scaled, x, y, width, height);
    brush.globalAlpha = 1;
    const reach = width + height;
    const at = mix(-0.35, 1.35, shine) * reach;
    const light = brush.createLinearGradient(x + (at - reach * 0.24) * 0.7, y + (at - reach * 0.24) * 0.7, x + at * 0.7, y + at * 0.7);
    light.addColorStop(0, 'rgba(255, 255, 255, 0)');
    light.addColorStop(0.6, 'rgba(255, 246, 250, .85)');
    light.addColorStop(1, 'rgba(255, 255, 255, 0)');
    brush.fillStyle = light;
    brush.fillRect(x, y, width, height);
    brush.restore();
  }

  function draw() {
    if (!game?.cut) return;
    const scale = (brush) => brush.setTransform(density, 0, 0, density, 0, 0);
    if (isStale) {
      isStale = false;
      scale(under);
      under.clearRect(0, 0, stage.width, stage.height);
      paintTray(under);
      game.groups.forEach((group) => { if (!isMoving(group)) paintGroup(under, group); });
    }
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(still, 0, 0);
    scale(context);
    game.groups.forEach((group) => { if (isMoving(group)) paintGroup(context, group); });
    if (game.shine > 0) paintShine(context);
    game.flashes.forEach(({ piece, at }) => {
      context.save();
      context.translate(game.board.x + piece.x + piece.group.x, game.board.y + piece.y + piece.group.y);
      context.globalAlpha = (1 - at) ** 2 * 0.75;
      context.strokeStyle = '#fff';
      context.lineWidth = 3.4;
      context.stroke(piece.path);
      context.restore();
    });
  }

  function step(time) {
    frame = 0;
    if (!game) return;
    const passed = last ? Math.min(50, time - last) : 16;
    last = time;
    let isBusy = false;
    game.groups.forEach((group) => {
      const goal = group.held ? 1 : 0;
      if (group.lift !== goal) {
        group.lift = reducedMotion.matches ? goal : clamp(group.lift + (goal ? passed / 110 : -passed / 170));
        isBusy = true;
        if (!isMoving(group)) isStale = true;
      }
      if (group.held && group.turn) {
        group.turn *= Math.exp(-passed / 55);
        if (Math.abs(group.turn) < 0.002) group.turn = 0;
        isBusy = true;
      }
      const { move } = group;
      if (!move) return;
      isBusy = true;
      move.at += passed;
      const part = out(clamp(move.at / move.time));
      ['x', 'y', 'turn'].forEach((name) => { group[name] = mix(move.from[name], move.goal[name] ?? move.from[name], part); });
      if (move.at < move.time) return;
      group.move = undefined;
      isStale = true;
      move.resolve();
    });
    game.flashes = game.flashes.filter((flash) => {
      flash.at += passed / 420;
      return flash.at < 1;
    });
    if (game.peek !== game.peekGoal) {
      const way = Math.sign(game.peekGoal - game.peek);
      game.peek = reducedMotion.matches ? game.peekGoal : clamp(game.peek + (way * passed) / 180);
      isStale = true;
      isBusy = true;
    }
    if (game.shining) {
      game.shine = clamp(game.shine + passed / SHINE);
      isBusy = game.shine < 1;
      if (!isBusy) game.shining();
    }
    draw();
    if (isBusy || game.flashes.length || hands.size) stir();
    else last = 0;
  }
  function stir() {
    if (!frame) frame = requestAnimationFrame(step);
  }

  function shadeOf(group) {
    if (group.shade?.count === group.pieces.length) return;
    const { unit, wide, tall } = game.cut;
    const pad = Math.ceil(unit * MARGIN) + RAISED.blur + 6;
    const xs = group.pieces.map(({ x }) => x);
    const ys = group.pieces.map(({ y }) => y);
    const [left, top] = [Math.min(...xs) - pad, Math.min(...ys) - pad];
    const scale = density / 2;
    const shade = document.createElement('canvas');
    shade.width = Math.ceil((Math.max(...xs) + wide + pad - left) * scale);
    shade.height = Math.ceil((Math.max(...ys) + tall + pad + RAISED.drop - top) * scale);
    const whole = document.createElement('canvas');
    [whole.width, whole.height] = [shade.width, shade.height];
    const shape = whole.getContext('2d');
    group.pieces.forEach(({ path, x, y }) => {
      shape.setTransform(scale, 0, 0, scale, (x - left) * scale, (y - top) * scale);
      shape.fill(path);
    });
    const brush = shade.getContext('2d');
    brush.setTransform(scale, 0, 0, scale, 0, 0);
    castShadow(brush, { ...RAISED, density: scale }, (some) => some.drawImage(whole, 0, 0, whole.width / scale, whole.height / scale));
    group.shade = { canvas: shade, x: left, y: top, scale, count: group.pieces.length };
  }

  function find(x, y, reach) {
    let closest;
    for (let i = game.groups.length - 1; i >= 0; i -= 1) {
      const group = game.groups[i];
      if (group.isHome || group.held) continue;
      for (const piece of group.pieces) {
        const [middleX, middleY] = centerOf(piece, group);
        const far = Math.hypot(x - middleX, y - middleY);
        if (far > Math.max(game.cut.wide, game.cut.tall) + reach) continue;
        const [cos, sin] = [Math.cos(-group.turn), Math.sin(-group.turn)];
        const [dx, dy] = [x - middleX, y - middleY];
        const local = [(dx * cos - dy * sin) + game.cut.wide / 2, (dx * sin + dy * cos) + game.cut.tall / 2];
        context.setTransform(1, 0, 0, 1, 0, 0);
        if (context.isPointInPath(piece.path, ...local)) return group;
        if (reach && far < game.cut.unit * 0.5 + reach && (!closest || far < closest.far)) closest = { group, far };
      }
    }
    return closest?.group;
  }

  const beside = (one, other) => Math.abs(one.column - other.column) + Math.abs(one.row - other.row) === 1;
  function matchFor(group) {
    const reach = game.cut.unit * NEAR;
    const isAlmost = (x, y) => Math.hypot(group.x - x, group.y - y) < reach;
    if (group.pieces.length === game.cut.pieces.length || isAlmost(0, 0)) return { x: 0, y: 0, isHome: true };
    let best;
    game.groups.forEach((other) => {
      if (other === group || other.isHome || other.held || other.move || (other.pieces.length === 1 && Math.abs(other.turn) > 0.4)) return;
      if (!isAlmost(other.x, other.y)) return;
      if (!group.pieces.some((piece) => other.pieces.some((some) => beside(piece, some)))) return;
      const far = Math.hypot(group.x - other.x, group.y - other.y);
      if (!best || far < best.far) best = { x: other.x, y: other.y, other, far };
    });
    return best;
  }

  function join(group, other) {
    other.pieces.push(...group.pieces);
    group.pieces.forEach((piece) => { piece.group = other; });
    game.groups.splice(game.groups.indexOf(group), 1);
    other.shade = undefined;
  }

  const placed = () => game.home.pieces.length;
  const joined = () => game.cut.pieces.length - game.groups.length + 1;
  const tell = () => say(`${joined()} de ${game.cut.pieces.length} piezas`, joined());

  async function settle(group) {
    const own = game;
    const match = matchFor(group);
    if (!match) {
      keep();
      return;
    }
    const isOver = match.isHome;
    if (match.other && match.other.turn) send(match.other, { turn: 0 }, SETTLE);
    await send(group, { x: match.x, y: match.y, turn: 0 }, SETTLE);
    if (game !== own || group.held) return;
    const news = [...group.pieces];
    if (isOver) join(group, game.home);
    else {
      match.other.turn = 0;
      join(group, match.other);
      match.other.lift = Math.max(match.other.lift, group.lift);
    }
    news.forEach((piece) => game.flashes.push({ piece, at: 0 }));
    const total = game.cut.pieces.length;
    sound.play('fit', joined() / total);
    navigator.vibrate?.(9);
    isStale = true;
    stir();
    tell();
    if (placed() === total) finish();
    else if (!isOver) await settle(match.other);
    else keep();
  }

  function grab(id, x, y, reach) {
    const group = find(x, y, reach);
    if (!group) return undefined;
    group.move?.resolve();
    group.move = undefined;
    group.held = true;
    shadeOf(group);
    game.groups.splice(game.groups.indexOf(group), 1);
    game.groups.push(group);
    hands.set(id, { group, x, y });
    isStale = true;
    sound.play('pick');
    stir();
    return group;
  }
  function drag(id, x, y) {
    const hand = hands.get(id);
    if (!hand) return;
    const [toX, toY] = [clamp(x, 6, stage.width - 6), clamp(y, 6, stage.height - 6)];
    hand.group.x += toX - hand.x;
    hand.group.y += toY - hand.y;
    [hand.x, hand.y] = [toX, toY];
    stir();
  }
  function drop(id) {
    const hand = hands.get(id);
    if (!hand) return;
    hands.delete(id);
    hand.group.held = false;
    isStale = true;
    settle(hand.group);
    stir();
  }

  const at = (event) => {
    const box = canvas.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  };
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button || !game?.isOn) return;
    sound.wake();
    dropKeys();
    if (!grab(event.pointerId, ...at(event), event.pointerType === 'mouse' ? 4 : FINGER)) return;
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', (event) => {
    if (hands.has(event.pointerId)) drag(event.pointerId, ...at(event));
    else if (event.pointerType === 'mouse' && game?.isOn) canvas.style.cursor = find(...at(event), 4) ? 'grab' : '';
  });
  ['pointerup', 'pointercancel'].forEach((name) => canvas.addEventListener(name, (event) => {
    drop(event.pointerId);
    canvas.style.cursor = '';
  }));

  const KEYS = 'keys';
  let turn = 0;
  function dropKeys() {
    if (hands.has(KEYS)) drop(KEYS);
  }
  canvas.addEventListener('keydown', (event) => {
    if (!game?.isOn || event.ctrlKey || event.metaKey || event.altKey) return;
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    const hand = hands.get(KEYS);
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (hand) {
        drop(KEYS);
        return;
      }
      const loose = game.groups.filter((group) => !group.isHome).sort((a, b) => a.pieces[0].index - b.pieces[0].index);
      const group = loose[turn % loose.length];
      turn += 1;
      if (group) grab(KEYS, ...centerOf(group.pieces[0], group), 0);
    } else if (way && hand) {
      event.preventDefault();
      const far = event.shiftKey ? 48 : 12;
      drag(KEYS, hand.x + way[0] * far, hand.y + way[1] * far);
    }
  });
  canvas.addEventListener('blur', dropKeys);

  function peek(value) {
    if (!game?.isOn) return;
    game.peekGoal = value ? 1 : 0;
    peekButton.setAttribute('aria-pressed', String(value));
    stir();
  }
  peekButton.addEventListener('click', () => peek(!game?.peekGoal));

  function tidy() {
    if (!game?.isOn || hands.size) return;
    const loose = game.groups.filter((group) => !group.isHome && group.pieces.length === 1);
    loose.sort((a, b) => Number(b.pieces[0].isEdge) - Number(a.pieces[0].isEdge) || Math.random() - 0.5);
    scatter(loose, { isTidy: true }).forEach((goal, i) => send(loose[i], goal, 420, i * 9));
    sound.play('paper', 0.4, 0.4);
    isStale = true;
    setTimeout(keep, 900);
  }
  tidyButton.addEventListener('click', tidy);

  function keep() {
    if (!game?.isKept || !game.isOn || !joined()) return;
    const { width } = game.board;
    try {
      localStorage.setItem(KEPT, JSON.stringify({
        photo: keyOf(game.photo),
        count: game.cut.pieces.length,
        seed: game.seed,
        spent: Math.round(spent()),
        done: joined(),
        groups: game.groups.map((group) => ({
          pieces: group.pieces.map(({ index }) => index), x: group.x / width, y: group.y / width, turn: group.turn, isHome: group.isHome,
        })),
      }));
    } catch {}
  }

  const spent = () => game.spent + (game.since ? performance.now() - game.since : 0);
  const runClock = (value) => {
    if (!game?.isOn) return;
    game.spent = spent();
    game.since = value ? performance.now() : 0;
  };
  document.addEventListener('visibilitychange', () => {
    runClock(!document.hidden);
    if (document.hidden) keep();
  });

  async function finish() {
    const own = game;
    own.spent = spent();
    own.since = 0;
    own.isOn = false;
    own.peekGoal = 0;
    canvas.style.cursor = '';
    table.toggleAttribute('data-done', true);
    if (own.isKept) forget();
    await wait(160);
    if (game !== own) return;
    sound.play('complete');
    if (!reducedMotion.matches) {
      await new Promise((resolve) => {
        own.shining = resolve;
        stir();
      });
    }
    if (game !== own) return;
    const box = canvas.getBoundingClientRect();
    const { x, y, width, height } = own.board;
    own.resolve({
      photo: own.photo, time: own.spent, count: own.cut.pieces.length,
      box: { left: box.left + x - own.rim, top: box.top + y - own.rim, width: width + own.rim * 2, height: height + own.rim * 2 },
    });
  }

  function fit() {
    stage = { width: canvas.clientWidth || 1, height: canvas.clientHeight || 1 };
    density = inkDensity();
    [canvas, still].forEach((some) => {
      some.width = Math.round(stage.width * density);
      some.height = Math.round(stage.height * density);
    });
    isStale = true;
  }

  function lay() {
    const { naturalWidth, naturalHeight } = game.picture;
    game.board = layBoard(naturalWidth / naturalHeight);
    game.rim = (game.board.height * EDGE) / (1 - EDGE * 2);
    game.cut = cutPieces({ ...gridFor(game.count, naturalWidth / naturalHeight), width: game.board.width, height: game.board.height, seed: game.seed });
  }

  let resizing = 0;
  async function resize() {
    if (!game?.cut || !canvas.clientWidth) return;
    const own = game;
    const [before, old] = [own.board, stage];
    fit();
    if (old.width === stage.width && old.height === stage.height) {
      draw();
      return;
    }
    hands.clear();
    const former = own.cut;
    lay();
    const isOther = before.isUpright !== own.board.isUpright || Math.abs(stage.width / old.width - 1) > 0.08 || Math.abs(stage.height / old.height - 1) > 0.25;
    own.groups.forEach((group) => {
      group.held = false;
      group.move?.resolve();
      group.move = undefined;
      group.shade = undefined;
      const middle = group.pieces.map(({ x, y }) => [before.x + x + former.wide / 2 + group.x, before.y + y + former.tall / 2 + group.y])[0];
      group.pieces = group.pieces.map(({ index }) => own.cut.pieces[index]);
      group.pieces.forEach((piece) => { piece.group = group; });
      if (group.isHome) return;
      const [first] = group.pieces;
      const goal = [clamp((middle[0] / old.width) * stage.width, 20, stage.width - 20), clamp((middle[1] / old.height) * stage.height, 20, stage.height - 20)];
      group.x = goal[0] - own.board.x - first.x - own.cut.wide / 2;
      group.y = goal[1] - own.board.y - first.y - own.cut.tall / 2;
    });
    if (isOther) {
      const loose = own.groups.filter((group) => !group.isHome);
      scatter(loose).forEach((goal, i) => Object.assign(loose[i], goal, loose[i].pieces.length > 1 ? { turn: 0 } : {}));
    }
    await carveAll();
    isStale = true;
    stir();
  }
  new ResizeObserver(() => {
    cancelAnimationFrame(resizing);
    resizing = requestAnimationFrame(resize);
  }).observe(canvas);

  return {
    async play({ photo, picture, count, from, kept, isKept = false }) {
      this.stop();
      table.removeAttribute('data-done');
      fit();
      const own = {
        photo, picture, count, isKept, seed: kept?.seed ?? 1 + Math.floor(Math.random() * 2e9),
        groups: [], flashes: [], peek: 0, peekGoal: 0, shine: 0, spent: kept?.spent ?? 0, since: 0, isOn: false,
      };
      game = own;
      const done = new Promise((resolve) => { own.resolve = resolve; });
      peekButton.setAttribute('aria-pressed', 'false');
      turn = 0;
      lay();
      own.home = { pieces: [], x: 0, y: 0, turn: 0, lift: 0, isHome: true };
      own.groups = [own.home];
      await carveAll();
      if (game !== own) return done;
      const { pieces } = own.cut;
      const made = (list, more) => {
        const group = { pieces: list, x: 0, y: 0, turn: 0, lift: 0, ...more };
        list.forEach((piece) => { piece.group = group; });
        return group;
      };
      if (kept) {
        const { width } = own.board;
        const goals = kept.groups.map((some) => ({ ...some, list: some.pieces.map((index) => pieces[index]) }));
        own.home.pieces = goals.filter(({ isHome }) => isHome).flatMap(({ list }) => list);
        own.home.pieces.forEach((piece) => { piece.group = own.home; });
        goals.filter(({ isHome }) => !isHome).forEach(({ list, x, y, turn: lean }) => {
          const group = made(list, { x: x * width, y: y * width, turn: lean });
          const [middleX, middleY] = centerOf(list[0], group);
          group.x += clamp(middleX, 24, stage.width - 24) - middleX;
          group.y += clamp(middleY, 24, stage.height - 24) - middleY;
          own.groups.push(group);
        });
      } else {
        const loose = shuffle([...pieces]).map((piece) => made([piece]));
        own.groups.push(...loose);
        const goals = scatter(loose);
        const box = canvas.getBoundingClientRect();
        const [startX, startY] = [from.x - box.left, from.y - box.top];
        const time = reducedMotion.matches ? 0 : SPILL;
        if (time) sound.play('spill', time + pieces.length * 9);
        loose.forEach((group, i) => {
          const [piece] = group.pieces;
          Object.assign(group, {
            x: startX - own.board.x - piece.x - own.cut.wide / 2 + (Math.random() - 0.5) * 60,
            y: startY - own.board.y - piece.y - own.cut.tall / 2 + (Math.random() - 0.5) * 60,
            turn: (Math.random() - 0.5) * 2.4,
          });
          send(group, goals[i], time, i * 9);
        });
      }
      isStale = true;
      own.isOn = true;
      own.since = performance.now();
      tell();
      stir();
      return done;
    },
    get spent() { return game ? spent() : 0; },
    stop() {
      if (!game) return;
      keep();
      hands.clear();
      const old = game;
      game = undefined;
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      old.resolve?.(null);
    },
  };
}
