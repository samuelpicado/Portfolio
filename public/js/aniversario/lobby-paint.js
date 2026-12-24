import { dice } from './dice.js';
import { TAU } from './lobby-kit.js';

// The pictures on the things of the lobby, painted while the form is filled in.
// The ones that end in `Foil` are masks: what is white there is gold leaf.

const SERIF = 'italic 400 {}px "Instrument Serif", Georgia, serif';
const BLACK = '400 {}px "Archivo Black", sans-serif';
const PLUM = '#431a3d';
const RASPBERRY = '#c4306c';

export function board(width, height, color) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (color) {
    context.fillStyle = color;
    context.fillRect(0, 0, width, height);
  }
  return [canvas, context];
}

const HEART = 'M0 34C-28 13-40-1-40-16C-40-29-31-37-20-37C-11-37-4-32 0-24C4-32 11-37 20-37C31-37 40-29 40-16C40-1 28 13 0 34Z';
export function drawHeart(context, x, y, scale, { fill, stroke, width = 4, dash, lean = 0 } = {}) {
  context.save();
  context.translate(x, y);
  context.rotate(lean);
  context.scale(scale, scale);
  const path = new Path2D(HEART);
  if (fill) {
    context.fillStyle = fill;
    context.fill(path);
  }
  if (stroke) {
    context.strokeStyle = stroke;
    context.lineWidth = width / scale;
    context.lineJoin = 'round';
    context.lineCap = 'round';
    if (dash) context.setLineDash(dash.map((value) => value / scale));
    context.stroke(path);
  }
  context.restore();
}

function frameLine(context, inset, radius, width) {
  context.lineWidth = width;
  context.beginPath();
  context.roundRect(inset[0], inset[1], inset[2], inset[3], radius);
  context.stroke();
}

export function words(context, text, x, y, size, { face = SERIF, color = PLUM, align = 'center', spacing = '0px' } = {}) {
  context.font = face.replace('{}', size);
  context.textAlign = align;
  context.fillStyle = color;
  context.letterSpacing = spacing;
  context.fillText(text, x, y);
  context.letterSpacing = '0px';
}

// The tooth of the paper, so that nothing is a flat color
export function grain(context, seed, amount, strength) {
  const { width, height } = context.canvas;
  const roll = dice(seed);
  for (let i = 0; i < amount; i += 1) {
    context.fillStyle = roll() < 0.55 ? `rgba(120, 72, 48, ${roll(0.02, strength)})` : `rgba(255, 255, 255, ${roll(0.04, strength * 2)})`;
    context.fillRect(roll(0, width), roll(0, height), roll(1, 5), roll(0.6, 1.8));
  }
}

export function darkEdges(context, color, reach) {
  const { width, height } = context.canvas;
  [[0, 0, reach, 0], [width, 0, width - reach, 0], [0, 0, 0, reach], [0, height, 0, height - reach]].forEach(([x0, y0, x1, y1]) => {
    const shade = context.createLinearGradient(x0, y0, x1, y1);
    shade.addColorStop(0, color);
    shade.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
    context.fillStyle = shade;
    context.fillRect(0, 0, width, height);
  });
}

// A photo inside a box, without deforming it
export function fit(context, photo, x, y, width, height) {
  const crop = Math.min(photo.naturalWidth / width, photo.naturalHeight / height);
  context.drawImage(
    photo, (photo.naturalWidth - width * crop) / 2, (photo.naturalHeight - height * crop) / 2, width * crop, height * crop, x, y, width, height,
  );
}

// ---------------------------------------------------------------------------
// 1. The album
// ---------------------------------------------------------------------------
function weave(width, height, seed) {
  const [canvas, context] = board(width, height, RASPBERRY);
  const roll = dice(seed);
  // Threads, over and under
  for (let i = 0; i < height; i += 3) {
    context.fillStyle = `rgba(${roll() < 0.5 ? '64, 0, 34' : '255, 168, 204'}, ${roll(0.03, 0.13)})`;
    context.fillRect(0, i, width, 1.6);
    if (i < width) context.fillRect(i, 0, 1.6, height);
  }
  for (let i = 0; i < (width * height) / 819; i += 1) {
    context.fillStyle = `rgba(${roll() < 0.5 ? '64, 0, 34' : '255, 190, 216'}, ${roll(0.06, 0.2)})`;
    const [x, y, long] = [roll(0, width), roll(0, height), roll(6, 34)];
    if (roll() < 0.5) context.fillRect(x, y, long, 1.6);
    else context.fillRect(x, y, 1.6, long);
  }
  return [canvas, context];
}

