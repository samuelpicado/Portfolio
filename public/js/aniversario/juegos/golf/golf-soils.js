import { blank } from '../base/table-stage.js';
import { TAU } from '../base/table-set.js';
import { chaos } from '../base/model-parts.js';
import { FINE } from '../../comun/sharpness.js';

export const tileOf = (size, draw) => blank(size, size, (brush) => {
  const wrapped = (x, y, reach, stroke) => {
    const [across, down] = [x, y].map((at) => [0, ...(at < reach ? [size] : []), ...(at > size - reach ? [-size] : [])]);
    across.forEach((dx) => down.forEach((dy) => stroke(x + dx, y + dy)));
  };
  draw(brush, wrapped, size);
});

const LAWNS = {
  garden: { base: '#4c8a35', patches: ['96, 160, 62', '46, 104, 44'], blades: ['#2f6b2c', '#3b7a30', '#4d8f38', '#5fa541', '#74b84c', '#8cc95a', '#a5d86c'] },
  meadow: { base: '#6a9238', patches: ['168, 182, 74', '66, 118, 52'], blades: ['#3f7330', '#53862f', '#6d9c3a', '#86ad45', '#a3bd55', '#c0cb6c', '#dcd78a'] },
  straw: { base: '#b08a45', patches: ['214, 176, 96', '128, 104, 48'], blades: ['#7d6330', '#96783a', '#b08f47', '#c6a557', '#d9bb6b', '#e9d086', '#f5e3a8'] },
};
function paintLawn(name) {
  const { base, patches, blades } = LAWNS[name];
  const size = FINE > 2048 ? 1536 : 1024;
  return tileOf(size, (brush, wrapped) => {
    const some = chaos(41);
    const unit = size / 1024;
    brush.fillStyle = base;
    brush.fillRect(0, 0, size, size);
    for (let i = 0; i < 190; i += 1) {
      const reach = some(40, 130) * unit;
      const tone = patches[(i + 1) % 2];
      wrapped(some(0, size), some(0, size), reach, (x, y) => {
        const glow = brush.createRadialGradient(x, y, 0, x, y, reach);
        glow.addColorStop(0, `rgba(${tone}, .2)`);
        glow.addColorStop(1, `rgba(${tone}, 0)`);
        brush.fillStyle = glow;
        brush.fillRect(x - reach, y - reach, reach * 2, reach * 2);
      });
    }
    brush.lineCap = 'round';
    for (let i = 0; i < 15000; i += 1) {
      const layer = i / 15000;
      const [long, lean, bend] = [some(11, 25) * unit, some(-0.75, 0.75), some(-0.5, 0.5)];
      brush.strokeStyle = blades[Math.min(6, Math.floor(layer * 5.2 + some(0, 1.9)))];
      brush.globalAlpha = 0.5 + layer * 0.45;
      brush.lineWidth = some(1.3, 2.7) * unit;
      wrapped(some(0, size), some(0, size), 30 * unit, (x, y) => {
        brush.beginPath();
        brush.moveTo(x, y);
        brush.quadraticCurveTo(x + Math.sin(lean) * long * 0.5, y - Math.cos(lean) * long * 0.5, x + Math.sin(lean + bend) * long, y - Math.cos(lean + bend) * long);
        brush.stroke();
      });
    }
    brush.globalAlpha = 1;
  });
}

export function paintTurf() {
  const size = FINE > 2048 ? 1024 : 768;
  return tileOf(size, (brush, wrapped) => {
    const some = chaos(17);
    const unit = size / 1024;
    brush.fillStyle = '#e4ebe0';
    brush.fillRect(0, 0, size, size);
    brush.lineCap = 'round';
    for (let i = 0; i < 26000; i += 1) {
      const light = Math.round(some(186, 255));
      brush.strokeStyle = `rgb(${light - 8}, ${light}, ${light - 16})`;
      brush.globalAlpha = 0.62;
      brush.lineWidth = some(1.7, 3.2) * unit;
      const [long, lean] = [some(5, 12) * unit, some(-0.6, 0.6)];
      wrapped(some(0, size), some(0, size), 14 * unit, (x, y) => {
        brush.beginPath();
        brush.moveTo(x, y);
        brush.lineTo(x + Math.sin(lean) * long, y - Math.cos(lean) * long);
        brush.stroke();
      });
    }
    brush.globalAlpha = 1;
  });
}

