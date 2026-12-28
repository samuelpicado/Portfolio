import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { crafted } from './craft.js';
import { dice } from '../../comun/dice.js';
import { board } from '../../lobby/lobby-paint.js';
import { paintGround } from '../map-paint.js';

const SIZE = 1024;
const TAU = Math.PI * 2;
const MASK = 72;

export const CLOUDS = `
        float chance(vec2 at) { return fract(sin(dot(at, vec2(41.3, 289.1))) * 4375.85); }
        float rough(vec2 at) {
          vec2 cell = floor(at);
          vec2 part = fract(at);
          part = part * part * (3.0 - 2.0 * part);
          return mix(mix(chance(cell), chance(cell + vec2(1.0, 0.0)), part.x), mix(chance(cell + vec2(0.0, 1.0)), chance(cell + 1.0), part.x), part.y);
        }
        vec3 overcast(vec2 land, float clock) {
          vec2 drift = land * vec2(0.21, 0.27) + vec2(clock * 0.045, clock * 0.012);
          float cover = smoothstep(0.52, 0.78, rough(drift) * 0.72 + rough(drift * 2.3 + 7.0) * 0.28);
          return mix(vec3(1.0), vec3(0.9, 0.885, 0.95), cover);
        }`;

function wrapped(context, x, y, reach, draw) {
  [-SIZE, 0, SIZE].forEach((a) => [-SIZE, 0, SIZE].forEach((b) => {
    if (x + a < -reach || x + a > SIZE + reach || y + b < -reach || y + b > SIZE + reach) return;
    context.save();
    context.translate(x + a, y + b);
    draw();
    context.restore();
  }));
}

function paintCoast() {
  const [canvas, context] = board(SIZE, SIZE, '#ffeecb');
  const roll = dice(23);
  context.lineWidth = 1;
  for (let i = 0; i < SIZE; i += 8) {
    context.strokeStyle = i % 16 ? 'rgba(214, 160, 96, .16)' : 'rgba(255, 255, 255, .34)';
    context.beginPath();
    context.moveTo(0, i + 0.5);
    context.lineTo(SIZE, i + 0.5);
    context.moveTo(i + 0.5, 0);
    context.lineTo(i + 0.5, SIZE);
    context.stroke();
  }
  context.lineCap = 'round';
  for (let row = 0; row < 8; row += 1) {
    context.strokeStyle = row % 2 ? 'rgba(120, 190, 210, .55)' : 'rgba(255, 255, 255, .9)';
    context.lineWidth = row % 2 ? 5 : 7;
    context.setLineDash([18, 13]);
    context.beginPath();
    for (let x = 0; x <= SIZE; x += 16) context[x ? 'lineTo' : 'moveTo'](x, 64 + row * 128 + Math.sin((x / SIZE) * TAU * 4 + row * 1.9) * 15);
    context.stroke();
  }
  context.setLineDash([]);
  for (let i = 0; i < 46; i += 1) {
    const [x, y, size, turn, kind] = [roll(0, SIZE), roll(0, SIZE), roll(9, 17), roll(0, TAU), roll()];
    wrapped(context, x, y, 30, () => {
      context.rotate(turn);
      if (kind < 0.4) {
        context.fillStyle = ['#ffb0c4', '#ffd0a8', '#d9c2ff'][i % 3];
        context.beginPath();
        context.arc(0, 0, size, Math.PI, 0);
        context.lineTo(0, size * 0.7);
        context.fill();
        context.strokeStyle = 'rgba(255, 255, 255, .85)';
        context.lineWidth = 2;
        [-0.6, 0, 0.6].forEach((a) => {
          context.beginPath();
          context.moveTo(0, size * 0.6);
          context.lineTo(Math.sin(a) * size * 0.92, -Math.cos(a) * size * 0.92);
          context.stroke();
        });
      } else {
        context.fillStyle = kind < 0.7 ? 'rgba(226, 178, 112, .5)' : 'rgba(255, 255, 255, .8)';
        context.beginPath();
        context.ellipse(0, 0, size * 0.5, size * 0.34, 0, 0, TAU);
        context.fill();
      }
    });
  }
  return canvas;
}

