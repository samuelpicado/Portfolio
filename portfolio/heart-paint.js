// Studio reflections for the heart lock, drawn as vectors on 2D canvases.
//
// The composition is measured on a 576 x 497 board. Each painter works in its
// own magnified space so the shapes keep the precision they were traced with:
//   heart    4x, origin at (110, 120) on the board
//   keyhole  11x, origin at (230, 230) on the board
//   shackle  unrolled strip: x follows the arc, y goes from outer to inner side

export const HEART_MAP = { x: 110, y: 120, scale: 4, width: 1240, height: 1160 };
export const KEY_MAP = { x: 440, y: 440, width: 400, height: 380 };

// Heart silhouette in board pixels, clockwise from the left collar.
const outlinePoints = [
  [182, 144], [160, 152], [140, 171], [126, 195], [120, 215], [118, 230], [120, 255],
  [126, 280], [136, 302], [151, 332], [170, 360], [190, 382], [210, 401], [226, 406],
  [250, 397], [280, 385], [315, 367], [347, 347], [375, 322], [392, 302], [405, 277],
  [409, 250], [406, 230], [397, 212], [377, 191], [350, 177], [326, 177], [307, 180],
  [292, 182], [281, 185], [270, 174], [257, 161], [235, 147], [207, 140],
];

export function closedSpline(points, steps = 12) {
  const count = points.length;
  const result = [];
  for (let i = 0; i < count; i += 1) {
    const a = points[(i - 1 + count) % count];
    const b = points[i];
    const c = points[(i + 1) % count];
    const d = points[(i + 2) % count];
    for (let step = 0; step < steps; step += 1) {
      const t = step / steps;
      result.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t
        + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t
        + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)));
    }
  }
  return result;
}

// Dense silhouette with the hand-traced bumps ironed out. The valley and the
// tip keep their sharpness.
export const heartOutline = (() => {
  const steps = 12;
  let points = closedSpline(outlinePoints, steps);
  const corners = [[281, 185], [226, 406]];
  const freedom = points.map(([x, y]) => Math.min(1, ...corners.map(
    ([cx, cy]) => Math.max(0, Math.hypot(x - cx, y - cy) - 4) / 34,
  )));
  for (let pass = 0; pass < 60; pass += 1) {
    const { length } = points;
    points = points.map((point, i) => {
      const a = points[(i - 3 + length) % length];
      const b = points[(i + 3) % length];
      return [0, 1].map((k) => point[k] + ((a[k] + b[k]) / 2 - point[k]) * 0.5 * freedom[i]);
    });
  }
  return points;
})();

function board(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext('2d')];
}

// Blurred fill or stroke built from a shadow, because Safari has no ctx.filter.
// `blur` is measured in canvas pixels.
function soft(ctx, path, color, blur, lineWidth = 0) {
  const far = 6000;
  const m = ctx.getTransform();
  ctx.save();
  ctx.setTransform(m.a, m.b, m.c, m.d, m.e - far, m.f);
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  ctx.shadowOffsetX = far;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (lineWidth) {
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = '#000';
    ctx.stroke(path);
  } else {
    ctx.fillStyle = '#000';
    ctx.fill(path);
  }
  ctx.restore();
}

function linear(ctx, x0, y0, x1, y1, stops) {
  const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([at, color]) => gradient.addColorStop(at, color));
  return gradient;
}

function radial(ctx, x, y, radius, stops) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  stops.forEach(([at, color]) => gradient.addColorStop(at, color));
  return gradient;
}

const shape = (data) => new Path2D(data);

