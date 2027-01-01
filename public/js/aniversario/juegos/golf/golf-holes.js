import { BEACH } from './mapas/beach-holes.js';
import { CONCERT } from './mapas/concert-holes.js';
import { GARDEN } from './mapas/garden-holes.js';
import { LIGHTS } from './mapas/lights-holes.js';

const ALL = {
  garden: GARDEN, beach: BEACH, lights: LIGHTS, concert: CONCERT,
};
export const HOLES = Object.entries(ALL).flatMap(([map, holes]) => holes.map((hole) => ({ ...hole, map })));
export const MAPS = Object.keys(ALL);
