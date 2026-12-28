import { createBox } from './puzzle-box.js';
import { gridFor } from './puzzle-cut.js';
import { dropGame, keepGame, keepMade, newKept } from './puzzle-keep.js';
import { createPaint } from './puzzle-paint.js';
import { layPieces, shapePieces } from './puzzle-shape.js';
import { keptOf } from './puzzle-share.js';
import { createTogether } from './puzzle-together.js';
import { EDGE } from '../../comun/photos.js';
import { tableDensity } from '../../comun/sharpness.js';

const AREA = 1e6;
const MANY = 60;
const NEAR = 0.3;
const NEAR_DOTS = 13;
const FINGER = 30;
const SPILL = 640;
const SETTLE = 130;
const SHINE = 1150;
const FLIGHT = 460;
const RAISE = 40;
const SMALL = 78;
const RIM = 46;
const PINCH = 260;
const STAY = 320;
const TAP = 300;
const LATER = 700;
const SOON = 220;
const CLOSING = 900;
const READING = 7000;
const KEYS = 'keys';

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const out = (part) => 1 - (1 - part) ** 3;
const ease = (part) => (part < 0.5 ? 4 * part ** 3 : 1 - (2 - 2 * part) ** 3 / 2);
const mix = (from, to, part) => from + (to - from) * part;
const wait = (time) => new Promise((resolve) => { setTimeout(resolve, time); });
const round = (value) => Math.round(value * 1e5) / 1e5;