const SANDS = { base: '#efd8a4', low: 'rgba(176, 132, 74, .3)', high: 'rgba(255, 246, 214, .5)', grains: ['#fff3d0', '#d9b878', '#c49a5c', '#fbe6b4', '#b98d54'] };
const MUDS = { base: '#74502f', low: 'rgba(48, 30, 16, .45)', high: 'rgba(176, 134, 90, .4)', grains: ['#8f6a42', '#5c3d22', '#4b301a', '#a37c50', '#6b4a2b'] };
function paintSand(tone = SANDS) {
  const size = FINE > 2048 ? 1024 : 768;
  return tileOf(size, (brush, wrapped) => {
    const some = chaos(29);
    brush.fillStyle = tone.base;
    brush.fillRect(0, 0, size, size);
    brush.lineWidth = size / 62;
    for (let row = 0; row < 12; row += 1) {
      const y = ((row + 0.5) / 12) * size;
      [[0, tone.low], [size / 58, tone.high]].forEach(([shift, color]) => {
        brush.strokeStyle = color;
        brush.beginPath();
        for (let i = 0; i <= 48; i += 1) {
          const x = (i / 48) * size;
          brush[i ? 'lineTo' : 'moveTo'](x, y + shift + Math.sin((i / 48) * TAU * 2 + row * 1.7) * size * 0.012 + Math.sin((i / 48) * TAU * 5 + row) * size * 0.004);
        }
        brush.stroke();
      });
    }
    for (let i = 0; i < 26000; i += 1) {
      brush.fillStyle = tone.grains[Math.floor(some(0, 5))];
      brush.globalAlpha = some(0.25, 0.8);
      const wide = (some(0.8, 2.2) * size) / 1024;
      wrapped(some(0, size), some(0, size), 4, (x, y) => brush.fillRect(x, y, wide, wide));
    }
    brush.globalAlpha = 1;
  });
}

const spray = (brush, wrapped, some, size, count, colors, [from, to], [low, high] = [0.3, 0.9]) => {
  for (let i = 0; i < count; i += 1) {
    brush.fillStyle = colors[Math.floor(some(0, colors.length))];
    brush.globalAlpha = some(low, high);
    const wide = (some(from, to) * size) / 1024;
    wrapped(some(0, size), some(0, size), wide, (x, y) => {
      brush.beginPath();
      brush.arc(x, y, wide, 0, TAU);
      brush.fill();
    });
  }
  brush.globalAlpha = 1;
};
const clouds = (brush, wrapped, some, size, count, tones, [from, to], force = 0.25) => {
  for (let i = 0; i < count; i += 1) {
    const reach = (some(from, to) * size) / 1024;
    const tone = tones[i % tones.length];
    wrapped(some(0, size), some(0, size), reach, (x, y) => {
      const glow = brush.createRadialGradient(x, y, 0, x, y, reach);
      glow.addColorStop(0, `rgba(${tone}, ${force})`);
      glow.addColorStop(1, `rgba(${tone}, 0)`);
      brush.fillStyle = glow;
      brush.fillRect(x - reach, y - reach, reach * 2, reach * 2);
    });
  }
};
const fine = (most) => (FINE > 2048 ? most : Math.round(most * 0.68));

