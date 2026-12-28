import { isLoop, render } from './recipes.js';

const SMALL = 0.32;
const TAPS = [[0.0031, 0.5], [0.0052, 0.42], [0.0089, 0.36], [0.0131, 0.28], [0.0187, 0.22], [0.0262, 0.16]];

function smallRoom(context) {
  const { sampleRate: rate } = context;
  const room = context.createBuffer(2, Math.round(rate * SMALL), rate);
  for (let side = 0; side < 2; side += 1) {
    const wall = room.getChannelData(side);
    let last = 0;
    for (let i = 0; i < wall.length; i += 1) {
      const t = i / wall.length;
      last += (Math.random() * 2 - 1 - last) * (0.62 - t * 0.44);
      wall[i] = last * Math.min(1, i / (rate * 0.008)) * (1 - t) ** 3 * 0.22;
    }
    TAPS.forEach(([time, level], i) => { wall[Math.round((time + side * 0.0007 * (i + 1)) * rate)] += level * (i % 2 ? -1 : 1); });
  }
  return room;
}

export function createFoley(context, output) {
  const shelf = new Map();
  const asked = new Set();
  const room = context.createConvolver();
  room.buffer = smallRoom(context);
  room.connect(output);
  let worker;

  function store({ name, k, tape, rate }) {
    const buffer = context.createBuffer(1, tape.length, rate);
    buffer.copyToChannel(tape, 0);
    if (!shelf.has(name)) shelf.set(name, { takes: [], last: -1 });
    shelf.get(name).takes[k] = buffer;
  }

  function stock(names) {
    const fresh = names.filter((name) => !asked.has(name));
    if (!fresh.length || worker === null) return;
    fresh.forEach((name) => asked.add(name));
    try {
      if (!worker) {
        worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
        worker.addEventListener('message', ({ data }) => store(data));
        worker.addEventListener('error', () => { worker = null; });
      }
      worker.postMessage(fresh);
    } catch {
      worker = null;
    }
  }

  function take(name) {
    if (!shelf.has(name)) {
      if (isLoop(name)) return undefined;
      store({ name, k: 0, ...render(name, 0) });
      stock([name]);
    }
    const own = shelf.get(name);
    const ready = Object.keys(own.takes).map(Number);
    const free = ready.length > 1 ? ready.filter((k) => k !== own.last) : ready;
    own.last = free[Math.floor(Math.random() * free.length)];
    return own.takes[own.last];
  }

  function play(bus, name, at, level = 1, { rate = 1, pan = 0, loose = 1 } = {}) {
    const buffer = take(name);
    if (!buffer || level <= 0.002) return 0;
    const source = context.createBufferSource();
    const gain = context.createGain();
    const pace = rate * 2 ** ((Math.random() - 0.5) * 0.11 * loose);
    source.buffer = buffer;
    source.playbackRate.value = pace;
    gain.gain.value = level * 10 ** (((Math.random() - 0.5) * 2.6 * loose) / 20);
    source.connect(gain);
    let last = gain;
    if (Math.abs(pan) > 0.02 && context.createStereoPanner) {
      last = context.createStereoPanner();
      last.pan.value = Math.max(-1, Math.min(1, pan));
      gain.connect(last);
    }
    last.connect(bus);
    source.addEventListener('ended', () => [source, gain, last].forEach((node) => node.disconnect()));
    source.start(at);
    return buffer.duration / pace;
  }

  function around(bus, amount) {
    const send = context.createGain();
    send.gain.value = amount;
    bus.connect(send).connect(room);
  }

  return { stock, play, around, loopOf: (name) => shelf.get(name)?.takes[0] };
}
