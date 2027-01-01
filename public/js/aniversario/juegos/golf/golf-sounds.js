const CURBS = {
  brick: ['brick', 0.94], stone: ['brick', 0.84], rock: ['stone-clack', 0.82], shore: ['brick', 0.9],
  log: ['wood-knock', 0.92], drift: ['wood-knock', 1.06], timber: ['wood-knock', 0.82], fence: ['wood-clack', 0.8],
  snow: ['crunch', 0.94], icing: ['crunch', 1.24], candy: ['candy', 1], gold: ['candy', 0.72], wafer: ['wood-clack', 1.5],
  truss: ['girder', 1], hull: ['hull', 1],
};
const THINGS = {
  gift: [['land-felt', 1.2], ['paper-tick', 0.8]],
  castle: [['step-sand', 0.9]],
  reef: [['stone-clack', 0.74]],
  pier: [['wood-knock', 0.9]],
  hedge: [['leaf', 0.9]],
  planter: [['brick', 0.8]],
  speaker: [['wood-low', 1.2]],
  saddle: [['wood-clack', 1.1]],
  mountain: [['stone-clack', 0.66]],
  asteroids: [['stone-clack', 0.58]],
  pile: [['wood-knock', 0.8]],
  trunk: [['wood-low', 1.1]],
  bale: [['land-felt', 0.8], ['leaf', 0.7]],
  biscuit: [['wood-clack', 1.4]],
  urn: [['brick', 0.8]],
  bollard: [['wood-knock', 0.74]],
  rock: [['stone-clack', 0.9]],
  cane: [['candy', 1.1]],
  snowman: [['crunch', 0.8]],
  pine: [['crunch', 0.9], ['leaf', 0.8]],
  mike: [['girder', 1.3]],
  label: [['button', 0.7]],
  fire: [['stone-clack', 0.8]],
  stump: [['wood-low', 1.3]],
  chimney: [['brick', 0.72]],
  roll: [['land-felt', 0.72], ['leaf', 0.64]],
  rocket: [['hull', 1.3]],
  planet: [['hull', 0.8]],
  donut: [['land-felt', 1.1]],
  tyre: [['jelly', 0.72]],
  gummy: [['jelly', 1.1]],
  drop: [['jelly', 0.94]],
  beacon: [['hull', 1.5], ['tine', 1]],
  woofer: [['boing', 0.7]],
  satellite: [['hull', 1.1]],
  crab: [['claws', 0.9]],
  sleigh: [['wood-knock', 1.1], ['cascabel', 0.86, 0.04]],
  cow: [['land-felt', 0.9], ['moo', 1, 0.05]],
  car: [['girder', 0.8], ['horn', 1, 0.08]],
  swing: [['wood-knock', 1], ['wood-creak', 1, 0.06]],
  meteor: [['stone-clack', 0.5], ['hull', 0.7]],
  lollipop: [['candy', 0.8]],
  laser: [['laser', 1]],
  bar: [['wood-knock', 1.1]],
};
const SHARE = { moo: 0.55, horn: 0.5, cascabel: 0.6, tine: 0.3, 'paper-tick': 0.5 };

export const OBSTACLES = [...new Set([...Object.values(CURBS), ...Object.values(THINGS).flat()].map(([name]) => name))];
export function hitOf({ kind, look, force }, coat) {
  const loud = 0.16 + Math.min(1, force) * 0.6;
  const own = THINGS[look] ?? (kind === 'bumper' ? [['boing', 1]] : undefined);
  const [name, rate] = CURBS[coat] ?? CURBS.brick;
  return (own ?? [[name, rate + force * 0.12]]).map(([sound, pace, late]) => [sound, loud * (SHARE[sound] ?? 1), pace, late]);
}