export function paintCloth() {
  const [canvas, context] = weave(768, 960, 11);
  // The groove where the cover bends
  const shade = context.createLinearGradient(0, 0, 112, 0);
  [[0, 0.3], [0.4, 0.08], [0.56, 0.46], [0.68, 0.12], [1, 0]].forEach(([at, alpha]) => shade.addColorStop(at, `rgba(58, 0, 32, ${alpha})`));
  context.fillStyle = shade;
  context.fillRect(0, 0, 112, 960);
  context.fillStyle = 'rgba(255, 190, 216, .3)';
  context.fillRect(77, 0, 3, 960);
  darkEdges(context, 'rgba(58, 0, 32, .34)', 26);
  // Stitches: the shadow of each one first
  [['rgba(58, 0, 32, .5)', 2.5], ['#ff9cc4', 0]].forEach(([color, drop]) => {
    context.strokeStyle = color;
    context.lineCap = 'round';
    context.setLineDash([15, 11]);
    context.save();
    context.translate(drop * 0.6, drop);
    frameLine(context, [104, 28, 636, 904], 20, 4);
    context.restore();
  });
  // The leaf sinks into the cloth.
  context.setLineDash([]);
  context.strokeStyle = 'rgba(58, 0, 32, .4)';
  frameLine(context, [134, 58, 576, 844], 16, 12);
  return canvas;
}

// The spine: darker by the boards, and pressed next to its bands
export function paintSpine(bands) {
  const [canvas, context] = weave(192, 960, 29);
  const shade = context.createLinearGradient(0, 0, 192, 0);
  [[0, 0.55], [0.2, 0.12], [0.5, 0], [0.8, 0.12], [1, 0.55]].forEach(([at, alpha]) => shade.addColorStop(at, `rgba(58, 0, 32, ${alpha})`));
  context.fillStyle = shade;
  context.fillRect(0, 0, 192, 960);
  bands.forEach((y) => {
    const middle = (0.5 - y) * 960;
    const soft = context.createLinearGradient(0, middle - 34, 0, middle + 34);
    [[0, 0], [0.4, 0.5], [0.6, 0.5], [1, 0]].forEach(([at, alpha]) => soft.addColorStop(at, `rgba(58, 0, 32, ${alpha})`));
    context.fillStyle = soft;
    context.fillRect(0, middle - 34, 192, 68);
  });
  return canvas;
}

export function paintClothFoil() {
  const [canvas, context] = board(768, 960, '#000');
  context.strokeStyle = '#fff';
  context.fillStyle = '#fff';
  frameLine(context, [134, 58, 576, 844], 16, 6);
  frameLine(context, [150, 74, 544, 812], 8, 2.5);
  // A small flourish in each corner
  [[150, 74, 1, 1], [694, 74, -1, 1], [150, 886, 1, -1], [694, 886, -1, -1]].forEach(([x, y, right, down]) => {
    context.save();
    context.translate(x, y);
    context.scale(right, down);
    context.lineWidth = 3.4;
    context.lineCap = 'round';
    context.stroke(new Path2D('M14 82C16 44 44 16 82 14M14 60C30 58 58 30 60 14M22 104C14 94 14 88 14 82M104 22C94 14 88 14 82 14'));
    context.restore();
    drawHeart(context, x + right * 43, y + down * 43, 0.17, { fill: '#fff', lean: -right * down * 0.78 });
  });
  words(context, 'Nosotros', 422, 744, 138, { color: '#fff' });
  context.lineWidth = 3;
  context.beginPath();
  [[318, 392], [452, 526]].forEach(([from, to]) => {
    context.moveTo(from, 800);
    context.lineTo(to, 800);
  });
  context.stroke();
  drawHeart(context, 422, 802, 0.24, { fill: '#fff' });
  return canvas;
}

