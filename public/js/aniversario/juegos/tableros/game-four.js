import { castShadow } from '../rompecabezas/puzzle-cut.js';
import { COLUMNS, FOOT, LEGS, paintBar, paintBase, paintDisc, paintPanel, POST, RIM, ROWS, WHO } from './four-paint.js';
import { ALONE } from '../base/far-script.js';
import { inkDensity } from '../../comun/sharpness.js';

const WEB = 2;
const DISC = 0.455;
const PULL = 62;
const BOUNCE = 0.3;
const CALM = 2.6;
const HAND = -0.68;
const THINKING = 620;
const SPAN = COLUMNS + (RIM + POST + FOOT) * 2;
const HEIGHT = 1.3 + ROWS + RIM + LEGS + 0.1;

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const wait = (time) => new Promise((resolve) => { setTimeout(resolve, time); });
const at = (column, row) => row * COLUMNS + column;

export function findLine(cells, column, row, sideOf) {
  const side = sideOf(cells[at(column, row)]);
  const isMine = (x, y) => x >= 0 && x < COLUMNS && y >= 0 && y < ROWS && cells[at(x, y)] >= 0 && sideOf(cells[at(x, y)]) === side;
  for (const [right, up] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    const line = [[column, row]];
    for (const way of [-1, 1]) {
      for (let i = 1; isMine(column + right * i * way, row + up * i * way); i += 1) line[way < 0 ? 'unshift' : 'push']([column + right * i * way, row + up * i * way]);
    }
    if (line.length >= 4) return line;
  }
  return undefined;
}

export const emptyCells = () => Array(COLUMNS * ROWS).fill(-1);

