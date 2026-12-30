export const THEMES = {
  theatre: {
    name: 'el camerino', paper: ['#c2406f', '#d25a86', '#ffd3a1'], motif: 'stars', panel: '#6d1f4d', trim: '#ffcf7a', floor: 'herring', floors: ['#9a5a3c', '#7f452f', '#b06b46'], rug: ['#7a1f5c', '#ffcf7a', '#ff8fb8'], wood: '#7d3b2b', tint: '#e0447f', view: 'night', wall: '#8d2f58',
  },
  greenhouse: {
    name: 'el invernadero', paper: ['#d9eed3', '#c5e2c0', '#7db488'], motif: 'leaves', panel: '#f6f1e2', trim: '#8fbf8f', floor: 'hexes', floors: ['#d98b63', '#c97852', '#e6a27a'], rug: ['#3f8d6c', '#fff3d8', '#ffb86b'], wood: '#c08a55', tint: '#4aa07a', view: 'garden', wall: '#a8cda2',
  },
  attic: {
    name: 'la buhardilla', paper: ['#3f5f9c', '#4a6cad', '#ffe7a6'], motif: 'sky', panel: '#c98d59', trim: '#f0c48a', floor: 'planks', floors: ['#d3a06b', '#c08d59', '#e0b27e'], rug: ['#ff9f6e', '#fff0d6', '#4f76bd'], wood: '#b9793f', tint: '#ff9f6e', view: 'dusk', wall: '#2f4c82',
  },
  clockwork: {
    name: 'el taller de relojes', paper: ['#1f6d72', '#287d81', '#f0c878'], motif: 'gears', panel: '#5b3425', trim: '#e2b25f', floor: 'checks', floors: ['#f0e2cb', '#b98d6a', '#8f6146'], rug: ['#b34a3c', '#ffe1ac', '#17545a'], wood: '#6e3f2a', tint: '#d99a3c', view: 'rain', wall: '#175257',
  },
  library: {
    name: 'la biblioteca', paper: ['#6b2338', '#7b2c43', '#e3b778'], motif: 'crests', panel: '#4c2a20', trim: '#d6a45c', floor: 'parquet', floors: ['#a5673f', '#8d5433', '#bb7b4d'], rug: ['#274d4a', '#f2d9a4', '#c4524d'], wood: '#5f3324', tint: '#3f8478', view: 'snow', wall: '#4f1829',
  },
  music: {
    name: 'la sala de música', paper: ['#f4c55c', '#f7d17a', '#c86a4a'], motif: 'notes', panel: '#fdf3e4', trim: '#d9805a', floor: 'herring', floors: ['#b97a50', '#a2663f', '#cc9063'], rug: ['#4d6fb0', '#fff3dc', '#ff8a70'], wood: '#a65f3c', tint: '#4d6fb0', view: 'sea', wall: '#d9a23c',
  },
};

export const SIZES = { wide: 7.2, deep: 5.6, tall: 3, wall: 0.16 };
export const DOOR = { at: 0.42, wide: 1.16, tall: 2.12 };
export const HATCH = { at: 1.92, wide: 0.72, tall: 0.62, low: 0.92 };
export const RAIL = 0.86;

const { wide, deep } = SIZES;
const WALLS = [[-2.45, deep / 2], [-0.4, deep / 2], [1.65, deep / 2]];
const FLOORS = [[-2.42, 0.62], [-2.3, -1.62], [-0.18, 0.42], [-0.05, -1.72]];

export const sideOf = (room) => (room ? -1 : 1);
export const originOf = (room) => room * (wide + SIZES.wall);

export function spotOf(room, spot, i) {
  const side = sideOf(room);
  if (spot === 'high') return { at: [-0.4 * side, deep / 2, 0], turn: 0 };
  if (spot === 'floor') {
    const [x, y] = FLOORS[i];
    return { at: [x * side, y, 0], turn: -0.1 * side };
  }
  if (i === 3) return { at: [(wide / 2) * side, -1.62, 0], turn: -Math.PI / 2 * side };
  const [x, y] = WALLS[i];
  return { at: [x * side, y, 0], turn: 0 };
}
