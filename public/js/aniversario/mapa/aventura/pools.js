import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { cord, slab } from '../../lobby/lobby-kit.js';
import { crafted } from './craft.js';
import { tailored } from './pair-tailor.js';
import { placed, stitch } from './seams.js';
import { ball, ring, rod, TAU } from './shapes.js';
import { CLOUDS } from './world-ground.js';

const WAVES = 6;
const PACE = 0.95;
const FLAPS = 7;
const ROWS = 17;
const COLS = 6;
const CROSSES = 5;
const TIP = 0.02;
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (t) => t * t * (3 - 2 * t);
const mix = (from, to, t) => from + (to - from) * t;
const pop = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2);
const chance = (seed) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};

const NOISE = `
  float luck(vec2 at) { return fract(sin(dot(at, vec2(41.3, 289.1))) * 4375.85); }
  float soft(vec2 at) {
    vec2 cell = floor(at);
    vec2 part = fract(at);
    part = part * part * (3.0 - 2.0 * part);
    return mix(mix(luck(cell), luck(cell + vec2(1.0, 0.0)), part.x), mix(luck(cell + vec2(0.0, 1.0)), luck(cell + 1.0), part.x), part.y);
  }`;

function createWater(reach) {
  const uniforms = {
    clock: { value: 0 }, reach: { value: reach }, waves: { value: Array.from({ length: WAVES }, () => new THREE.Vector4(0, 0, 9, 0)) },
    hull: { value: new THREE.Vector4(0, 0, 1, 0) }, girth: { value: new THREE.Vector3(1, 0.4, 0) },
  };
  const material = new THREE.MeshLambertMaterial({ color: '#ffffff', polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        #define WAVES ${WAVES}
        uniform vec4 waves[WAVES];
        uniform float clock;
        attribute float rim;
        varying float vRim;
        varying vec2 vSpot;
        varying float vHeave;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vRim = rim;
        vSpot = position.xz;
        float heave = 0.012 * sin(clock * 1.7 + position.x * 3.1 + position.z * 1.3) + 0.009 * sin(clock * 2.3 - position.z * 4.3);
        for (int i = 0; i < WAVES; i++) {
          vec4 wave = waves[i];
          float off = distance(position.xz, wave.xy) - wave.z * ${PACE.toFixed(2)};
          heave += wave.w * exp(-wave.z * 1.5) * cos(off * 9.0) * exp(-off * off * 5.0) * 0.075;
        }
        vHeave = heave;
        transformed.y += max(heave, -0.006) * (1.0 - smoothstep(0.86, 1.0, rim));`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        #define WAVES ${WAVES}
        uniform vec4 waves[WAVES];
        uniform float clock;
        uniform float reach;
        uniform vec4 hull;
        uniform vec3 girth;
        varying float vRim;
        varying vec2 vSpot;
        varying float vHeave;
        float gleam = 0.0;
        ${NOISE}
        vec2 cells(vec2 at) {
          vec2 cell = floor(at);
          vec2 part = fract(at);
          vec2 near = vec2(8.0);
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
            vec2 step2 = vec2(float(x), float(y));
            float seed = luck(cell + step2);
            vec2 spot = step2 + 0.5 + 0.38 * vec2(sin(clock * 0.9 + seed * 40.0), cos(clock * 0.8 + seed * 71.0)) - part;
            float far = dot(spot, spot);
            if (far < near.x) near = vec2(far, near.x);
            else if (far < near.y) near.y = far;
          }
          return sqrt(near);
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float inner = (1.0 - vRim) * reach;
        vec3 sea = mix(vec3(0.56, 0.87, 0.9), vec3(0.16, 0.55, 0.78), smoothstep(0.02, reach * 0.42, inner));
        sea = mix(sea, vec3(0.055, 0.25, 0.56), smoothstep(reach * 0.34, reach * 0.95, inner));
        vec2 drift = vSpot + 0.05 * vec2(sin(clock * 0.7 + vSpot.y * 5.0), cos(clock * 0.6 + vSpot.x * 5.0));
        vec2 net = cells(drift * 3.1);
        float grid = net.y - net.x;
        float worn = fwidth(grid) * 1.2;
        float lace = 1.0 - smoothstep(0.045 - worn, 0.085 + worn, grid);
        sea = mix(sea, vec3(0.8, 0.96, 0.98), lace * 0.42);
        sea *= 1.0 + vHeave * 5.5;
        float foam = 0.0;
        for (int i = 0; i < WAVES; i++) {
          vec4 wave = waves[i];
          vec2 way = vSpot - wave.xy;
          float front = wave.z * ${PACE.toFixed(2)};
          float power = wave.w * exp(-wave.z * 1.35);
          for (int k = 0; k < 2; k++) {
            float ringAt = front - float(k) * 0.24;
            if (ringAt < 0.04) continue;
            float off = abs(length(way) - ringAt);
            float blur = fwidth(off) + 0.002;
            float many = floor(ringAt * 17.0) + 7.0;
            float turn = fract(atan(way.y, way.x) / 6.28318 * many + float(k) * 0.5);
            float dash = smoothstep(0.08, 0.16, turn) * smoothstep(0.78, 0.7, turn);
            float thick = 0.02 * (1.0 - float(k) * 0.25);
            foam = max(foam, (1.0 - smoothstep(thick - blur, thick + blur, off)) * dash * smoothstep(0.03, 0.22, power));
          }
        }
        float bank = atan(vSpot.y, vSpot.x);
        float scallop = abs(sin(bank * 15.0 + sin(clock * 0.6) * 0.25));
        float hem = 0.075 + 0.055 * scallop + 0.03 * (soft(vSpot * 6.0 + clock * 0.3) - 0.5) + 0.02 * sin(clock * 1.3);
        float seam = fwidth(inner) + 0.003;
        float trim = 1.0 - smoothstep(hem - seam, hem + seam, inner);
        float eyelet = length(vec2((1.0 - scallop) * 0.05, inner - hem * 0.62));
        trim *= smoothstep(0.012 - seam, 0.018 + seam, eyelet);
        foam = max(foam, trim * 0.94);
        vec2 from = vSpot - hull.xy;
        vec2 own = vec2(dot(from, hull.zw), dot(from, vec2(-hull.w, hull.z)));
        float skirt = (length(own / girth.xy) - 1.0) * girth.y;
        float froth = 0.05 + 0.05 * soft(vSpot * 9.0 + clock * 0.7);
        foam = max(foam, (1.0 - smoothstep(froth, froth + 0.02, abs(skirt))) * girth.z);
        float echo = abs(skirt - 0.17 - 0.03 * sin(clock * 1.9));
        float beat = fract(atan(own.y, own.x) * 3.2);
        foam = max(foam, (1.0 - smoothstep(0.012, 0.026, echo)) * smoothstep(0.08, 0.16, beat) * smoothstep(0.76, 0.68, beat) * girth.z * 0.85);
        sea = mix(sea, vec3(1.0, 0.99, 0.97), foam);
        vec2 spark = floor(vSpot * 11.0);
        float twinkle = luck(spark);
        gleam = step(0.9, twinkle) * pow(max(0.0, sin(clock * 2.1 + twinkle * 90.0)), 12.0) * (1.0 - smoothstep(0.05, 0.3, length(fract(vSpot * 11.0) - 0.5))) * (1.0 - foam);
        diffuseColor.rgb = sea;`)
      .replace('#include <opaque_fragment>', `outgoingLight += gleam * vec3(1.0, 0.98, 0.92) * 0.9;
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => 'mapa-charco';
  return { material, uniforms };
}

const wobble = (seed, much) => (turn) => 1 + much * (Math.sin(turn * 2 + seed) * 0.55 + Math.sin(turn * 3 + seed * 2.3) * 0.36 + Math.sin(turn * 5 + seed * 4.1) * 0.16);

function sheet(edge, { rings = 13, sides = 60 } = {}) {
  const [spots, rims, order] = [[0, 0, 0], [0], []];
  for (let row = 1; row <= rings; row += 1) {
    const part = Math.sin((row / rings) * Math.PI * 0.5) * 0.5 + (row / rings) * 0.5;
    for (let i = 0; i < sides; i += 1) {
      const turn = (i / sides) * TAU;
      spots.push(Math.cos(turn) * edge(turn) * part, 0, Math.sin(turn) * edge(turn) * part);
      rims.push(part);
      const [here, next] = [1 + (row - 1) * sides + i, 1 + (row - 1) * sides + ((i + 1) % sides)];
      if (row === 1) order.push(0, next, here);
      else order.push(here - sides, next, here, here - sides, next - sides, next);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(rims.flatMap(() => [0, 1, 0]), 3));
  geometry.setAttribute('rim', new THREE.Float32BufferAttribute(rims, 1));
  geometry.setIndex(order);
  return geometry;
}

function createStain(reach, seed, sink) {
  const edge = wobble(seed, 0.2);
  const [spots, tones, order] = [[0, sink(0, 0), 0], [0.42, 0.27, 0.17, 1], []];
  const sides = 48;
  [[0.62, 1], [0.86, 0.72], [1, 0]].forEach(([part, level], row) => {
    for (let i = 0; i < sides; i += 1) {
      const turn = (i / sides) * TAU;
      const [x, z] = [Math.cos(turn) * edge(turn) * reach * part, Math.sin(turn) * edge(turn) * reach * part];
      spots.push(x, sink(x, z), z);
      tones.push(0.42, 0.27, 0.17, level);
      const [here, next] = [1 + row * sides + i, 1 + row * sides + ((i + 1) % sides)];
      if (!row) order.push(0, next, here);
      else order.push(here - sides, next, here, here - sides, next - sides, next);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(tones, 4));
  geometry.setIndex(order);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  mesh.renderOrder = 2;
  return mesh;
}

const MARGIN = 1.03;
const blank = new THREE.DataTexture(new Uint8Array([255, 226, 178, 255]), 1, 1);
blank.needsUpdate = true;

function createTurf({ x, z, reach }) {
  const uniforms = { soil: { value: blank }, clock: { value: 0 }, plot: { value: new THREE.Vector3(x, z, reach * MARGIN) } };
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D soil;
        uniform float clock;
        uniform vec3 plot;
        ${CLOUDS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (vWeave.z > 9.5) {
          vec3 dyed = texture2D(soil, vWeave.xy).rgb;
          dyed = mix(dyed / 12.92, pow((dyed + 0.055) / 1.055, vec3(2.4)), step(0.04045, dyed));
          diffuseColor.rgb *= dyed * overcast(plot.xy + (vWeave.xy * 2.0 - 1.0) * vec2(1.0, -1.0) * plot.z, clock);
        }`);
  };
  material.customProgramCacheKey = () => 'mapa-rasgado';
  return { material: crafted(material, { size: 0.42, depth: 0.42, rim: 0.7, isTailored: true }), uniforms };
}

