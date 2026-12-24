import { box, boxesIn, boxesOf, find, nameAt, read, text, u16, u32, u8 } from './media-boxes.js';
import { hevcName } from './media-heic.js';

// The videos of a phone, made small enough for the web: the part that moves in a
// live photo, or a whole video. They come as HEVC, a few megabytes for every two
// seconds, and leave as an MP4 that any browser plays.

const RATE = 30;
// Bits for each pixel of each frame
const DETAIL = 0.11;
const SOUND = 96000;
const WAITING = 6;
const MINUTE = 60;

const VIDEO = ['hvc1', 'hev1', 'avc1'];
const RAW = ['sowt', 'lpcm', 'twos'];

const pause = () => new Promise((resolve) => { setTimeout(resolve, 4); });

// ---------------------------------------------------------------------------
// 1. What is in the file
// ---------------------------------------------------------------------------
function table(view, stbl, type, each) {
  const own = find(view, stbl, type);
  if (!own) return [];
  const count = view.getUint32(own.from + 4);
  return Array.from({ length: count }, (_, i) => each(own.from + 8, i));
}

// Each piece of a track: where it is, when it goes, and if it can be seen alone
function samplesOf(view, stbl) {
  const pair = (at, i) => [view.getUint32(at + i * 8), view.getInt32(at + i * 8 + 4)];
  const stsz = find(view, stbl, 'stsz');
  const same = view.getUint32(stsz.from + 4);
  const count = view.getUint32(stsz.from + 8);
  const size = (i) => same || view.getUint32(stsz.from + 12 + i * 4);
  const chunks = find(view, stbl, 'stco') ? table(view, stbl, 'stco', (at, i) => view.getUint32(at + i * 4))
    : table(view, stbl, 'co64', (at, i) => Number(view.getBigUint64(at + i * 8)));
  const runs = table(view, stbl, 'stsc', (at, i) => [view.getUint32(at + i * 12), view.getUint32(at + i * 12 + 4)]);
  const keys = find(view, stbl, 'stss') ? new Set(table(view, stbl, 'stss', (at, i) => view.getUint32(at + i * 4) - 1)) : null;
  const spread = (pairs) => pairs.flatMap(([times, value]) => Array(times).fill(value));
  const lengths = same && count > 1e5 ? null : spread(table(view, stbl, 'stts', pair));
  const shifts = spread(table(view, stbl, 'ctts', pair));
  if (!lengths) return { chunks, runs, same, count };
  const samples = [];
  let time = 0;
  chunks.forEach((start, chunk) => {
    let at = start;
    const [, many] = runs.findLast(([first]) => first <= chunk + 1);
    for (let k = 0; k < many && samples.length < count; k += 1) {
      const i = samples.length;
      samples.push({ from: at, to: at + size(i), time: time + (shifts[i] ?? 0), length: lengths[i], key: !keys || keys.has(i) });
      at += size(i);
      time += lengths[i];
    }
  });
  return { samples, chunks, runs, same, count };
}

function trackOf(view, trak, ticks) {
  const mdia = find(view, trak, 'mdia');
  const kind = nameAt(view, find(view, mdia, 'hdlr').from + 8);
  const stbl = find(view, mdia, 'minf', 'stbl');
  const stsd = stbl && find(view, stbl, 'stsd');
  const [entry] = stsd ? boxesIn(view, stsd.from + 8, stsd.to) : [];
  if (!entry) return null;
  const tkhd = find(view, trak, 'tkhd');
  const mdhd = find(view, mdia, 'mdhd');
  const long = view.getUint8(mdhd.from) === 1;
  const scale = view.getUint32(mdhd.from + (long ? 20 : 12));
  let length = (long ? Number(view.getBigUint64(mdhd.from + 24)) : view.getUint32(mdhd.from + 16)) / scale;
  // The first moment that is meant to be seen
  const elst = find(view, trak, 'edts', 'elst');
  let start = 0;
  if (elst) {
    const edits = view.getUint32(elst.from + 4);
    const wide = view.getUint8(elst.from) === 1;
    for (let i = 0; i < edits; i += 1) {
      const at = elst.from + 8 + i * (wide ? 20 : 12);
      const media = wide ? Number(view.getBigInt64(at + 8)) : view.getInt32(at + 4);
      if (media >= 0) {
        start = media;
        const seen = (wide ? Number(view.getBigUint64(at)) : view.getUint32(at)) / ticks;
        if (seen) length = Math.min(length, seen);
        break;
      }
    }
  }
  return { kind, stbl, entry, scale, length, start, isOn: view.getUint8(tkhd.from + 3) % 2 === 1, matrix: tkhd.from + (view.getUint8(tkhd.from) === 1 ? 52 : 40) };
}