// Inside of the cover
export function paintLining() {
  const [canvas, context] = board(384, 480, '#ffd3e3');
  for (let row = 0; row < 14; row += 1) {
    for (let column = 0; column < 11; column += 1) {
      const [x, y] = [column * 38 + (row % 2) * 19, row * 36 + 6];
      if ((row + column) % 3) drawHeart(context, x, y, 0.16, { fill: '#f58fb6', lean: ((row * column) % 5) * 0.09 - 0.18 });
      else {
        context.fillStyle = '#fff6fa';
        context.beginPath();
        context.arc(x, y, 3, 0, TAU);
        context.fill();
      }
    }
  }
  darkEdges(context, 'rgba(120, 20, 66, .3)', 34);
  return canvas;
}

export function paintLines(across) {
  const [canvas, context] = board(64, 128, '#fbf0e2');
  const roll = dice(5);
  const long = across ? 128 : 64;
  for (let i = 2; i < long; i += 5) {
    context.fillStyle = `rgba(150, 96, 84, ${roll(0.2, 0.52)})`;
    context.fillRect(...(across ? [0, i, 64, 1.6] : [i, 0, 1.6, 128]));
  }
  return canvas;
}

export function paintPrint(photo) {
  const [canvas, context] = board(256, 192, '#fffaf4');
  fit(context, photo, 14, 14, 228, 178);
  return canvas;
}

// Its other side: somebody wrote there too, but it is too small to read.
export function paintPrintBack() {
  const [canvas, context] = board(256, 192, '#f8ecdc');
  darkEdges(context, 'rgba(120, 70, 44, .16)', 14);
  drawHeart(context, 212, 36, 0.42, { stroke: 'rgba(196, 48, 108, .7)', width: 3.4, lean: 0.2 });
  context.strokeStyle = 'rgba(67, 26, 61, .5)';
  context.lineWidth = 2.4;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  const roll = dice(17);
  [[34, 30, 128], [34, 54, 150], [34, 78, 96]].forEach(([left, y, long]) => {
    let x = left;
    while (x < left + long) {
      const end = x + roll(18, 40);
      context.beginPath();
      context.moveTo(x, y);
      for (; x < end; x += 4.5) context.lineTo(x + 3, y + roll(-6, 4));
      context.stroke();
      x += 9;
    }
  });
  return canvas;
}

// The tab of a year: its name goes up along the part that comes out of the pages.
// Behind, that part is at the left.
export function paintTab(name, color, tall, whole, behind) {
  const width = 128;
  const [canvas, context] = board(width, Math.round(width * tall), color);
  const { height } = canvas;
  const out = width / whole;
  const roll = dice(name.length * 7 + 3);
  for (let i = 0; i < 260; i += 1) {
    context.fillStyle = `rgba(${roll() < 0.5 ? '40, 0, 30' : '255, 255, 255'}, ${roll(0.03, 0.12)})`;
    context.fillRect(roll(0, width), roll(0, height), roll(4, 18), 1.2);
  }
  context.translate(behind ? out / 2 : width - out / 2, height / 2);
  context.rotate(behind ? Math.PI / 2 : -Math.PI / 2);
  context.textBaseline = 'middle';
  words(context, name, 0, -3, Math.min(74, (height * 1.7) / Math.max(3, name.length)), { color: '#fff' });
  return canvas;
}

