const SIZE = 15;
const [FAR, FULL] = [1400, 32000];
const [MOVED, TURNED] = [0.004, 0.003];

const round = (value) => Math.round(value * 1e4) / 1e4;
export const listOf = (values, many) => [...values.subarray(0, many)].map(round);

export function hasMoved({ at, spin }, home, block) {
  for (let k = 0; k < 3; k += 1) if (Math.abs(at[block * 3 + k] - home.at[block * 3 + k]) > MOVED) return true;
  for (let k = 0; k < 4; k += 1) if (Math.abs(spin[block * 4 + k] - home.spin[block * 4 + k]) > TURNED) return true;
  return false;
}

export function pack({ at, spin }, blocks) {
  const view = new DataView(new ArrayBuffer(blocks.length * SIZE));
  blocks.forEach((block, i) => {
    view.setUint8(i * SIZE, block);
    for (let k = 0; k < 3; k += 1) view.setInt16(i * SIZE + 1 + k * 2, Math.max(-FULL, Math.min(FULL, Math.round(at[block * 3 + k] * FAR))));
    for (let k = 0; k < 4; k += 1) view.setInt16(i * SIZE + 7 + k * 2, Math.round(spin[block * 4 + k] * FULL));
  });
  return btoa(String.fromCharCode(...new Uint8Array(view.buffer)));
}

export function unpack(text) {
  const bytes = Uint8Array.from(atob(text), (letter) => letter.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  return Array.from({ length: Math.floor(bytes.length / SIZE) }, (_, i) => {
    const spin = [0, 1, 2, 3].map((k) => view.getInt16(i * SIZE + 7 + k * 2));
    const long = Math.hypot(...spin) || 1;
    return { block: view.getUint8(i * SIZE), at: [0, 1, 2].map((k) => view.getInt16(i * SIZE + 1 + k * 2) / FAR), spin: spin.map((value) => value / long) };
  });
}
