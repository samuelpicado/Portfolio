import { ball, box, ring, rod, TAU } from '../aventura/shapes.js';
import { beam, flat, many, mix, tinted, tube } from './place-kit.js';

const [RUBBER, GLASS, SHADE, STEEL] = ['#2b2930', '#54697c', '#1f2026', '#cfd3da'];

const wheel = (x, y, z, size, side) => [
  [rod(size, 0.07, 22).rotateX(Math.PI / 2), RUBBER, [x, y, z]], [ring(size * 0.8, size * 0.16, 7, 22), '#37343c', [x, y, z + side * 0.032]], [rod(size * 0.6, 0.076, 16).rotateX(Math.PI / 2), STEEL, [x, y, z]], [rod(size * 0.46, 0.08, 16).rotateX(Math.PI / 2), '#8f949f', [x, y, z]],
  ...many(5, (i) => [[box(size * 0.17, size * 0.52, 0.084), STEEL, [x + Math.sin((i / 5) * TAU) * size * 0.3, y + Math.cos((i / 5) * TAU) * size * 0.3, z], [0, 0, (-i / 5) * TAU]]]), [ball(size * 0.15, 8, 6), STEEL, [x, y, z + side * 0.042]],
];
const shell = (points, wide, soft) => flat(points, wide - soft * 2, soft);
const panes = (list, half) => [-1, 1].flatMap((side) => list.map((points) => [flat(points, 0.006), GLASS, [0, 0, side * half]]));

export function jeep(paint = '#f8f5ee') {
  const half = 0.185;
  const dark = tinted(paint, -0.2);
  return [
    [shell([[-0.42, 0.1], [0.43, 0.1], [0.44, 0.235], [0.15, 0.262], [-0.42, 0.262]], half * 2, 0.014), paint], [shell([[-0.41, 0.25], [0.15, 0.25], [0.055, 0.425], [-0.395, 0.425]], half * 2 - 0.03, 0.012), paint], [shell([[-0.4, 0.42], [0.06, 0.42], [0.05, 0.44], [-0.39, 0.44]], half * 2 - 0.02, 0.006), tinted(paint, 0.4)],
    ...panes([[[-0.375, 0.285], [-0.19, 0.285], [-0.19, 0.4], [-0.37, 0.4]], [[-0.165, 0.285], [0.105, 0.285], [0.045, 0.4], [-0.165, 0.4]]], half - 0.013), beam([0.139, 0.282, 0], [0.071, 0.408, 0], 0.3, 0.008, GLASS), [box(0.008, 0.11, 0.28), GLASS, [-0.413, 0.345, 0]],
    ...[-0.27, 0.27].flatMap((x) => [-1, 1].flatMap((side) => [[rod(0.112, 0.03, 22).rotateX(Math.PI / 2), SHADE, [x, 0.1, side * (half - 0.002)]], [ring(0.108, 0.013, 6, 18, Math.PI), dark, [x, 0.104, side * (half + 0.01)]], ...wheel(x, 0.092, side * (half - 0.012), 0.092, side)])),
    [box(0.03, 0.045, half * 2 + 0.02), '#3c3a42', [0.452, 0.128, 0]], [box(0.03, 0.04, half * 2 + 0.02), '#3c3a42', [-0.44, 0.125, 0]], [box(0.012, 0.055, 0.2), SHADE, [0.448, 0.195, 0]], ...many(6, (i) => [[box(0.016, 0.05, 0.008), STEEL, [0.45, 0.195, -0.075 + i * 0.03]]]),
    ...[-1, 1].flatMap((side) => [[rod(0.026, 0.016, 14).rotateZ(Math.PI / 2), '#fff6d8', [0.45, 0.198, side * 0.135]], [ring(0.027, 0.005, 5, 16).rotateY(Math.PI / 2), STEEL, [0.456, 0.198, side * 0.135]], [box(0.014, 0.024, 0.024), '#ff9d4a', [0.446, 0.158, side * 0.15]], [box(0.014, 0.05, 0.028), '#d9403f', [-0.436, 0.205, side * 0.155]], [box(0.004, 0.15, 0.004), dark, [-0.178, 0.185, side * (half + 0.012)]], [box(0.004, 0.15, 0.004), dark, [0.125, 0.185, side * (half + 0.012)]], [box(0.032, 0.008, 0.008), SHADE, [-0.13, 0.236, side * (half + 0.014)]], [box(0.02, 0.034, 0.03), SHADE, [0.115, 0.31, side * (half + 0.02)]], [box(0.6, 0.012, 0.006), dark, [0, 0.215, side * (half + 0.012)]]]),
    [rod(0.09, 0.06, 20).rotateZ(Math.PI / 2), RUBBER, [-0.468, 0.262, 0]], [rod(0.056, 0.066, 16).rotateZ(Math.PI / 2), STEEL, [-0.469, 0.262, 0]], ...[-0.13, 0.13].map((z) => [tube([[-0.36, 0.452, z], [-0.15, 0.462, z], [0.03, 0.452, z]], 0.006, { sides: 5, segments: 8 }), '#3c3a42']),
  ];
}