function pictureOf(view, track) {
  const { entry, matrix } = track;
  const [wide, tall] = [view.getUint16(entry.from + 24), view.getUint16(entry.from + 26)];
  const inside = { from: entry.from + 78, to: entry.to };
  // What the camera leaves around it is not for seeing.
  const clap = find(view, inside, 'clap');
  const part = (i) => (clap ? view.getInt32(clap.from + i * 8) / view.getInt32(clap.from + i * 8 + 4) : 0);
  const crop = clap ? { width: part(0), height: part(1) } : { width: wide, height: tall };
  crop.x = (wide - crop.width) / 2 + part(2);
  crop.y = (tall - crop.height) / 2 + part(3);
  const [a, b] = [view.getInt32(matrix) / 65536, view.getInt32(matrix + 4) / 65536];
  const turn = Math.atan2(b, a);
  const lies = Math.abs(b) > 0.5;
  const setup = find(view, inside, 'hvcC') ?? find(view, inside, 'avcC');
  const codec = entry.type === 'avc1'
    ? `avc1.${[1, 2, 3].map((i) => view.getUint8(setup.from + i).toString(16).padStart(2, '0')).join('')}` : setup && hevcName(view, setup.from);
  return {
    wide, tall, crop, turn, codec, setup, width: lies ? crop.height : crop.width, height: lies ? crop.width : crop.height,
  };
}

