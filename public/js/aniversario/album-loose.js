// Photos that do not fit inside the album: how far from the spine, how much of them
// comes out, how deep in the pages, from 0 to 1, and how much they lean
export const LOOSE = [[0.57, 0.1, 0.286, 0.1], [0.27, 0.094, 0.7, -0.08], [0.42, 0.122, 0.5, 0.02]];
export const LOOSE_SIZE = [0.3, 0.225];

// Wider than tall, if there are enough of them
export function pickLoose(photos) {
  const wide = photos.filter(({ width, height }) => width > height);
  return LOOSE.map((_, i) => wide[i * 2 + 1] ?? photos[(i + 1) % photos.length]);
}