export function paintHeart() {
  const { width, height, x, y, scale } = HEART_MAP;
  const [canvas, ctx] = board(width, height);

  const outline = new Path2D();
  heartOutline.forEach(([px, py], i) => {
    outline[i ? 'lineTo' : 'moveTo']((px + 0.5 - x) * scale, (py + 0.5 - y) * scale);
  });
  outline.closePath();

  // Candy body
  ctx.fillStyle = linear(ctx, 0, 60, 0, height, [
    [0, '#ff3fe4'], [0.2, '#ff27d8'], [0.36, '#ff0cc9'], [0.52, '#ff00b6'],
    [0.75, '#ff00a6'], [1, '#ff0f9a'],
  ]);
  ctx.fillRect(0, 0, width, height);
  soft(ctx, shape('M900 200C1050 260 1180 380 1190 520L1130 560C1090 420 980 330 880 300Z'), 'rgba(255,62,228,.6)', 60);

  // Warm shade that hugs the left flank
  soft(ctx, shape('M84 300C44 500 80 700 170 860L420 1140L440 1080C300 900 160 720 104 330Z'), 'rgba(255,0,118,.9)', 70);

  // Reflected floor: lower-left and lower-right panels
  soft(ctx, shape('M104 490C140 560 190 640 235 760C290 860 350 930 392 990L440 1110C300 990 150 760 104 490Z'), 'rgba(255,52,170,.75)', 14);
  const floor = shape('M1186 578C1120 640 1010 715 820 828C700 895 600 950 520 1050C500 1075 485 1100 470 1150L760 1090L1240 800L1240 560Z');
  soft(ctx, floor, 'rgba(255,44,186,.95)', 7);
  soft(ctx, shape('M1200 640C1130 780 1010 890 830 980C700 1045 600 1085 520 1110L560 1180L1000 1000L1240 760Z'), 'rgba(255,92,214,.6)', 46);
  soft(ctx, shape('M1120 700C1060 790 960 870 850 930'), 'rgba(255,128,226,.5)', 16, 7);
  soft(ctx, shape('M700 1016C800 975 890 925 970 868'), 'rgba(255,140,226,.4)', 12, 5);

  // The top of the lobes seen beyond the front crest
  const crestLeft = shape('M470 60L500 132C580 168 650 235 716 330L690 250L600 150Z');
  const crestRight = shape('M690 250L716 330C790 292 850 270 925 262L870 200L760 210Z');
  const crestSide = shape('M290 80C170 130 80 250 60 400L92 380C110 270 190 160 320 122Z');
  soft(ctx, crestLeft, 'rgba(255,112,244,.9)', 8);
  soft(ctx, crestRight, 'rgba(255,104,240,.9)', 8);
  soft(ctx, crestSide, 'rgba(255,92,226,.75)', 22);
  soft(ctx, shape('M505 142C585 176 650 240 712 326'), 'rgba(255,0,184,.85)', 7, 7);
  soft(ctx, shape('M724 322C790 290 850 268 915 262'), 'rgba(255,0,184,.75)', 7, 7);
  soft(ctx, shape('M462 136C560 172 640 245 706 334C716 338 726 336 736 330C795 302 850 284 905 278'), 'rgba(255,206,252,.95)', 5, 5);
  soft(ctx, shape('M742 276C790 252 830 242 872 236'), 'rgba(255,184,248,.8)', 8, 5);

  // Pale refraction along the silhouette
  ctx.save();
  ctx.clip(outline);
  soft(ctx, outline, 'rgba(255,138,226,.95)', 28, 30);
  soft(ctx, outline, 'rgba(255,196,244,.75)', 9, 7);
  soft(ctx, shape('M280 1010C330 1070 400 1130 466 1146C520 1140 580 1112 640 1085'), 'rgba(255,24,146,.95)', 18, 26);
  soft(ctx, shape('M118 640C150 760 230 900 330 1020'), 'rgba(255,120,206,.5)', 9, 7);
  ctx.restore();

  // Softboxes. The bloom goes first, then the crisp white core.
  const windows = [
    'M285 257C288 208 345 181 395 181C470 183 540 232 553 266L552 298C490 264 390 246 291 264C286 264 285 261 285 257Z',
    'M188 205C142 250 101 306 95 366C97 372 102 372 105 366C112 310 146 252 188 205Z',
    'M200 281C196 268 180 274 168 294C145 332 133 364 133 402L158 424C162 372 180 322 200 281Z',
    'M637 331C652 327 676 358 677 382C671 395 655 385 646 366C640 353 636 340 637 331Z',
    'M724 382C790 376 830 323 935 322C985 324 1015 354 1013 386C930 385 880 404 800 428C750 432 721 410 724 382Z',
    'M1020 520C1035 482 1058 456 1084 460C1101 480 1104 535 1090 583L983 658C993 612 1012 572 1020 520Z',
    'M1103 418C1127 412 1150 460 1152 500C1150 530 1136 550 1122 552C1130 504 1120 454 1103 418Z',
    'M230 683C262 706 336 838 365 931C318 902 238 778 230 683Z',
  ].map(shape);
  windows.forEach((path) => soft(ctx, path, 'rgba(255,150,246,.8)', 26, 10));
  windows.forEach((path) => {
    soft(ctx, path, '#fff', 4);
    soft(ctx, path, '#fff', 2);
  });
  soft(ctx, shape('M548 240C575 258 596 276 612 296'), 'rgba(255,240,255,.95)', 4, 5);

  // Tip glow, small sparks and the right-edge glint
  const tip = shape('M392 918C436 924 474 984 467 1030C462 1052 436 1050 418 1018C400 986 366 940 392 918Z');
  soft(ctx, tip, 'rgba(255,96,232,.85)', 8);
  soft(ctx, shape('M412 1000C436 1006 462 1008 462 1030C456 1046 436 1042 412 1000Z'), 'rgba(255,238,255,.95)', 14);
  soft(ctx, shape('M514 999C518 992 524 988 531 986'), 'rgba(255,190,250,.95)', 5, 8);
  soft(ctx, shape('M1168 628C1174 612 1178 602 1181 588'), 'rgba(214,0,96,.8)', 8, 9);
  soft(ctx, shape('M1172 566C1174 552 1180 546 1184 540'), 'rgba(255,214,250,.95)', 5, 7);

  return canvas;
}

