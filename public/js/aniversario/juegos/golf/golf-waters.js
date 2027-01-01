import { chaos } from '../base/model-parts.js';
import { TAU, THREE } from '../base/table-set.js';
import { blank } from '../base/table-stage.js';
import { fillOf } from './golf-grass.js';

const RIPPLES = `
float drift(vec2 p) { return sin(p.x * 1.7 + sin(p.y * 1.9 + tide * 0.7) * 1.2 + tide * 0.8) * sin(p.y * 2.1 + sin(p.x * 1.6 - tide * 0.5) * 1.3 - tide * 0.6); }
float net(vec2 p) {
  float a = drift(p * 2.6);
  float b = drift(p.yx * 3.7 + 4.0);
  return pow(1.0 - abs(a * 0.6 + b * 0.4), 9.0);
}`;
const PALETTES = {
  pool: [[0.03, 0.29, 0.47], [0.12, 0.56, 0.66], [0.42, 0.62, 0.6], [0.93, 1, 1]],
  sea: [[0.02, 0.36, 0.5], [0.16, 0.66, 0.68], [0.46, 0.66, 0.6], [1, 1, 0.96]],
  lake: [[0.05, 0.56, 0.6], [0.3, 0.82, 0.76], [0.5, 0.6, 0.5], [0.95, 1, 0.9]],
  river: [[0.04, 0.3, 0.36], [0.16, 0.54, 0.52], [0.5, 0.62, 0.54], [0.95, 1, 1]],
  ditch: [[0.16, 0.13, 0.06], [0.36, 0.31, 0.16], [0.3, 0.3, 0.2], [0.72, 0.66, 0.46]],
};
const rgb = (values) => `vec3(${values.map((value) => value.toFixed(3)).join(', ')})`;
const outlineOf = (spots) => new THREE.Shape(spots.map(({ x, y }) => new THREE.Vector2(x, y)));
const areaOf = (spots) => {
  const { left, right, low, high } = spots.reduce((all, { x, y }) => ({ left: Math.min(all.left, x), right: Math.max(all.right, x), low: Math.min(all.low, y), high: Math.max(all.high, y) }), { left: 99, right: -99, low: 99, high: -99 });
  return new THREE.Vector4((left + right) / 2, (low + high) / 2, (right - left) / 2, (high - low) / 2);
};
function flooded(stage, key, uniforms, body, options = {}) {
  const material = stage.keep(new THREE.MeshLambertMaterial({ color: '#ffffff', ...options }));
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    const names = Object.entries(uniforms).map(([name, { value }]) => `uniform ${typeof value === 'number' ? 'float' : value.isVector4 ? 'vec4' : 'vec2'} ${name};`).join('\n');
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSpot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position.xy;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vSpot;\n${names}\n${RIPPLES}`).replace('#include <color_fragment>', `#include <color_fragment>\n${body}`);
  };
  material.customProgramCacheKey = () => `golf ${key}`;
  return material;
}

export function waterOf(stage, { spots }, tide, look = 'pool') {
  const [deep, shallow, shine, foam] = PALETTES[look];
  const material = flooded(stage, `water ${look}`, { tide, area: { value: areaOf(spots) } }, `
    vec2 away = area.zw - abs(vSpot - area.xy);
    float shore = 1.0 - smoothstep(0.0, 0.34, min(away.x, away.y));
    float glint = net(vSpot * 1.3);
    vec3 water = mix(${rgb(deep)}, ${rgb(shallow)}, clamp(shore * 0.8 + drift(vSpot * 1.4) * 0.1 + 0.1, 0.0, 1.0));
    water += ${rgb(shine)} * glint * 0.5;
    water = mix(water, ${rgb(foam)}, smoothstep(0.86, 0.99, shore + sin(tide * 1.1 + (vSpot.x + vSpot.y) * 9.0) * 0.03) * 0.42);
    diffuseColor.rgb = water;`);
  return { geometry: new THREE.ShapeGeometry(outlineOf(spots)), material };
}

