const VOLUME = 0.85;
const nearness = (seen) => seen ** 1.6;

export function createSong() {
  let context;
  let level;
  let distance;
  let near = 1;
  let song;
  let source;
  let muted = false;
  let running = false;
  let sleep = 0;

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
      context = new AudioContext({ latencyHint: 'playback' });
      level = context.createGain();
      level.gain.value = 0;
      distance = context.createGain();
      distance.gain.value = nearness(near);
      level.connect(distance).connect(context.destination);
    } catch {
      context = undefined;
    }
  }

  function wake() {
    prepare();
    clearTimeout(sleep);
    context?.resume().catch(() => {});
  }

  function fade(to, seconds) {
    const now = context.currentTime;
    level.gain.cancelScheduledValues(now);
    level.gain.setValueAtTime(level.gain.value, now);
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
      source.start();
    }
    fade(muted ? 0 : VOLUME, seconds);
  }

  function pause(seconds = 0.25) {
    if (!context || !running) return;
    running = false;
    fade(0, seconds);
    clearTimeout(sleep);
    sleep = setTimeout(() => context.suspend().catch(() => {}), seconds * 1000 + 60);
  }

  function rewind() {
    if (!context) return;
    pause(0.05);
    source?.stop(context.currentTime + 0.06);
    source = undefined;
    clearTimeout(sleep);
    sleep = setTimeout(() => context.suspend().catch(() => {}), 120);
  }

  function approach(seen) {
    if (seen === near) return;
    near = seen;
    distance?.gain.setTargetAtTime(nearness(near), context.currentTime, 0.04);
  }

  function mute(value) {
    muted = value;
    if (context && running) fade(muted ? 0 : VOLUME, 0.15);
  }

  return { load, prepare, wake, play, pause, rewind, approach, mute };
}
