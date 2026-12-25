export const SIDE = 10;
export const FLEET = [5, 4, 3, 3, 2];
export const NAMES = ['Portaaviones', 'Acorazado', 'Crucero', 'Submarino', 'Lancha'];
export const nameOf = (cell) => `${'ABCDEFGHIJ'[cell % SIDE]}${Math.floor(cell / SIDE) + 1}`;

export function cellsOf({ at, isUpright }, size) {
  const [column, row] = [at % SIDE, Math.floor(at / SIDE)];
  if ((isUpright ? row : column) + size > SIDE) return undefined;
  return Array.from({ length: size }, (_, i) => at + i * (isUpright ? SIDE : 1));
}
export const isFree = (ships, own, place) => {
  const cells = cellsOf(place, FLEET[own]);
  return Boolean(cells) && !ships.some((ship, i) => i !== own && ship && cellsOf(ship, FLEET[i]).some((cell) => cells.includes(cell)));
};

export function scatterFleet() {
  const ships = [];
  FLEET.forEach((size, own) => {
    let place;
    do place = { at: Math.floor(Math.random() * SIDE * SIDE), isUpright: Math.random() < 0.5 };
    while (!isFree(ships, own, place));
    ships.push(place);
  });
  return ships;
}

export const begin = ({ first = 0, fleets = [null, null] } = {}) => ({ fleets, shots: [[], []], side: first });
export const shipAt = (fleet, cell) => fleet.findIndex((ship, i) => cellsOf(ship, FLEET[i]).includes(cell));
export const isSunk = (fleet, shots, own) => cellsOf(fleet[own], FLEET[own]).every((cell) => shots.includes(cell));
export const sunkOf = ({ fleets, shots }, sea) => FLEET.map((_, own) => own).filter((own) => isSunk(fleets[sea], shots[sea], own));
export const open = ({ shots, side }) => Array.from({ length: SIDE * SIDE }, (_, cell) => cell).filter((cell) => !shots[1 - side].includes(cell));

export function fire(state, cell, isRepeated = true) {
  const sea = 1 - state.side;
  const next = { ...state, shots: state.shots.map((own, i) => (i === sea ? [...own, cell] : own)) };
  const ship = shipAt(state.fleets[sea], cell);
  const isHit = ship >= 0;
  const hasSunk = isHit && isSunk(next.fleets[sea], next.shots[sea], ship);
  const isOver = hasSunk && sunkOf(next, sea).length === FLEET.length;
  if (!isOver && !(isHit && isRepeated)) next.side = sea;
  return { next, ship, isHit, hasSunk, isOver };
}

function seen(state) {
  const sea = 1 - state.side;
  const [fleet, shots] = [state.fleets[sea], state.shots[sea]];
  const sunk = sunkOf(state, sea);
  const gone = new Set(sunk.flatMap((own) => cellsOf(fleet[own], FLEET[own])));
  const wounds = shots.filter((cell) => !gone.has(cell) && shipAt(fleet, cell) >= 0);
  const blocked = new Set([...shots.filter((cell) => !wounds.includes(cell)), ...gone]);
  return { wounds, blocked, left: FLEET.filter((_, own) => !sunk.includes(own)) };
}

export function heatOf(state) {
  const { wounds, blocked, left } = seen(state);
  const heat = Array(SIDE * SIDE).fill(0);
  left.forEach((size) => [false, true].forEach((isUpright) => {
    for (let at = 0; at < SIDE * SIDE; at += 1) {
      const cells = cellsOf({ at, isUpright }, size);
      if (!cells || cells.some((cell) => blocked.has(cell))) continue;
      const hits = cells.filter((cell) => wounds.includes(cell)).length;
      const worth = wounds.length ? (hits ? 40 ** hits : 0) : 1;
      cells.forEach((cell) => { if (!wounds.includes(cell)) heat[cell] += worth; });
    }
  }));
  return heat;
}

export function choose(state, level) {
  const list = open(state);
  const any = (some) => some[Math.floor(Math.random() * some.length)];
  const { wounds } = seen(state);
  if (level === 'easy' && Math.random() < (wounds.length ? 0.45 : 0.9)) return any(list);
  const heat = heatOf(state);
  if (level !== 'hard' && !wounds.length) {
    const least = Math.max(...list.map((cell) => heat[cell])) * 0.35;
    const even = list.filter((cell) => heat[cell] >= least && (cell + Math.floor(cell / SIDE)) % 2 === 0);
    return any(even.length ? even : list);
  }
  const most = Math.max(...list.map((cell) => heat[cell]));
  return any(list.filter((cell) => heat[cell] >= most * (level === 'hard' ? 0.999 : 0.8)));
}
