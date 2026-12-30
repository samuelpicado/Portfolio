import { reach } from '../base/steady.js';

export const BALL = 0.1;
export const LONG = 3.2;
export const WIDE = 1.6;
export const HEAD = -1.6;
export const FOOT = 1.6;
export const DEEP = 0.17;
export const FRAME = 0.3;
export const MOUTH = 0.31;
const GAP = 0.235;
const CORNER = { off: 0.08, r: 0.29 };
const SIDE = { off: 0.15, r: 0.23 };
const [ALONG, ACROSS] = [0.788, 0.6157];
const [LEAN, STRAIGHT] = [0.2419, 0.9703];

export const POCKETS = [
  { x: -LONG - CORNER.off, y: WIDE + CORNER.off, r: CORNER.r },
  { x: 0, y: WIDE + SIDE.off, r: SIDE.r, isSide: true },
  { x: LONG + CORNER.off, y: WIDE + CORNER.off, r: CORNER.r },
  { x: LONG + CORNER.off, y: -WIDE - CORNER.off, r: CORNER.r },
  { x: 0, y: -WIDE - SIDE.off, r: SIDE.r, isSide: true },
  { x: -LONG - CORNER.off, y: -WIDE - CORNER.off, r: CORNER.r },
];
export const MOUTHS = POCKETS.map(({ x, y, isSide }) => (isSide ? [0, Math.sign(y) * (WIDE + 0.02)] : [Math.sign(x) * (LONG - 0.1), Math.sign(y) * (WIDE - 0.1)]));

const back = (part) => DEEP / part;
export const CUSHIONS = [];
[1, -1].forEach((up) => [1, -1].forEach((way) => {
  CUSHIONS.push([
    [way * (GAP - LEAN * back(STRAIGHT)), up * (WIDE + DEEP)], [way * GAP, up * WIDE],
    [way * (LONG - MOUTH), up * WIDE], [way * (LONG - MOUTH + ALONG * back(ACROSS)), up * (WIDE + DEEP)],
  ]);
}));
[1, -1].forEach((way) => CUSHIONS.push([1, -1].flatMap((up) => {
  const pair = [[way * (LONG + DEEP), up * (WIDE - MOUTH + ALONG * back(ACROSS))], [way * LONG, up * (WIDE - MOUTH)]];
  return up > 0 ? pair : pair.reverse();
})));

export const WALLS = CUSHIONS.flatMap((spots) => {
  const middle = [0, 1].map((c) => spots.reduce((sum, spot) => sum + spot[c], 0) / 4);
  return [0, 1, 2].map((i) => {
    const [[ax, ay], [bx, by]] = [spots[i], spots[i + 1]];
    const long = reach(bx - ax, by - ay);
    const [tx, ty] = [(bx - ax) / long, (by - ay) / long];
    const side = (middle[0] - ax) * -ty + (middle[1] - ay) * tx > 0 ? -1 : 1;
    return {
      ax, ay, bx, by, tx, ty, long, nx: -ty * side, ny: tx * side, isNose: i === 1,
    };
  });
});

export const isFree = (balls, x, y, but = 0) => Math.abs(x) <= LONG - BALL && Math.abs(y) <= WIDE - BALL
  && balls.every((ball, i) => i === but || !ball.isOn || reach(ball.x - x, ball.y - y) >= BALL * 2 + 0.002);

export function pocketAt(x, y) {
  for (let i = 0; i < POCKETS.length; i += 1) {
    const { x: px, y: py, r } = POCKETS[i];
    if ((x - px) * (x - px) + (y - py) * (y - py) < r * r) return i;
  }
  if (Math.abs(x) < LONG + 0.2 && Math.abs(y) < WIDE + 0.2) return -1;
  let least = Infinity;
  let found = 0;
  POCKETS.forEach((pocket, i) => {
    const away = reach(pocket.x - x, pocket.y - y);
    if (away < least) [least, found] = [away, i];
  });
  return found;
}

export function look(balls, x, y, dx, dy, skip = []) {
  let far = 20;
  let hit = {};
  balls.forEach((ball, i) => {
    if (!ball.isOn || skip.includes(i)) return;
    const [ox, oy] = [ball.x - x, ball.y - y];
    const ahead = ox * dx + oy * dy;
    if (ahead <= 0) return;
    const aside = ox * ox + oy * oy - ahead * ahead;
    const most = BALL * BALL * 4;
    if (aside >= most) return;
    const at = Math.max(0, ahead - Math.sqrt(most - aside));
    if (at < far) [far, hit] = [at, { ball: i }];
  });
  WALLS.forEach((wall) => {
    const closing = dx * wall.nx + dy * wall.ny;
    if (closing >= -1e-9) return;
    const at = (BALL - ((x - wall.ax) * wall.nx + (y - wall.ay) * wall.ny)) / closing;
    if (at < -0.05 || at >= far) return;
    const along = (x + dx * at - wall.ax) * wall.tx + (y + dy * at - wall.ay) * wall.ty;
    if (along >= 0 && along <= wall.long) [far, hit] = [Math.max(0, at), { nx: wall.nx, ny: wall.ny }];
  });
  POCKETS.forEach(({ x: px, y: py, r }, i) => {
    const [ox, oy] = [px - x, py - y];
    const ahead = ox * dx + oy * dy;
    const aside = ox * ox + oy * oy - ahead * ahead;
    if (ahead <= 0 || aside >= r * r) return;
    const at = Math.max(0, ahead - Math.sqrt(r * r - aside));
    if (at < far) [far, hit] = [at, { pocket: i }];
  });
  return { ...hit, far, x: x + dx * far, y: y + dy * far };
}
