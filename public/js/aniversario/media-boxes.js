// Photos and videos of a phone are files made of boxes, one inside the other:
// HEIC, MOV and MP4 all are. This opens them, and makes them too.

export const read = async (blob, from = 0, to = blob.size) => new DataView(await blob.slice(from, to).arrayBuffer());

export const nameAt = (view, at) => String.fromCharCode(...[0, 1, 2, 3].map((i) => view.getUint8(at + i)));

// Everything between two points of a view: [{ type, from, to }]
export function boxesIn(view, from = 0, to = view.byteLength) {
  const boxes = [];
  for (let at = from; at + 8 <= to;) {
    let size = view.getUint32(at);
    let head = 8;
    if (size === 1) {
      size = Number(view.getBigUint64(at + 8));
      head = 16;
    } else if (!size) size = to - at;
    if (size < head) break;
    boxes.push({ type: nameAt(view, at + 4), from: at + head, to: Math.min(to, at + size) });
    at += size;
  }
  return boxes;
}

// The first box that is found going through those names
export function find(view, box, ...names) {
  return names.reduce((parent, name) => parent && boxesIn(view, parent.from, parent.to).find(({ type }) => type === name), box);
}

// The boxes of the file itself, without reading what is in them
export async function boxesOf(blob) {
  const boxes = [];
  for (let at = 0; at + 8 <= blob.size;) {
    const view = await read(blob, at, at + 16);
    let size = view.getUint32(0);
    const head = size === 1 ? 16 : 8;
    if (size === 1) size = Number(view.getBigUint64(8));
    else if (!size) size = blob.size - at;
    if (size < head) break;
    boxes.push({ type: nameAt(view, 4), from: at + head, to: Math.min(blob.size, at + size) });
    at += size;
  }
  return boxes;
}

// ---------------------------------------------------------------------------
// Making them: numbers are written with the bytes each one takes.
// ---------------------------------------------------------------------------
const bytes = (value, size) => Array.from({ length: size }, (_, i) => Math.floor(value / 256 ** (size - 1 - i)) % 256);
export const u8 = (...values) => values;
export const u16 = (...values) => values.flatMap((value) => bytes(value, 2));
export const u32 = (...values) => values.flatMap((value) => bytes(value, 4));
export const text = (words) => [...words].map((letter) => letter.charCodeAt(0));

export function box(type, ...parts) {
  const inside = parts.map((part) => (part instanceof Uint8Array ? part : Uint8Array.from(part)));
  const size = 8 + inside.reduce((sum, { length }) => sum + length, 0);
  const all = new Uint8Array(size);
  all.set([...u32(size), ...text(type)]);
  let at = 8;
  inside.forEach((part) => {
    all.set(part, at);
    at += part.length;
  });
  return all;
}