export function createPuzzle(table, { sound, reducedMotion, say }) {
  const canvas = table.querySelector('.puzzle-canvas');
  const [tidyButton, peekButton] = table.querySelectorAll('.puzzle-tools button');
  const [edgesButton, huesButton, growButton] = table.querySelectorAll('.puzzle-box button');
  const [fartherButton, wholeButton, nearerButton] = table.querySelectorAll('.puzzle-zoom button');
  const left = table.querySelector('.puzzle-left');
  const hint = table.querySelector('.puzzle-hint');
  const mate = table.querySelector('.puzzle-mate');
  const box = createBox();

  let paint;
  let game;
  let stage = { width: 1, height: 1 };
  let view = { zoom: 1, x: 0, y: 0 };
  let rest = view;
  let limits = { min: 1, max: 1 };
  let ground = { left: 0, top: 0, right: 1, bottom: 1 };
  let isAtRest = true;
  let flight;
  let isMoved = true;
  let frame = 0;
  let last = 0;
  const hands = new Map();
  const fingers = new Map();
  const swipes = new Map();

  const toScreen = (x, y) => [x * view.zoom + view.x, y * view.zoom + view.y];
  const toWorld = (x, y) => [(x - view.x) / view.zoom, (y - view.y) / view.zoom];
  const middleOf = (piece, group) => [piece.x + group.x, piece.y + group.y];

  const areaOf = () => (box.isLow ? { width: stage.width, height: stage.height - box.base } : { width: stage.width - box.base, height: stage.height });

  function restView() {
    const { board, rim } = game;
    const area = areaOf();
    const ratio = board.width / board.height;
    if (box.isOn) {
      const side = area.width < 560 ? 10 : 34;
      const zoom = Math.min((area.width - side * 2) / (board.width + rim * 2), (area.height - side) / (board.height + rim * 2));
      return { zoom, x: (area.width - board.width * zoom) / 2, y: (area.height - board.height * zoom) / 2 };
    }
    const { width, height } = stage;
    const isUpright = width < height * 0.9;
    const wide = Math.min(Math.sqrt(width * height * 0.31 * ratio), width * (isUpright ? 0.9 : 0.6), height * (isUpright ? 0.6 : 0.9) * ratio);
    return { zoom: wide / board.width, x: (width - wide) / 2, y: isUpright ? clamp(height * 0.03, 12, 26) : (height - wide / ratio) / 2 };
  }

  function measure() {
    const { board, cut } = game;
    const area = areaOf();
    rest = restView();
    limits = { min: rest.zoom * (box.isOn ? 0.5 : 0.8), max: Math.max(rest.zoom * 1.7, (stage.width < 560 ? 118 : 150) / cut.unit) };
    if (game.pair) {
      const half = Math.max(board.width, board.height);
      ground = { left: board.width / 2 - half, top: board.height / 2 - half, right: board.width / 2 + half, bottom: board.height / 2 + half };
      return;
    }
    const [x, y] = [(area.width / 2 - rest.x) / rest.zoom, (area.height / 2 - rest.y) / rest.zoom];
    const [wide, tall] = [Math.max(area.width / limits.min / 2, board.width * 0.75), Math.max(area.height / limits.min / 2, board.height * 0.75)];
    ground = { left: x - wide, top: y - tall, right: x + wide, bottom: y + tall };
  }

  function look(next) {
    const area = areaOf();
    const zoom = clamp(next.zoom, limits.min, limits.max);
    const hold = (value, size, from, to) => {
      const middle = (size / 2 - value) / zoom;
      const half = Math.min(size / 2 / zoom, (to - from) / 2);
      return size / 2 - clamp(middle, from + half, to - half) * zoom;
    };
    view = { zoom, x: hold(next.x, area.width, ground.left, ground.right), y: hold(next.y, area.height, ground.top, ground.bottom) };
    hands.forEach(carry);
    if (table.hasAttribute('data-whole') !== isAtRest) table.toggleAttribute('data-whole', isAtRest);
    stir();
  }
  function zoomAt(factor, x, y) {
    const zoom = clamp(view.zoom * factor, limits.min, limits.max);
    const part = zoom / view.zoom;
    flight = undefined;
    isAtRest = false;
    look({ zoom, x: x - (x - view.x) * part, y: y - (y - view.y) * part });
  }
  function fly(goal, time = FLIGHT) {
    if (reducedMotion.matches) {
      flight = undefined;
      look(goal);
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      flight = { from: view, goal, time, at: 0, resolve };
      stir();
    });
  }
  function flyTo(zoom, x, y) {
    const goal = clamp(zoom, limits.min, limits.max);
    const part = goal / view.zoom;
    isAtRest = false;
    return fly({ zoom: goal, x: x - (x - view.x) * part, y: y - (y - view.y) * part });
  }
  function flyHome() {
    isAtRest = true;
    return fly(rest);
  }
  function toggleZoom(x, y) {
    const near = clamp((stage.width < 560 ? 62 : 88) / game.cut.unit, limits.min, limits.max);
    if (view.zoom < near * 0.8) flyTo(near, x, y);
    else flyHome();
  }

  function gridIn({ x, y, width, height }, count) {
    const [wide, tall, unit] = [game.cut.wide, game.cut.tall, game.cut.unit].map((some) => some * rest.zoom);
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
    const { width, height } = stage;
    const rim = game.rim * rest.zoom;
    const low = rest.y + game.board.height * rest.zoom + rim;
    const side = rest.x - rim;
    const areas = width < height * 0.9
      ? [gridIn({ x: 0, y: low, width, height: height - low }, count)]
      : [Math.ceil(count / 2), Math.floor(count / 2)].filter(Boolean).map((half, i) => gridIn({ x: i ? width - side : 0, y: 0, width: side, height }, half));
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
    const chosen = isTidy ? places : shuffle([...places]);
    return groups.map((group, i) => {
      const [x, y] = chosen[i % chosen.length];
      const [first] = group.pieces;
      const loose = isTidy ? 0 : spare * 0.5 + 0.08;
      return {
        x: (x - rest.x) / rest.zoom + (Math.random() - 0.5) * wide * loose - first.x,
        y: (y - rest.y) / rest.zoom + (Math.random() - 0.5) * tall * loose - first.y,
        turn: isTidy ? 0 : (Math.random() - 0.5) * 0.3,
      };
    });
  }

  function send(group, goal, time, late = 0, isEven = false) {
    if (reducedMotion.matches || !time) {
      Object.assign(group, goal);
      group.move = undefined;
      isMoved = true;
      stir();
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      group.move = { from: { x: group.x, y: group.y, turn: group.turn }, goal, time, at: -late, isEven, resolve };
      stir();
    });
  }

  function write() {
    const { data } = paint;
    if (!data) return;
    const put = ({ index, flash }, x, y, turn, scale, rank, lift, space) => {
      const at = index * 8;
      data[at] = x;
      data[at + 1] = y;
      data[at + 2] = turn;
      data[at + 3] = scale;
      data[at + 4] = rank;
      data[at + 5] = lift;
      data[at + 6] = space;
      data[at + 7] = flash;
    };
    const { groups } = game;
    let above = groups.length + 2;
    groups.forEach((group, rank) => {
      const { pieces, x, y, turn, lift, held } = group;
      const scale = group.scale * (pieces.length === 1 ? 1 + lift * 0.05 : 1);
      if (held) above += 1;
      pieces.forEach((piece) => put(piece, piece.x + x, piece.y + y, turn, scale, held ? above : rank, lift, 0));
    });
    box.shown.forEach(({ pieces: [piece], at, scale }) => put(piece, at.x / box.zoom, at.y / box.zoom, 0, scale, groups.length + 1, 0, 1));
    box.hidden.forEach(({ pieces: [piece] }) => put(piece, 0, 0, 0, 0, 0, 0, 1));
  }

  function showMate() {
    const [group, piece] = game.pair?.mate ?? [];
    mate.toggleAttribute('data-on', Boolean(group));
    if (!group) return;
    const [x, y] = toScreen(...middleOf(piece, group));
    const reach = (game.cut.unit * view.zoom) / 2;
    const area = areaOf();
    mate.style.translate = `${clamp(x + reach, 16, area.width - 22).toFixed(1)}px ${clamp(y - reach, 20, area.height - 20).toFixed(1)}px`;
  }

  function draw() {
    if (!game?.isMade) return;
    if (isMoved) write();
    showMate();
    paint.draw({
      ...stage, isMoved, table: [view.zoom, view.x, view.y], tray: box.view(), peek: game.peek, shine: game.shine,
      levels: game.groups.length + hands.size + (game.pair?.count ?? 0) + 4,
      panel: box.size > 0 && { ...box.panel(), rank: game.groups.length },
    });
    isMoved = false;
  }

  function step(time) {
    frame = 0;
    if (!game?.isMade) return;
    const passed = last ? Math.min(50, time - last) : 16;
    const isQuick = reducedMotion.matches;
    last = time;
    let isBusy = false;
    game.groups.forEach((group) => {
      const goal = group.held ? 1 : 0;
      if (group.lift !== goal) {
        group.lift = isQuick ? goal : clamp(group.lift + (goal ? passed / 110 : -passed / 170));
        isBusy = true;
        isMoved = true;
      }
      if (group.scale !== 1) {
        group.scale = isQuick || Math.abs(group.scale - 1) < 0.01 ? 1 : mix(group.scale, 1, 1 - Math.exp(-passed / 70));
        isBusy = true;
        isMoved = true;
      }
      if (group.held && group.turn) {
        group.turn *= Math.exp(-passed / 55);
        if (Math.abs(group.turn) < 0.002) group.turn = 0;
        isBusy = true;
        isMoved = true;
      }
      const { move } = group;
      if (!move) return;
      isBusy = true;
      isMoved = true;
      move.at += passed;
      const part = move.isEven ? clamp(move.at / move.time) : out(clamp(move.at / move.time));
      ['x', 'y', 'turn'].forEach((name) => { group[name] = mix(move.from[name], move.goal[name] ?? move.from[name], part); });
      if (move.at < move.time) return;
      group.move = undefined;
      move.resolve();
    });
    if (flight) {
      const { from, goal } = flight;
      flight.at += passed;
      const part = ease(clamp(flight.at / flight.time));
      const own = flight;
      look({ zoom: mix(from.zoom, goal.zoom, part), x: mix(from.x, goal.x, part), y: mix(from.y, goal.y, part) });
      isBusy = true;
      if (own.at >= own.time) {
        flight = undefined;
        own.resolve();
      }
    }
    hands.forEach((hand) => {
      const goal = hand.isTouch ? clamp(SMALL - game.cut.unit * view.zoom, 0, RAISE) : 0;
      if (hand.raise !== goal) {
        hand.raise = isQuick || Math.abs(goal - hand.raise) < 0.5 ? goal : mix(hand.raise, goal, 1 - Math.exp(-passed / 70));
        isBusy = true;
      }
      if (nudge(hand, passed)) isBusy = true;
      carry(hand);
    });
    const tray = box.step(passed, isQuick);
    if (tray.isBusy) {
      isBusy = true;
      isMoved ||= tray.isMoved;
      showBox();
    }
    game.flashes = game.flashes.filter((piece) => {
      piece.flash = Math.max(0, piece.flash - passed / 460);
      isMoved = true;
      return piece.flash > 0;
    });
    if (game.peek !== game.peekGoal) {
      const way = Math.sign(game.peekGoal - game.peek);
      game.peek = isQuick ? game.peekGoal : clamp(game.peek + (way * passed) / 180);
      isBusy = true;
    }
    if (game.shining) {
      game.shine = clamp(game.shine + passed / SHINE);
      isBusy = game.shine < 1;
      if (!isBusy) game.shining();
    }
    draw();
    if (isBusy || game.flashes.length) stir();
    else last = 0;
  }
  function stir() {
    if (!frame) frame = requestAnimationFrame(step);
  }

  function isInside({ outline }, x, y) {
    let isIn = false;
    for (let i = 0, k = outline.length - 2; i < outline.length; k = i, i += 2) {
      const [fromY, toY] = [outline[i + 1], outline[k + 1]];
      if (fromY > y !== toY > y && x < ((outline[k] - outline[i]) * (y - fromY)) / (toY - fromY) + outline[i]) isIn = !isIn;
    }
    return isIn;
  }

  function find(x, y, dots) {
    const { groups, cut } = game;
    const [atX, atY] = toWorld(x, y);
    const reach = Math.min(dots / view.zoom, cut.unit * 0.8 + 8 / view.zoom);
    let near;
    for (let i = groups.length - 1; i > 0; i -= 1) {
      const group = groups[i];
      if (group.held) continue;
      for (const piece of group.pieces) {
        const [middleX, middleY] = middleOf(piece, group);
        const [awayX, awayY] = [atX - middleX, atY - middleY];
        const far = Math.hypot(awayX, awayY);
        if (far > Math.max(cut.wide, cut.tall) + reach) continue;
        const [cos, sin] = [Math.cos(-group.turn), Math.sin(-group.turn)];
        if (isInside(piece, awayX * cos - awayY * sin, awayX * sin + awayY * cos)) return { group, piece };
        if (far < cut.unit * 0.5 + reach && (!near || far < near.far)) near = { group, piece, far };
      }
    }
    return near;
  }

  function neighborsOf({ column, row, index }) {
    const { pieces, columns, rows } = game.cut;
    return [column && pieces[index - 1], column < columns - 1 && pieces[index + 1], row && pieces[index - columns], row < rows - 1 && pieces[index + columns]].filter(Boolean);
  }
  function matchFor(group) {
    const reach = clamp(NEAR_DOTS / view.zoom, game.cut.unit * NEAR, game.cut.unit * 0.55);
    const isAlmost = (x, y) => Math.hypot(group.x - x, group.y - y) < reach;
    if (group.pieces.length === game.cut.pieces.length || isAlmost(0, 0)) return { x: 0, y: 0, isHome: true };
    let best;
    group.pieces.forEach((piece) => neighborsOf(piece).forEach(({ group: other }) => {
      if (other === group || other.isHome || other.held || other.move || other.isIn || (other.pieces.length === 1 && Math.abs(other.turn) > 0.4)) return;
      if (!isAlmost(other.x, other.y)) return;
      const far = Math.hypot(group.x - other.x, group.y - other.y);
      if (!best || far < best.far) best = { x: other.x, y: other.y, other, far };
    }));
    return best;
  }

  function join(group, other) {
    group.pieces.forEach((piece) => {
      piece.group = other;
      other.pieces.push(piece);
    });
    game.groups.splice(game.groups.indexOf(group), 1);
  }

  const total = () => game.cut.pieces.length;
  const joined = () => total() - game.groups.length - box.count() + 1;
  function tell() {
    say(`${joined()} de ${total()} piezas`, joined());
    const inside = box.count();
    left.textContent = !inside ? 'Caja vacía' : box.isEdges ? `${box.shown.length} de borde` : `${inside} en la caja`;
    if (!box.isOn || hands.size || box.isEmpty === !inside) return;
    const area = areaOf();
    box.lay(stage, game.cut);
    rehome(area);
  }

  function sink(group) {
    const { groups } = game;
    groups.splice(groups.indexOf(group), 1);
    const at = groups.findIndex((some, i) => i > 0 && some.pieces.length < group.pieces.length && !some.held);
    groups.splice(at < 0 ? groups.length : at, 0, group);
    isMoved = true;
  }

  function unite(group, other) {
    const news = [...group.pieces];
    if (!other.isHome) {
      other.turn = 0;
      other.lift = Math.max(other.lift, group.lift);
    }
    join(group, other);
    if (!other.isHome && !other.held) sink(other);
    news.forEach((piece) => { piece.flash = 1; });
    game.flashes = [...new Set([...game.flashes, ...news])];
    sound.play('fit', joined() / total());
    isMoved = true;
    stir();
    tell();
    if (game.home.pieces.length === total()) finish();
    return news;
  }
  async function settle(group) {
    const own = game;
    const match = matchFor(group);
    group.isSettling = Boolean(own.pair && match);
    if (!match) {
      if (own.pair) placeShared(group);
      keepSoon();
      return;
    }
    if (match.other?.turn) send(match.other, { turn: 0 }, SETTLE);
    await send(group, { x: match.x, y: match.y, turn: 0 }, SETTLE);
    if (game !== own || group.held) return;
    if (match.other && own.pair && (match.other.held || !own.groups.includes(match.other) || Math.hypot(match.other.x - match.x, match.other.y - match.y) > 1)) {
      await settle(group);
      return;
    }
    group.isSettling = false;
    navigator.vibrate?.(9);
    const news = [...group.pieces];
    if (match.isHome) own.pair?.land(news);
    unite(group, match.other ?? own.home);
    if (!own.isOn) return;
    if (match.isHome) {
      own.pair?.refresh();
      keepSoon();
    } else await settle(match.other);
  }
  function placeShared(group) {
    const [x, y] = [group.x, group.y];
    bound(group);
    const goal = { x: group.x, y: group.y };
    const isOut = Math.hypot(goal.x - x, goal.y - y) > 1;
    game.pair.place(group);
    if (!isOut) return;
    Object.assign(group, { x, y });
    send(group, goal, 220);
  }

  function carry(hand) {
    const { group, piece, away } = hand;
    const [x, y] = toWorld(hand.x, hand.y - hand.raise);
    const [nextX, nextY] = [x - away[0] * group.scale - piece.x, y - away[1] * group.scale - piece.y];
    if (nextX === group.x && nextY === group.y) return;
    group.x = nextX;
    group.y = nextY;
    isMoved = true;
    game.pair?.hold(hands);
  }
  function nudge(hand, passed) {
    if (hand.isKeys || view.zoom < rest.zoom * 1.04) return false;
    const area = areaOf();
    const push = (at, size) => (at < RIM ? RIM - at : at > size - RIM ? size - RIM - at : 0) / RIM;
    if (!hand.isOut) {
      hand.isOut = !push(hand.x, area.width) && !push(hand.y, area.height);
      return false;
    }
    if (hand.x > area.width + 20 || hand.y > area.height + 20) return false;
    const [x, y] = [clamp(push(hand.x, area.width), -1, 1), clamp(push(hand.y, area.height), -1, 1)];
    if (!x && !y) return false;
    isAtRest = false;
    look({ zoom: view.zoom, x: view.x + x * passed * 0.62, y: view.y + y * passed * 0.62 });
    return true;
  }

  function hold(id, { group, piece }, away, x, y, more) {
    const { groups } = game;
    group.move?.resolve();
    group.move = undefined;
    group.held = true;
    group.isSettling = false;
    if (groups.includes(group)) groups.splice(groups.indexOf(group), 1);
    groups.push(group);
    const hand = { group, piece, away, x, y, startX: x, startY: y, raise: 0, since: performance.now(), before: { x: group.x, y: group.y, turn: group.turn }, ...more };
    hands.set(id, hand);
    carry(hand);
    game.pair?.hold(hands);
    game.isTouched = true;
    isMoved = true;
    sound.play('pick');
    stir();
    return hand;
  }
  function grab(id, x, y, isTouch) {
    const found = find(x, y, isTouch ? FINGER : 4);
    if (!found) return undefined;
    const [atX, atY] = toWorld(x, y);
    const [middleX, middleY] = middleOf(found.piece, found.group);
    return hold(id, found, [atX - middleX, atY - middleY], x, y, { isTouch });
  }
  function takeOut(id, group, x, y, more) {
    const spot = box.toScreen(group.at);
    box.take(group);
    group.isIn = false;
    group.wait = 0;
    group.turn = 0;
    group.scale *= box.zoom / view.zoom;
    const hand = hold(id, { group, piece: group.pieces[0] }, [(x - spot[0]) / box.zoom, (y - spot[1]) / box.zoom], x, y, { ...more, wasIn: true });
    if (box.isBig) grow(false);
    tell();
    return hand;
  }
  function leaveBox(group) {
    const [x, y] = box.toScreen(group.at);
    const [left, top] = toWorld(clamp(x, -60, stage.width + 60), clamp(y, -60, stage.height + 60));
    const [piece] = group.pieces;
    box.take(group);
    Object.assign(group, { isIn: false, wait: 0, turn: 0, scale: (group.scale * box.zoom) / view.zoom, x: left - piece.x, y: top - piece.y });
    game.groups.push(group);
    isMoved = true;
    stir();
  }
  function stow(groups) {
    if (!groups.length) return;
    groups.forEach((group) => {
      const [x, y] = toScreen(...middleOf(group.pieces[0], group));
      game.groups.splice(game.groups.indexOf(group), 1);
      Object.assign(group, { isIn: true, move: undefined, turn: 0, lift: 0, scale: view.zoom / box.zoom, x: 0, y: 0, at: box.toBox(x, y) });
    });
    box.add(groups);
    isMoved = true;
    stir();
  }
  function putBack(group) {
    const [x, y] = toScreen(...middleOf(group.pieces[0], group));
    game.groups.splice(game.groups.indexOf(group), 1);
    Object.assign(group, { isIn: true, turn: 0, lift: 0, scale: (group.scale * view.zoom) / box.zoom, x: 0, y: 0 });
    box.put(group, x, y);
    isMoved = true;
    tell();
  }

  function drag(id, x, y) {
    const hand = hands.get(id);
    hand.x = clamp(x, 6, stage.width - 6);
    hand.y = clamp(y, 6, stage.height - 6);
    carry(hand);
    stir();
  }
  function drop(id, isUndone) {
    const hand = hands.get(id);
    if (!hand) return;
    const { group, piece } = hand;
    hands.delete(id);
    group.held = false;
    game.pair?.hold(hands);
    stir();
    if (isUndone) {
      Object.assign(group, hand.before);
      sink(group);
      game.pair?.refresh();
      return;
    }
    const [x, y] = toScreen(...middleOf(piece, group));
    if (box.contains(x, y)) {
      if (group.pieces.length === 1) {
        putBack(group);
        game.pair?.giveBack([group]);
        keepSoon();
        return;
      }
      const area = areaOf();
      const inside = toWorld(Math.min(x, area.width - 30), Math.min(y, area.height - 30));
      const goal = { x: inside[0] - hand.away[0] - piece.x, y: inside[1] - hand.away[1] - piece.y };
      sink(group);
      if (game.pair) game.pair.place({ ...group, ...goal });
      send(group, goal, 220).then(keepSoon);
      return;
    }
    sink(group);
    tell();
    settle(group);
  }

  function rehome(area, isQuick) {
    const [x, y] = toWorld(area.width / 2, area.height / 2);
    measure();
    if (isAtRest) {
      if (isQuick) look(rest);
      else flyHome();
      return;
    }
    const now = areaOf();
    look({ zoom: view.zoom, x: now.width / 2 - x * view.zoom, y: now.height / 2 - y * view.zoom });
  }
  function grow(isBig) {
    box.isBig = isBig;
    growButton.setAttribute('aria-pressed', String(isBig));
    growButton.setAttribute('aria-label', isBig ? 'Hacer la caja más chica' : 'Ver más piezas');
    box.lay(stage, game.cut);
    stir();
  }
  let shownSize = -1;
  function showBox() {
    if (shownSize === box.size) return;
    shownSize = box.size;
    table.style.setProperty('--tray', `${box.size.toFixed(1)}px`);
  }

  const at = (event) => {
    const { left: x, top: y } = canvas.getBoundingClientRect();
    return [event.clientX - x, event.clientY - y];
  };
  let reading = 0;
  function hideHint() {
    clearTimeout(reading);
    hint.hidden = true;
  }
  function tip(text) {
    clearTimeout(reading);
    hint.textContent = text;
    hint.hidden = false;
    reading = setTimeout(hideHint, READING);
  }

  function startSwipe(event, x, y) {
    const isTouch = event.pointerType !== 'mouse';
    const group = box.hit(x, y);
    box.speed = 0;
    if (group && !isTouch) {
      takeOut(event.pointerId, group, x, y, {});
      return;
    }
    const swipe = { x, y, group, last: event.timeStamp, speed: 0 };
    if (group) {
      swipe.staying = setTimeout(() => {
        swipes.delete(event.pointerId);
        navigator.vibrate?.(9);
        takeOut(event.pointerId, group, swipe.x, swipe.y, { isTouch });
      }, STAY);
    }
    swipes.set(event.pointerId, { ...swipe, startX: x, startY: y });
  }
  function moveSwipe(event, x, y) {
    const swipe = swipes.get(event.pointerId);
    const [awayX, awayY] = [x - swipe.startX, y - swipe.startY];
    const [along, across] = box.isLow ? [awayX, -awayY] : [awayY, -awayX];
    if (!swipe.isSliding) {
      if (Math.hypot(along, across) < 8) return;
      clearTimeout(swipe.staying);
      if (swipe.group && across > Math.abs(along) * 0.75) {
        swipes.delete(event.pointerId);
        takeOut(event.pointerId, swipe.group, swipe.startX, swipe.startY, { isTouch: true });
        drag(event.pointerId, x, y);
        return;
      }
      swipe.isSliding = true;
    }
    const by = box.isLow ? swipe.x - x : swipe.y - y;
    const time = Math.max(1, event.timeStamp - swipe.last);
    box.slide(by);
    Object.assign(swipe, { x, y, last: event.timeStamp, speed: mix(swipe.speed, by / time, 0.5) });
    stir();
  }

  function pinch() {
    const [one, other] = [...fingers.values()];
    return { x: (one.x + other.x) / 2, y: (one.y + other.y) / 2, far: Math.max(12, Math.hypot(one.x - other.x, one.y - other.y)) };
  }

  let tapped = { at: 0 };
  canvas.addEventListener('pointerdown', (event) => {
    if (!game?.isOn) return;
    sound.wake();
    dropKeys();
    const [x, y] = at(event);
    const isTouch = event.pointerType !== 'mouse';
    event.preventDefault();
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(event.pointerId);
    if (box.contains(x, y)) {
      startSwipe(event, x, y);
      return;
    }
    flight = undefined;
    const finger = { x, y, startX: x, startY: y, since: performance.now() };
    if (isTouch) {
      const early = [...hands].find(([, hand]) => hand.isTouch && !hand.wasIn && performance.now() - hand.since < PINCH && Math.hypot(hand.x - hand.startX, hand.y - hand.startY) < 12);
      if (early && !fingers.size) {
        const [id, hand] = early;
        drop(id, true);
        fingers.set(id, { ...finger, x: hand.x, y: hand.y });
        fingers.set(event.pointerId, finger);
        return;
      }
      if (fingers.size === 1 && performance.now() - [...fingers.values()][0].since < PINCH) {
        fingers.set(event.pointerId, finger);
        return;
      }
    }
    if (!event.button && grab(event.pointerId, x, y, isTouch)) {
      canvas.style.cursor = 'grabbing';
      return;
    }
    if (fingers.size < 2) fingers.set(event.pointerId, finger);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!game?.isOn) return;
    const [x, y] = at(event);
    const { pointerId: id } = event;
    if (hands.has(id)) drag(id, x, y);
    else if (swipes.has(id)) moveSwipe(event, x, y);
    else if (fingers.has(id)) {
      const finger = fingers.get(id);
      if (fingers.size === 2) {
        const before = pinch();
        Object.assign(finger, { x, y, isPinch: true });
        const now = pinch();
        zoomAt(now.far / before.far, now.x, now.y);
        look({ zoom: view.zoom, x: view.x + now.x - before.x, y: view.y + now.y - before.y });
        hideHint();
        return;
      }
      if (!finger.isPanning && Math.hypot(x - finger.startX, y - finger.startY) < 5) return;
      finger.isPanning = true;
      isAtRest = false;
      look({ zoom: view.zoom, x: view.x + x - finger.x, y: view.y + y - finger.y });
      Object.assign(finger, { x, y });
      if (event.pointerType === 'mouse') canvas.style.cursor = 'move';
    } else if (event.pointerType === 'mouse') canvas.style.cursor = (box.contains(x, y) ? box.hit(x, y) : find(x, y, 4)) ? 'grab' : '';
  });
  ['pointerup', 'pointercancel'].forEach((name) => canvas.addEventListener(name, (event) => {
    const { pointerId: id } = event;
    canvas.style.cursor = '';
    if (!game) return;
    if (hands.has(id)) drop(id);
    if (swipes.has(id)) {
      const swipe = swipes.get(id);
      clearTimeout(swipe.staying);
      swipes.delete(id);
      if (swipe.isSliding && event.timeStamp - swipe.last < 60) box.speed = clamp(swipe.speed, -4, 4);
      stir();
    }
    const finger = fingers.get(id);
    if (!finger) return;
    fingers.delete(id);
    fingers.forEach((some) => { some.isPinch = true; });
    const now = performance.now();
    if (name === 'pointercancel' || finger.isPinch || finger.isPanning || now - finger.since > TAP) return;
    if (now - tapped.at < TAP && Math.hypot(finger.x - tapped.x, finger.y - tapped.y) < 34) {
      tapped = { at: 0 };
      hideHint();
      toggleZoom(finger.x, finger.y);
    } else tapped = { at: now, x: finger.x, y: finger.y };
  }));
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('wheel', (event) => {
    if (!game?.isOn) return;
    event.preventDefault();
    const [x, y] = at(event);
    const lines = event.deltaMode ? 32 : 1;
    if (box.contains(x, y)) {
      box.speed = 0;
      box.slide((event.deltaY + event.deltaX) * lines);
      stir();
      return;
    }
    hideHint();
    zoomAt(Math.exp(clamp(-event.deltaY * lines, -240, 240) * (event.ctrlKey ? 0.009 : 0.0017)), x, y);
  }, { passive: false });

  let turn = 0;
  function dropKeys() {
    if (hands.has(KEYS)) drop(KEYS);
  }
  function takeWithKeys() {
    const area = areaOf();
    if (box.shown.length) {
      const group = box.shown[turn % box.shown.length];
      const [x, y] = [area.width / 2, area.height / 2];
      group.at = box.toBox(x, y);
      takeOut(KEYS, group, x, y, { isKeys: true });
      return;
    }
    const loose = game.groups.filter((group) => !group.isHome && !group.held).sort((a, b) => a.pieces[0].index - b.pieces[0].index);
    if (!loose.length) return;
    const group = loose[turn % loose.length];
    const [x, y] = toScreen(...middleOf(group.pieces[0], group));
    if (x < 20 || y < 20 || x > area.width - 20 || y > area.height - 20) look({ zoom: view.zoom, x: view.x + area.width / 2 - x, y: view.y + area.height / 2 - y });
    hold(KEYS, { group, piece: group.pieces[0] }, [0, 0], ...toScreen(...middleOf(group.pieces[0], group)), { isKeys: true });
  }
  canvas.addEventListener('keydown', (event) => {
    if (!game?.isOn || event.ctrlKey || event.metaKey || event.altKey) return;
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    const zoom = { '+': 1.3, '=': 1.3, '-': 1 / 1.3 }[event.key];
    const hand = hands.get(KEYS);
    const area = areaOf();
    if (event.key === ' ' || event.key === 'Enter') {
      if (hand) drop(KEYS);
      else {
        takeWithKeys();
        turn += 1;
      }
    } else if (way && hand) {
      const far = event.shiftKey ? 48 : 12;
      const [x, y] = [hand.x + way[0] * far, hand.y + way[1] * far];
      const [overX, overY] = [x - clamp(x, 40, area.width - 40), y - clamp(y, 40, area.height - 40)];
      if (view.zoom > rest.zoom && (overX || overY)) {
        isAtRest = false;
        look({ zoom: view.zoom, x: view.x - overX, y: view.y - overY });
      }
      drag(KEYS, x - overX, y - overY);
    } else if (way) {
      isAtRest = false;
      look({ zoom: view.zoom, x: view.x - way[0] * 60, y: view.y - way[1] * 60 });
    } else if (zoom) zoomAt(zoom, hand?.x ?? area.width / 2, hand?.y ?? area.height / 2);
    else if (event.key === '0') flyHome();
    else return;
    event.preventDefault();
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
    const loose = game.groups.filter((group) => !group.isHome && group.pieces.length === 1 && !group.move && !group.held && (!game.pair || game.pair.canTidy(group)));
    sound.play('paper', 0.4, 0.4);
    if (box.isOn) {
      stow(loose);
      game.pair?.giveBack(loose);
      tell();
    } else {
      loose.sort((a, b) => Number(b.pieces[0].isEdge) - Number(a.pieces[0].isEdge) || Math.random() - 0.5);
      scatter(loose, { isTidy: true }).forEach((goal, i) => send(loose[i], goal, 420, i * 9));
      flyHome();
    }
    keepSoon();
  }
  tidyButton.addEventListener('click', tidy);

  function hueOf() {
    const { pieces, columns, rows } = game.cut;
    const small = document.createElement('canvas');
    [small.width, small.height] = [columns, rows];
    const brush = small.getContext('2d', { willReadFrequently: true });
    brush.imageSmoothingQuality = 'high';
    brush.drawImage(game.picture, 0, 0, columns, rows);
    const { data } = brush.getImageData(0, 0, columns, rows);
    pieces.forEach((piece) => {
      const [red, green, blue] = data.subarray(piece.index * 4, piece.index * 4 + 3);
      const [most, least] = [Math.max(red, green, blue), Math.min(red, green, blue)];
      const [light, rich] = [(most + least) / 510, most - least];
      const raw = !rich ? 0 : most === red ? ((green - blue) / rich + 6) % 6 : most === green ? (blue - red) / rich + 2 : (red - green) / rich + 4;
      const isPlain = rich < 26 || light < 0.1 || light > 0.94;
      piece.hue = (isPlain ? 0 : 1 + Math.floor(raw * 2)) * 2 + light;
    });
  }
  function sortBox(isHues) {
    if (!game?.isOn) return;
    box.isHues = isHues;
    huesButton.setAttribute('aria-pressed', String(isHues));
    if (isHues && game.cut.pieces[0].hue === undefined) hueOf();
    box.sort(isHues ? ({ pieces: [one] }, { pieces: [other] }) => one.hue - other.hue : ({ mixed: one }, { mixed: other }) => one - other);
    sound.play('paper', 0.4, 0.4);
    stir();
    keepSoon();
  }
  huesButton.addEventListener('click', () => sortBox(!box.isHues));
  edgesButton.addEventListener('click', () => {
    if (!game?.isOn) return;
    box.sift(!box.isEdges);
    edgesButton.setAttribute('aria-pressed', String(box.isEdges));
    if (!box.isEdges) sortBox(box.isHues);
    else sound.play('paper', 0.4, 0.4);
    isMoved = true;
    tell();
    stir();
  });
  growButton.addEventListener('click', () => {
    if (!game?.isOn) return;
    grow(!box.isBig);
    sound.play('paper', 0.3, 0.45);
  });

  fartherButton.addEventListener('click', () => { if (game?.isOn) flyTo(view.zoom / 1.7, areaOf().width / 2, areaOf().height / 2); });
  nearerButton.addEventListener('click', () => { if (game?.isOn) flyTo(view.zoom * 1.7, areaOf().width / 2, areaOf().height / 2); });
  wholeButton.addEventListener('click', () => { if (game?.isOn) flyHome(); });

  let later = 0;
  let hasFailed = false;
  function keepSoon() {
    clearTimeout(later);
    later = setTimeout(keep, game?.store ? SOON : LATER);
  }
  function keep() {
    clearTimeout(later);
    if (!(game?.isKept || game?.store) || !game.isOn || !game.isTouched) return;
    const state = snapshot();
    if (game.store) {
      game.store(state);
      return;
    }
    if (keepGame(state, game.photo) || hasFailed) return;
    hasFailed = true;
    tip('Este navegador no deja guardar la partida');
  }
  function snapshot() {
    const { board, cut, home } = game;
    return {
      id: game.id, size: game.size, columns: cut.columns, rows: cut.rows, seed: game.seed, spent: Math.round(spent()), done: joined(), total: total(),
      home: home.pieces.map(({ index }) => index),
      groups: game.groups.filter((group) => !group.isHome).map(({ pieces, x, y, turn: lean, move }) => [
        round((move?.goal.x ?? x) / board.width), round((move?.goal.y ?? y) / board.width), round(move?.goal.turn ?? lean), ...pieces.map(({ index }) => index),
      ]),
      box: box.all().map(({ pieces: [{ index }] }) => index),
    };
  }

  const spent = () => game.spent + (game.since ? performance.now() - game.since : 0);
  const runClock = (value) => {
    if (!game?.isOn) return;
    game.spent = spent();
    game.since = value ? performance.now() : 0;
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) dropKeys();
    runClock(!document.hidden);
    if (document.hidden) keep();
  });
  window.addEventListener('pagehide', keep);

  async function finish() {
    const own = game;
    own.spent = spent();
    own.since = 0;
    own.isOn = false;
    own.peekGoal = 0;
    canvas.style.cursor = '';
    clearTimeout(later);
    table.toggleAttribute('data-done', true);
    hideHint();
    own.pair?.end();
    own.onDone?.(own.spent);
    if (own.isKept) dropGame(own.id);
    if (own.isKept || own.pair) keepMade(own.photo, own.size, own.spent);
    box.isOn = false;
    box.lay(stage, own.cut);
    measure();
    await Promise.all([wait(160), flyHome()]);
    if (game !== own) return;
    sound.play('complete');
    if (!reducedMotion.matches) {
      await new Promise((resolve) => {
        own.shining = resolve;
        stir();
      });
    }
    if (game !== own) return;
    const { left: x, top: y } = canvas.getBoundingClientRect();
    const [fromX, fromY] = toScreen(-own.rim, -own.rim);
    own.resolve({
      photo: own.photo, time: own.pair?.spent ?? own.spent, size: own.size, count: total(),
      box: { left: x + fromX, top: y + fromY, width: (own.board.width + own.rim * 2) * view.zoom, height: (own.board.height + own.rim * 2) * view.zoom },
    });
  }

  function complete() {
    const own = game;
    if (!own?.isOn) return;
    own.onDone = undefined;
    own.store = undefined;
    own.isOn = false;
    hands.forEach(({ group }) => { group.held = false; });
    [hands, fingers, swipes].forEach((some) => some.clear());
    box.all().forEach(leaveBox);
    const loose = shuffle(own.groups.filter((group) => !group.isHome));
    loose.forEach((group, i) => {
      group.held = false;
      send(group, { x: 0, y: 0, turn: 0 }, FLIGHT, (i / loose.length) * CLOSING).then(() => {
        if (game === own && own.groups.includes(group)) unite(group, own.home);
      });
    });
    tell();
  }

  function fit() {
    stage = { width: canvas.clientWidth || 1, height: canvas.clientHeight || 1 };
    const density = tableDensity(stage.width, stage.height, 0.75);
    canvas.width = Math.round(stage.width * density);
    canvas.height = Math.round(stage.height * density);
  }

  function bound(group) {
    const [x, y] = middleOf(group.pieces[0], group);
    const { unit } = game.cut;
    group.x += clamp(x, ground.left + unit, ground.right - unit) - x;
    group.y += clamp(y, ground.top + unit, ground.bottom - unit) - y;
  }

  function resize() {
    if (!game?.isMade || !canvas.clientWidth) return;
    const old = stage;
    const area = areaOf();
    const wasLow = old.width < old.height * 0.9;
    fit();
    const isOther = wasLow !== stage.width < stage.height * 0.9 || Math.abs(stage.width / old.width - 1) > 0.08 || Math.abs(stage.height / old.height - 1) > 0.25;
    box.lay(stage, game.cut, true);
    rehome(area, true);
    table.toggleAttribute('data-side', !box.isLow);
    game.groups.forEach((group) => {
      if (group.isHome || group.held) return;
      if (group.move) {
        Object.assign(group, group.move.goal);
        group.move.resolve();
        group.move = undefined;
      }
      bound(group);
    });
    if (isOther && !box.isOn) {
      const loose = game.groups.filter((group) => !group.isHome && !group.held);
      scatter(loose).forEach((goal, i) => Object.assign(loose[i], goal, loose[i].pieces.length > 1 ? { turn: 0 } : {}));
    }
    isMoved = true;
    showBox();
    draw();
  }
  new ResizeObserver(resize).observe(canvas);

  canvas.addEventListener('webglcontextlost', (event) => event.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => {
    paint.blank();
    if (!game?.isMade) return;
    paint.build(game);
    paint.hang(game.bitmap);
    isMoved = true;
    stir();
  });

  async function sheetOf(picture) {
    const { naturalWidth: width, naturalHeight: height } = picture;
    const part = Math.min(1, paint.largest / Math.max(width, height));
    try {
      return await createImageBitmap(picture, ...(part < 1 ? [{ resizeWidth: Math.round(width * part), resizeHeight: Math.round(height * part), resizeQuality: 'high' }] : []));
    } catch {
      return picture;
    }
  }

  return {
    prepare() {
      paint ??= createPaint(canvas);
      paint?.ready();
    },
    async play({
      photo, picture, count, from, kept: saved, isKept = false, larger, far, lots, store, onDone,
    }) {
      this.stop();
      this.prepare();
      table.removeAttribute('data-done');
      const ratio = picture.naturalWidth / picture.naturalHeight;
      const board = { width: Math.sqrt(AREA * ratio), height: Math.sqrt(AREA / ratio) };
      const laid = far && keptOf(far.shared.read());
      const kept = far ? (laid.home.length || laid.groups.length ? laid : undefined) : saved;
      const { columns, rows, seed } = kept ?? laid ?? lots ?? { ...gridFor(count, ratio), seed: 1 + Math.floor(Math.random() * 2e9) };
      const cut = layPieces({ columns, rows, ...board, seed });
      const own = {
        store, onDone, photo, picture, size: count, isKept, seed, id: kept?.id ?? newKept(), cut, board, rim: (board.height * EDGE) / (1 - EDGE * 2),
        groups: [], flashes: [], peek: 0, peekGoal: 0, shine: 0, spent: kept?.spent ?? 0, since: 0, isOn: false,
      };
      game = own;
      if (far) {
        mate.dataset.who = 1 - far.seat;
        own.pair = createTogether(far, {
          game: own, send, sink, stow, leaveBox, unite, tell,
          isMine: (group) => [...hands.values()].some((hand) => hand.group === group),
          isOver: () => game !== own || !own.isOn,
          spent: () => spent(),
          syncClock(value) {
            if (value <= spent()) return;
            own.spent = value;
            own.since = own.since && performance.now();
          },
          raise(group) {
            own.groups.splice(own.groups.indexOf(group), 1);
            own.groups.push(group);
            group.held = true;
          },
          release(group) {
            hands.forEach((hand, id) => { if (hand.group === group) hands.delete(id); });
            group.held = false;
          },
        });
      }
      const done = new Promise((resolve) => { own.resolve = resolve; });
      [peekButton, edgesButton, huesButton, growButton].forEach((button) => button.setAttribute('aria-pressed', 'false'));
      turn = 0;
      cut.pieces.forEach((piece) => { piece.flash = 0; });
      const isWanted = () => game === own;
      [own.shape, own.bitmap] = await Promise.all([shapePieces(cut, isWanted), sheetOf(picture)]);
      if (!isWanted()) return done;
      paint.build(own);
      paint.hang(own.bitmap);
      own.isMade = true;

      box.clear();
      box.isOn = cut.pieces.length > MANY || Boolean(own.pair);
      table.toggleAttribute('data-box', box.isOn);
      tidyButton.textContent = box.isOn ? 'Recoger' : 'Ordenar';
      fit();
      box.lay(stage, cut, true);
      table.toggleAttribute('data-side', !box.isLow);
      measure();
      isAtRest = true;
      flight = undefined;
      look(rest);
      if (own.pair) tip(`Ármenlo a la vez. El corazón marca la pieza que lleva ${far.friend}.`);
      else if (box.isOn && !kept) tip(window.matchMedia('(pointer: fine)').matches ? 'Acerca con la rueda y arrastra la mesa para moverte' : 'Pellizca para acercar y arrastra la mesa para moverte');
      else hideHint();

      const { pieces } = cut;
      const made = (list, more) => {
        const group = { pieces: list, x: 0, y: 0, turn: 0, lift: 0, scale: 1, ...more };
        list.forEach((piece) => { piece.group = group; });
        return group;
      };
      own.home = made((kept?.home ?? []).map((index) => pieces[index]), { isHome: true });
      own.groups = [own.home];
      const canvasBox = canvas.getBoundingClientRect();
      const [startX, startY] = [from.x - canvasBox.left, from.y - canvasBox.top];
      const isQuick = reducedMotion.matches;
      if (kept) {
        kept.groups.forEach(([x, y, lean, ...list]) => {
          const group = made(list.map((index) => pieces[index]), { x: x * board.width, y: y * board.width, turn: lean });
          bound(group);
          own.groups.push(group);
        });
        own.groups.sort((one, other) => Number(other.isHome ?? 0) - Number(one.isHome ?? 0) || other.pieces.length - one.pieces.length);
      }
      const loose = kept ? kept.box.map((index) => made([pieces[index]])) : shuffle([...pieces]).map((piece) => made([piece]));
      if (box.isOn) {
        const spot = box.toBox(startX, startY);
        loose.forEach((group, i) => Object.assign(group, { isIn: true, mixed: i, at: { x: spot.x + (Math.random() - 0.5) * 70, y: spot.y + (Math.random() - 0.5) * 70 } }));
        box.add(loose);
        loose.forEach((group, i) => {
          if (isQuick || kept) group.at = { ...group.to };
          else Object.assign(group, { scale: 1.3, wait: Math.min(i, 60) * 11 });
        });
        if (!isQuick && !kept) sound.play('spill', 1100);
      } else {
        own.groups.push(...loose);
        const goals = scatter(loose);
        const time = isQuick ? 0 : SPILL;
        if (time && loose.length) sound.play('spill', time + loose.length * 9);
        const [x, y] = toWorld(startX, startY);
        loose.forEach((group, i) => {
          const [piece] = group.pieces;
          Object.assign(group, {
            x: x - piece.x + ((Math.random() - 0.5) * 60) / view.zoom,
            y: y - piece.y + ((Math.random() - 0.5) * 60) / view.zoom,
            turn: (Math.random() - 0.5) * 2.4,
          });
          send(group, goals[i], time, i * 9);
        });
      }
      own.isTouched = Boolean(kept);
      own.isOn = true;
      own.since = performance.now();
      isMoved = true;
      showBox();
      tell();
      stir();
      own.pair?.refresh();
      larger?.then(async (great) => {
        const bitmap = great && isWanted() && await sheetOf(great);
        if (!bitmap || !isWanted()) return;
        own.bitmap = bitmap;
        paint.hang(bitmap);
        stir();
      }, () => {});
      return done;
    },
    get spent() { return game ? spent() : 0; },
    get id() { return game?.id; },
    complete,
    forget() {
      if (game) game.isKept = false;
      this.stop();
    },
    stop() {
      if (!game) return;
      hands.forEach((_, id) => drop(id));
      keep();
      game.pair?.close();
      clearTimeout(later);
      mate.removeAttribute('data-on');
      [hands, fingers, swipes].forEach((some) => some.clear());
      const old = game;
      game = undefined;
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      paint?.free();
      old.resolve?.(null);
    },
  };
}