// Keyhole: a round opening over a slanted slot, in its own 11x space
export const KEYHOLE = {
  origin: [230, 230],
  scale: 11,
  center: [475, 330],
  radius: 197,
  from: Math.atan2(160, -145),
  to: Math.atan2(220, 70) + Math.PI * 2,
  // Each corner: where it starts, its control point and where it ends
  corners: [[[498, 938], [494, 958], [474, 953]], [[204, 882], [184, 874], [191, 854]]],
};

export function paintKeyhole() {
  const density = 2;
  const [canvas, ctx] = board(KEY_MAP.width * density, KEY_MAP.height * density);
  const k = (4 / 11) * density;
  ctx.setTransform(k, 0, 0, k, (480 - KEY_MAP.x) * density, 0);

  const hole = new Path2D();
  hole.arc(...KEYHOLE.center, KEYHOLE.radius, KEYHOLE.from, KEYHOLE.to);
  KEYHOLE.corners.forEach(([start, control, end]) => {
    hole.lineTo(...start);
    hole.quadraticCurveTo(...control, ...end);
  });
  hole.closePath();

  // Light spilling out of the lock onto the lacquer
  ctx.fillStyle = radial(ctx, 420, 490, 480, [
    [0, 'rgba(255,120,255,1)'], [0.4, 'rgba(255,96,255,.9)'],
    [0.72, 'rgba(255,72,238,.5)'], [1, 'rgba(255,40,214,0)'],
  ]);
  ctx.fillRect(-120, -20, 1120, 1080);

  ctx.save();
  ctx.clip(hole);
  ctx.fillStyle = '#d81a66';
  ctx.fillRect(0, 0, 900, 1100);
  ctx.fillStyle = linear(ctx, 0, 130, 0, 520, [[0, '#a01345'], [0.35, '#c41a5c'], [0.7, '#ee2a80'], [1, '#ff3f9c']]);
  ctx.fillRect(0, 0, 900, 540);
  soft(ctx, shape('M470 150C640 150 690 330 590 450C600 340 560 220 470 150Z'), 'rgba(116,10,50,.9)', 34);
  soft(ctx, shape('M640 230C690 330 660 470 540 510'), 'rgba(255,20,96,.95)', 16, 46);

  // Inner walls of the slot
  soft(ctx, shape('M285 660L445 690L425 905L195 850Z'), 'rgba(128,8,50,.95)', 26);
  soft(ctx, shape('M500 590L470 930'), 'rgba(255,24,112,1)', 14, 56);
  soft(ctx, shape('M205 860L470 935'), 'rgba(255,16,84,.95)', 8, 24);

  ctx.fillStyle = radial(ctx, 405, 500, 235, [
    [0, 'rgba(255,214,255,1)'], [0.22, 'rgba(255,168,255,.96)'],
    [0.5, 'rgba(255,92,206,.7)'], [1, 'rgba(255,60,150,0)'],
  ]);
  ctx.fillRect(100, 200, 700, 620);
  ctx.restore();

  // Polished bevel, brightest at the left and the base
  soft(ctx, hole, 'rgba(255,120,220,.9)', 8, 20);
  const bevel = shape('M600 178C520 128 400 122 330 192C250 270 240 400 334 489L191 854Q184 874 204 882L474 953Q494 958 498 938L545 552');
  soft(ctx, bevel, 'rgba(255,206,255,.95)', 4, 17);
  soft(ctx, shape('M204 886L472 957'), '#fff', 4, 17);
  soft(ctx, shape('M690 372C688 420 676 456 655 482'), '#fff', 4, 17);
  soft(ctx, shape('M548 546C575 542 595 534 612 520'), '#fff', 4, 15);
  soft(ctx, shape('M662 262L676 286'), 'rgba(255,226,255,.95)', 4, 15);
  soft(ctx, shape('M262 330C264 400 292 450 328 486'), '#fff', 4, 12);
  return canvas;
}

