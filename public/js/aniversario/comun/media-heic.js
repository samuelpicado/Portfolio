import { boxesIn, find, nameAt, read } from './media-boxes.js';

const BIG = 16000;
const TURNED = 0x0112;
const WAYS = { 2: [0, 1], 3: [2, -1], 4: [0, 0], 5: [1, 0], 6: [3, -1], 7: [1, 1], 8: [1, -1] };

const hex = (value) => value.toString(16).toUpperCase();

export function hevcName(view, at) {
  const first = view.getUint8(at + 1);
  let compatible = view.getUint32(at + 2);
  let turned = 0;
  for (let i = 0; i < 32; i += 1) {
    turned = turned * 2 + (compatible % 2);
    compatible = Math.floor(compatible / 2);
  }
  const limits = Array.from({ length: 6 }, (_, i) => view.getUint8(at + 6 + i));
  while (limits.length && !limits.at(-1)) limits.pop();
  const [space, tier, profile] = [first >> 6, (first >> 5) & 1, first & 31];
  return ['hvc1', `${['', 'A', 'B', 'C'][space]}${profile}`, hex(turned), `${tier ? 'H' : 'L'}${view.getUint8(at + 12)}`, ...limits.map(hex)].join('.');
}

async function readItems(blob) {
  const top = await read(blob, 0, Math.min(blob.size, 1 << 20));
  const meta = boxesIn(top).find(({ type }) => type === 'meta');
  if (!meta || meta.to > top.byteLength) throw new Error('No es una foto HEIC');
  meta.from += 4;
  const view = top;
  const inside = Object.fromEntries(boxesIn(view, meta.from, meta.to).map((part) => [part.type, part]));

  const items = new Map();
  const item = (id) => {
    if (!items.has(id)) items.set(id, { id, places: [], properties: [], links: {} });
    return items.get(id);
  };

  const list = inside.iinf;
  const short = !view.getUint8(list.from);
  boxesIn(view, list.from + (short ? 6 : 8), list.to).forEach(({ from }) => {
    const wide = view.getUint8(from) > 2;
    const id = wide ? view.getUint32(from + 4) : view.getUint16(from + 4);
    item(id).type = nameAt(view, from + (wide ? 10 : 8));
  });

  const { from: at } = inside.iloc;
  const version = view.getUint8(at);
  const sizes = [view.getUint8(at + 4), view.getUint8(at + 5)].flatMap((pair) => [Math.floor(pair / 16), pair % 16]);
  let next = at + 6;
  const take = (size) => {
    let value = 0;
    for (let i = 0; i < size; i += 1) value = value * 256 + view.getUint8(next + i);
    next += size;
    return value;
  };
  const count = take(version < 2 ? 2 : 4);
  for (let i = 0; i < count; i += 1) {
    const own = item(take(version < 2 ? 2 : 4));
    const inData = version ? take(2) % 16 === 1 : false;
    take(2);
    const base = take(sizes[2]);
    const parts = take(2);
    for (let part = 0; part < parts; part += 1) {
      if (version) take(sizes[3]);
      const start = base + take(sizes[0]) + (inData ? inside.idat.from : 0);
      own.places.push([start, start + take(sizes[1])]);
    }
  }

  const known = boxesIn(view, ...Object.values(find(view, inside.iprp, 'ipco')).slice(1));
  boxesIn(view, inside.iprp.from, inside.iprp.to).filter(({ type }) => type === 'ipma').forEach(({ from }) => {
    const wideId = view.getUint8(from) > 0;
    const wideIndex = view.getUint8(from + 3) % 2;
    next = from + 4;
    const all = take(4);
    for (let i = 0; i < all; i += 1) {
      const own = item(take(wideId ? 4 : 2));
      const total = take(1);
      for (let k = 0; k < total; k += 1) {
        const index = take(wideIndex ? 2 : 1) % (wideIndex ? 32768 : 128);
        if (known[index - 1]) own.properties.push(known[index - 1]);
      }
    }
  });

  if (inside.iref) {
    const wide = view.getUint8(inside.iref.from) > 0;
    boxesIn(view, inside.iref.from + 4, inside.iref.to).forEach(({ type, from }) => {
      next = from;
      const own = item(take(wide ? 4 : 2));
      const total = take(2);
      own.links[type] = Array.from({ length: total }, () => take(wide ? 4 : 2));
    });
  }
  const main = item(view.getUint8(inside.pitm.from) ? view.getUint32(inside.pitm.from + 4) : view.getUint16(inside.pitm.from + 4));
  const bytesOf = async ({ places }) => new Uint8Array(await new Blob(places.map((place) => blob.slice(...place))).arrayBuffer());
  return { view, items, main, bytesOf };
}

