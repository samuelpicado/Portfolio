import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { crafted } from '../aventura/craft.js';

const [COAT, TAN, PALE] = ['#464341', '#a67e57', '#a0836c'];
const MARKS = [
  [[0, 0.104, -0.015], [0.04, 0.034, 0.1], 0.34, '#887570', 0.9],
  [[0.018, 0.113, -0.096], [0.02, 0.05, 0.036], 0.28, '#9a7c68', 0.85],
  [[0, 0.15, 0.126], [0.046, 0.03, 0.04], 0.4, PALE, 0.9],
  [[0.0245, 0.178, 0.126], [0.0235, 0.0165, 0.032], 0.42, TAN, 0.9],
  [[0.018, 0.16, 0.134], [0.022, 0.0215, 0.03], 0.44, TAN, 0.8],
  [[0, 0.156, 0.14], [0.0085, 0.032, 0.024], 0.6, '#957c6f', 0.8],
  [[0.041, 0.038, 0.08], [0.03, 0.05, 0.05], 0.26, '#98785a', 1],
  [[0.034, 0.072, 0.066], [0.018, 0.034, 0.022], 0.3, '#98785a', 0.9],
  [[0.047, 0.084, 0.092], [0.012, 0.032, 0.012], 0.5, COAT, 0.75],
  [[0.042, 0.026, -0.118], [0.03, 0.044, 0.046], 0.26, '#98785a', 1],
  [[0.05, 0.108, -0.058], [0.0155, 0.04, 0.0145], 0.3, '#98785a', 0.95],
  [[0.011, 0.166, -0.162], [0.0105, 0.034, 0.02], 0.34, '#96735a', 0.9],
  [[0, 0.266, 0.184], [0.0225, 0.034, 0.03], 0.2, TAN, 1],
  [[0.031, 0.287, 0.1765], [0.021, 0.0265, 0.0155], 0.18, TAN, 1],
  [[0.017, 0.301, 0.214], [0.017, 0.0175, 0.032], 0.26, '#947a6a', 1],
  [[0.0285, 0.3245, 0.1945], [0.0172, 0.0178, 0.0205], 0.2, COAT, 1],
  [[0.0125, 0.302, 0.2405], [0.0125, 0.0085, 0.0165], 0.5, '#a2948a', 0.75],
  [[0, 0.2885, 0.24], [0.0155, 0.0085, 0.02], 0.4, '#8b7f78', 0.9],
  [[0, 0.3225, 0.228], [0.0092, 0.0098, 0.034], 0.32, '#433e40', 0.95],
  [[0, 0.3105, 0.2475], [0.0145, 0.0085, 0.009], 0.5, '#423b3d', 0.8],
  [[0.0172, 0.3385, 0.2035], [0.0068, 0.0046, 0.011], 0.55, '#a1876a', 0.8],
  ...[0.0374, 0.044].map((x) => [[x, 0.0135, 0.1035], [0.0012, 0.007, 0.0095], 0.5, '#3f2d25', 0.7]),
  ...[0.0384, 0.045].map((x) => [[x, 0.0135, -0.0945], [0.0012, 0.007, 0.0095], 0.5, '#3f2d25', 0.7]),
];

const ink = new THREE.Color();
const numbers = (list) => `vec3(${list.map((value) => value.toFixed(5)).join(', ')})`;
const toneOf = (color) => numbers(ink.set(color).toArray());

