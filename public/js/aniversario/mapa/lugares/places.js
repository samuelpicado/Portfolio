import { settleOn } from '../aventura/pair-stages.js';
import { solid } from '../aventura/room.js';

export const PLACE = { half: 2.25, front: 1.2, rear: 1.25, soft: 0.36, foot: -0.36, away: 1.12, rise: 0.05, beside: 1.74, step: 0.36, share: 0.22 };

export const PLACES = {
  casa: { model: 'house', name: 'La casa', high: 2.2, waist: 0.24 },
  madera: { model: 'cabin', name: 'La casa de madera', high: 2.08, waist: 0.25 },
  picnic: { model: 'picnic', name: 'El pícnic', high: 2.16 },
  estadio: { model: 'arena', name: 'El concierto', high: 2.62, mood: 3.3 },
  playa: { model: 'beach', name: 'La playa', high: 2.36 },
  luces: { model: 'lights', name: 'Las luces', high: 2.06, mood: 3.6 },
  viaje: { model: 'trip', name: 'El viaje', high: 2.56 },
  camino: { model: 'road', name: 'El camino', high: 2.6, mood: 2.3 },
  jardin: { model: 'garden', name: 'El jardín', high: 2.13, mood: 2.8 },
};

export const settlePlace = (id, spot, landAt, isWide) => ({ id, high: PLACES[id].high, ...settleOn(PLACE, spot, landAt, isWide) });

export function reservePlace({ id, x, y, z, size, high }) {
  const { half, front, rear } = PLACE;
  return [[0.05, 0.05, -2], [PLACES[id].waist ?? 0.07, 0.32, 0.32], [0.4, 0.37, 0.85]].map(([wide, back, low]) => solid(x, z + ((front - rear - back) / 2) * size, {
    hx: (half + wide) * size, hz: ((front + rear + back) / 2 + 0.03) * size, low: y + low * size, high: y + high * size, what: 'mark',
  }));
}