export function createFour(table, {
  sound, reducedMotion, cheer, names, showTurn: showSide, say,
}) {
  const canvas = table.querySelector('.four-canvas');
  const group = table.querySelector('.four-columns');
  const context = canvas.getContext('2d');
  const layers = Object.fromEntries(['back', 'lit', 'front', 'bar'].map((name) => [name, document.createElement('canvas')]));
  const buttons = Array.from({ length: COLUMNS }, (_, column) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.column = column;
    return button;
  });
  group.append(...buttons);

  let game;
  let density = 1;
  let place = { cell: 1, x: 0, y: 0, width: 1, height: 1 };
  let discs = [];
  let frame = 0;
  let last = 0;
  let mind;
  let asked = 0;

  const sideOf = (who) => (game.mode === 'versus' ? who : Number(who === WEB));
  const nameOf = (who) => (who === WEB ? 'la web' : names[who]);
  const heightOf = (column) => game.heights[column];

  function measure() {
    const [width, height] = [canvas.clientWidth || 1, canvas.clientHeight || 1];
    const cell = Math.min((width - 14) / SPAN, (height - 14) / HEIGHT, 92);
    place = { cell, width, height, x: (width - cell * COLUMNS) / 2, y: (height - cell * HEIGHT) / 2 + cell * 1.3 };
    density = inkDensity();
    [canvas, ...Object.values(layers)].forEach((some) => {
      some.width = Math.round(width * density);
      some.height = Math.round(height * density);
    });
    buttons.forEach((button, column) => {
      button.style.left = `${place.x + column * cell}px`;
      button.style.top = `${place.y - cell * 1.2}px`;
      button.style.width = `${cell}px`;
      button.style.height = `${cell * (ROWS + 1.2)}px`;
    });
  }

  function onBoard(name) {
    const brush = layers[name].getContext('2d');
    brush.setTransform(density, 0, 0, density, place.x * density, place.y * density);
    return brush;
  }

  function paintPhoto(brush, isLit) {
    const { cell } = place;
    const [wide, tall] = [cell * COLUMNS, cell * ROWS];
    const { naturalWidth, naturalHeight } = game.picture;
    const zoom = Math.max(wide / naturalWidth, tall / naturalHeight);
    game.photoBox = { width: naturalWidth * zoom, height: naturalHeight * zoom };
    brush.save();
    brush.beginPath();
    brush.rect(0, 0, wide, tall);
    brush.clip();
    brush.imageSmoothingQuality = 'high';
    brush.drawImage(game.picture, (wide - naturalWidth * zoom) / 2, (tall - naturalHeight * zoom) / 2, naturalWidth * zoom, naturalHeight * zoom);
    if (!isLit) {
      brush.fillStyle = 'rgba(14, 34, 70, .74)';
      brush.fillRect(0, 0, wide, tall);
    }
    brush.restore();
  }

  function paintAll() {
    const { cell } = place;
    const back = onBoard('back');
    paintBase(back, cell, density);
    paintPhoto(back, false);
    paintPhoto(onBoard('lit'), true);
    paintPanel(onBoard('front'), cell);
    paintBar(onBoard('bar'), cell);
    game.coins = WHO.map((name) => paintDisc(name, cell * DISC, density));
  }

  function drawDisc({ who, x, y, lean = 0 }, size = 1) {
    const { cell } = place;
    const { canvas: coin, side } = game.coins[who];
    context.save();
    context.translate((x + 0.5) * cell, (y + 0.5) * cell);
    context.rotate(lean);
    context.scale(size, size);
    context.drawImage(coin, -side / 2, -side / 2, side, side);
    context.restore();
  }

  function draw() {
    if (!game?.coins) return;
    const { cell, x, y } = place;
    const lay = (name) => {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.drawImage(layers[name], 0, 0);
      context.setTransform(density, 0, 0, density, x * density, y * density);
    };
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    lay('back');
    if (game.light) {
      context.globalAlpha = game.light;
      lay('lit');
      context.globalAlpha = 1;
    }
    discs.forEach((disc) => {
      drawDisc(disc, 1 + (disc.isLucky ? game.glow * 0.045 * (1 + Math.sin(game.beat * 7)) : 0));
      if (game.glow && !disc.isLucky && !game.isOpen) {
        context.fillStyle = `rgba(10, 26, 54, ${0.56 * game.glow})`;
        context.beginPath();
        context.arc((disc.x + 0.5) * cell, (disc.y + 0.5) * cell, cell * DISC, 0, Math.PI * 2);
        context.fill();
      }
    });
    lay('front');
    if (game.bar < 1) {
      context.globalAlpha = 1 - game.bar;
      context.setTransform(1, 0, 0, 1, game.bar * cell * 3 * density, 0);
      context.drawImage(layers.bar, 0, 0);
      context.globalAlpha = 1;
      context.setTransform(density, 0, 0, density, x * density, y * density);
    }
    if (game.line && game.glow && !game.isOpen) {
      const [[fromX, fromY], [toX, toY]] = [game.line[0], game.line.at(-1)].map(([column, row]) => [(column + 0.5) * cell, (ROWS - row - 0.5) * cell]);
      context.save();
      context.lineCap = 'round';
      context.lineWidth = cell * 0.1;
      context.strokeStyle = 'rgba(255, 255, 255, .94)';
      context.shadowColor = '#f3725b';
      context.shadowBlur = cell * 0.3 * density;
      context.beginPath();
      context.moveTo(fromX, fromY);
      context.lineTo(fromX + (toX - fromX) * game.glow, fromY + (toY - fromY) * game.glow);
      context.stroke();
      context.restore();
    }
    const { hand } = game;
    if (hand.size > 0.01) {
      castShadow(context, { blur: cell * 0.16, drop: cell * 0.12, color: `rgba(22, 44, 66, ${0.42 * hand.size})`, density }, (some) => {
        some.beginPath();
        some.arc((hand.x + 0.5) * cell, (HAND + 0.5) * cell, cell * DISC * 0.94 * hand.size, 0, Math.PI * 2);
        some.fill();
      });
      drawDisc({ who: hand.who, x: hand.x, y: HAND }, hand.size);
    }
  }

  function fall(disc, seconds) {
    let left = seconds;
    while (left > 0 && disc.isLoose) {
      const part = Math.min(left, 1 / 240);
      left -= part;
      disc.speed += PULL * part;
      disc.y += disc.speed * part;
      disc.lean += disc.spin * part;
      disc.x += (disc.column - disc.x) * (1 - Math.exp(-part * 45));
      if (disc.y < disc.goal) continue;
      disc.y = disc.goal;
      const hit = disc.speed;
      disc.speed *= -BOUNCE;
      disc.spin *= 0.4;
      if (hit > 4) sound.play('clack', hit / 24);
      if (Math.abs(disc.speed) < CALM) {
        disc.isLoose = false;
        disc.landed();
      }
    }
  }

  function step(time) {
    frame = 0;
    if (!game) return;
    const seconds = last ? Math.min(0.05, (time - last) / 1000) : 1 / 60;
    last = time;
    let isBusy = false;
    const ease = (name, goal, lasts) => {
      if (game[name] === goal) return;
      const way = Math.sign(goal - game[name]);
      game[name] = reducedMotion.matches ? goal : way > 0 ? Math.min(goal, game[name] + seconds / lasts) : Math.max(goal, game[name] - seconds / lasts);
      isBusy = true;
    };
    discs.forEach((disc) => {
      if (disc.isLoose) {
        fall(disc, seconds);
        isBusy = true;
      }
      if (!disc.isFree) return;
      disc.late -= seconds;
      if (disc.late > 0) isBusy = true;
      else if (disc.y * place.cell + place.y < place.height + place.cell) {
        disc.speed += PULL * 0.72 * seconds;
        disc.y += disc.speed * seconds;
        disc.lean += disc.spin * seconds;
        isBusy = true;
      }
    });
    ease('glow', game.line ? 1 : 0, 0.34);
    ease('bar', game.isOpen ? 1 : 0, 0.24);
    ease('light', game.isOpen ? 1 : 0, 0.9);
    if (game.line && !game.isOpen && !reducedMotion.matches) {
      game.beat += seconds;
      isBusy = true;
    }
    const { hand } = game;
    const far = hand.toX - hand.x;
    if (Math.abs(far) > 0.002) {
      hand.x += reducedMotion.matches ? far : far * (1 - Math.exp(-seconds * 20));
      isBusy = true;
    } else hand.x = hand.toX;
    if (hand.size !== hand.toSize) {
      hand.size = reducedMotion.matches ? hand.toSize : clamp(hand.size + Math.sign(hand.toSize - hand.size) * (seconds / 0.14));
      isBusy = true;
    }
    draw();
    if (isBusy) stir();
    else last = 0;
  }
  function stir() {
    if (!frame) frame = requestAnimationFrame(step);
  }

  function hold(who, column) {
    const { hand } = game;
    if (hand.size < 0.05) hand.x = column;
    Object.assign(hand, { who, toX: column, toSize: 1 });
    stir();
  }

  function drop(who, column) {
    const row = heightOf(column);
    const { hand } = game;
    const from = hand.size > 0.05 ? hand.x : column;
    game.heights[column] += 1;
    game.cells[at(column, row)] = who;
    Object.assign(hand, { size: 0, toSize: 0 });
    label();
    return new Promise((resolve) => {
      const goal = ROWS - 1 - row;
      const disc = { who, column, row, x: from, y: HAND, goal, speed: 0, lean: 0, spin: (Math.random() - 0.5) * 1.6, isLoose: true, landed: resolve };
      discs.push(disc);
      if (reducedMotion.matches) {
        Object.assign(disc, { x: column, y: goal, isLoose: false });
        sound.play('clack', 0.7);
        resolve();
      }
      stir();
    });
  }

  function label() {
    buttons.forEach((button, column) => {
      const count = heightOf(column);
      button.setAttribute('aria-label', `Columna ${column + 1}, ${count === ROWS ? 'llena' : count === 1 ? '1 ficha' : `${count} fichas`}`);
    });
  }

  const freeNear = (column) => [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5, -6, 6].map((far) => column + far).find((some) => some >= 0 && some < COLUMNS && heightOf(some) < ROWS);

  function askHuman(share) {
    table.toggleAttribute('data-open', true);
    return new Promise((resolve) => {
      game.share = share;
      game.choose = (column) => {
        if (heightOf(column) >= ROWS) {
          sound.play('locked');
          return;
        }
        game.choose = undefined;
        game.column = column;
        table.removeAttribute('data-open');
        resolve(column);
      };
    });
  }

  function askWeb() {
    asked += 1;
    const id = asked;
    const spare = freeNear(3);
    return new Promise((resolve) => {
      try {
        mind ??= new Worker(new URL('./four-mind.js', import.meta.url));
        mind.onmessage = ({ data }) => { if (data.id === id) resolve(data.column); };
        mind.onerror = () => resolve(spare);
        mind.postMessage({ id, level: game.level, cells: game.cells.map((who) => (who < 0 ? -1 : who === WEB ? 0 : 1)) });
      } catch {
        resolve(spare);
      }
      setTimeout(resolve, 4000, spare);
    });
  }

  async function turnOfWeb() {
    const own = game;
    hold(WEB, freeNear(3));
    const [column] = await Promise.all([own.decide(WEB, 'column', askWeb), wait(reducedMotion.matches ? 200 : THINKING)]);
    if (game !== own) return column;
    hold(WEB, column);
    await wait(reducedMotion.matches ? 0 : 300);
    return column;
  }
  function turnOfPerson(who) {
    hold(who, freeNear(game.column));
    return game.decide(who, 'column', askHuman, { watch: ({ column }) => { if (heightOf(column) < ROWS) hold(who, column); } });
  }
  function endWith(own, who, column) {
    const cells = [...own.cells];
    const row = own.heights[column];
    cells[at(column, row)] = who;
    const line = findLine(cells, column, row, sideOf);
    return line || cells.every((some) => some >= 0) ? { winner: line && sideOf(who) } : undefined;
  }

  async function open(own) {
    own.isOpen = true;
    sound.play('pour', discs.length);
    if (reducedMotion.matches) discs = [];
    discs.forEach((disc) => Object.assign(disc, {
      isFree: true, late: 0.16 + (ROWS - 1 - disc.goal) * 0.045 + Math.random() * 0.1, speed: 0, spin: (Math.random() - 0.5) * 5,
    }));
    stir();
    await wait(reducedMotion.matches ? 300 : 1350);
  }

  const columnAt = (event) => clamp(Math.floor((event.clientX - canvas.getBoundingClientRect().left - place.x) / place.cell), 0, COLUMNS - 1);
  const point = (column) => {
    if (!game?.choose || heightOf(column) >= ROWS) return;
    game.column = column;
    hold(game.hand.who, column);
    game.share({ column });
  };
  let press;
  group.addEventListener('pointerdown', (event) => {
    if (event.button || !event.isPrimary) return;
    sound.wake();
    press = event.pointerId;
    try { group.setPointerCapture(press); } catch {}
    point(columnAt(event));
  });
  group.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'mouse' || event.pointerId === press) point(columnAt(event));
  });
  group.addEventListener('pointerup', (event) => {
    if (event.pointerId !== press) return;
    press = undefined;
    game?.choose?.(columnAt(event));
  });
  group.addEventListener('pointercancel', () => { press = undefined; });
  group.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (event.detail || !button) return;
    sound.wake();
    game?.choose?.(Number(button.dataset.column));
  });
  group.addEventListener('focusin', (event) => { if (event.target.matches(':focus-visible')) point(Number(event.target.dataset.column)); });
  group.addEventListener('keydown', (event) => {
    const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!way || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    buttons[clamp(Number(event.target.dataset.column) + way, 0, COLUMNS - 1)].focus();
  });

  let resizing = 0;
  new ResizeObserver(() => {
    cancelAnimationFrame(resizing);
    resizing = requestAnimationFrame(() => {
      if (!game?.coins || !canvas.clientWidth || (canvas.clientWidth === place.width && canvas.clientHeight === place.height)) return;
      measure();
      paintAll();
      draw();
    });
  }).observe(canvas);

  return {
    buttons,
    async play({
      picture, mode, level, first, kept, keep, tools = { ...ALONE, showTurn: showSide },
    }) {
      this.stop();
      const { seat, decide, expect, showTurn } = tools;
      const own = {
        picture, mode, level, decide, cells: kept ? [...kept.cells] : emptyCells(), heights: Array(COLUMNS).fill(0), column: 3,
        hand: { who: 0, x: 3, toX: 3, size: 0, toSize: 0 }, glow: 0, bar: 0, light: 0, beat: 0,
      };
      game = own;
      discs = own.cells.flatMap((who, i) => {
        if (who < 0) return [];
        const [column, row] = [i % COLUMNS, Math.floor(i / COLUMNS)];
        own.heights[column] += 1;
        return [{ who, column, row, x: column, y: ROWS - 1 - row, goal: ROWS - 1 - row, speed: 0, lean: 0, spin: 0, isLoose: false }];
      });
      measure();
      paintAll();
      label();
      draw();
      const people = [first, 1 - first];
      const order = { versus: people, team: first ? [WEB, 1, WEB, 0] : [0, WEB, 1, WEB], solo: first ? [WEB, 0] : [0, WEB] }[mode];
      let who;
      let isFull = false;
      for (let turn = kept?.turn ?? 0; !own.line && !isFull; turn += 1) {
        if (turn || seat !== undefined) keep({ cells: [...own.cells], turn, first });
        who = order[turn % order.length];
        showTurn({ mode, who });
        say((mode === 'solo' && who !== WEB) || who === seat ? 'Te toca.' : `Le toca a ${nameOf(who)}.`);
        const column = await (who === WEB ? turnOfWeb() : turnOfPerson(who));
        if (game !== own) return null;
        expect(order[(turn + 1) % order.length], endWith(own, who, column));
        await drop(who, column);
        if (game !== own) return null;
        own.line = findLine(own.cells, column, heightOf(column) - 1, sideOf);
        isFull = own.cells.every((some) => some >= 0);
      }
      keep();
      showTurn({ mode });
      if (own.line) {
        own.line.forEach(([column, row]) => { discs.find((disc) => disc.column === column && disc.row === row).isLucky = true; });
        stir();
        if (who !== WEB) {
          sound.play('arrive');
          navigator.vibrate?.([12, 70, 18]);
          const { left, top } = canvas.getBoundingClientRect();
          own.line.forEach(([column, row]) => cheer({
            x: left + place.x + (column + 0.5) * place.cell, y: top + place.y + (ROWS - row - 0.5) * place.cell, wide: place.cell, count: 9, force: 0.7,
            coat: WHO[own.cells[at(column, row)]] === 'chrome' ? 'chrome' : 'pink',
          }));
        } else sound.play('beat');
      }
      await wait(own.line ? 1700 : 700);
      if (game !== own) return null;
      await open(own);
      if (game !== own) return null;
      const { left, top } = canvas.getBoundingClientRect();
      const { width, height } = own.photoBox;
      const [middleX, middleY] = [left + place.x + (place.cell * COLUMNS) / 2, top + place.y + (place.cell * ROWS) / 2];
      return {
        winner: own.line ? sideOf(who) : undefined,
        count: own.cells.filter((some) => some >= 0 && own.line && sideOf(some) === sideOf(who)).length,
        box: { left: middleX - width / 2, top: middleY - height / 2, width, height },
      };
    },
    stop() {
      if (!game) return;
      game = undefined;
      table.removeAttribute('data-open');
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    },
  };
}
