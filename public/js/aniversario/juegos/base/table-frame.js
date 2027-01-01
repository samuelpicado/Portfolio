import { FINE } from '../../comun/sharpness.js';
import { band, paintWood } from './table-carve.js';
import {
  flat, rounded, slab, THREE,
} from './table-set.js';
import { blank } from './table-stage.js';

const EDGE = 0.07;
export const FRAMED = 0.56;

export function framePieces({
  wide, tall, rim = 0.5, radius = 0.8, inner = 0.34,
}) {
  const [fullWide, fullTall] = [wide + rim * 2, tall + rim * 2];
  const top = () => {
    const shape = rounded(fullWide - 0.02, fullTall - 0.02, radius);
    shape.holes.push(rounded(wide + 0.02, tall + 0.02, inner, THREE.Path));
    return shape;
  };
  return [
    () => flat(slab(rounded(fullWide, fullTall, radius), 0.34, 0.05, { segments: 6, curve: 28 })),
    () => flat(slab(top(), 0.05, 0.03, { segments: 5, curve: 28, size: [fullWide, fullTall] })),
    () => slab(rounded(fullWide - 0.02, fullTall - 0.02, radius), 0.1, 0.03, { segments: 3, curve: 28 }),
    () => band(fullWide + 0.03, fullTall + 0.03, radius + 0.015, 0.08, 0.045),
    () => band(fullWide - 0.24, fullTall - 0.24, radius - 0.1, 0.04, 0.03),
    () => band(wide + 0.14, tall + 0.14, inner + 0.06, 0.055, 0.03),
  ];
}

export function createFrame(stage, { seed = 23, knots, ...sizes }) {
  const { coats } = stage;
  const { wide, tall, rim = 0.5 } = sizes;
  const board = { wide: wide + rim * 2, tall: tall + rim * 2 };
  const most = FINE / Math.max(board.wide, board.tall);
  const wood = stage.keep(stage.kit.shiny({
    map: stage.painting(`frame-${seed}-${wide}-${tall}`, () => blank(Math.round(board.wide * most), Math.round(board.tall * most), (brush) => paintWood(brush, { ...board, seed, knots }))),
    color: '#ffffff',
    roughness: 0.78,
    envMapIntensity: 0.05,
    clearcoat: 0,
    specularIntensity: 0.16,
  }));
  const [body, top, under, belt, inlay, border] = framePieces(sizes).map((make) => make());
  stage.add(body, coats.plum, { at: [0, 0, -0.24] });
  stage.add(top, wood, { at: [0, 0, EDGE - 0.055] });
  stage.add(under, coats.deep, { at: [0, 0, -0.48] });
  stage.add(belt, coats.chrome, { at: [0, 0, -0.38] });
  stage.add(inlay, coats.gold, { at: [0, 0, EDGE - 0.014], casts: false });
  stage.add(border, coats.gold, { at: [0, 0, EDGE - 0.012], casts: false });
}