// The day it was taken, with the hour of that place: from the notes of Apple, or if
// not, from the clock of the file
function dayOf(view, moov) {
  const notes = new Uint8Array(view.buffer, view.byteOffset + moov.from, moov.to - moov.from);
  const mvhd = find(view, moov, 'mvhd');
  const meta = find(view, moov, 'meta');
  if (meta) {
    const found = new TextDecoder('latin1').decode(notes.subarray(meta.from - moov.from, meta.to - moov.from))
      .match(/(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)(?:[+-]\d\d:?\d\d|Z)/);
    if (found) return found[1];
  }
  const long = view.getUint8(mvhd.from) === 1;
  const seconds = long ? Number(view.getBigUint64(mvhd.from + 4)) : view.getUint32(mvhd.from + 4);
  // From 1904 on. Without a clock there is a zero.
  const date = new Date((seconds - 2082844800) * 1000);
  if (date.getFullYear() < 1995) return undefined;
  return new Date(date - date.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
}

export async function readFilm(blob) {
  const place = (await boxesOf(blob)).find(({ type }) => type === 'moov');
  if (!place) throw new Error('Este video no se puede leer');
  const view = await read(blob, place.from, place.to);
  const moov = { from: 0, to: view.byteLength };
  const mvhd = find(view, moov, 'mvhd');
  const ticks = view.getUint32(mvhd.from + (view.getUint8(mvhd.from) === 1 ? 20 : 12));
  const tracks = boxesIn(view).filter(({ type }) => type === 'trak').map((trak) => trackOf(view, trak, ticks)).filter(Boolean);
  const [film] = tracks.filter(({ kind, entry, isOn }) => kind === 'vide' && isOn && VIDEO.includes(entry.type))
    .map((track) => ({ ...track, ...pictureOf(view, track) }))
    .sort((one, other) => other.width * other.height - one.width * one.height);
  if (!film?.setup) throw new Error('Este video no se puede leer');
  const sound = tracks.find(({ kind, entry }) => kind === 'soun' && (entry.type === 'mp4a' || RAW.includes(entry.type)));
  return { view, film, sound, width: Math.round(film.width), height: Math.round(film.height), length: film.length, day: dayOf(view, moov) };
}

// ---------------------------------------------------------------------------
// 2. The sound: AAC goes as it is, and what a live photo has is made into AAC.
// ---------------------------------------------------------------------------
async function takeSound(blob, view, track) {
  const { entry, stbl, scale } = track;
  const version = view.getUint16(entry.from + 8);
  const head = entry.from + 28 + [0, 16, 36][version];
  const channels = version === 2 ? view.getUint32(entry.from + 40) : view.getUint16(entry.from + 16);
  if (entry.type === 'mp4a') {
    const inside = { from: head, to: entry.to };
    const esds = find(view, inside, 'esds') ?? find(view, inside, 'wave', 'esds');
    if (!esds) return null;
    const { samples } = samplesOf(view, stbl);
    const pieces = await Promise.all(samples.map(async ({ from, to, length }) => ({
      data: new Uint8Array(await blob.slice(from, to).arrayBuffer()), length, key: true,
    })));
    return { pieces, scale, channels, rate: scale, notes: new Uint8Array(view.buffer, view.byteOffset + esds.from, esds.to - esds.from) };
  }
  if (!('AudioEncoder' in window)) return null;
  const rate = scale;
  const setup = { codec: 'mp4a.40.2', sampleRate: rate, numberOfChannels: channels, bitrate: SOUND };
  const { supported } = await AudioEncoder.isConfigSupported(setup).catch(() => ({}));
  if (!supported) return null;
  // Whole numbers of 16 bits, one after the other
  const { chunks, runs, count } = samplesOf(view, stbl);
  const wide = channels * 2;
  let left = count;
  const parts = chunks.map((from, chunk) => {
    const many = Math.min(left, runs.findLast(([first]) => first <= chunk + 1)[1]);
    left -= many;
    return blob.slice(from, from + many * wide);
  });
  const data = await new Blob(parts).arrayBuffer();
  if (entry.type === 'twos') {
    const swap = new DataView(data);
    for (let i = 0; i + 1 < data.byteLength; i += 2) swap.setInt16(i, swap.getInt16(i), true);
  }
  const pieces = [];
  let notes;
  let failed;
  const encoder = new AudioEncoder({
    output(chunk, extra) {
      const own = new Uint8Array(chunk.byteLength);
      chunk.copyTo(own);
      pieces.push({ data: own, length: 1024, key: true });
      notes ??= extra?.decoderConfig?.description;
    },
    error(problem) { failed = problem; },
  });
  encoder.configure(setup);
  const step = rate * wide;
  for (let at = 0; at < data.byteLength - wide; at += step) {
    const slice = data.slice(at, Math.min(data.byteLength, at + step));
    const some = new AudioData({
      format: 's16', sampleRate: rate, numberOfFrames: Math.floor(slice.byteLength / wide), numberOfChannels: channels, timestamp: Math.round((at / step) * 1e6), data: slice,
    });
    encoder.encode(some);
    some.close();
  }
  await encoder.flush();
  encoder.close();
  if (failed || !notes) return null;
  const own = new Uint8Array(notes.buffer ?? notes, notes.byteOffset ?? 0, notes.byteLength);
  // How AAC introduces itself inside of an MP4
  const tag = (name, ...inside) => [name, inside.flat().length, ...inside.flat()];
  const about = tag(3, u16(0), 0, tag(4, 0x40, 0x15, 0, 0, 0, u32(SOUND, SOUND), tag(5, ...own)), tag(6, 2));
  return { pieces, scale: rate, channels, rate, notes: Uint8Array.from([0, 0, 0, 0, ...about]) };
}

// ---------------------------------------------------------------------------
// 3. The new file, ready to play before all of it is there
// ---------------------------------------------------------------------------
const PRIMARIES = { bt709: 1, bt470bg: 5, smpte170m: 6, bt2020: 9, smpte432: 12 };
const TRANSFER = { bt709: 1, smpte170m: 6, linear: 8, 'iec61966-2-1': 13 };
const MATRIX = { rgb: 0, bt709: 1, bt470bg: 5, smpte170m: 6, 'bt2020-ncl': 9 };
const STRAIGHT = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);

