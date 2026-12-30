import { originOf, sideOf, SIZES, spotOf } from './room-themes.js';

const { wide, deep, tall } = SIZES;
export const sunOf = (room) => [-4.6 * sideOf(room), -5.2, 8.4];

const turned = ([x, y], angle) => [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle)];

export function wholeOf(stage, room) {
  const { scale, width, height } = stage.view;
  const isUpright = height > width;
  const side = sideOf(room);
  return {
    size: [wide + 0.3, deep + 0.3, tall], at: [originOf(room), 0], thick: 0.3, tilts: isUpright ? [0.72, 0.72] : [0.98, 0.98], turn: side * (isUpright ? 0.34 : 0.52) * -1, center: [originOf(room) * scale, 0, tall * 0.4 * scale], isRound: false,
  };
}

export function closeOf(stage, room, seat, { at: [x, y, z], size: [across, up], tilt = 1.2, turn = 0 }) {
  const { scale } = stage.view;
  const place = seat.at ? seat : spotOf(room, seat.spot, seat.i);
  const [dx, dy] = turned([x, y], place.turn);
  const middle = [originOf(room) + place.at[0] + dx, place.at[1] + dy, place.at[2] + z];
  const way = place.turn + turn;
  const [flat, high] = [up * Math.cos(tilt), up * Math.sin(tilt)];
  const reach = [Math.abs(across * Math.cos(way)) + Math.abs(flat * Math.sin(way)), Math.abs(across * Math.sin(way)) + Math.abs(flat * Math.cos(way))];
  return {
    size: [reach[0], reach[1], middle[2] + high / 2], at: [middle[0], middle[1]], thick: -(middle[2] - high / 2), tilts: [tilt, tilt], turn: way, center: middle.map((value) => value * scale),
  };
}
