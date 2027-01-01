import { BEACH } from './mapas/beach-holes.js';
import { GARDEN } from './mapas/garden-holes.js';

const ALL = {
  garden: GARDEN, beach: BEACH,
};
export const HOLES = Object.entries(ALL).flatMap(([map, holes]) => holes.map((hole) => ({ ...hole, map })));
export const MAPS = Object.keys(ALL);