const PAINT = `
        int kind = int(vFur.z + 0.5);
        vec3 rest = vec3(abs(vRest.x), vRest.yz);
        float tuft = texture2D(grain, vRest.zy * vec2(9.0, 9.0) + vRest.x * 5.0).r - 0.5;
        if (kind == 0) {
          vec3 fur = ${toneOf(COAT)};
          ${MARKS.map(([at, size, soft, color, much]) => `fur = mix(fur, ${toneOf(color)}, ${much.toFixed(3)} * blot(rest, ${numbers(at)}, ${numbers(size)}, ${soft.toFixed(3)}, tuft));`).join('\n          ')}
          float cloud = texture2D(grain, vRest.zy * 1.7 + vRest.x * 1.3).r - 0.5;
          fur *= 1.0 + cloud * 0.5 + (relief - 0.5) * 0.55;
          float frost = smoothstep(0.214, 0.238, rest.z) * smoothstep(0.317, 0.307, rest.y) * (0.3 + 0.7 * smoothstep(0.46, 0.66, relief));
          fur = mix(fur, ${toneOf('#c7bcb2')}, frost * 0.72);
          float lip = smoothstep(0.0015, 0.0003, abs(rest.y - 0.2978 - 0.09 * max(0.0, 0.212 - rest.z))) * smoothstep(0.199, 0.207, rest.z);
          diffuseColor.rgb = mix(fur, ${toneOf('#231b1d')}, lip * 0.85);
        } else if (kind == 2) {
          float high = vFur.y;
          vec3 skin = mix(${toneOf('#5c423b')}, ${toneOf('#ac8b7c')}, smoothstep(0.0, 0.4, high));
          skin = mix(skin, ${toneOf('#a38162')}, smoothstep(0.4, 0.12, high) * smoothstep(0.0, -0.7, vFur.x) * 0.8);
          skin = mix(skin, ${toneOf('#957664')}, smoothstep(0.3, 0.75, vFur.x) * 0.7);
          float rim = max(smoothstep(0.62, 0.86, abs(vFur.x) + tuft * 0.22), smoothstep(0.7, 0.86, high + tuft * 0.08));
          diffuseColor.rgb = mix(skin, ${toneOf(COAT)}, high < 0.0 ? 1.0 : rim);
        } else if (kind == 3) {
          float worn = fwidth(vFur.x);
          diffuseColor.rgb *= 1.0 + sin(vFur.x * 6.2832) * 0.16 * (1.0 - smoothstep(0.2, 0.5, worn));
          diffuseColor.rgb *= 1.0 - 0.18 * smoothstep(0.62, 0.8, abs(vFur.x * 0.0 + vFur.y));
        } else if (kind == 4) {
          vec2 check = vFur.xy / 0.0062;
          vec2 worn = fwidth(check);
          vec2 band = smoothstep(0.25 - worn, 0.25 + worn, abs(fract(check) - 0.5));
          vec2 line = smoothstep(0.045 + worn, vec2(0.02), abs(fract(check + 0.5) - 0.5));
          float shown = smoothstep(0.007, 0.011, vFur.x);
          vec3 cloth = mix(diffuseColor.rgb, vec3(1.0, 0.86, 0.91), (band.x + band.y) * 0.34 * shown);
          diffuseColor.rgb = mix(cloth, ${toneOf('#a23f66')}, max(line.x, line.y) * 0.55 * shown * (1.0 - smoothstep(0.25, 0.6, max(worn.x, worn.y))));
        } else if (kind == 5) {
          float iris = smoothstep(0.5, 0.56, vFur.x) * smoothstep(1.06, 0.92, vFur.x);
          diffuseColor.rgb = mix(${toneOf('#0c0808')}, ${toneOf('#3b2015')}, iris * 0.8);
        }`;

const SHEEN = `
        vec3 gaze = normalize(vViewPosition);
        #if NUM_DIR_LIGHTS > 0
          vec3 sunny = directionalLights[0].direction;
        #else
          vec3 sunny = vec3(-0.4, 0.8, 0.45);
        #endif
        vec3 halfway = normalize(sunny + gaze);
        float face = saturate(dot(normal, gaze));
        float hit = saturate(dot(normal, halfway));
        if (kind == 0 || (kind == 2 && vFur.y < 0.0)) outgoingLight += vec3(0.86, 0.88, 1.0) * (pow(hit, 11.0) * 0.05 + pow(1.0 - face, 2.6) * 0.045) * (0.55 + relief * 0.9);
        if (kind == 2 && vFur.y > 0.0) outgoingLight += diffuseColor.rgb * vec3(1.0, 0.72, 0.6) * 0.16;
        outgoingLight += vFur.w * (vec3(1.0, 0.97, 0.94) * (pow(hit, 52.0) * 0.85 + pow(hit, 8.0) * 0.05) + vec3(0.7, 0.8, 1.0) * pow(1.0 - face, 3.0) * 0.22);`;

let coat;
export function houndCoat() {
  if (coat) return coat;
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 fur;\nvarying vec4 vFur;\nvarying vec3 vRest;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFur = fur;\nvRest = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec4 vFur;
        varying vec3 vRest;
        float blot(vec3 spot, vec3 at, vec3 size, float soft, float tuft) {
          return smoothstep(1.0 + soft, 1.0 - soft, length((spot - at) / size) + tuft * soft * 1.6);
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>${PAINT}`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nmadeBump *= vFur.z > 0.5 ? 0.0 : 1.0;')
      .replace('#include <opaque_fragment>', `${SHEEN}\n#include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => 'mapa-pelo';
  coat = crafted(material, { size: 0.07, depth: 0.032, rim: 0.3, hasWood: false });
  return coat;
}
