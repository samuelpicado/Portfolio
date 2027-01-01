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
  const heightAt = (x, y) => tall[(y & (SIDE - 1)) * SIDE + (x & (SIDE - 1))];
  const rise = (x, y, dx, dy, k) => heightAt(x + dx + dy * k, y + dy + dx * k) - heightAt(x - dx + dy * k, y - dy + dx * k);
  const slope = (x, y, dx, dy) => rise(x, y, dx, dy, -1) * 0.25 + rise(x, y, dx, dy, 0) * 0.5 + rise(x, y, dx, dy, 1) * 0.25;
  const streaks = Array.from({ length: SIDE }, () => roll());
  const all = new Uint8Array(SIDE * SIDE * 4);
  for (let y = 0; y < SIDE; y += 1) {
    const b = (y / SIDE) * TAU;
    const [sway, wave] = [9 * Math.sin(b), Math.sin(b * 3) * 0.6];
    for (let x = 0; x < SIDE; x += 1) {
      const i = (y * SIDE + x) * 4;
      const bent = x + sway + 4 * Math.sin(b * 2 + (x / SIDE) * TAU);
      const ring = 0.5 + 0.5 * Math.sin((bent / SIDE) * TAU * 9 + wave);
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

const CLOTH = `
        cloth = int(vWeave.z + 0.5);
        vec2 yarn = vWeave.xy;
        vec2 loose = fwidth(yarn);
        float fuzz = cloth == 5 ? 0.17 : cloth == 4 ? 0.2 : cloth == 2 || cloth == 6 ? 0.55 : cloth == 3 ? 0.7 : cloth > 7 ? 0.0 : 1.0;
        relief = mix(0.5, relief, fuzz);
        madeBump *= fuzz;
        if (cloth == 1) {
          float band = abs(fract(yarn.x) - 0.5) * 2.0;
          float blur = loose.x * 1.7;
          float dyed = mix(smoothstep(0.52 - blur, 0.52 + blur, band), 0.48, smoothstep(0.28, 0.62, loose.x));
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.27, 0.42, 0.74), dyed);
        } else if (cloth == 2 || cloth == 6) {
          float twill = sin((yarn.x + yarn.y) * 6.2832) * (1.0 - smoothstep(0.2, 0.5, max(loose.x, loose.y)));
          float wash = texture2D(grain, vec2(yarn.x * 0.021, yarn.y * 0.0032)).r - 0.5;
          float slub = texture2D(grain, vec2(yarn.x * 0.09, yarn.y * 0.012)).r - 0.5;
          diffuseColor.rgb *= 1.0 + twill * 0.09 + wash * 0.5 + slub * 0.34;
          if (cloth == 6) {
            vec2 fine = yarn * 0.62 / exp2(max(0.0, ceil(log2(max(loose.x, loose.y) * 1.7))));
            vec2 cell = floor(fine);
            luck = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
            vec2 aside = fract(fine) - 0.5 - (vec2(luck, fract(luck * 57.0)) - 0.5) * 0.62;
            float wide = 0.09 + 0.16 * fract(luck * 91.0);
            float soft = max(fwidth(fine.x), 0.02) * 0.9;
            gem = smoothstep(wide + soft, wide - soft, length(aside)) * step(0.36, luck);
            diffuseColor.rgb = mix(diffuseColor.rgb * 1.08, vec3(0.84, 0.92, 1.0), gem * 0.8);
          }
        } else if (cloth == 3) {
          float rib = sin(yarn.x * 6.2832) * (1.0 - smoothstep(0.18, 0.45, loose.x));
          diffuseColor.rgb *= 1.0 + rib * 0.055;
        } else if (cloth == 4) {
          float lock = texture2D(grain, vec2(yarn.x * 0.11 + 0.13, yarn.y * 0.02)).r - 0.5;
          float hairs = texture2D(grain, vec2(yarn.x * 0.42, yarn.y * 0.035 + 0.4)).r - 0.5;
          diffuseColor.rgb *= 1.0 + lock * 0.9 + hairs * 0.62;
        } else if (cloth == 7) {
          vec2 hole = fract(yarn + vec2(0.5 * mod(floor(yarn.y), 2.0), 0.0)) - 0.5;
          float worn = max(loose.x, loose.y);
          diffuseColor.rgb *= 1.0 - 0.3 * mix(smoothstep(0.32 + worn, 0.32 - worn, length(hole)), 0.32, smoothstep(0.3, 0.6, worn));
        }`;
const SHINE = `
        vec3 seen = normalize(vViewPosition);
        #if NUM_DIR_LIGHTS > 0
          vec3 lamp = directionalLights[0].direction;
        #else
          vec3 lamp = vec3(-0.4, 0.8, 0.45);
        #endif
        vec3 half3 = normalize(lamp + seen);
        if (cloth == 4) {
          vec3 fall = (viewMatrix * vec4(0.0, -1.0, 0.0, 0.0)).xyz;
          vec3 lay = normalize(fall - normal * dot(fall, normal) + vec3(1e-4) + normal * (relief - 0.5) * 0.9);
          float slip = dot(lay, half3);
          float band = max(0.0, 1.0 - slip * slip);
          float lit = saturate(dot(normal, lamp) * 1.4 + 0.2);
          outgoingLight += (diffuseColor.rgb * 0.9 + 0.012) * (pow(band, 60.0) * 0.5 + pow(band, 14.0) * 0.16) * lit;
        } else if (cloth == 6) {
          float flash = pow(0.5 + 0.5 * sin(luck * 91.0 + dot(normal, vec3(19.0, 27.0, 13.0)) + dot(seen, vec3(61.0, 47.0, 23.0))), 9.0);
          outgoingLight += gem * vec3(0.92, 0.97, 1.0) * (0.12 + flash * 1.5);
        } else if (cloth == 8) {
          outgoingLight += vec3(1.0, 0.96, 0.92) * (pow(saturate(dot(normal, half3)), 70.0) * 0.8 + pow(1.0 - saturate(dot(normal, seen)), 3.0) * 0.12);
        } else if (cloth == 9) {
          vec3 bounced = reflect(-seen, normal);
          float sky = smoothstep(-0.35, 0.1, bounced.y) * 0.5 + smoothstep(0.3, 0.75, bounced.y) * 0.75;
          outgoingLight = diffuseColor.rgb * (0.34 + sky) + pow(saturate(dot(normal, half3)), 40.0) * 0.9;
        }`;

export function crafted(material, { size = 0.5, depth = 0.34, rim = 0.42, isPaper = false, isTailored = false, hasWood = true } = {}) {
  const uniforms = {
    grain: { value: grainMap(isPaper) }, craft: { value: new THREE.Vector3(1 / size, depth, rim) },
  };
  const before = material.onBeforeCompile;
  const name = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vMade;\nvarying vec3 vMadeTurn;${isTailored ? '\nattribute vec3 weave;\nvarying vec3 vWeave;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvMade = position;\nvMadeTurn = normal;${isTailored ? '\nvWeave = weave;' : ''}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vMade;
        varying vec3 vMadeTurn;
        uniform sampler2D grain;
        uniform vec3 craft;
        float relief = 0.5;
        vec2 madeBump = vec2(0.0);
        ${isTailored ? 'varying vec3 vWeave;\nint cloth = 0;\nfloat gem = 0.0;\nfloat luck = 0.0;' : ''}`)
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
        ${isTailored || !hasWood ? 'wood = 0.0;' : ''}
        relief = mix(fibre.r, fibre.g, wood);
        vec2 madeRise = (fibre.ba - 0.5) * 128.0 * (1.0 - wood);
        madeBump = vec2(dot(madeRise, madeOver), dot(madeRise, madeUp));
        ${isTailored ? CLOTH : ''}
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
        outgoingLight += (diffuseColor.rgb * 0.75 + 0.1) * vec3(1.0, 0.86, 0.74) * edge * edge * edge * craft.z * (0.72 + relief * 0.56)${isTailored ? ' * (cloth > 7 ? 0.2 : cloth == 4 ? 0.45 : 1.0)' : ''};
        ${isTailored ? SHINE : ''}
        #include <opaque_fragment>`);
    before?.call(material, shader, renderer);
  };
  material.customProgramCacheKey = () => `${name} hecho${isTailored ? ' cosido' : ''}`;
  return material;
}
