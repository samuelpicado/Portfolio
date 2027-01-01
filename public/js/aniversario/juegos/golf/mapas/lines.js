const TAU = Math.PI * 2;
export const block = (x0, y0, x1, y1, round = 0.06) => [[x0, y0, round], [x1, y0, round], [x1, y1, round], [x0, y1, round]];

export function slant(x, y, wide, deep, lean, round = 0.06) {
  const [c, s] = [Math.cos(lean), Math.sin(lean)].map((value) => Math.round(value * 1e4) / 1e4);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([right, up]) => {
    const [dx, dy] = [(right * wide) / 2, (up * deep) / 2];
    return [Math.round((x + dx * c - dy * s) * 1e4) / 1e4, Math.round((y + dx * s + dy * c) * 1e4) / 1e4, round];
  });
}
export function oval(x, y, wide, deep = wide, count = 16, from = 0, to = TAU) {
  const isWhole = to - from > TAU - 0.01;
  return Array.from({ length: count }, (_, i) => {
    const turn = from + ((to - from) * i) / (isWhole ? count : count - 1);
    return [Math.round((x + Math.cos(turn) * wide) * 1000) / 1000, Math.round((y + Math.sin(turn) * deep) * 1000) / 1000, Math.min(wide, deep) * 0.8];
  });
}
export function loopLine(x, y, radius, shift, run) {
  const spots = [[x - run, y, 0]];
  const many = 40;
  for (let i = 0; i <= many; i += 1) {
    const part = i / many;
    const turn = part * TAU;
    spots.push([x + Math.sin(turn) * radius, y + shift * part * part * (3 - 2 * part), radius * (1 - Math.cos(turn))]);
  }
  spots.push([x + run, y + shift, 0]);
  return spots;
}
export function pipeLine(from, to, high) {
  const spots = [[from[0], from[1], 0], [from[0], from[1] + 0.12, 0]];
  const many = 18;
  for (let i = 1; i < many; i += 1) {
    const part = i / many;
    const side = part * part * (3 - 2 * part);
    const [y0, y1] = [from[1] + 0.12, to[1] - 0.12];
    spots.push([from[0] + (to[0] - from[0]) * side, y0 + (y1 - y0) * part, high * Math.sin(part * Math.PI) ** 2]);
  }
  spots.push([to[0], to[1] - 0.12, 0], [to[0], to[1], 0]);
  return spots;
}
