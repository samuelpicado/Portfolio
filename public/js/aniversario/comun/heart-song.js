import { volume } from '../../corazon/volume.js';

const LOUDNESS = 0.85;
const DOZE = 30000;
const DOUBT = 450;
const nearness = (seen) => seen ** 1.6;

export function createSong(onHush, voice) {
  let context;
  let level;
  let distance;
  let loudness;
  let near = 1;
  let song;
  let source;
  let running = false;
  let sleep = 0;
  let doubt = 0;
  let isFree = false;
  let isFresh = false;

  async function load(url, loop) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Sin canción: ${response.status}`);
    const bytes = await response.arrayBuffer();
    const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const buffer = await new Promise((resolve, reject) => {
      new Offline(2, 1, 48000).decodeAudioData(bytes, resolve, reject)?.catch(reject);
    });
    song = { buffer, loop };
  }

  function prepare() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (context || !AudioContext) return;
    try {
      context = voice && voice.state !== 'closed' ? voice : new AudioContext({ latencyHint: 'playback' });
      isFree = context.state === 'running';
      level = context.createGain();
      level.gain.value = 0;
      distance = context.createGain();
      distance.gain.value = nearness(near);
      loudness = context.createGain();
      loudness.gain.value = LOUDNESS * volume.gain;
      level.connect(distance).connect(loudness).connect(context.destination);
      context.addEventListener('statechange', () => {
        if (context.state === 'running') isFree = true;
        if (!isHushed()) onHush(false);
      });
    } catch {
      context = undefined;
    }
  }

  const isHushed = () => running && volume.gain > 0 && context.state !== 'running';

  function suspend() {
    clearTimeout(sleep);
    context.suspend().catch(() => {});
  }

  function doze(time) {
    clearTimeout(sleep);
    sleep = setTimeout(suspend, time);
  }

  function wake(isWaited = false) {
    prepare();
    if (!context || (isFree && !isWaited && !isHushed())) return;
    context.resume().catch(() => {});
    if (!running) doze(DOZE);
  }

  function listen(tries = 1) {
    clearTimeout(doubt);
    doubt = setTimeout(() => {
      if (!isHushed()) return;
      if (!isFree || !tries) {
        onHush(true);
        return;
      }
      context.suspend().then(() => { if (running) context.resume().catch(() => {}); }, () => {});
      listen(tries - 1);
    }, DOUBT);
  }

  function fade(to, seconds, from = level.gain.value) {
    const now = context.currentTime;
    level.gain.cancelScheduledValues(now);
    level.gain.setValueAtTime(from, now);
    level.gain.linearRampToValueAtTime(to, now + seconds);
  }

  function play(seconds = 0.4) {
    if (!context || !song) return;
    clearTimeout(sleep);
    running = true;
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    context.resume().catch(() => {});
    if (!source) {
      source = context.createBufferSource();
      source.buffer = song.buffer;
      source.loop = true;
      source.loopStart = song.loop.desde;
      source.loopEnd = song.loop.desde + song.loop.dura;
      source.connect(level);
      source.start(0, song.loop.entra ?? 0);
    }
    fade(1, seconds, isFresh ? 0 : undefined);
    isFresh = false;
    listen();
  }

  function pause(seconds = 0.25) {
    if (!context || !running) return;
    running = false;
    clearTimeout(doubt);
    onHush(false);
    isFresh = !seconds;
    if (isFresh) {
      suspend();
      return;
    }
    fade(0, seconds);
    doze(seconds * 1000 + 60);
  }

  function rewind() {
    if (!context) return;
    pause(0.05);
    source?.stop(context.currentTime + 0.06);
    source = undefined;
    doze(120);
  }

  function approach(seen, lag = 0.04) {
    if (seen === near) return;
    near = seen;
    distance?.gain.setTargetAtTime(nearness(near), context.currentTime, lag);
  }

  let wasQuiet = !volume.gain;
  volume.follow(() => {
    const isQuiet = !volume.gain;
    loudness?.gain.setTargetAtTime(LOUDNESS * volume.gain, context.currentTime, 0.04);
    if (wasQuiet && !isQuiet && running) listen();
    wasQuiet = isQuiet;
  });

  return { load, prepare, wake, play, pause, rewind, approach };
}
