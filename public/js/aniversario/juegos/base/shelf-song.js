import { createSong } from '../../comun/heart-song.js';
import { fileOf } from '../../comun/server.js';

const FIRST = 0.15;
const RISE = 1.4;
const FALL = 0.9;
const SOON = 700;

export function createShelfSong(piece, { voice, onHush }) {
  let loading;
  let isReady = false;
  let isWanted = false;
  let isOn = false;
  let hasPlayed = false;
  let isHushed = false;
  let heardAt = -Infinity;
  const song = createSong((value) => {
    if (value === isHushed) return;
    isHushed = value;
    if (!value) heardAt = performance.now();
    onHush(value);
  }, voice);

  function load() {
    loading ??= fileOf(piece.archivo).then((address) => address && song.load(address, piece).then(() => {
      song.prepare();
      isReady = true;
      settle();
    })).catch(() => { loading = undefined; });
  }

  function settle(seconds) {
    const isDue = isWanted && isReady && !document.hidden;
    if (isDue === isOn) return;
    isOn = isDue;
    if (isOn) song.play(hasPlayed ? RISE : FIRST);
    else song.pause(document.hidden ? 0 : seconds ?? FALL);
    hasPlayed = true;
  }

  document.addEventListener('visibilitychange', () => settle());

  return {
    follow(value, seconds) {
      isWanted = value;
      if (value) load();
      settle(seconds);
    },
    wake() { if (isWanted) song.wake(); },
    get isOn() { return isOn && !isHushed; },
    get isBusy() { return isHushed || performance.now() - heardAt < SOON; },
  };
}