// ---------------------------------------------------------------------------
// 2. The map. `pins` are the places of the three years, in its own units.
// ---------------------------------------------------------------------------
export function paintMap(pins, [wide, tall]) {
  const [width, height] = [1240, 860];
  const [canvas, context] = board(width, height, '#f6e7ca');
  const roll = dice(23);
  const place = ([x, y]) => [(x / wide + 0.5) * width, (0.5 - y / tall) * height];
  const river = new Path2D('M-60 604C190 470 330 812 610 660C840 536 770 330 1310 424');
  // How far a point is from the river, to keep the houses dry
  const dry = (x, y) => {
    context.lineWidth = 128;
    return !context.isPointInStroke(river, x, y);
  };

  const blob = (x, y, radius) => {
    const path = new Path2D();
    for (let i = 0; i <= 48; i += 1) {
      const angle = (i / 48) * TAU;
      const reach = radius * (1 + 0.14 * Math.sin(angle * 3 + x) + 0.08 * Math.sin(angle * 5 + y));
      path.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach * 0.78);
    }
    return path;
  };
  const parks = [[196, 214, 150], [930, 690, 186], [664, 150, 104]].map((park) => [blob(...park), park]);

  // Blocks, with their houses
  const tones = ['#fbf0d8', '#f9ecd0', '#fdf3df', '#f7e4cf'];
  for (let row = 0; row < 12; row += 1) {
    for (let column = 0; column < 17; column += 1) {
      const [x, y] = [column * 76 - 8 + (row % 2) * 9, row * 76 - 10];
      context.fillStyle = tones[Math.floor(roll(0, 4))];
      context.beginPath();
      context.roundRect(x, y, 66, 66, 5);
      context.fill();
      for (let i = 0; i < 4; i += 1) {
        if (roll() < 0.3) continue;
        const [across, down] = [x + 7 + (i % 2) * 28, y + 7 + Math.floor(i / 2) * 28];
        if (!dry(across + 11, down + 11)) continue;
        const [long, deep] = [roll(15, 24), roll(14, 23)];
        context.fillStyle = 'rgba(150, 96, 60, .24)';
        context.fillRect(across + 2, down + 3, long, deep);
        context.fillStyle = ['#efcfae', '#f0d7bb', '#f3c9bd', '#ead4b6'][Math.floor(roll(0, 4))];
        context.fillRect(across, down, long, deep);
      }
    }
  }

  // Parks, with a path and their trees
  parks.forEach(([path, [x, y, radius]]) => {
    context.fillStyle = '#c9dda9';
    context.fill(path);
    context.strokeStyle = '#a9c587';
    context.lineWidth = 4;
    context.stroke(path);
    context.save();
    context.clip(path);
    context.strokeStyle = '#eef0cf';
    context.lineWidth = 8;
    context.beginPath();
    context.ellipse(x + 10, y + 4, radius * 0.56, radius * 0.34, 0.3, 0, TAU);
    context.stroke();
    for (let i = 0; i < 34; i += 1) {
      const [a, b, size] = [x + roll(-1, 1) * radius, y + roll(-0.8, 0.8) * radius, roll(7, 13)];
      context.fillStyle = 'rgba(66, 92, 48, .28)';
      context.beginPath();
      context.arc(a + 3, b + 4, size, 0, TAU);
      context.fill();
      context.fillStyle = i % 6 ? ['#9cc27a', '#8ab56b', '#aacd86'][i % 3] : '#f3a5c4';
      context.beginPath();
      context.arc(a, b, size, 0, TAU);
      context.fill();
      context.fillStyle = 'rgba(255, 255, 255, .3)';
      context.beginPath();
      context.arc(a - size * 0.3, b - size * 0.32, size * 0.42, 0, TAU);
      context.fill();
    }
    context.restore();
  });

  // The river, from its banks to its light
  context.lineCap = 'round';
  [['#d9c59b', 92], ['#8fc5d6', 80], ['#a8d6e2', 62], ['#bfe3ea', 26]].forEach(([color, wideness]) => {
    context.strokeStyle = color;
    context.lineWidth = wideness;
    context.stroke(river);
  });
  context.strokeStyle = 'rgba(255, 255, 255, .8)';
  context.lineWidth = 3;
  [[150, 582], [330, 654], [520, 700], [724, 584], [886, 440], [1050, 398]].forEach(([x, y]) => {
    context.stroke(new Path2D(`M${x} ${y}q9 -9 18 0t18 0t18 0`));
  });

  // Avenues, the edge first and then the white
  const avenues = [
    'M-20 372C300 356 520 402 760 330S1120 236 1270 250', 'M404 -20C420 240 372 520 430 880', 'M812 -20C790 260 862 560 800 880',
    'M-20 120C220 96 330 40 520 -20', 'M1096 -20C1064 300 1108 600 1078 880', 'M-20 772C300 740 640 800 1270 742', 'M112 880C120 660 60 440 96 240',
  ].map((line) => new Path2D(line));
  [['#d6bd8e', 20], ['#fffaf0', 14]].forEach(([color, wideness]) => {
    context.strokeStyle = color;
    context.lineWidth = wideness;
    avenues.forEach((avenue) => context.stroke(avenue));
  });
  // The train
  const train = new Path2D('M-20 846C260 900 420 760 640 838S1010 820 1270 640');
  context.strokeStyle = '#a58a7c';
  context.lineWidth = 9;
  context.stroke(train);
  context.strokeStyle = '#fff6ea';
  context.lineWidth = 5;
  context.setLineDash([16, 14]);
  context.lineCap = 'butt';
  context.stroke(train);
  context.setLineDash([]);

  // The way of the three years
  const [a, b, c] = pins.map(place);
  const way = new Path2D(`M${a}C${[a[0] + 110, a[1] - 230, b[0] - 180, b[1] + 160, ...b]}C${[b[0] + 146, b[1] - 134, c[0] - 206, c[1] + 74, ...c]}`);
  context.lineCap = 'round';
  context.strokeStyle = 'rgba(255, 250, 240, .92)';
  context.lineWidth = 23;
  context.stroke(way);
  context.strokeStyle = '#d5156c';
  context.lineWidth = 12;
  context.setLineDash([25, 24]);
  context.stroke(way);
  context.setLineDash([]);
  [a, b, c].forEach(([x, y]) => {
    [['#fffaf0', 25], ['#d5156c', 18], ['#fffaf0', 8]].forEach(([color, radius]) => {
      context.fillStyle = color;
      context.beginPath();
      context.arc(x, y, radius, 0, TAU);
      context.fill();
    });
  });
  // Little signs with the name of each year
  [['año uno', a], ['año dos', b], ['año tres', c]].forEach(([name, [x, y]]) => {
    context.font = SERIF.replace('{}', 66);
    const long = context.measureText(name).width + 44;
    context.save();
    context.shadowColor = 'rgba(96, 40, 40, .4)';
    context.shadowBlur = 10;
    context.shadowOffsetY = 4;
    context.fillStyle = '#fffaf1';
    context.beginPath();
    context.roundRect(x - long / 2, y + 42, long, 76, 38);
    context.fill();
    context.restore();
    words(context, name, x - 3, y + 98, 66);
  });

  // Compass
  context.save();
  context.translate(1128, 726);
  context.fillStyle = 'rgba(255, 250, 240, .9)';
  context.beginPath();
  context.arc(0, 0, 70, 0, TAU);
  context.fill();
  context.strokeStyle = PLUM;
  context.lineWidth = 3;
  context.stroke();
  for (let i = 0; i < 8; i += 1) {
    const long = i % 2 ? 34 : 60;
    ['#d5156c', PLUM].forEach((color, side) => {
      context.fillStyle = i % 2 ? ['#efb7c9', '#c78fa9'][side] : color;
      context.beginPath();
      context.moveTo(0, -long);
      context.lineTo(side ? 10 : -10, -10);
      context.lineTo(0, 0);
      context.fill();
    });
    context.rotate(TAU / 8);
  }
  context.restore();

  // Its frame, like the ones of an atlas
  context.strokeStyle = '#fffaf0';
  context.lineWidth = 44;
  context.strokeRect(0, 0, width, height);
  context.strokeStyle = PLUM;
  context.lineWidth = 3;
  context.strokeRect(22, 22, width - 44, height - 44);
  context.lineWidth = 7;
  context.setLineDash([42, 42]);
  context.strokeRect(14, 14, width - 28, height - 28);
  context.setLineDash([]);
  grain(context, 61, 2600, 0.08);

  // The folds catch some light on one side and lose it on the other.
  const crease = (x0, y0, x1, y1, flip) => {
    const light = context.createLinearGradient(x0, y0, x1, y1);
    const [dark, clear] = ['rgba(104, 56, 40, .3)', 'rgba(255, 255, 255, .46)'];
    [[0, 'rgba(104, 56, 40, 0)'], [0.49, flip ? dark : clear], [0.51, flip ? clear : dark], [1, 'rgba(255, 255, 255, 0)']]
      .forEach(([at, color]) => light.addColorStop(at, color));
    context.fillStyle = light;
  };
  [1, 2, 3].forEach((fold) => {
    const x = (fold * width) / 4;
    crease(x - 64, 0, x + 64, 0, fold % 2);
    context.fillRect(x - 64, 0, 128, height);
  });
  crease(0, height / 2 - 22, 0, height / 2 + 22, 0);
  context.globalAlpha = 0.6;
  context.fillRect(0, height / 2 - 22, width, 44);
  return canvas;
}

