import * as THREE from '../../../../assets/librerias/three.module.min.js';

const MOTES = 90;
const ROOM = [15, 6, 12];

export function createLens(renderer) {
  let shot;
  const size = new THREE.Vector2();
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const material = new THREE.ShaderMaterial({
    uniforms: {
      shot: { value: null }, size: { value: size }, band: { value: new THREE.Vector2(0.5, 0.3) }, most: { value: 1 }, dusk: { value: 0 },
    },
    vertexShader: 'varying vec2 vAt;\nvoid main() { vAt = position.xy + 0.5; gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }',
    fragmentShader: `
      varying vec2 vAt;
      uniform sampler2D shot;
      uniform vec2 size;
      uniform vec2 band;
      uniform float most;
      uniform float dusk;
      void main() {
        vec3 color = texture2D(shot, vAt).rgb;
        float soft = smoothstep(0.0, 0.3, abs(vAt.y - band.x) - band.y) * most;
        if (soft > 0.03) {
          float reach = soft * 0.0095 * size.y;
          vec3 sum = color;
          for (int i = 1; i < 18; i++) {
            float turn = float(i) * 2.39996;
            vec2 step = vec2(cos(turn), sin(turn)) * sqrt(float(i) / 17.0) * reach / size;
            sum += texture2D(shot, clamp(vAt + step, vec2(0.001), vec2(0.999))).rgb;
          }
          color = sum / 18.0;
        }
        float grey = dot(color, vec3(0.299, 0.587, 0.114));
        color = mix(vec3(grey), color, 1.14);
        color = mix(color, color * color * (3.0 - 2.0 * color), 0.34);
        vec2 from = vAt - vec2(0.02, 1.06);
        from.x *= size.x / size.y * 0.72;
        float beam = exp(-dot(from, from) * 1.9);
        vec3 light = mix(vec3(1.0, 0.8, 0.5), vec3(0.95, 0.62, 0.85), dusk) * beam * mix(0.26, 0.14, dusk);
        color = 1.0 - (1.0 - color) * (1.0 - light);
        vec2 off = vAt - 0.5;
        color *= mix(vec3(1.0), vec3(0.72, 0.56, 0.7), smoothstep(0.2, 0.62, dot(off, off) * 1.5) * 0.62);
        float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
        gl_FragColor = vec4(color + dither / 255.0, 1.0);
      }`,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  sheet.frustumCulled = false;
  scene.add(sheet);
  const { uniforms } = material;

  return {
    draw({ middle, half, most, dusk }) {
      renderer.getDrawingBufferSize(size);
      if (!shot || shot.image.width !== size.x || shot.image.height !== size.y) {
        shot?.dispose();
        shot = new THREE.FramebufferTexture(size.x, size.y);
        shot.minFilter = THREE.LinearFilter;
        shot.magFilter = THREE.LinearFilter;
        uniforms.shot.value = shot;
      }
      renderer.copyFramebufferToTexture(shot);
      uniforms.band.value.set(middle, half);
      uniforms.most.value = most;
      uniforms.dusk.value = dusk;
      const { autoClear } = renderer;
      renderer.autoClear = false;
      renderer.render(scene, camera);
      renderer.autoClear = autoClear;
    },
  };
}

export function createDust() {
  const spots = new Float32Array(MOTES * 3);
  const traits = new Float32Array(MOTES * 2);
  for (let i = 0; i < MOTES; i += 1) {
    [0.7548777, 0.5698403, 0.3819660].forEach((step, k) => { spots[i * 3 + k] = ((i + 0.5) * step) % 1; });
    traits[i * 2] = (i * 0.6180339) % 1;
    traits[i * 2 + 1] = (i * 0.4142136) % 1;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(spots, 3));
  geometry.setAttribute('trait', new THREE.BufferAttribute(traits, 2));
  const uniforms = {
    middle: { value: new THREE.Vector3() }, clock: { value: 0 }, dusk: { value: 0 }, grow: { value: 1 }, level: { value: 1 },
  };
  const points = new THREE.Points(geometry, new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      attribute vec2 trait;
      uniform vec3 middle;
      uniform float clock;
      uniform float dusk;
      uniform float grow;
      varying float vLevel;
      void main() {
        vec3 room = vec3(${ROOM.map((side) => side.toFixed(1)).join(', ')});
        vec3 drift = vec3(clock * (0.1 + trait.x * 0.12) + sin(clock * 0.5 + trait.y * 20.0) * 0.3, clock * (0.05 + trait.y * 0.07), sin(clock * 0.34 + trait.x * 17.0) * 0.4);
        vec3 part = fract(position + (drift - middle) / room) - 0.5;
        vec4 seen = viewMatrix * vec4(middle + part * room, 1.0);
        vec3 near = 1.0 - smoothstep(vec3(0.34), vec3(0.5), abs(part));
        float pulse = mix(0.7, 0.35 + 0.65 * pow(0.5 + 0.5 * sin(clock * (1.1 + trait.x) + trait.y * 30.0), 2.0), dusk);
        vLevel = near.x * near.y * near.z * pulse * smoothstep(1.4, 3.4, -seen.z);
        gl_Position = projectionMatrix * seen;
        gl_PointSize = grow * (0.55 + trait.x * trait.x * 1.7) * (1.0 + dusk * 0.5) / max(1.0, -seen.z);
      }`,
    fragmentShader: `
      uniform float dusk;
      uniform float level;
      varying float vLevel;
      void main() {
        float far = length(gl_PointCoord - 0.5) * 2.0;
        float shape = exp(-far * far * 5.0) * smoothstep(1.0, 0.7, far);
        gl_FragColor = vec4(mix(vec3(1.0, 0.93, 0.78), vec3(1.0, 0.86, 0.5), dusk), shape * vLevel * level * mix(0.5, 0.95, dusk));
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  points.frustumCulled = false;
  points.renderOrder = 30;
  return {
    points,
    move({ target, time, dusk, height, level }) {
      uniforms.middle.value.set(target[0], target[1] + 1.4, target[2] + 0.5);
      uniforms.clock.value = time;
      uniforms.dusk.value = dusk;
      uniforms.grow.value = height * 0.085;
      uniforms.level.value = level;
      points.visible = level > 0.01;
    },
  };
}