function paintSnow() {
  const size = fine(1024);
  return tileOf(size, (brush, wrapped) => {
    const some = chaos(61);
    brush.fillStyle = '#e6eef8';
    brush.fillRect(0, 0, size, size);
    clouds(brush, wrapped, some, size, 90, ['176, 200, 232', '255, 255, 255'], [60, 190], 0.34);
    spray(brush, wrapped, some, size, 5200, ['#ffffff', '#d3e1f4', '#c4d6ee'], [0.7, 1.9], [0.3, 0.8]);
    spray(brush, wrapped, some, size, 260, ['#ffffff'], [1.8, 2.9], [0.9, 1]);
  });
}
function paintFloor() {
  const size = fine(1536);
  return tileOf(size, (brush, wrapped) => {
    const some = chaos(73);
    const unit = size / 1024;
    brush.fillStyle = '#3a3a4e';
    brush.fillRect(0, 0, size, size);
    clouds(brush, wrapped, some, size, 70, ['86, 84, 118', '30, 30, 46'], [60, 200], 0.3);
    spray(brush, wrapped, some, size, 9000, ['#5a5974', '#2b2b3c', '#6d6b88'], [0.6, 1.5], [0.2, 0.6]);
    for (let i = 0; i < 2; i += 1) {
      const at = (i + 0.5) * size * 0.5;
      [[at, 0, 5 * unit, size], [0, at, size, 5 * unit]].forEach(([x, y, wide, tall]) => {
        brush.fillStyle = 'rgba(18, 18, 30, .75)';
        brush.fillRect(x, y, wide, tall);
        brush.fillStyle = 'rgba(150, 148, 190, .28)';
        brush.fillRect(x + (wide < tall ? wide : 0), y + (wide < tall ? 0 : tall), wide < tall ? 2 * unit : wide, wide < tall ? tall : 2 * unit);
      });
    }
    brush.lineCap = 'round';
    for (let i = 0; i < 120; i += 1) {
      brush.strokeStyle = i % 3 ? 'rgba(160, 158, 196, .12)' : 'rgba(14, 14, 24, .3)';
      brush.lineWidth = some(1, 3) * unit;
      const [long, lean] = [some(20, 90) * unit, some(0, TAU)];
      wrapped(some(0, size), some(0, size), 90 * unit, (x, y) => {
        brush.beginPath();
        brush.moveTo(x, y);
        brush.lineTo(x + Math.cos(lean) * long, y + Math.sin(lean) * long);
        brush.stroke();
      });
    }
  });
}
function paintForest() {
  const size = fine(1536);
  return tileOf(size, (brush, wrapped) => {
    const some = chaos(83);
    const unit = size / 1024;
    brush.fillStyle = '#5f4a30';
    brush.fillRect(0, 0, size, size);
    clouds(brush, wrapped, some, size, 110, ['104, 122, 52', '60, 42, 28', '142, 104, 58'], [50, 150], 0.34);
    brush.lineCap = 'round';
    const needles = ['#3d2c1c', '#7c5a33', '#96703f', '#b58a4e', '#6f7a36', '#8a9844'];
    for (let i = 0; i < 9000; i += 1) {
      brush.strokeStyle = needles[Math.floor(some(0, needles.length))];
      brush.globalAlpha = some(0.35, 0.85);
      brush.lineWidth = some(1.2, 2.4) * unit;
      const [long, lean] = [some(8, 24) * unit, some(0, TAU)];
      wrapped(some(0, size), some(0, size), 26 * unit, (x, y) => {
        brush.beginPath();
        brush.moveTo(x, y);
        brush.lineTo(x + Math.cos(lean) * long, y + Math.sin(lean) * long);
        brush.stroke();
      });
    }
    const leaves = ['#c9772d', '#d99a3c', '#a9482a', '#8d9a3d', '#e0b654', '#7a4b2a'];
    for (let i = 0; i < 520; i += 1) {
      const [long, lean] = [some(8, 17) * unit, some(0, TAU)];
      const color = leaves[Math.floor(some(0, leaves.length))];
      wrapped(some(0, size), some(0, size), 20 * unit, (x, y) => {
        brush.save();
        brush.translate(x, y);
        brush.rotate(lean);
        brush.globalAlpha = 0.4;
        brush.fillStyle = '#1f140b';
        brush.beginPath();
        brush.ellipse(2 * unit, 3 * unit, long, long * 0.48, 0, 0, TAU);
        brush.fill();
        brush.globalAlpha = 0.95;
        brush.fillStyle = color;
        brush.beginPath();
        brush.moveTo(-long, 0);
        brush.quadraticCurveTo(0, -long * 0.85, long, 0);
        brush.quadraticCurveTo(0, long * 0.85, -long, 0);
        brush.fill();
        brush.strokeStyle = 'rgba(255, 236, 190, .5)';
        brush.lineWidth = 1.3 * unit;
        brush.beginPath();
        brush.moveTo(-long * 0.9, 0);
        brush.lineTo(long * 0.9, 0);
        brush.stroke();
        brush.restore();
      });
    }
    brush.globalAlpha = 1;
  });
}
function paintMoon() {
  const size = fine(1536);
  return tileOf(size, (brush, wrapped) => {
    const some = chaos(97);
    brush.fillStyle = '#9d9cad';
    brush.fillRect(0, 0, size, size);
    clouds(brush, wrapped, some, size, 90, ['196, 194, 212', '110, 110, 134'], [50, 180], 0.32);
    spray(brush, wrapped, some, size, 15000, ['#c9c8d6', '#7b7a8e', '#b2b1c2', '#8c8b9e'], [0.6, 1.9], [0.25, 0.75]);
    for (let i = 0; i < 46; i += 1) {
      const reach = (some(6, 34) * size) / 1024;
      wrapped(some(0, size), some(0, size), reach * 1.4, (x, y) => {
        const bowl = brush.createRadialGradient(x + reach * 0.3, y + reach * 0.3, reach * 0.1, x, y, reach);
        bowl.addColorStop(0, 'rgba(176, 175, 194, .85)');
        bowl.addColorStop(0.85, 'rgba(92, 91, 114, .8)');
        bowl.addColorStop(1, 'rgba(92, 91, 114, 0)');
        brush.fillStyle = bowl;
        brush.beginPath();
        brush.arc(x, y, reach, 0, TAU);
        brush.fill();
        brush.strokeStyle = 'rgba(232, 231, 244, .7)';
        brush.lineWidth = reach * 0.16;
        brush.beginPath();
        brush.arc(x, y, reach * 1.02, Math.PI * 0.95, Math.PI * 1.8);
        brush.stroke();
      });
    }
  });
}
function paintCream() {
  const size = fine(1024);
  return tileOf(size, (brush, wrapped) => {
    const some = chaos(109);
    const unit = size / 1024;
    brush.fillStyle = '#f7e7c6';
    brush.fillRect(0, 0, size, size);
    clouds(brush, wrapped, some, size, 60, ['255, 249, 232', '232, 204, 154'], [70, 200], 0.4);
    brush.lineCap = 'round';
    for (let i = 0; i < 46; i += 1) {
      const [reach, from] = [some(40, 120) * unit, some(0, TAU)];
      wrapped(some(0, size), some(0, size), reach * 1.1, (x, y) => [['rgba(208, 172, 116, .3)', 3], ['rgba(255, 253, 244, .75)', -3]].forEach(([color, shift]) => {
        brush.strokeStyle = color;
        brush.lineWidth = 7 * unit;
        brush.beginPath();
        brush.arc(x + shift * unit, y + shift * unit, reach, from, from + 1.7);
        brush.stroke();
      }));
    }
    const sugar = ['#e24a3b', '#f6b32c', '#2aa7a0', '#3f8fd8', '#ffffff', '#f2803c', '#7cb342'];
    for (let i = 0; i < 300; i += 1) {
      const [long, lean] = [some(8, 13) * unit, some(0, TAU)];
      const color = sugar[i % sugar.length];
      wrapped(some(0, size), some(0, size), 20 * unit, (x, y) => [['rgba(120, 82, 40, .35)', 2.6], [color, 0]].forEach(([tone, shift]) => {
        brush.strokeStyle = tone;
        brush.lineWidth = 6.4 * unit;
        brush.beginPath();
        brush.moveTo(x - Math.cos(lean) * long + shift * unit, y - Math.sin(lean) * long + shift * unit);
        brush.lineTo(x + Math.cos(lean) * long + shift * unit, y + Math.sin(lean) * long + shift * unit);
        brush.stroke();
      }));
    }
  });
}

const GREENISH = (swell) => [1.02 + swell * 0.16, 1 + swell * 0.09, 0.92 - swell * 0.06];
const EVEN = (swell) => [1 + swell * 0.08, 1 + swell * 0.08, 1 + swell * 0.07];
export const SOILS = {
  garden: { paint: () => paintLawn('garden'), tile: 2, toneAt: GREENISH },
  meadow: { paint: () => paintLawn('meadow'), tile: 2, toneAt: GREENISH },
  straw: { paint: () => paintLawn('straw'), tile: 2, toneAt: EVEN },
  sand: { paint: () => paintSand(), tile: 1.7, toneAt: EVEN },
  snow: { paint: paintSnow, tile: 2.4, toneAt: EVEN },
  floor: { paint: paintFloor, tile: 2.2, toneAt: EVEN },
  forest: { paint: paintForest, tile: 2.3, toneAt: EVEN },
  moon: { paint: paintMoon, tile: 3.1, toneAt: EVEN },
  cream: { paint: paintCream, tile: 2.1, toneAt: EVEN },
  mud: { paint: () => paintSand(MUDS), tile: 1, toneAt: EVEN },
};