function paintNotebook() {
  const [canvas, context] = board(SIZE, SIZE, '#fffaf0');
  const roll = dice(77);
  context.strokeStyle = 'rgba(126, 176, 226, .42)';
  context.lineWidth = 2;
  for (let i = 0; i < SIZE; i += 32) {
    context.beginPath();
    context.moveTo(0, i + 1);
    context.lineTo(SIZE, i + 1);
    context.moveTo(i + 1, 0);
    context.lineTo(i + 1, SIZE);
    context.stroke();
  }
  context.strokeStyle = 'rgba(255, 120, 160, .6)';
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(160, 0);
  context.lineTo(160, SIZE);
  context.stroke();
  const inks = ['#e8357f', '#4d9fd8', '#ff9a3d', '#45ae97', '#9b6fd0'];
  const doodles = [
    (size) => {
      for (let i = 0; i <= 10; i += 1) {
        const reach = i % 2 ? size * 0.45 : size;
        context[i ? 'lineTo' : 'moveTo'](Math.sin((i / 10) * TAU) * reach, -Math.cos((i / 10) * TAU) * reach);
      }
    },
    (size) => { for (let t = 0; t <= 1; t += 0.02) context[t ? 'lineTo' : 'moveTo'](Math.cos(t * TAU * 3) * size * t, Math.sin(t * TAU * 3) * size * t); },
    (size) => {
      context.moveTo(0, size * 0.8);
      context.bezierCurveTo(-size * 1.5, -size * 0.3, -size * 0.6, -size * 1.3, 0, -size * 0.35);
      context.bezierCurveTo(size * 0.6, -size * 1.3, size * 1.5, -size * 0.3, 0, size * 0.8);
    },
    (size) => { for (let i = 0; i <= 12; i += 1) context[i ? 'lineTo' : 'moveTo']((i / 6 - 1) * size * 1.4, i % 2 ? -size * 0.4 : size * 0.4); },
    (size) => {
      context.moveTo(-size, size * 0.2);
      context.quadraticCurveTo(0, -size, size, 0);
      context.moveTo(size * 0.5, -size * 0.35);
      context.lineTo(size, 0);
      context.lineTo(size * 0.5, size * 0.3);
    },
    (size) => {
      context.arc(0, 0, size * 0.5, 0, TAU);
      for (let i = 0; i < 8; i += 1) {
        const turn = (i / 8) * TAU;
        context.moveTo(Math.cos(turn) * size * 0.7, Math.sin(turn) * size * 0.7);
        context.lineTo(Math.cos(turn) * size, Math.sin(turn) * size);
      }
    },
  ];
  context.lineCap = 'round';
  context.lineJoin = 'round';
  const taken = [];
  for (let turn = 0; turn < 300 && taken.length < 26; turn += 1) {
    const [x, y, size, lean] = [roll(0, SIZE), roll(0, SIZE), roll(26, 48), roll(-0.5, 0.5)];
    const isFree = taken.every(([a, b]) => Math.hypot(Math.min(Math.abs(a - x), SIZE - Math.abs(a - x)), Math.min(Math.abs(b - y), SIZE - Math.abs(b - y))) > 128);
    if (!isFree) continue;
    const i = taken.push([x, y]);
    wrapped(context, x, y, 80, () => {
      context.rotate(lean);
      context.strokeStyle = inks[i % inks.length];
      context.globalAlpha = 0.62;
      context.lineWidth = 6;
      context.beginPath();
      doodles[i % doodles.length](size);
      context.stroke();
    });
  }
  return canvas;
}

function paintNight() {
  const [canvas, context] = board(SIZE, SIZE, '#cfb6f0');
  const roll = dice(311);
  const cell = SIZE / 8;
  for (let row = 0; row < 8; row += 1) {
    for (let column = 0; column < 8; column += 1) {
      context.fillStyle = ['#d7c1f4', '#c9aeed', '#dcc8f6', '#c6b0f0'][Math.floor(roll(0, 4))];
      context.beginPath();
      context.roundRect(column * cell + 7, row * cell + 7, cell - 14, cell - 14, 22);
      context.fill();
    }
  }
  const dots = Array.from({ length: 34 }, () => [roll(0, SIZE), roll(0, SIZE), roll(4, 10)]);
  context.strokeStyle = 'rgba(255, 255, 255, .6)';
  context.lineWidth = 2.5;
  context.setLineDash([7, 9]);
  dots.forEach(([x, y], i) => {
    const near = dots.slice(i + 1).filter(([a, b]) => Math.hypot(a - x, b - y) < 190).slice(0, 1);
    near.forEach(([a, b]) => {
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(a, b);
      context.stroke();
    });
  });
  context.setLineDash([]);
  dots.forEach(([x, y, size], i) => wrapped(context, x, y, 16, () => {
    context.fillStyle = i % 4 ? '#ffffff' : '#ffe08a';
    context.beginPath();
    for (let k = 0; k <= 8; k += 1) {
      const reach = k % 2 ? size * 0.4 : size * 1.4;
      context.lineTo(Math.sin((k / 8) * TAU) * reach, -Math.cos((k / 8) * TAU) * reach);
    }
    context.fill();
  }));
  return canvas;
}

