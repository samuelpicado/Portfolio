import * as THREE from '../../../../assets/librerias/three.module.min.js';

const SIDE = 256;
const TAU = Math.PI * 2;
const grains = {};

function dice(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

function strokes(many, long, thick, roll) {
  const canvas = document.createElement('canvas');
  canvas.width = SIDE;
  canvas.height = SIDE;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.fillStyle = '#808080';
  context.fillRect(0, 0, SIDE, SIDE);
  context.lineCap = 'round';
  for (let i = 0; i < many; i += 1) {
    const [x, y, turn, bend] = [roll() * SIDE, roll() * SIDE, roll() * TAU, (roll() - 0.5) * long];
    const reach = long * (0.5 + roll());
    const [dx, dy] = [Math.cos(turn) * reach, Math.sin(turn) * reach];
    context.strokeStyle = roll() > 0.5 ? 'rgba(255, 255, 255, .3)' : 'rgba(0, 0, 0, .26)';
    context.lineWidth = thick * (0.6 + roll() * 0.8);
    [-SIDE, 0, SIDE].forEach((a) => [-SIDE, 0, SIDE].forEach((b) => {
      if (Math.abs(x + a - SIDE / 2) > SIDE / 2 + long * 2 || Math.abs(y + b - SIDE / 2) > SIDE / 2 + long * 2) return;
      context.beginPath();
      context.moveTo(x + a, y + b);
      context.quadraticCurveTo(x + a + dx / 2 + bend, y + b + dy / 2 - bend, x + a + dx, y + b + dy);
      context.stroke();
    }));
  }
  return context.getImageData(0, 0, SIDE, SIDE).data;
}

function grainMap(isPaper) {
  const name = isPaper ? 'paper' : 'felt';
  if (grains[name]) return grains[name];
  const roll = dice(4021);
  const drawn = isPaper ? strokes(700, 7, 0.8, roll) : strokes(3600, 11, 1.1, roll);
  const tall = Float32Array.from({ length: SIDE * SIDE }, (_, i) => drawn[i * 4] + (isPaper ? (roll() - 0.5) * 26 : 0));
  const heightAt = (x, y) => tall[((y + SIDE) % SIDE) * SIDE + ((x + SIDE) % SIDE)];
  const slope = (x, y, dx, dy) => [-1, 0, 1].reduce((sum, k) => sum + (heightAt(x + dx + dy * k, y + dy + dx * k) - heightAt(x - dx + dy * k, y - dy + dx * k)) * (k ? 0.25 : 0.5), 0);
  const streaks = Array.from({ length: SIDE }, () => roll());
  const all = new Uint8Array(SIDE * SIDE * 4);
  for (let y = 0; y < SIDE; y += 1) {
    for (let x = 0; x < SIDE; x += 1) {
      const i = (y * SIDE + x) * 4;
      const [a, b] = [(x / SIDE) * TAU, (y / SIDE) * TAU];
      const bent = x + 9 * Math.sin(b) + 4 * Math.sin(b * 2 + a);
      const ring = 0.5 + 0.5 * Math.sin((bent / SIDE) * TAU * 9 + Math.sin(b * 3) * 0.6);
      const streak = streaks[((Math.round(bent) % SIDE) + SIDE) % SIDE];
      all[i] = Math.min(255, Math.max(0, tall[y * SIDE + x]));
      all[i + 1] = 255 * Math.min(1, 0.16 + ring ** 2.4 * 0.52 + streak * 0.3);
      all[i + 2] = Math.min(255, Math.max(0, 127.5 + slope(x, y, 1, 0)));
      all[i + 3] = Math.min(255, Math.max(0, 127.5 + slope(x, y, 0, 1)));
    }
  }
  const grain = new THREE.DataTexture(all, SIDE, SIDE);
  Object.assign(grain, {
    wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true,
  });
  grains[name] = grain;
  return grain;
}

export function crafted(material, { size = 0.5, depth = 0.34, rim = 0.42, isPaper = false } = {}) {
  const uniforms = {
    grain: { value: grainMap(isPaper) }, craft: { value: new THREE.Vector3(1 / size, depth, rim) },
  };
  const before = material.onBeforeCompile;
  const name = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMade;\nvarying vec3 vMadeTurn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMade = position;\nvMadeTurn = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vMade;
        varying vec3 vMadeTurn;
        uniform sampler2D grain;
        uniform vec3 craft;
        float relief = 0.5;
        vec2 madeBump = vec2(0.0);`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 madeSide = abs(vMadeTurn);
        vec3 madeX = dFdx(vMade) * craft.x;
        vec3 madeY = dFdy(vMade) * craft.x;
        vec3 madeAt = vMade * craft.x;
        bool madeTop = madeSide.y > madeSide.x && madeSide.y > madeSide.z;
        bool madeWall = madeSide.x > madeSide.z;
        vec2 madeSpot = madeTop ? madeAt.xz : madeWall ? madeAt.zy : madeAt.xy;
        vec2 madeOver = madeTop ? madeX.xz : madeWall ? madeX.zy : madeX.xy;
        vec2 madeUp = madeTop ? madeY.xz : madeWall ? madeY.zy : madeY.xy;
        vec4 fibre = textureGrad(grain, madeSpot, madeOver, madeUp);
        vec3 tone = diffuseColor.rgb;
        float most = max(tone.r, max(tone.g, tone.b));
        float range = max(0.001, most - min(tone.r, min(tone.g, tone.b)));
        float wood = step(tone.g, tone.r) * step(tone.b, tone.g) * smoothstep(0.55, 0.72, range / max(0.001, most)) * smoothstep(0.24, 0.34, (tone.g - tone.b) / range) * (1.0 - smoothstep(0.7, 0.8, tone.r));
        relief = mix(fibre.r, fibre.g, wood);
        vec2 madeRise = (fibre.ba - 0.5) * 128.0 * (1.0 - wood);
        madeBump = vec2(dot(madeRise, madeOver), dot(madeRise, madeUp));
        diffuseColor.rgb *= 1.0 + (relief - 0.5) * craft.y * (1.0 + wood * 0.9);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 madeEast = dFdx(vViewPosition);
        vec3 madeNorth = dFdy(vViewPosition);
        vec3 slantEast = cross(madeNorth, normal);
        vec3 slantNorth = cross(normal, madeEast);
        float madeArea = dot(madeEast, slantEast);
        vec3 madeSlope = sign(madeArea) * (madeBump.x * slantEast + madeBump.y * slantNorth) * 0.012 * craft.y;
        normal = normalize(max(abs(madeArea), 1e-9) * normal + madeSlope);`)
      .replace('#include <opaque_fragment>', `
        float edge = 1.0 - saturate(dot(normal, normalize(vViewPosition)));
        outgoingLight += (diffuseColor.rgb * 0.75 + 0.1) * vec3(1.0, 0.86, 0.74) * edge * edge * edge * craft.z * (0.72 + relief * 0.56);
        #include <opaque_fragment>`);
    before?.call(material, shader, renderer);
  };
  material.customProgramCacheKey = () => `${name} hecho`;
  return material;
}
