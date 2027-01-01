import * as arena from './arena.js';
import * as beach from './beach.js';
import * as cabin from './cabin.js';
import * as garden from './garden.js';
import * as house from './house.js';
import * as lights from './lights.js';
import * as picnic from './picnic.js';
import * as road from './road.js';
import * as trip from './trip.js';

export const MODELS = {
  arena: [arena.shapes, arena.createArena],
  beach: [beach.shapes, beach.createBeach],
  cabin: [cabin.shapes, cabin.createCabin],
  garden: [garden.shapes, garden.createGarden],
  house: [house.shapes, house.createHouse],
  lights: [lights.shapes, lights.createLights],
  picnic: [picnic.shapes, picnic.createPicnic],
  road: [road.shapes, road.createRoad],
  trip: [trip.shapes, trip.createTrip],
};