function pack(tracks) {
  const TICKS = 1000;
  // Half a second of each one, by turns
  const chunks = tracks.flatMap((track, number) => {
    const all = [];
    let time = 0;
    track.pieces.forEach((piece) => {
      const turn = Math.floor((time / track.scale) * 2);
      if (all.at(-1)?.turn !== turn) all.push({ number, turn, pieces: [] });
      all.at(-1).pieces.push(piece);
      time += piece.length;
    });
    return all;
  }).sort((one, other) => one.turn - other.turn || one.number - other.number);
  const lengthOf = ({ pieces }) => pieces.reduce((sum, { length }) => sum + length, 0);
  const seconds = Math.max(...tracks.map((track) => lengthOf(track) / track.scale));
  const runs = (values) => values.reduce((all, value) => {
    if (all.at(-1)?.[1] === value) all.at(-1)[0] += 1;
    else all.push([1, value]);
    return all;
  }, []);

  const build = (first) => {
    let at = first;
    chunks.forEach((chunk) => {
      chunk.at = at;
      at += chunk.pieces.reduce((sum, { data }) => sum + data.length, 0);
    });
    const traks = tracks.map((track, number) => {
      const own = chunks.filter((chunk) => chunk.number === number);
      const { pieces, scale, width = 0, height = 0 } = track;
      const film = Boolean(width);
      const times = runs(pieces.map(({ length }) => length));
      const keys = pieces.flatMap(({ key }, i) => (key ? [i + 1] : []));
      const full = lengthOf(track);
      return box(
        'trak',
        box('tkhd', u8(0, 0, 0, 3), u32(0, 0, number + 1, 0, Math.round((full / scale) * TICKS), 0, 0), u16(0, 0, film ? 0 : 0x100, 0), STRAIGHT, u32(width * 65536, height * 65536)),
        box(
          'mdia',
          box('mdhd', u32(0, 0, 0, scale, full), u16(0x55c4, 0)),
          box('hdlr', u32(0, 0), text(film ? 'vide' : 'soun'), u32(0, 0, 0), u8(0)),
          box(
            'minf',
            film ? box('vmhd', u32(1), u16(0, 0, 0, 0)) : box('smhd', u32(0), u16(0, 0)),
            box('dinf', box('dref', u32(0, 1), box('url ', u32(1)))),
            box(
              'stbl',
              box('stsd', u32(0, 1), track.entry),
              box('stts', u32(0, times.length), times.flatMap((time) => u32(...time))),
              ...(film ? [box('stss', u32(0, keys.length), keys.flatMap((key) => u32(key)))] : []),
              box('stsc', u32(0, own.length), own.flatMap((chunk, i) => u32(i + 1, chunk.pieces.length, 1))),
              box('stsz', u32(0, 0, pieces.length), pieces.flatMap(({ data }) => u32(data.length))),
              box('stco', u32(0, own.length), own.flatMap((chunk) => u32(chunk.at))),
            ),
          ),
        ),
      );
    });
    return box('moov', box('mvhd', u32(0, 0, 0, TICKS, Math.round(seconds * TICKS), 0x10000), u16(0x100, 0), u32(0, 0), STRAIGHT, u32(0, 0, 0, 0, 0, 0, tracks.length + 1)), ...traks);
  };
  const ftyp = box('ftyp', text('isom'), u32(0x200), text('isomiso2avc1mp41'));
  const head = ftyp.length + build(0).length + 8;
  const moov = build(head);
  const data = chunks.flatMap(({ pieces }) => pieces.map((piece) => piece.data));
  const size = data.reduce((sum, { length }) => sum + length, 8);
  return new Blob([ftyp, moov, Uint8Array.from([...u32(size), ...text('mdat')]), ...data], { type: 'video/mp4' });
}

// ---------------------------------------------------------------------------
// 4. From one to the other
// ---------------------------------------------------------------------------
const even = (value) => Math.max(2, Math.round(value / 2) * 2);

