import { createFoley } from './foley/player.js';
import { composeSounds, SETS } from './foley/scores.js';
import { volume } from './volume.js';

const LOUDNESS = 0.8;
const FOLEY = 0.95;

export function createHeartSound(...sets) {
  let context;
  let sounds;
  let master;
  let foley;
  let quietAt = 0;
  let sleep = 0;
  let isSleepy = false;
  let silenced = 0;
  let hasRun = false;
  let roused = 0;
  const playing = new Set();
  const loops = new Map();
  const wanted = new Set(sets.flatMap((name) => SETS[name]));

  function prepare() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (context || !AudioContext) return;
    try {
      context = new AudioContext({ latencyHint: 'interactive' });
      const limiter = context.createDynamicsCompressor();
      limiter.threshold.value = -9;
      limiter.ratio.value = 8;
      limiter.release.value = 0.18;
      master = context.createGain();
      master.gain.value = LOUDNESS * volume.gain;
      master.connect(limiter).connect(context.destination);
      foley = createFoley(context, master);
      sounds = composeSounds(context, master, foley);
      foley.stock([...wanted]);
      rest();
    } catch {
      sounds = undefined;
    }
  }

  function dropLoop(name, fade) {
    const { source, gain } = loops.get(name);
    loops.delete(name);
    gain.gain.cancelScheduledValues(context.currentTime);
    gain.gain.setTargetAtTime(0, context.currentTime, fade / 4);
    source.stop(context.currentTime + fade * 1.5);
  }

  function rest() {
    clearTimeout(sleep);
    isSleepy = false;
    sleep = setTimeout(() => {
      if (loops.size && !isSleepy) {
        [...loops.keys()].forEach((name) => dropLoop(name, 0.6));
        quietAt = context.currentTime + 1;
        rest();
        isSleepy = true;
        return;
      }
      playing.forEach((bus) => bus.disconnect());
      playing.clear();
      context.suspend().catch(() => {});
    }, Math.max(10, quietAt - context.currentTime) * 1000);
  }

  async function wake() {
    prepare();
    if (!sounds) return;
    rest();
    if (context.state === 'running') return;
    await Promise.race([
      context.resume().catch(() => {}),
      new Promise((resolve) => { setTimeout(resolve, 200); }),
    ]);
  }

  function hush(fade = 0.15) {
    silenced += 1;
    playing.forEach((bus) => {
      bus.gain.setTargetAtTime(0, context.currentTime, fade / 4);
      setTimeout(() => bus.disconnect(), fade * 1000 + 50);
    });
    playing.clear();
    [...loops.keys()].forEach((name) => dropLoop(name, fade));
  }

  volume.follow(() => {
    if (!master) return;
    if (!volume.gain) hush(0.2);
    master.gain.setTargetAtTime(LOUDNESS * volume.gain, context.currentTime, 0.03);
  });

  async function sing(score) {
    if (document.hidden || !volume.gain) return;
    const turn = silenced;
    if (context?.state !== 'running') await wake();
    if (context?.state !== 'running' || !sounds || turn !== silenced) return;

    hasRun = true;
    const bus = context.createGain();
    bus.connect(master);
    playing.add(bus);
    const at = context.currentTime + 0.01;
    const long = score(bus, at) + 1.4;
    quietAt = Math.max(quietAt, at + long);
    setTimeout(() => {
      if (!playing.delete(bus)) return;
      bus.disconnect();
    }, (long + 1) * 1000);
    rest();
  }
  const play = (name, ...details) => sing((bus, at) => sounds[name](bus, at, ...details));

  function foleyOf(list, room = 0.24) {
    if (context?.state !== 'running') return;
    sing((bus, at) => {
      foley.around(bus, room);
      return Math.max(...list.map(([name, { level = 1, late = 0, ...more } = {}]) => late + foley.play(bus, name, at + late, level * FOLEY, more)));
    });
  }

  function stock(names) {
    names.forEach((name) => wanted.add(name));
    foley?.stock(names);
  }

  function hold(name, level, rate = 1) {
    if (!foley || !volume.gain) return;
    const now = context.currentTime;
    if (context.state !== 'running') {
      if (!hasRun || level < 0.004 || document.hidden || performance.now() - roused < 1500) return;
      roused = performance.now();
      wake();
      return;
    }
    let own = loops.get(name);
    if (!own) {
      if (level < 0.004 || document.hidden) return;
      const buffer = foley.loopOf(name);
      if (!buffer) {
        foley.stock([name]);
        return;
      }
      own = { source: context.createBufferSource(), gain: context.createGain(), level: 0, rate: 1 };
      own.source.buffer = buffer;
      own.source.loop = true;
      own.gain.gain.value = 0;
      own.source.connect(own.gain).connect(master);
      own.source.start(now, Math.random() * buffer.duration);
      loops.set(name, own);
    }
    if (Math.abs(level - own.level) > 0.003 || (!level && own.level)) {
      own.level = level;
      own.gain.gain.setTargetAtTime(level, now, 0.16);
      own.emptyAt = now;
    }
    if (Math.abs(rate - own.rate) > 0.02) {
      own.rate = rate;
      own.source.playbackRate.setTargetAtTime(rate, now, 0.12);
    }
    if (!level && now - own.emptyAt > 1.2) dropLoop(name, 0.1);
    if (level && quietAt < now + 1) {
      quietAt = now + 2;
      rest();
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hush(0.05);
  });

  return { prepare, wake, play, hush, stock, hold, foley: foleyOf };
}
