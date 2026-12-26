import * as games from '../base/kept-games.js';
import { findPhoto, keyOf, plainKey } from '../../comun/photos.js';
import { gridFor } from './puzzle-cut.js';

const FORMER = 'aniversario-rompecabezas';

export const newKept = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function bringFormer(photos) {
  const old = JSON.parse(localStorage.getItem(FORMER));
  const photo = old?.groups && findPhoto(plainKey(old.photo), photos);
  if (!photo) return;
  const { columns, rows } = gridFor(old.count, photo.width / photo.height);
  const isKept = games.keepGame('puzzle', {
    photo: keyOf(photo), size: old.count, columns, rows, seed: old.seed, spent: old.spent, done: old.done, total: old.count, box: [],
    home: old.groups.filter(({ isHome }) => isHome).flatMap(({ pieces }) => pieces),
    groups: old.groups.filter(({ isHome }) => !isHome).map(({ pieces, x, y, turn }) => [x, y, turn, ...pieces]),
  }, newKept());
  if (isKept) localStorage.removeItem(FORMER);
}

export function listKept(photos) {
  try { bringFormer(photos); } catch {}
  return games.readGames('puzzle').map((kept) => kept.groups && { ...kept, photo: kept.picture ?? findPhoto(kept.photo, photos) })
    .filter((kept) => kept?.photo)
    .sort((one, other) => other.at - one.at);
}

export const keepGame = ({ id, ...state }, photo) => games.keepGame('puzzle', { ...state, ...(photo.page ? { picture: photo } : { photo: keyOf(photo) }) }, id);
export const dropGame = (id) => games.dropGame('puzzle', id);
export const keepMade = (photo, size, time) => games.keepMade(keyOf(photo), { size, time: Math.round(time), title: photo.title });
export const madeOf = (photo) => games.readMade()[keyOf(photo)]?.size;
export function madeMark(size) {
  const mark = document.createElement('i');
  mark.className = 'made';
  mark.title = `Completado con ${size} piezas`;
  mark.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6.5 12.6 3.7 3.7 7.3-8"/></svg><b>${size}</b>`;
  return mark;
}