// `most` is how long its long side can be. It says how much is done, from 0 to 1,
// and gives its first frame too.
export async function shrinkFilm(blob, { most, known, onProgress }) {
  if (!('VideoDecoder' in window && 'VideoEncoder' in window)) throw new Error('Este navegador no prepara videos');
  const { view, film, sound, width, height, length } = known ?? await readFilm(blob);
  if (length > MINUTE + 1) throw new Error('El video dura más de un minuto');
  const { samples } = samplesOf(view, film.stbl);
  const { setup, codec, crop, turn, scale: ticks, start } = film;
  const reading = {
    codec, codedWidth: film.wide, codedHeight: film.tall, description: new Uint8Array(view.buffer.slice(view.byteOffset + setup.from, view.byteOffset + setup.to)),
  };
  const scale = Math.min(1, most / Math.max(width, height));
  const [wide, tall] = [even(width * scale), even(height * scale)];
  const writing = {
    codec: 'avc1.640028', width: wide, height: tall, framerate: RATE, bitrate: Math.round(wide * tall * RATE * DETAIL), avc: { format: 'avc' }, latencyMode: 'quality',
  };
  const checks = await Promise.all([VideoDecoder.isConfigSupported(reading), VideoEncoder.isConfigSupported(writing)].map((check) => check.catch(() => ({}))));
  if (checks.some(({ supported }) => !supported)) throw new Error('Este navegador no prepara videos');

  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [wide, tall];
  const context = canvas.getContext('2d', { alpha: false });
  context.imageSmoothingQuality = 'high';
  const lies = Math.abs(Math.sin(turn)) > 0.5;
  const [across, along] = lies ? [tall, wide] : [wide, tall];
  let poster;
  let problem;
  let setupOut;
  let space;
  let last = -Infinity;
  const pieces = [];
  const encoder = new VideoEncoder({
    output(chunk, extra) {
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      pieces.push({ data, time: chunk.timestamp, key: chunk.type === 'key' });
      setupOut ??= extra?.decoderConfig?.description;
      space ??= extra?.decoderConfig?.colorSpace;
    },
    error(some) { problem = some; },
  });
  encoder.configure(writing);
  let lastKey = -Infinity;
  const decoder = new VideoDecoder({
    output(frame) {
      const time = frame.timestamp;
      // Out of sight, or closer to the one before than a screen needs
      if (time < 0 || time > length * 1e6 || time - last < 1e6 / (RATE + 5) || problem) {
        frame.close();
        return;
      }
      last = time;
      context.setTransform(1, 0, 0, 1, wide / 2, tall / 2);
      context.rotate(turn);
      const inside = frame.visibleRect;
      context.drawImage(frame, inside.x + crop.x, inside.y + crop.y, crop.width, crop.height, -across / 2, -along / 2, across, along);
      frame.close();
      if (!poster) {
        poster = document.createElement('canvas');
        [poster.width, poster.height] = [wide, tall];
        poster.getContext('2d').drawImage(canvas, 0, 0);
      }
      const next = new VideoFrame(canvas, { timestamp: time });
      const keyFrame = time - lastKey >= 1e6;
      if (keyFrame) lastKey = time;
      encoder.encode(next, { keyFrame });
      next.close();
      onProgress?.(Math.min(1, time / 1e6 / length));
    },
    error(some) { problem = some; },
  });
  decoder.configure(reading);
  for (const { from, to, time, key } of samples) {
    while (!problem && (decoder.decodeQueueSize > WAITING || encoder.encodeQueueSize > WAITING)) await pause();
    if (problem) break;
    decoder.decode(new EncodedVideoChunk({ type: key ? 'key' : 'delta', timestamp: Math.round(((time - start) / ticks) * 1e6), data: await blob.slice(from, to).arrayBuffer() }));
  }
  if (!problem) await decoder.flush().catch((some) => { problem = some; });
  if (!problem) await encoder.flush().catch((some) => { problem = some; });
  [decoder, encoder].forEach((worker) => { if (worker.state !== 'closed') worker.close(); });
  if (problem || !pieces.length || !setupOut) throw problem ?? new Error('Este video no se puede leer');

  const TICK = 90000;
  const at = pieces.map(({ time }) => Math.round((time - pieces[0].time) * (TICK / 1e6)));
  const end = Math.max(at.at(-1) + TICK / RATE, Math.round(length * TICK));
  pieces.forEach((piece, i) => { piece.length = Math.max(1, (at[i + 1] ?? end) - at[i]); });
  const avcC = new Uint8Array(setupOut.buffer ?? setupOut, setupOut.byteOffset ?? 0, setupOut.byteLength);
  const colors = [PRIMARIES[space?.primaries], TRANSFER[space?.transfer], MATRIX[space?.matrix]];
  const tracks = [{
    pieces,
    scale: TICK,
    width: wide,
    height: tall,
    entry: box(
      'avc1',
      u32(0), u16(0, 1), u32(0, 0, 0, 0), u16(wide, tall), u32(0x480000, 0x480000, 0), u16(1), new Uint8Array(32), u16(24, 0xffff),
      box('avcC', avcC),
      ...(colors.some((color) => color === undefined) ? [] : [box('colr', text('nclx'), u16(...colors), u8(space.fullRange ? 128 : 0))]),
    ),
  }];
  const heard = sound && await takeSound(blob, view, sound).catch(() => null);
  if (heard?.pieces.length) {
    tracks.push({
      ...heard, entry: box('mp4a', u32(0), u16(0, 1), u32(0, 0), u16(heard.channels, 16, 0, 0), u32(heard.rate * 65536), box('esds', heard.notes)),
    });
  }
  return { blob: pack(tracks), poster, width: wide, height: tall, length, hasSound: tracks.length > 1 };
}
