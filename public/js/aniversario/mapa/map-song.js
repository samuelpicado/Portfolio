import { createSong } from '../comun/heart-song.js';
import { fileOf } from '../comun/server.js';

const AHEAD = 2.5;
const NEARING = 0.5;
const RISE = 2.2;
const FALL = 0.7;
const REST = 2.6;

const smooth = (value) => value * value * (3 - 2 * value);
const isLoud = (film) => !film.paused && !film.ended && !film.muted;

export function createMapSong(piece) {
  const song = createSong(() => {});
  let loading;
  let isReady = false;
  let isOn = false;
  let isLeaving = false;
  let isYielding = false;
  let seen = 0;
  let spot;
  song.approach(0);

  function load() {
    loading ??= fileOf(piece.archivo).then((address) => address && song.load(address, piece).then(() => {
      song.prepare();
      isReady = true;
      follow(...spot);
    })).catch(() => {});
  }

  function follow(where, from) {
    if (isLeaving) return;
    spot = [where, from];
    if (where > from - AHEAD) load();
    if (!isReady) return;
    if (isYielding) isYielding = [...document.querySelectorAll('video')].some(isLoud);
    const wanted = isYielding ? 0 : smooth(Math.min(1, Math.max(0, (where - from + NEARING) / NEARING)));
    if (wanted !== seen && (Math.abs(wanted - seen) > 0.01 || !wanted || wanted === 1)) {
      song.approach(wanted, wanted > seen ? RISE : FALL);
      seen = wanted;
    }
    if (isOn === wanted > 0) return;
    isOn = !isOn;
    if (isOn) song.play();
    else song.pause(REST);
  }

  ['play', 'pause', 'ended', 'volumechange', 'close'].forEach((name) => document.addEventListener(name, ({ target }) => {
    if (target.matches?.('video') && isLoud(target)) isYielding = true;
    if (spot) follow(...spot);
  }, true));
  document.addEventListener('visibilitychange', () => {
    if (!isOn) return;
    if (document.hidden) song.pause(0);
    else song.play(1.2);
  });

  return {
    follow,
    wake: song.wake,
    mute: song.mute,
    get level() { return isOn ? seen : 0; },
    leave() {
      isLeaving = true;
      if (isOn) song.pause(0.6);
      isOn = false;
    },
  };
}