// ---------------------------------------------------------------------------
// 3. The jar
// ---------------------------------------------------------------------------
export function paintCork() {
  const [canvas, context] = board(512, 160, '#d4a26c');
  const roll = dice(7);
  for (let i = 0; i < 1500; i += 1) {
    context.fillStyle = roll() < 0.55 ? `rgba(124, 74, 36, ${roll(0.08, 0.36)})` : `rgba(255, 226, 184, ${roll(0.1, 0.42)})`;
    context.beginPath();
    context.ellipse(roll(0, 512), roll(0, 160), roll(1.5, 7), roll(1, 4), roll(0, 3), 0, TAU);
    context.fill();
  }
  // Its pores
  for (let i = 0; i < 90; i += 1) {
    const [x, y, long] = [roll(0, 512), roll(0, 160), roll(3, 13)];
    context.fillStyle = 'rgba(255, 230, 196, .5)';
    context.fillRect(x, y + 2, long, 2);
    context.fillStyle = `rgba(84, 44, 20, ${roll(0.4, 0.8)})`;
    context.fillRect(x, y, long, roll(1.4, 3.4));
  }
  return canvas;
}

export function paintTwine() {
  const [canvas, context] = board(32, 32, '#f1dcbb');
  context.lineWidth = 5;
  [['rgba(140, 92, 52, .5)', 0], ['rgba(255, 252, 240, .9)', 8]].forEach(([color, slide]) => {
    context.strokeStyle = color;
    context.beginPath();
    [-32, -16, 0, 16, 32].forEach((x) => {
      context.moveTo(x + slide, 36);
      context.lineTo(x + slide + 26, -4);
    });
    context.stroke();
  });
  return canvas;
}

