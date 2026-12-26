const [COLUMNS, ROWS] = [7, 6];
const ORDER = [3, 2, 4, 1, 5, 0, 6];
const WIN = 100000;
const WORTH = [0, 1, 6, 28, WIN];
const LEVELS = {
  easy: { deepest: 2, time: 60, noise: 16, slip: 0.3 },
  normal: { deepest: 4, time: 200, noise: 5, slip: 0 },
  hard: { deepest: 20, time: 520, noise: 0, slip: 0 },
};

const lines = [];
const through = Array.from({ length: COLUMNS * ROWS }, () => []);
for (let row = 0; row < ROWS; row += 1) {
  for (let column = 0; column < COLUMNS; column += 1) {
    [[1, 0], [0, 1], [1, 1], [1, -1]].forEach(([right, up]) => {
      const [lastColumn, lastRow] = [column + right * 3, row + up * 3];
      if (lastColumn >= COLUMNS || lastRow >= ROWS || lastRow < 0) return;
      for (let i = 0; i < 4; i += 1) through[(row + up * i) * COLUMNS + column + right * i].push(lines.length);
      lines.push(0);
    });
  }
}

function think(cells, level) {
  const { deepest, time, noise, slip } = LEVELS[level];
  const counts = [new Int8Array(lines.length), new Int8Array(lines.length)];
  const heights = new Int8Array(COLUMNS);
  let score = 0;
  let left = COLUMNS * ROWS;

  const worth = (line) => {
    const [mine, theirs] = [counts[0][line], counts[1][line]];
    if (mine && theirs) return 0;
    return mine ? WORTH[mine] : -WORTH[theirs];
  };
  function put(column, side, way) {
    if (way < 0) heights[column] -= 1;
    const cell = heights[column] * COLUMNS + column;
    let isWin = false;
    through[cell].forEach((line) => {
      score -= worth(line);
      counts[side][line] += way;
      score += worth(line);
      if (counts[side][line] === 4) isWin = true;
    });
    if (way > 0) heights[column] += 1;
    left -= way;
    return isWin;
  }
  cells.forEach((side, cell) => { if (side >= 0) put(cell % COLUMNS, side, 1); });

  const stop = performance.now() + time;
  let nodes = 0;
  let isLate = false;
  function look(side, depth, low, high) {
    nodes += 1;
    if (!(nodes & 1023) && performance.now() > stop) isLate = true;
    if (!left) return 0;
    if (!depth || isLate) return side ? -score : score;
    let best = -Infinity;
    for (const column of ORDER) {
      if (heights[column] === ROWS) continue;
      const isWin = put(column, side, 1);
      const value = isWin ? WIN * 4 + depth : -look(1 - side, depth - 1, -high, -Math.max(low, best));
      put(column, side, -1);
      if (value > best) best = value;
      if (best >= high) break;
    }
    return best;
  }

  const open = ORDER.filter((column) => heights[column] < ROWS);
  if (Math.random() < slip) return open[Math.floor(Math.random() ** 1.6 * open.length)];
  let choice = open[0];
  for (let depth = 1; depth <= Math.min(deepest, left); depth += 1) {
    let best = -Infinity;
    let found = open[0];
    const order = [choice, ...open.filter((column) => column !== choice)];
    for (const column of order) {
      const isWin = put(column, 0, 1);
      const value = (isWin ? WIN * 4 + depth : -look(1, depth - 1, -Infinity, noise ? Infinity : -best)) + (Math.random() - 0.5) * noise;
      put(column, 0, -1);
      if (isLate) break;
      if (value > best) [best, found] = [value, column];
    }
    if (isLate) break;
    choice = found;
    if (best > WIN * 3) break;
  }
  return choice;
}

self.onmessage = ({ data: { id, cells, level } }) => self.postMessage({ id, column: think(cells, level) });
