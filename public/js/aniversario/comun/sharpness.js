const MOST = 3;
const BUDGET = 8.4e6;
const own = () => window.devicePixelRatio || 1;

export const FINE = Math.min(screen.width, screen.height) < 600 ? 2048 : 3072;
export const SHADOW = FINE > 2048 ? 4096 : 2048;
export const SOFT = { willReadFrequently: window.matchMedia('(pointer: fine)').matches };
export const inkDensity = () => Math.min(MOST, Math.max(2, own()));
export function tableDensity(width, height, share = 1) {
  const room = Math.sqrt(BUDGET / (width * height));
  return Math.max(Math.min(2, own(), room), Math.min(MOST, own() * 2, room) * share);
}