export function surfOf(stage, tide, wide, deep) {
  const material = flooded(stage, 'surf', { tide }, `
    float line = 0.13 * sin(vSpot.x * 1.3 + 1.0) + 0.06 * sin(vSpot.x * 2.9) + sin(tide * 0.66 + vSpot.x * 0.24) * 0.11;
    float deep = vSpot.y - line;
    float crest = sin(vSpot.y * 5.2 - tide * 1.1 + drift(vSpot * 0.9) * 1.6);
    vec3 water = mix(vec3(0.3, 0.78, 0.74), vec3(0.03, 0.42, 0.58), smoothstep(0.0, 1.5, deep));
    water += vec3(0.42, 0.6, 0.54) * net(vSpot * 1.1) * 0.5;
    water = mix(water, vec3(1.0, 1.0, 0.98), smoothstep(0.84, 1.0, crest) * smoothstep(0.1, 0.5, deep) * 0.42);
    float lace = smoothstep(0.1, 0.04, deep + drift(vSpot * vec2(5.0, 3.0)) * 0.03);
    water = mix(water, vec3(1.0, 1.0, 0.98), lace * 0.92);
    float wet = smoothstep(-0.46, -0.1, deep);
    diffuseColor.rgb = mix(vec3(0.42, 0.3, 0.16), water, smoothstep(0.0, 0.012, deep));
    diffuseColor.a = mix(wet * 0.34, 0.97, smoothstep(0.0, 0.012, deep));`, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const plane = new THREE.PlaneGeometry(wide, deep);
  plane.translate(0, deep / 2 - 0.7, 0);
  return { geometry: plane, material };
}

const STREAMS = {
  sea: `
    float foam = smoothstep(0.62, 0.95, sin(along * 7.0 + drift(vSpot * 2.2) * 2.4) * 0.5 + 0.5) * smoothstep(-0.2, 0.7, drift(vec2(along * 1.5, aside * 5.0)));
    vec3 color = mix(vec3(0.04, 0.44, 0.58), vec3(0.2, 0.72, 0.74), drift(vec2(along, aside) * 1.6) * 0.3 + 0.4);
    color += vec3(0.4, 0.55, 0.5) * net(vec2(along, aside) * 1.5) * 0.45;
    color = mix(color, vec3(1.0, 1.0, 0.97), foam * 0.55);
    color = mix(color, vec3(1.0, 1.0, 0.97), smoothstep(0.1, 0.0, edge + sin(along * 9.0) * 0.014) * 0.85);`,
  crowd: `
    float row = fract(along * 1.9 - abs(aside) * 1.3);
    float mark = smoothstep(0.08, 0.16, row) * smoothstep(0.5, 0.42, row) * smoothstep(0.02, 0.07, edge);
    vec3 color = mix(vec3(0.06, 0.06, 0.13), vec3(0.11, 0.1, 0.22), smoothstep(0.06, 0.0, abs(fract(along * 7.6) - 0.5) - 0.4));
    vec3 neon = mix(vec3(0.16, 0.86, 0.9), vec3(1.0, 0.72, 0.2), 0.5 + 0.5 * sin(tide * 2.0 + along * 0.6));
    color = mix(color, neon, mark);
    color = mix(color, vec3(0.72, 0.72, 0.84), smoothstep(0.045, 0.03, edge));`,
  chocolate: `
    float swirl = drift(vec2(along * 1.1, aside * 2.6)) * 0.5 + 0.5;
    vec3 color = mix(vec3(0.17, 0.075, 0.035), vec3(0.34, 0.165, 0.08), swirl);
    color = mix(color, vec3(0.56, 0.32, 0.18), smoothstep(0.72, 0.98, drift(vec2(along * 1.7 + 2.0, aside * 4.2)) * 0.5 + 0.5) * 0.7);
    color += vec3(0.62, 0.5, 0.4) * net(vec2(along * 0.8, aside * 1.2)) * 0.35;
    color = mix(color, vec3(0.45, 0.24, 0.125), smoothstep(0.07, 0.02, edge));`,
};
const PACE = { sea: 0.62, crowd: 0.46, chocolate: 0.42 };
export function streamOf({ stage, root, tide }, { spots, push, look }) {
  const size = Math.hypot(...push);
  const way = { value: new THREE.Vector2(push[0] / size, push[1] / size) };
  const middle = areaOf(spots);
  const isLit = look === 'crowd';
  const material = flooded(stage, `stream ${look}`, { tide, way, area: { value: middle } }, `
    vec2 from = vSpot - area.xy;
    vec2 away = area.zw - abs(from);
    float edge = min(away.x + step(1.4, area.z) * 9.0, away.y);
    float along = dot(from, way) - tide * ${PACE[look].toFixed(2)};
    float aside = dot(from, vec2(-way.y, way.x));
    ${STREAMS[look]}
    diffuseColor.rgb = color;`, isLit ? { emissive: '#ffffff', emissiveIntensity: 1 } : {});
  if (isLit) {
    const dress = material.onBeforeCompile;
    material.onBeforeCompile = (shader, renderer) => {
      dress(shader, renderer);
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = diffuseColor.rgb * 0.62;');
    };
  }
  stage.add(new THREE.ShapeGeometry(outlineOf(spots)), material, { parent: root, at: [0, 0, 0.0045], casts: false });
}

function paintIce() {
  return blank(1024, 1024, (brush, wide) => {
    const some = chaos(41);
    brush.fillStyle = '#a9d2ec';
    brush.fillRect(0, 0, wide, wide);
    for (let i = 0; i < 40; i += 1) {
      const [x, y, reach] = [some(0, wide), some(0, wide), some(90, 260)];
      const soft = brush.createRadialGradient(x, y, 0, x, y, reach);
      soft.addColorStop(0, i % 2 ? 'rgba(222, 242, 252, .5)' : 'rgba(104, 168, 214, .45)');
      soft.addColorStop(1, 'rgba(255, 255, 255, 0)');
      brush.fillStyle = soft;
      brush.fillRect(0, 0, wide, wide);
    }
    brush.lineCap = 'round';
    for (let i = 0; i < 90; i += 1) {
      const [x, y, reach, from] = [some(0, wide), some(0, wide), some(60, 420), some(0, TAU)];
      brush.strokeStyle = i % 4 ? 'rgba(255, 255, 255, .75)' : 'rgba(104, 160, 204, .55)';
      brush.lineWidth = some(1.4, 3.4);
      brush.beginPath();
      brush.arc(x, y, reach, from, from + some(0.4, 1.4));
      brush.stroke();
    }
  });
}
export function iceOf({ stage, root }, ice) {
  const { envMap } = stage.coats.gold;
  const map = stage.painting('golf ice', paintIce);
  map.offset.set(0.5, 0.5);
  const skin = stage.keep(stage.kit.shiny({
    map, vertexColors: true, color: '#ffffff', roughness: 0.16, clearcoat: 0.5, clearcoatRoughness: 0.1, envMap, envMapIntensity: 0.16,
  }));
  stage.add(fillOf(ice, 4, (away) => { const tone = 0.8 + 0.2 * Math.min(1, away / 0.12); return [tone, tone, tone]; }, (away) => 0.001 + 0.0035 * Math.min(1, away / 0.05)), skin, { parent: root, casts: false });
}
