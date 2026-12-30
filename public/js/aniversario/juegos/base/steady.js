const HALF = Math.PI / 2;
const TAU = Math.PI * 2;

export const neat = (value, by = 1e6) => Math.round(value * by) / by;
export const reach = (x, y) => Math.sqrt(x * x + y * y);
export function sine(angle) {
  let turn = angle - Math.floor(angle / TAU) * TAU;
  if (turn > Math.PI) turn -= TAU;
  if (turn > HALF) turn = Math.PI - turn;
  else if (turn < -HALF) turn = -Math.PI - turn;
  const by = turn * turn;
  return turn * (1 - (by / 6) * (1 - (by / 20) * (1 - (by / 42) * (1 - (by / 72) * (1 - (by / 110) * (1 - by / 156))))));
}
export const cosine = (angle) => sine(angle + HALF);