export function hatchback(paint = '#5c6270') {
  const half = 0.19;
  const [dark, light] = [tinted(paint, -0.3), tinted(paint, 0.25)];
  const roof = [[-0.36, 0.25], [0.2, 0.25], [0.11, 0.33], [0.0, 0.385], [-0.14, 0.4], [-0.28, 0.375], [-0.345, 0.32]];
  return [
    [shell([[-0.42, 0.1], [-0.4, 0.075], [0.42, 0.075], [0.455, 0.11], [0.45, 0.19], [0.36, 0.232], [0.19, 0.262], [-0.36, 0.268], [-0.42, 0.21]], half * 2, 0.02), paint], [shell(roof, half * 2 - 0.05, 0.016), paint],
    ...panes([[[-0.32, 0.278], [-0.1, 0.278], [-0.1, 0.372], [-0.2, 0.37], [-0.29, 0.34]], [[-0.08, 0.278], [0.145, 0.278], [0.085, 0.328], [0.0, 0.365], [-0.08, 0.374]]], half - 0.022), beam([0.186, 0.268, 0], [0.112, 0.336, 0], 0.28, 0.01, GLASS), beam([0.116, 0.334, 0], [0.012, 0.386, 0], 0.27, 0.008, GLASS), beam([-0.366, 0.275, 0], [-0.325, 0.355, 0], 0.27, 0.01, GLASS),
    ...[-0.262, 0.275].flatMap((x) => [-1, 1].flatMap((side) => [[rod(0.1, 0.03, 22).rotateX(Math.PI / 2), SHADE, [x, 0.086, side * (half - 0.0)]], ...wheel(x, 0.08, side * (half - 0.012), 0.08, side)])),
    [box(0.014, 0.035, 0.2), SHADE, [0.468, 0.13, 0]], [box(0.014, 0.012, 0.16), STEEL, [0.462, 0.178, 0]], ...[-1, 1].flatMap((side) => [[ball(0.034, 10, 7), '#fff6dd', [0.424, 0.196, side * 0.142], [0, side * -0.5, 0], [0.8, 0.62, 1.15]], [ball(0.032, 10, 7), '#e0423f', [-0.412, 0.215, side * 0.15], [0, side * 0.4, 0], [0.6, 1.1, 0.9]], [box(0.026, 0.03, 0.036), dark, [0.12, 0.29, side * (half + 0.026)]], [box(0.034, 0.008, 0.008), light, [-0.05, 0.236, side * (half + 0.02)]], [box(0.004, 0.16, 0.004), dark, [-0.09, 0.18, side * (half + 0.018)]], [box(0.56, 0.01, 0.006), light, [mix(-0.262, 0.275, 0.5), 0.128, side * (half + 0.019)]]]),
    [box(0.01, 0.03, 0.1), '#f3efe4', [-0.446, 0.15, 0]],
  ];
}