function cutsOf(seed) {
  const cuts = Array.from({ length: FLAPS }, (_, i) => ((i + (chance(i * 9.1 + seed) - 0.5) * 0.42) / FLAPS) * TAU);
  return [...cuts, cuts[0] + TAU];
}

function createFlaps(reach, sink, seed) {
  const cuts = cutsOf(seed);
  const spots = [];
  const order = [];
  const [tones, weave] = [[], []];
  const [white, thread] = ['#ffffff', '#fff2d8'].map((color) => new THREE.Color(color));
  const spans = cuts.slice(1).map((cut, i) => [(cut + cuts[i]) / 2, (cut - cuts[i]) / 2]);
  const add = (flap, far, aside, lift, color, cloth) => {
    spots.push({ flap, far, aside, lift });
    tones.push(color.r, color.g, color.b);
    if (cloth > 9) {
      const [way, half] = spans[flap];
      const turn = way + aside * half;
      weave.push(0.5 + (Math.cos(turn) * far) / (reach * MARGIN * 2), 0.5 - (Math.sin(turn) * far) / (reach * MARGIN * 2), cloth);
    } else weave.push(aside * far * 6 + flap, far * 6, cloth);
    return spots.length - 1;
  };
  for (let flap = 0; flap < FLAPS; flap += 1) {
    [1, -1].forEach((side) => {
      const first = spots.length;
      for (let row = 0; row <= ROWS; row += 1) {
        const far = mix(reach, TIP, row / ROWS);
        for (let k = 0; k <= COLS; k += 1) {
          const aside = (k / COLS) * 2 - 1;
          const ragged = 1 - 0.05 * chance(flap * 31 + row * 7 + Math.sign(aside)) * (Math.abs(aside) > 0.9 ? 1 : 0);
          const rim = Math.max(Math.abs(aside) ** 5, row === ROWS ? 1 : 0);
          add(flap, far, aside * ragged, side * 0.014 * (1 - rim), white, side > 0 ? 10 : 1);
        }
      }
      for (let row = 0; row < ROWS; row += 1) {
        for (let k = 0; k < COLS; k += 1) {
          const [a, b] = [first + row * (COLS + 1) + k, first + (row + 1) * (COLS + 1) + k];
          if (side > 0) order.push(a, b, a + 1, a + 1, b, b + 1);
          else order.push(a, a + 1, b, a + 1, b + 1, b);
        }
      }
    });
    for (let i = 0; i < 26; i += 1) {
      const [side, luck] = [i % 2 ? 1 : -1, chance(flap * 17 + i)];
      const far = mix(reach * 0.94, 0.12, (i + luck * 0.8) / 26);
      const [wide, long] = [0.006 / far, (0.035 + luck * 0.055) / far];
      const lean = (chance(i * 3 + flap) - 0.5) * 0.06;
      const from = add(flap, far, side * 0.97, 0.004, thread, 0);
      add(flap, far + wide * far * 2, side * 0.97, 0.004, thread, 0);
      add(flap, far + lean, side * (0.97 + long / spans[flap][1]), 0.012 + luck * 0.02, thread, 0);
      order.push(from, from + 1, from + 2, from, from + 2, from + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  const place = new THREE.BufferAttribute(new Float32Array(spots.length * 3), 3);
  place.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', place);
  geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(spots.length * 3), 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  geometry.setAttribute('weave', new THREE.Float32BufferAttribute(weave, 3));
  geometry.setIndex(order);
  const steps = 48;
  const table = Array.from({ length: FLAPS }, () => new Float32Array((steps + 1) * 4));
  const curl = (list, level, tight) => {
    let [out, up, turn] = [0, 0, 0];
    const step = reach / steps;
    for (let i = 0; i <= steps; i += 1) {
      list.set([out, up, -Math.sin(turn), Math.cos(turn)], i * 4);
      turn += level * (tight * (0.55 + 0.9 * smooth(clamp((i * step) / 0.3))) + (i * step) * 4.6) * step;
      out -= Math.cos(turn) * step;
      up += Math.sin(turn) * step;
    }
  };
  let shown = '';
  return {
    geometry,
    fold(open, swell, shiver) {
      const own = `${open.toFixed(4)} ${swell.toFixed(4)} ${swell ? shiver.toFixed(3) : 0}`;
      if (own === shown) return;
      shown = own;
      table.forEach((list, flap) => {
        const late = chance(flap * 5.3 + seed) * 0.22;
        curl(list, pop(clamp((open - late * (1 - open)) / 0.94)), 5.4 + chance(flap * 2.1 + seed) * 1.6);
      });
      spots.forEach(({ flap, far, aside, lift }, i) => {
        const [way, half] = spans[flap];
        const turn = aside * half;
        const wide = far * Math.sin(turn);
        const hinge = Math.sqrt(Math.max(0, reach * reach - wide * wide));
        const at = clamp((hinge - far * Math.cos(turn)) / reach) * steps;
        const low = Math.min(steps - 1, Math.floor(at));
        const [list, part] = [table[flap], at - low];
        const value = (k) => mix(list[low * 4 + k], list[low * 4 + 4 + k], part);
        const rise = lift + TIP * 0.5;
        const [out, up] = [hinge + value(0) - value(2) * rise, value(1) + value(3) * rise];
        const [x, z] = [Math.cos(way) * out - Math.sin(way) * wide, Math.sin(way) * out + Math.cos(way) * wide];
        const dome = clamp(1 - (x * x + z * z) / (reach * reach));
        const quake = swell * 0.02 * Math.sin(shiver * 46 + way * 3 + far * 9);
        place.setXYZ(i, x, up + sink(x, z) + swell * 0.4 * dome * dome + quake * dome, z);
      });
      place.needsUpdate = true;
      geometry.computeVertexNormals();
    },
  };
}

function createSeams(reach, sink, seed, color, ink) {
  const cuts = cutsOf(seed);
  const [list, path] = [[], []];
  for (let flap = 0; flap < FLAPS; flap += 1) {
    for (let step = 0; step < CROSSES; step += 1) {
      const k = flap % 2 ? CROSSES - 1 - step : step;
      const far = mix(reach * 0.3, reach * 0.95, (k + 0.5) / CROSSES);
      const [x, z] = [Math.cos(cuts[flap]) * far, Math.sin(cuts[flap]) * far];
      const at = (flap + step / CROSSES) / FLAPS;
      path.push([x, z]);
      [-0.8, 0.8].forEach((lean, side) => list.push({ x, z, turn: -cuts[flap] + lean, long: 0.92, lift: side * 0.012, at: at + side * 0.008 }));
    }
  }
  const around = 46;
  for (let i = 0; i < around; i += 1) {
    const turn = (i / around) * TAU;
    list.push({ x: Math.cos(turn) * reach * 1.01, z: Math.sin(turn) * reach * 1.01, turn: -turn + Math.PI / 2, long: 0.82, lift: 0, at: i / around, isRim: true });
  }
  const [shape] = stitch([-0.062, 0, 0], [0.062, 0, 0], [0, 1, 0], { thick: 0.0145, color: '#ffffff' });
  const mesh = new THREE.InstancedMesh(tailored([[shape, '#ffffff']]), ink, list.length);
  mesh.frustumCulled = false;
  const dye = new THREE.Color(color);
  list.forEach((_, i) => mesh.setColorAt(i, dye));
  const spot = new THREE.Object3D();
  let shown = -1;
  return {
    mesh,
    path(t) {
      const along = clamp(t) * (path.length - 1);
      const [a, b] = [path[Math.floor(along)], path[Math.min(path.length - 1, Math.floor(along) + 1)]];
      const part = smooth(along % 1);
      return { x: mix(a[0], b[0], part), z: mix(a[1], b[1], part), dive: Math.sin((along % 1) * Math.PI), turn: Math.atan2(a[1] - b[1], b[0] - a[0] || 0.001) };
    },
    draw(level, hem) {
      if (shown === level * 10 + hem) return;
      shown = level * 10 + hem;
      list.forEach(({ x, z, turn, long, lift, at, isRim }, i) => {
        const size = pop(clamp(isRim ? (hem - at * 0.7) / 0.3 : (level - at * 0.94) / 0.06));
        spot.position.set(x, sink(x, z) + 0.022 + lift, z);
        spot.rotation.set(0, turn, 0);
        spot.scale.set(Math.max(0.0001, size * long), Math.max(0.0001, size), Math.max(0.0001, size));
        spot.updateMatrix();
        mesh.setMatrixAt(i, spot.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

const LOOKS = [
  { thread: '#f0386f', sea: '#8fd9e6', edge: '#ff86ab' },
  { thread: '#2f6fc9', sea: '#63b6e2', edge: '#ffffff' },
];

function createMark(size, { sea, edge }, seed, tail, ink) {
  const rim = wobble(seed, 0.13);
  const at = (turn, part, y) => [Math.cos(turn) * rim(turn) * part, y, Math.sin(turn) * rim(turn) * part];
  const outline = new THREE.Shape(Array.from({ length: 60 }, (_, i) => {
    const [x, , z] = at((i / 60) * TAU, 1, 0);
    return new THREE.Vector2(x, -z);
  }));
  const ripple = (part, many, fill, look) => Array.from({ length: many }, (_, i) => {
    const [from, to] = [(i / many) * TAU, ((i + fill) / many) * TAU];
    return stitch(at(from, part, 0.062), at(to, part, 0.062), [0, 1, 0], { isLight: true, ...look });
  });
  const pad = new THREE.Mesh(tailored([
    [slab(outline, 0.05, 0.03, { segments: 2, curve: 1 }).rotateX(-Math.PI / 2), sea, [0, 0.005, 0]],
    ...ripple(0.86, 34, 0.55, { thick: 0.02, color: edge }), ...ripple(0.66, 17, 0.62, { thick: 0.019, color: '#ffffff' }), ...ripple(0.48, 11, 0.5, { thick: 0.017, color: '#d9f3fb' }),
    ...Array.from({ length: 30 }, (_, i) => stitch(at((i / 30) * TAU, 0.95, 0.055), at((i / 30) * TAU, 1.09, 0.012), [0, 1, 0], { thick: 0.022, color: edge, isLight: true })),
    ...Array.from({ length: 13 }, (_, i) => [new THREE.IcosahedronGeometry(0.075 + chance(i * 3.7 + seed) * 0.035, 2), i % 3 ? '#ffffff' : '#e3f6fc', [Math.cos((i / 13) * TAU) * 0.33, 0.075, Math.sin((i / 13) * TAU) * 0.36], [], [1, 0.72, 1]]),
  ]).scale(size, size, size), ink);
  const flag = new THREE.Mesh(tail.scale(size * 1.72, size * 1.72, size * 1.72), ink);
  flag.position.y = size * 0.04;
  flag.rotation.order = 'YXZ';
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  root.visible = false;
  [pad, flag].forEach((own) => Object.assign(own, { castShadow: true, receiveShadow: true }));
  root.add(pad, flag);
  return {
    root,
    draw({ patched, time, rest, lean, side }) {
      root.visible = patched > 0;
      if (!root.visible) return;
      const fall = clamp(patched / 0.4);
      const land = clamp((patched - 0.4) / 0.6);
      const press = Math.exp(-land * 4.6) * Math.cos(land * 13) * Math.min(1, land * 40);
      const grown = Math.min(1, patched * 7);
      root.position.y = rest + (1 - fall * fall) * 1.2;
      root.rotation.set((1 - fall) * 0.5, side * 0.5 - 0.25 + (1 - fall) * 1.8, lean * fall);
      root.scale.set(grown * (1 + press * 0.12), grown * (1 - press * 0.3), grown * (1 + press * 0.12));
      const beat = time * 1.15 + side * 1.9;
      flag.rotation.set(0.06 + Math.sin(beat) * 0.1 + press * 0.3, Math.sin(beat * 0.37) * 0.3 - root.rotation.y * 0.6, Math.sin(beat * 0.5 + 1) * 0.09);
    },
  };
}

const needleShape = () => tailored([
  [rod(0.016, 0.44, 8, 0.012), '#f2b545', [0, 0.27, 0], [], 1, ['metal']], [new THREE.ConeGeometry(0.016, 0.1, 8), '#f2b545', [0, 0, 0], [Math.PI, 0, 0], 1, ['metal']],
  [ring(0.026, 0.0095, 6, 14), '#f2b545', [0, 0.51, 0], [], [0.72, 1.35, 1], ['metal']],
]);

function createCrown(reach) {
  const [sides, rows, tips] = [176, 9, 11];
  const many = (sides + 1) * (rows + 1);
  const place = new THREE.BufferAttribute(new Float32Array(many * 3), 3);
  place.setUsage(THREE.DynamicDrawUsage);
  const [tones, order] = [[], []];
  const [low, middle, high] = [new THREE.Color('#2f8fd0'), new THREE.Color('#6fc4ea'), new THREE.Color('#e4f7fe')];
  const tone = new THREE.Color();
  for (let row = 0; row <= rows; row += 1) {
    const part = row / rows;
    for (let i = 0; i <= sides; i += 1) {
      const stripe = Math.cos((i / sides) * TAU * tips) * 0.5 + 0.5;
      tone.copy(low).lerp(middle, smooth(clamp(part * 1.7))).lerp(high, clamp(part ** 3 * (0.2 + 0.95 * stripe ** 2) + stripe ** 6 * 0.25));
      tones.push(tone.r, tone.g, tone.b, mix(0.66, 0.92, part));
      if (row === rows || i === sides) continue;
      const a = row * (sides + 1) + i;
      order.push(a, a + sides + 1, a + 1, a + 1, a + sides + 1, a + sides + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', place);
  geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(many * 3), 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(tones, 4));
  geometry.setIndex(order);
  const root = new THREE.Group();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, specular: '#ffffff', shininess: 60, emissive: '#5fb8e0', emissiveIntensity: 0.1 }));
  const pearls = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 9, 7), new THREE.MeshPhongMaterial({ color: '#f2fcff', specular: '#ffffff', shininess: 90, emissive: '#9fdcf2', emissiveIntensity: 0.2 }), tips);
  [mesh, pearls].forEach((own) => Object.assign(own, { frustumCulled: false, castShadow: true }));
  root.add(mesh, pearls);
  root.visible = false;
  const spot = new THREE.Object3D();
  const LONG = 0.9;
  return {
    root,
    draw(age, power, x, z) {
      const t = age / LONG;
      root.visible = t > 0 && t < 1 && power > 0;
      if (!root.visible) return;
      root.position.set(x, 0.02, z);
      const rise = power * 0.62 * 4 * t * (1 - t) * (1 + 0.35 * (1 - t));
      const wide = reach * mix(0.4, 0.7, 1 - (1 - t) ** 2.4);
      const torn = smooth(clamp((t - 0.45) / 0.55));
      const at = (turn, part) => {
        const beat = (turn / TAU) * tips;
        const near = Math.round(beat);
        const own = 0.6 + 0.62 * chance((near % tips) + power * 3);
        const finger = (1 - Math.abs(beat - near) * 2) ** 2.1 * own;
        const swell = 1 + 0.12 * Math.sin(turn * 3 + power * 5) + 0.07 * Math.sin(turn * 5 + power);
        const tall = rise * (0.6 * swell * Math.sin(part * Math.PI * 0.5) * (1 - torn * 0.6) + finger * 0.6 * part ** 1.5);
        const out = wide + rise * (0.1 * part + 0.3 * part ** 3) + finger * 0.05 * part ** 4;
        return [Math.cos(turn) * out, tall - rise * 0.1 * part ** 6, Math.sin(turn) * out];
      };
      for (let row = 0; row <= rows; row += 1) {
        for (let i = 0; i <= sides; i += 1) place.setXYZ(row * (sides + 1) + i, ...at(((i % sides) / sides) * TAU, row / rows));
      }
      place.needsUpdate = true;
      geometry.computeVertexNormals();
      for (let i = 0; i < tips; i += 1) {
        const [a, b, c] = at((i / tips) * TAU, 1);
        spot.position.set(a * (1 + torn * 0.12), b + 0.02 + torn * rise * 0.1, c * (1 + torn * 0.12));
        spot.scale.setScalar(Math.max(0.0001, (0.036 + chance(i * 3 + power) * 0.026) * Math.min(1, t * 7) * (1 - t ** 5)));
        spot.updateMatrix();
        pearls.setMatrixAt(i, spot.matrix);
      }
      pearls.instanceMatrix.needsUpdate = true;
    },
  };
}

function setWaves({ value }, list) {
  value.forEach((wave, i) => {
    const own = list[list.length - 1 - i];
    if (own) wave.set(own.x, own.z, own.age, own.power);
    else wave.set(0, 0, 9, 0);
  });
}

export function createTear({ x, z, reach, sink, seed, side, tail, ink, crowd }) {
  const root = new THREE.Group();
  const look = LOOKS[side];
  const { material, uniforms } = createWater(reach);
  const cuts = cutsOf(seed);
  const shoreAt = (turn) => {
    const own = ((turn - cuts[0]) % TAU + TAU) % TAU + cuts[0];
    const flap = Math.max(0, cuts.findIndex((cut) => cut > own) - 1);
    const [way, half] = [(cuts[flap] + cuts[flap + 1]) / 2, (cuts[flap + 1] - cuts[flap]) / 2];
    return Math.min(reach, ((reach * Math.cos(half)) / Math.cos(own - way)) * 1.05);
  };
  const bed = sheet(shoreAt, { sides: 84 });
  const { position } = bed.attributes;
  for (let i = 0; i < position.count; i += 1) position.setY(i, sink(position.getX(i), position.getZ(i)));
  const water = new THREE.Mesh(bed, material);
  water.receiveShadow = true;
  const top = Math.max(...[-1, -0.5, 0, 0.5, 1].map((side) => sink(side * reach, 0)));
  water.position.y = 0.014;
  const flaps = createFlaps(reach, (x, z) => sink(x, z) + 0.006, seed);
  const turf = createTurf({ x, z, reach });
  const cloth = new THREE.Mesh(flaps.geometry, turf.material);
  Object.assign(cloth, { castShadow: true, receiveShadow: true, frustumCulled: false });
  const seams = createSeams(reach, sink, seed, look.thread, crowd);
  const crown = createCrown(reach);
  const stain = createStain(reach * 1.72, seed, (x, z) => sink(x, z) + 0.004);
  const mark = createMark(reach * 0.4, look, seed, tail, ink);
  const lean = Math.atan2(sink(reach * 0.4, 0) - sink(-reach * 0.4, 0), reach * 0.8);
  const rest = Math.max(sink(0, 0), (sink(reach * 0.36, 0) + sink(-reach * 0.36, 0)) / 2) + 0.014;
  const needle = new THREE.Mesh(needleShape(), ink);
  needle.rotation.order = 'YXZ';
  Object.assign(needle, { castShadow: true, visible: false });
  root.add(stain, water, cloth, seams.mesh, mark.root, needle, crown.root);
  return {
    root, top: top + 0.012,
    plot: { x, z, reach: reach * MARGIN, lay(picture) { turf.uniforms.soil.value = picture; turf.material.userData.extra = [picture]; } },
    move({ time, clock, open, swell = 0, sewn = 0, hem = 0, wet = 0, patched = 0, waves = [], hit, hull }) {
      const isThere = open > 0 || swell > 0 || (sewn > 0 && sewn < 1);
      turf.uniforms.clock.value = clock;
      cloth.visible = isThere;
      seams.mesh.visible = sewn > 0 || hem > 0;
      mark.draw({ patched, time, rest, lean, side });
      needle.visible = sewn > 0 && sewn < 1;
      if (needle.visible) {
        const own = seams.path(sewn);
        needle.position.set(own.x, sink(own.x, own.z) + 0.06 + own.dive * 0.2, own.z);
        needle.rotation.set(0, own.turn, -0.5 - own.dive * 0.5);
      }
      water.visible = open > 0.04 || swell > 0.2;
      water.scale.setScalar(mix(0.7, 1, smooth(clamp(open * 5))));
      stain.visible = wet > 0.004;
      stain.material.opacity = wet * 0.36;
      stain.scale.set(0.72 + 0.28 * wet, 1, 0.72 + 0.28 * wet);
      crown.draw(hit?.age ?? -1, hit?.power ?? 0, hit?.x ?? 0, hit?.z ?? 0);
      if (isThere) flaps.fold(open, swell, time);
      if (seams.mesh.visible) seams.draw(sewn, hem);
      if (!water.visible) return;
      uniforms.clock.value = time;
      setWaves(uniforms.waves, waves);
      if (hull) uniforms.hull.value.set(hull.x, hull.z, Math.cos(hull.turn), Math.sin(hull.turn));
      uniforms.girth.value.set(hull?.long ?? 1, hull?.wide ?? 1, hull?.level ?? 0);
    },
  };
}

export function createLagoon({ reach, seed, ink }) {
  const root = new THREE.Group();
  const edge = wobble(seed, 0.09);
  const { material, uniforms } = createWater(reach);
  const water = new THREE.Mesh(sheet((turn) => edge(turn) * reach, { rings: 15, sides: 72 }), material);
  water.receiveShadow = true;
  water.position.y = 0.055;
  const around = (turn, part, y) => [Math.cos(turn) * edge(turn) * reach * part, y, Math.sin(turn) * edge(turn) * reach * part];
  const profile = [[0.955, 0.03, '#dfae72'], [0.985, 0.075, '#eec287'], [1.03, 0.098, '#ffdca2'], [1.085, 0.085, '#ffe6b8'], [1.15, 0.045, '#ffecc6'], [1.235, -0.02, '#fff0d2']];
  const sides = 72;
  const spots = [];
  const tones = [];
  const order = [];
  const ink2 = new THREE.Color();
  profile.forEach(([part, y, color], row) => {
    for (let i = 0; i <= sides; i += 1) {
      const turn = (i / sides) * TAU;
      const lump = Math.sin(turn * 9 + row) * 0.007 + Math.sin(turn * 4 + seed) * 0.012 * Math.sin((row / 5) * Math.PI);
      spots.push(...around(turn, part + (row > 2 ? Math.sin(turn * 6 + seed) * 0.012 : 0), y + lump));
      tones.push(...ink2.set(color).toArray());
      if (row === profile.length - 1 || i === sides) continue;
      const a = row * (sides + 1) + i;
      order.push(a, a + 1, a + sides + 1, a + 1, a + sides + 2, a + sides + 1);
    }
  });
  const bank = new THREE.BufferGeometry();
  bank.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  bank.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  bank.setIndex(order);
  bank.computeVertexNormals();
  const line = (part, y, from = 0, long = 1, many = 60) => Array.from({ length: many }, (_, i) => around((from + (i / many) * long) * TAU, part, y));
  const rope = (phase) => Array.from({ length: 180 }, (_, i) => {
    const turn = (i / 180) * TAU;
    const [x, , z] = around(turn, 0.982, 0);
    const twist = turn * 44 + phase;
    const out = Math.cos(twist) * 0.02;
    return [x + Math.cos(turn) * out, 0.108 + Math.sin(twist) * 0.02, z + Math.sin(turn) * out];
  });
  const shell = (turn, part, size, color) => placed([
    [ball(size, 14, 8), color, [0, 0, 0], [], [1, 0.4, 0.88]],
    ...[-0.95, -0.55, -0.18, 0.18, 0.55, 0.95].map((lean) => [cord([0.1, 0.4, 0.7, 0.94].map((far) => [Math.sin(lean) * size * far, size * 0.4 * Math.sqrt(1 - far * far) + size * 0.03, Math.cos(lean) * size * far * 0.88]), size * 0.045, { segments: 8, sides: 4 }), '#fff6ea']),
    [ball(size * 0.24, 8, 6), '#fff6ea', [0, size * 0.1, -size * 0.8], [], [1.5, 0.7, 0.8]],
  ], around(turn, part, 0.085), [0.24, 1.2 - turn, 0]);
  const star = (turn, part, size, color) => {
    const [x, y, z] = around(turn, part, 0.075);
    return [
      ...Array.from({ length: 5 }, (_, i) => {
        const way = (i / 5) * TAU + turn;
        return [new THREE.CapsuleGeometry(size * 0.24, size * 0.72, 3, 8), color, [x + Math.cos(way) * size * 0.46, y, z + Math.sin(way) * size * 0.46], [0, -way, Math.PI / 2], [0.62, 1, 1]];
      }),
      ...Array.from({ length: 5 }, (_, i) => {
        const way = (i / 5) * TAU + turn;
        return [ball(size * 0.07, 6, 5), '#fff6ea', [x + Math.cos(way) * size * 0.5, y + size * 0.15, z + Math.sin(way) * size * 0.5]];
      }),
      [ball(size * 0.09, 6, 5), '#fff6ea', [x, y + size * 0.17, z]],
    ];
  };
  const pebbles = Array.from({ length: 22 }, (_, i) => {
    const turn = (i / 22) * TAU + chance(i) * 0.2;
    const size = 0.03 + chance(i * 3.3) * 0.045;
    const [x, , z] = around(turn, 1.07 + chance(i * 7.7) * 0.12, 0);
    return [new THREE.IcosahedronGeometry(size, 1), ['#ffffff', '#ffc9d6', '#cfe6f2', '#e3d2ff', '#ffe08a'][i % 5], [x, 0.055 + size * 0.3, z], [0, i * 2.1, 0.2], [1.25, 0.66, 1]];
  });
  const hem = Array.from({ length: 58 }, (_, i) => {
    const turn = (i / 58) * TAU;
    return stitch(around(turn, 1.03, 0.107), around(turn, 1.12, 0.084), [0, 1, 0], { thick: 0.0105, color: i % 2 ? '#ff7fa6' : '#ffffff', isLight: true });
  });
  const rim = new THREE.Mesh(tailored([
    [bank, '#ffffff'],
    [cord(rope(0), 0.017, { segments: 300, sides: 5, closed: true }), '#ffffff'], [cord(rope(Math.PI), 0.017, { segments: 300, sides: 5, closed: true }), '#6fb6dc'],
    ...hem, ...pebbles, ...shell(0.9, 1.13, 0.09, '#ff9fba'), ...shell(2.5, 1.12, 0.07, '#ffc48a'), ...shell(5.5, 1.14, 0.075, '#c9b0f5'), ...star(1.75, 1.13, 0.12, '#ff7f6a'), ...star(3.9, 1.12, 0.1, '#ffb347'),
    [cord(line(0.72, 0.075, 0.3, 0.07, 9), 0.006, { segments: 14, sides: 4 }), '#f3e3b0'],
    [ball(0.045, 10, 8), '#ff5b7f', around(0.3 * TAU, 0.72, 0.085)], [ring(0.036, 0.009, 5, 14), '#ffffff', around(0.3 * TAU, 0.72, 0.087), [Math.PI / 2, 0, 0]],
    [ball(0.038, 10, 8), '#ffd257', around(0.37 * TAU, 0.72, 0.082)],
  ]), ink);
  Object.assign(rim, { castShadow: true, receiveShadow: true });
  root.add(water, rim);
  return {
    root, water, top: 0.055,
    move({ time, waves, hull }) {
      uniforms.clock.value = time;
      setWaves(uniforms.waves, waves);
      uniforms.hull.value.set(hull.x, hull.z, Math.cos(hull.turn), Math.sin(hull.turn));
      uniforms.girth.value.set(hull.long, hull.wide, hull.level);
    },
  };
}