function zoneMask(plan) {
  const { edges, wide, zoneGaps } = plan;
  const deep = edges.near - edges.far;
  const bytes = new Uint8Array(MASK * MASK * 4);
  for (let row = 0; row < MASK; row += 1) {
    for (let column = 0; column < MASK; column += 1) {
      const gaps = zoneGaps(edges.left + (wide * (column + 0.5)) / MASK, edges.near - (deep * (row + 0.5)) / MASK);
      for (let zone = 0; zone < gaps.length; zone += 1) {
        let others = Infinity;
        for (let k = 0; k < gaps.length; k += 1) if (k !== zone && gaps[k] < others) others = gaps[k];
        bytes[(row * MASK + column) * 4 + zone] = Math.max(0, Math.min(255, 127.5 + (others - gaps[zone]) * 60));
      }
    }
  }
  const mask = new THREE.DataTexture(bytes, MASK, MASK);
  mask.minFilter = THREE.LinearFilter;
  mask.magFilter = THREE.LinearFilter;
  mask.needsUpdate = true;
  return mask;
}

export function createGround(kit, plan, tile, clock, sky) {
  const { edges, wide } = plan;
  const has = new Set(plan.zones);
  const paint = [paintGround, paintCoast, paintNotebook, paintNight].map((draw, zone) => (has.has(zone) || !zone ? draw() : undefined));
  const sheets = paint.map((canvas) => {
    if (!canvas) return undefined;
    const texture = kit.toTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    return texture;
  });
  const mask = zoneMask(plan);
  const uniforms = {
    coast: { value: sheets[1] ?? sheets[0] }, notebook: { value: sheets[2] ?? sheets[0] }, night: { value: sheets[3] ?? sheets[0] },
    clock, sky, mask: { value: mask }, frame: { value: new THREE.Vector4(edges.left, edges.near, wide, edges.near - edges.far) },
  };
  const material = new THREE.MeshLambertMaterial({ map: sheets[0] });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D coast;
        uniform sampler2D notebook;
        uniform sampler2D night;
        uniform sampler2D mask;
        uniform vec4 frame;
        uniform float clock;
        uniform float sky;
        ${CLOUDS}`)
      .replace('#include <map_fragment>', `
        vec2 land = vec2(vMapUv.x, -vMapUv.y) * ${tile.toFixed(1)};
        vec2 spot = vec2((land.x - frame.x) / frame.z, (frame.y - land.y) / frame.w);
        float torn = (rough(land * 1.1) - 0.5) * 0.5 + (rough(land * 5.0) - 0.5) * 0.12 + (rough(land * 17.0) - 0.5) * 0.05;
        vec4 near = (texture2D(mask, spot) - 0.5) * 4.25;
        near += torn * vec4(1.0, -1.0, 1.0, -1.0);
        vec2 stepX = dFdx(vMapUv);
        vec2 stepY = dFdy(vMapUv);
        float level = near.w;
        vec3 own = textureGrad(night, vMapUv, stepX, stepY).rgb;
        if (near.z > level) { level = near.z; own = textureGrad(notebook, vMapUv, stepX, stepY).rgb; }
        if (near.y > level) { level = near.y; own = textureGrad(coast, vMapUv, stepX, stepY).rgb; }
        if (near.x > level) { level = near.x; own = textureGrad(map, vMapUv, stepX, stepY).rgb; }
        vec4 rest = near;
        float second = -9.0;
        if (rest.x < level) second = max(second, rest.x);
        if (rest.y < level) second = max(second, rest.y);
        if (rest.z < level) second = max(second, rest.z);
        if (rest.w < level) second = max(second, rest.w);
        float gap = level - second;
        float soft = fwidth(gap) + 0.004;
        float shade = smoothstep(0.62, 0.2, gap) * 0.2;
        own = mix(own * (1.0 - shade), vec3(1.0, 0.985, 0.97), 1.0 - smoothstep(0.17 - soft, 0.17 + soft, gap));
        own *= mix(vec3(1.0), overcast(land, clock), sky);
        diffuseColor.rgb *= own;`);
  };
  material.customProgramCacheKey = () => 'mapa-suelo';
  material.userData.extra = [...sheets.slice(1).filter(Boolean), mask];
  return crafted(material, { size: 1.15, depth: 0.42, rim: 0, isPaper: true });
}