export function paintShackle() {
  const [canvas, ctx] = board(2000, 480);
  ctx.scale(2, 2);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, 1000, 240);

  // Outer side: graphite edge, lilac sky patch and a fine grey line
  soft(ctx, shape('M0 24L110 26C140 30 170 36 200 44C170 52 130 62 70 66L0 66Z'), 'rgba(52,50,54,.95)', 14);
  soft(ctx, shape('M255 48C330 26 440 22 560 34L520 50C450 52 415 74 384 98L332 96C312 76 290 60 255 48Z'), 'rgba(168,168,188,.95)', 14);
  soft(ctx, shape('M300 72C330 88 360 92 392 84L372 104L330 98Z'), 'rgba(92,92,100,.85)', 12);
  soft(ctx, shape('M480 42C560 36 640 44 700 40'), 'rgba(104,100,106,.85)', 12, 11);
  soft(ctx, shape('M700 40C780 36 850 30 930 40'), 'rgba(214,190,204,.7)', 10, 5);
  soft(ctx, shape('M0 14L1000 14'), 'rgba(226,176,204,.9)', 8, 5);

  // Grey pocket between the horizon and the pink bounce
  soft(ctx, shape('M430 158C560 138 690 112 800 120C830 130 842 150 846 168C760 170 640 176 470 182Z'), 'rgba(186,176,184,.95)', 18);

  // Dark horizon that wraps the whole arc
  const horizon = shape('M0 118L90 115C200 112 270 104 336 90C360 90 376 100 396 108C500 112 600 102 700 82C780 66 860 74 1000 104L1000 134C950 128 890 114 868 124C850 134 852 154 846 168C826 140 800 122 740 116C680 116 600 134 500 140C360 150 200 154 0 160Z');
  soft(ctx, horizon, '#343335', 6);
  ctx.save();
  ctx.clip(horizon);
  soft(ctx, shape('M100 138C260 136 420 126 560 122C680 108 760 92 860 98'), 'rgba(12,10,14,.9)', 18, 12);
  soft(ctx, shape('M0 126C150 124 250 114 330 102'), 'rgba(118,122,122,.6)', 12, 8);
  ctx.restore();
  soft(ctx, shape('M856 134C880 118 920 128 960 138L960 176C910 172 870 164 856 134Z'), '#fff', 6);

  // Heart light caught by the inner side
  soft(ctx, shape('M0 224C200 216 400 210 560 212C700 208 800 200 1000 214L1000 240L0 240Z'), 'rgba(246,172,214,.95)', 14);
  soft(ctx, shape('M60 208C200 200 340 184 500 178C640 176 760 160 860 168C900 176 930 184 1000 192'), 'rgba(255,150,220,.8)', 12, 9);
  soft(ctx, shape('M0 212C160 206 280 196 400 188C540 184 660 178 760 166C840 164 900 184 1000 194L1000 212C900 206 830 200 760 204C640 212 520 212 400 208C260 208 140 214 0 218Z'), '#ff0c66', 5);
  soft(ctx, shape('M500 192C590 190 680 184 750 176'), 'rgba(255,176,226,.95)', 5, 6);
  soft(ctx, shape('M760 178C800 172 840 174 880 184'), 'rgba(255,120,180,.8)', 6, 4);
  return canvas;
}

export function paintCollar() {
  const [canvas, ctx] = board(800, 240);
  ctx.scale(2, 2);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, 400, 120);
  soft(ctx, shape('M30 24C130 26 260 28 385 24'), '#40363d', 5, 7);
  soft(ctx, shape('M34 46L92 48L92 96L34 92Z'), '#6a6066', 8);
  soft(ctx, shape('M52 50L52 90'), '#2f292e', 5, 7);
  soft(ctx, shape('M78 50L78 92'), '#3a3338', 5, 6);
  soft(ctx, shape('M162 50L250 52L250 98L162 98Z'), '#4a4849', 6);
  soft(ctx, shape('M324 52L366 50L366 92L324 96Z'), '#b77e92', 9);
  soft(ctx, shape('M338 54L338 90'), '#6b3f50', 6, 6);
  soft(ctx, shape('M6 0L6 120'), 'rgba(255,120,168,.9)', 14, 16);
  soft(ctx, shape('M394 0L394 120'), 'rgba(255,120,168,.9)', 14, 16);
  soft(ctx, shape('M0 114L400 114'), 'rgba(255,120,214,.95)', 14, 16);
  return canvas;
}