export function paintNote() {
  const [canvas, context] = board(96, 128, '#fff');
  context.fillStyle = 'rgba(110, 60, 90, .3)';
  [26, 40, 54, 68].forEach((y, i) => context.fillRect(14, y, [66, 58, 68, 34][i], 3.5));
  drawHeart(context, 66, 100, 0.26, { fill: 'rgba(214, 24, 108, .8)' });
  const shade = context.createLinearGradient(0, 0, 96, 0);
  [[0, 0], [0.47, 0.16], [0.5, 0.36], [0.53, 0.06], [1, 0]].forEach(([at, alpha]) => shade.addColorStop(at, `rgba(90, 40, 70, ${alpha})`));
  context.fillStyle = shade;
  context.fillRect(0, 0, 96, 128);
  return canvas;
}

export function paintLabel() {
  const [canvas, context] = board(768, 450, '#fff6e6');
  grain(context, 17, 1500, 0.06);
  darkEdges(context, 'rgba(170, 110, 70, .26)', 36);
  context.strokeStyle = RASPBERRY;
  frameLine(context, [25, 25, 718, 400], 4, 9);
  frameLine(context, [42, 42, 684, 366], 4, 3);
  // The corners go in.
  [[25, 25], [743, 25], [25, 425], [743, 425]].forEach(([x, y]) => {
    context.fillStyle = '#fff6e6';
    context.beginPath();
    context.arc(x, y, 40, 0, TAU);
    context.fill();
    context.lineWidth = 6;
    context.beginPath();
    context.arc(x, y, 40, 0, TAU);
    context.stroke();
    drawHeart(context, x + (x < 384 ? 8 : -8), y + (y < 225 ? 9 : -5), 0.26, { fill: RASPBERRY });
  });
  words(context, 'Ábreme', 378, 236, 176);
  context.strokeStyle = RASPBERRY;
  context.lineCap = 'round';
  context.lineWidth = 4;
  context.stroke(new Path2D('M190 326C230 304 262 348 326 326M442 326C506 304 538 348 578 326'));
  drawHeart(context, 384, 330, 1.02, { fill: '#e0227c' });
  return canvas;
}