const property = ({ properties }, type) => properties.find((some) => some.type === type);

async function notesIn({ items, bytesOf }) {
  const own = [...items.values()].find(({ type }) => type === 'Exif');
  if (!own) return null;
  const bytes = await bytesOf(own);
  const skip = new DataView(bytes.buffer).getUint32(0) + 4;
  return new DataView(bytes.buffer, skip);
}
export const readHeicNotes = async (blob) => notesIn(await readItems(blob));

function writtenWay(notes) {
  const small = notes.getUint16(0) === 0x4949;
  const at = notes.getUint32(4, small);
  const count = notes.getUint16(at, small);
  const own = Array.from({ length: count }, (_, i) => at + 2 + i * 12).find((from) => notes.getUint16(from, small) === TURNED);
  return own && WAYS[notes.getUint16(own + 8, small)];
}
async function wayOf(photo) {
  const { view, main } = photo;
  const [turn, mirror] = ['irot', 'imir'].map((type) => property(main, type));
  if (turn || mirror) return [turn ? view.getUint8(turn.from) % 4 : 0, mirror ? view.getUint8(mirror.from) % 2 : -1];
  const notes = await notesIn(photo).catch(() => null);
  try {
    return (notes && writtenWay(notes)) ?? [0, -1];
  } catch {
    return [0, -1];
  }
}

export async function decodeHeic(blob, most) {
  if (!('VideoDecoder' in window)) throw new Error('Este navegador no abre fotos HEIC');
  const photo = await readItems(blob);
  const { view, items, main, bytesOf } = photo;
  const sizeOf = (own) => {
    const { from } = property(own, 'ispe');
    return [view.getUint32(from + 4), view.getUint32(from + 8)];
  };
  let [width, height] = sizeOf(main);
  let columns = 1;
  let tiles = [main];
  if (main.type === 'grid') {
    const plan = new DataView((await bytesOf(main)).buffer);
    const wide = plan.getUint8(1) % 2;
    columns = plan.getUint8(3) + 1;
    width = wide ? plan.getUint32(4) : plan.getUint16(4);
    height = wide ? plan.getUint32(8) : plan.getUint16(6);
    tiles = main.links.dimg.map((id) => items.get(id));
  } else if (main.type !== 'hvc1') throw new Error('Esta foto HEIC no se puede abrir');
  if (!width || !height || width > BIG || height > BIG) throw new Error('Esta foto HEIC no se puede abrir');

  const [tileWide, tileTall] = sizeOf(tiles[0]);
  const { from, to } = property(tiles[0], 'hvcC');
  const config = {
    codec: hevcName(view, from),
    codedWidth: tileWide,
    codedHeight: tileTall,
    description: new Uint8Array(view.buffer.slice(from, to)),
    colorSpace: { primaries: 'smpte432', transfer: 'iec61966-2-1', matrix: 'smpte170m', fullRange: true },
  };
  const { supported } = await VideoDecoder.isConfigSupported(config).catch(() => ({}));
  if (!supported) throw new Error('Este navegador no abre fotos HEIC');

  const [quarter, flip] = await wayOf(photo);
  const scale = Math.min(1, most / Math.max(width, height));
  const [wide, tall] = [Math.round(width * scale), Math.round(height * scale)];
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = quarter % 2 ? [tall, wide] : [wide, tall];
  const context = canvas.getContext('2d');
  context.imageSmoothingQuality = 'high';
  context.translate(canvas.width / 2, canvas.height / 2);
  if (flip >= 0) context.scale(flip ? -1 : 1, flip ? 1 : -1);
  context.rotate((-quarter * Math.PI) / 2);
  context.translate(-wide / 2, -tall / 2);

  const whole = document.createElement('canvas');
  [whole.width, whole.height] = [width, height];
  const sheet = whole.getContext('2d');
  await new Promise((resolve, reject) => {
    let drawn = 0;
    const decoder = new VideoDecoder({
      output(frame) {
        const i = frame.timestamp;
        sheet.drawImage(frame, (i % columns) * tileWide, Math.floor(i / columns) * tileTall);
        frame.close();
        drawn += 1;
      },
      error: reject,
    });
    decoder.configure(config);
    Promise.all(tiles.map(bytesOf)).then(async (all) => {
      all.forEach((data, i) => decoder.decode(new EncodedVideoChunk({ type: 'key', timestamp: i, data })));
      await decoder.flush();
      decoder.close();
      if (drawn === tiles.length) resolve();
      else reject(new Error('Faltan partes de la foto'));
    }).catch(reject);
  });
  context.drawImage(whole, 0, 0, wide, tall);
  whole.width = 0;
  return canvas;
}