// Canonical four-point star: every tip sits one unit away from the center.
const STAR = { size: 1024, unit: 490 };
export const starUv = (x, y) => [
  0.5 + (x * STAR.unit) / STAR.size,
  0.5 + (y * STAR.unit) / STAR.size,
];
export const STAR_WAIST = 0.12;

export function paintSparkle() {
  const [canvas, ctx] = board(STAR.size, STAR.size);
  ctx.setTransform(STAR.unit, 0, 0, -STAR.unit, STAR.size / 2, STAR.size / 2);
  const w = STAR_WAIST;
  const edge = {
    tr: `M0 1Q${w} ${w} 1 0`,
    br: `M1 0Q${w} ${-w} 0 -1`,
    bl: `M0 -1Q${-w} ${-w} -1 0`,
    tl: `M-1 0Q${-w} ${w} 0 1`,
  };

  ctx.fillStyle = '#fff';
  ctx.fillRect(-2, -2, 4, 4);

  // Bevels next to the edges
  soft(ctx, shape(edge.tl), 'rgba(226,214,230,.8)', 10, 0.035);
  soft(ctx, shape(edge.tr), 'rgba(250,150,220,.95)', 8, 0.045);
  soft(ctx, shape('M.22 .43Q.32 .3 .62 .13'), 'rgba(92,60,80,.9)', 8, 0.03);
  soft(ctx, shape(edge.br), 'rgba(252,164,232,.95)', 8, 0.04);
  soft(ctx, shape('M.2 -.42Q.12 -.55 .07 -.72'), 'rgba(108,40,66,.9)', 8, 0.035);
  soft(ctx, shape(edge.bl), 'rgba(255,150,240,.95)', 10, 0.17);
  soft(ctx, shape('M-.03 -.8C-.1 -.5 -.17 -.36 -.27 -.27C-.36 -.18 -.5 -.12 -.72 -.05'), '#ff0c98', 9, 0.05);

  // Polished ridges: light above, graphite below
  const c = 0.045;
  ctx.fillStyle = radial(ctx, 0, 0, 0.62, [[0, '#a59da8'], [0.45, 'rgba(190,184,196,.95)'], [1, 'rgba(226,222,232,0)']]);
  ctx.fill(shape(`M-.95 0C${-c} ${c} ${-c} ${c} 0 .95C${c} ${c} ${c} ${c} .95 0Z`));
  ctx.fillStyle = radial(ctx, 0, 0, 0.95, [[0, '#8a8086'], [0.35, '#6c6369'], [1, '#574a52']]);
  ctx.fill(shape(`M-.95 0C${-c} ${-c} ${-c} ${-c} 0 -.95C${c} ${-c} ${c} ${-c} .95 0Z`));
  soft(ctx, shape('M-.86 -.004C-.4 -.008 -.2 0 0 .012C.2 0 .4 -.008 .84 -.004'), 'rgba(44,34,42,.95)', 5, 0.018);
  soft(ctx, shape('M.025 .03L.045 .16L.075 .02Z'), '#fff', 5);
  return canvas;
}

// Light coming out of the open heart
export function paintGlow() {
  const [canvas, ctx] = board(256, 256);
  ctx.fillStyle = radial(ctx, 128, 128, 126, [
    [0, 'rgba(255,240,250,1)'], [0.22, 'rgba(255,178,226,.92)'],
    [0.55, 'rgba(255,70,180,.45)'], [1, 'rgba(255,40,160,0)'],
  ]);
  ctx.fillRect(0, 0, 256, 256);
  return canvas;
}

export function paintShadow() {
  const [canvas, ctx] = board(256, 64);
  ctx.setTransform(1, 0, 0, 0.25, 0, 0);
  ctx.fillStyle = radial(ctx, 128, 128, 126, [
    [0, 'rgba(255,120,240,.55)'], [0.5, 'rgba(255,160,244,.3)'], [1, 'rgba(255,200,250,0)'],
  ]);
  ctx.fillRect(0, 0, 256, 256);
  return canvas;
}