// ---------------------------------------------------------------------------
// 4. Today
// ---------------------------------------------------------------------------
export function paintToday() {
  const [canvas, context] = board(640, 820);
  const light = context.createLinearGradient(0, 0, 640, 820);
  [[0, '#fff5f9'], [0.5, '#ffdfec'], [1, '#ffc0da']].forEach(([at, color]) => light.addColorStop(at, color));
  context.fillStyle = light;
  context.fillRect(0, 0, 640, 820);
  for (let row = 0; row < 24; row += 1) {
    for (let column = 0; column < 19; column += 1) {
      drawHeart(context, column * 36 + (row % 2) * 18, row * 36, 0.09, { fill: 'rgba(240, 92, 156, .2)' });
    }
  }
  const glow = context.createRadialGradient(320, 330, 20, 320, 330, 300);
  glow.addColorStop(0, 'rgba(255, 255, 255, .95)');
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  context.fillStyle = glow;
  context.fillRect(0, 0, 640, 820);
  drawHeart(context, 320, 332, 4.1, { stroke: '#e0227c', width: 11, dash: [22, 25] });
  words(context, 'Hoy', 314, 656, 186);
  return canvas;
}

// ---------------------------------------------------------------------------
// 5. The words on the heart, from big to small. They stand out: the side of the
//    letters goes first, and then their white face.
// ---------------------------------------------------------------------------
export function paintWords(context, lines) {
  const { width, height } = context.canvas;
  context.clearRect(0, 0, width, height);
  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  let y = 0;
  lines.forEach(({ text, size, serif, gap = 0 }) => {
    y += gap + size * (serif ? 0.86 : 0.8);
    context.font = (serif ? SERIF : BLACK).replace('{}', size);
    context.letterSpacing = serif ? '0px' : `${size * -0.035}px`;
    const fits = Math.min(1, (width * 0.93) / context.measureText(text).width);
    const thick = Math.max(3, Math.round(size * (serif ? 0.03 : 0.055)));
    context.save();
    context.translate(width / 2, y);
    context.scale(fits, fits);
    context.shadowColor = 'rgba(110, 0, 70, .8)';
    context.shadowBlur = 18;
    context.shadowOffsetY = 6;
    for (let i = thick; i > 0; i -= 1) {
      const part = i / thick;
      context.fillStyle = `rgb(${255 - 95 * part}, ${120 - 116 * part}, ${198 - 92 * part})`;
      context.fillText(text, i * 0.35, i);
      context.shadowColor = 'transparent';
    }
    const face = context.createLinearGradient(0, -size * 0.74, 0, size * 0.06);
    face.addColorStop(0, '#fff');
    face.addColorStop(0.55, '#fff');
    face.addColorStop(1, '#ffe3f1');
    context.fillStyle = face;
    context.fillText(text, 0, 0);
    context.restore();
  });
}

// ---------------------------------------------------------------------------
// 6. Light. A heart that opens like a ring in the water, when it is touched
// ---------------------------------------------------------------------------
export function paintWave() {
  const [canvas, context] = board(512, 512);
  [['rgba(255, 60, 172, .42)', 17, 26], ['rgba(255, 236, 247, .95)', 6, 8]].forEach(([color, width, blur]) => {
    context.save();
    context.shadowColor = color;
    context.shadowBlur = blur;
    drawHeart(context, 256, 262, 5, { stroke: color, width });
    context.restore();
  });
  return canvas;
}

// The clear air behind the heart, and the shadow it leaves on the wall
export function paintAir() {
  const [canvas, context] = board(512, 512);
  const spot = (x, y, radius, stops) => {
    const light = context.createRadialGradient(x, y, 0, x, y, radius);
    stops.forEach(([at, color]) => light.addColorStop(at, color));
    context.fillStyle = light;
    context.fillRect(0, 0, 512, 512);
  };
  spot(256, 248, 250, [[0, 'rgba(255, 246, 251, .95)'], [0.45, 'rgba(255, 236, 246, .72)'], [0.75, 'rgba(255, 224, 239, .26)'], [1, 'rgba(255, 217, 233, 0)']]);
  spot(270, 290, 190, [[0, 'rgba(150, 0, 92, .62)'], [0.62, 'rgba(196, 10, 120, .42)'], [0.82, 'rgba(214, 30, 134, .16)'], [1, 'rgba(230, 40, 140, 0)']]);
  return canvas;
}
