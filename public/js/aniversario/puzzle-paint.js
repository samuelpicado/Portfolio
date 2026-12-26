import { STRIDE } from './puzzle-shape.js';

const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
`;
const PLACE = `
uniform sampler2D places;
uniform vec2 stage;
uniform vec3 table;
uniform vec3 tray;
uniform float levels;
uniform vec3 cut;

vec4 screenAt(vec2 spot, float layer, int who, float drop, float rise) {
  vec4 place = texelFetch(places, ivec2(0, who), 0);
  vec4 more = texelFetch(places, ivec2(1, who), 0);
  vec3 view = more.z > .5 ? tray : table;
  vec2 turned = vec2(spot.x * cos(place.z) - spot.y * sin(place.z), spot.x * sin(place.z) + spot.y * cos(place.z));
  vec2 at = (turned * place.w + place.xy) * view.x + view.yz;
  at.y += drop * view.x * place.w - rise;
  float deep = 1. - 2. * (more.x * 3. + layer + .5) / (levels * 3.);
  return vec4(at.x / stage.x * 2. - 1., 1. - at.y / stage.y * 2., deep, 1.);
}
`;

const FACE = [`${HEAD}
layout(location = 0) in vec2 spot;
layout(location = 1) in vec3 slope;
layout(location = 2) in uint who;
${PLACE}
uniform float thick;
uniform float rise;
uniform vec2 board;
out vec2 at;
out vec3 lean;
out vec2 glow;
out vec2 weave;

void main() {
  vec4 more = texelFetch(places, ivec2(1, int(who)), 0);
  float turn = texelFetch(places, ivec2(0, int(who)), 0).z;
  gl_Position = screenAt(spot, thick > 0. ? 1. : 2., int(who), thick, more.y * rise);
  float column = mod(float(who), cut.z);
  float row = floor(float(who) / cut.z);
  vec2 rest = spot + vec2(column + .5, row + .5) * cut.xy;
  at = rest / board;
  weave = rest;
  lean = vec3(slope.x * cos(turn) - slope.y * sin(turn), slope.x * sin(turn) + slope.y * cos(turn), slope.z);
  glow = more.yw;
}`, `${HEAD}
uniform sampler2D photo;
uniform float thick;
in vec2 at;
in vec3 lean;
in vec2 glow;
in vec2 weave;
out vec4 ink;

void main() {
  if (thick > 0.) {
    ink = vec4(mix(vec3(.72, .52, .47), vec3(.9, .76, .7), .5 - .5 * lean.y), 1.);
    return;
  }
  vec3 color = texture(photo, at).rgb;
  vec2 thread = weave * 2.1;
  float seen = 1. - smoothstep(.3, .9, max(fwidth(thread.x), fwidth(thread.y)));
  color += (sin(thread.x * 3.1416) * sin(thread.y * 3.1416)) * .022 * seen;
  float edge = clamp(lean.z, 0., 1.);
  vec2 way = normalize(lean.xy + vec2(1e-5, 0.));
  float light = dot(way, vec2(-.52, -.854));
  float swell = edge * edge * (3. - 2. * edge);
  color = mix(color, vec3(1., .985, .97), max(light, 0.) * swell * .58);
  color = mix(color, vec3(.17, .03, .13), max(-light, 0.) * swell * .56);
  color = mix(color, vec3(.2, .05, .16), smoothstep(.72, 1., edge) * .34);
  color += glow.x * .035;
  color = mix(color, vec3(1.), glow.y * (.16 + .8 * swell));
  ink = vec4(color, 1.);
}`];

const SHADE = [`${HEAD}
${PLACE}
uniform float cell;
uniform float across;
uniform float unit;
out vec2 at;
out float lift;

void main() {
  vec4 more = texelFetch(places, ivec2(1, gl_InstanceID), 0);
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  gl_Position = screenAt((corner - .5) * cell, 0., gl_InstanceID, mix(.05, .2, more.y) * unit, 0.);
  at = (vec2(mod(float(gl_InstanceID), across), floor(float(gl_InstanceID) / across)) + corner) / across;
  lift = more.y;
}`, `${HEAD}
uniform sampler2D masks;
in vec2 at;
in float lift;
out vec4 ink;

void main() {
  vec2 mask = texture(masks, at).rg;
  float dark = mix(mask.r * .52, mask.g * .5, lift);
  ink = vec4(vec3(.34, .05, .24) * dark, dark);
}`];

const BOARD = [`${HEAD}
uniform vec2 stage;
uniform vec3 table;
uniform vec4 area;
out vec2 world;

void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  world = mix(area.xy, area.zw, corner);
  vec2 at = world * table.x + table.yz;
  gl_Position = vec4(at.x / stage.x * 2. - 1., 1. - at.y / stage.y * 2., 1., 1.);
}`, `${HEAD}
uniform sampler2D photo;
uniform vec2 board;
uniform vec3 table;
uniform float rim;
uniform float peek;
uniform float shine;
in vec2 world;
out vec4 ink;

float box(vec2 at, vec2 reach, float soft) {
  vec2 off = abs(at) - reach + soft;
  return length(max(off, 0.)) + min(max(off.x, off.y), 0.) - soft;
}

void main() {
  float pixel = 1. / table.x;
  vec2 at = world - board * .5;
  float inside = box(at, board * .5, 0.);
  if (shine > 0.) {
    vec3 color = texture(photo, world / board).rgb;
    float shown = clamp((shine - .3) / .7, 0., 1.);
    float along = (world.x + world.y) / (board.x + board.y);
    float where = (along - mix(-.35, 1.35, shine)) / .24;
    float band = where > 0. ? 0. : smoothstep(-1., -.35, where) * (1. - smoothstep(-.35, 0., where)) * .85;
    float cover = 1. - smoothstep(0., pixel, inside);
    float whole = shown + band * (1. - shown);
    ink = vec4(mix(color * shown, vec3(1., .97, .985) * max(whole, band), band), whole) * cover;
    return;
  }
  float outside = box(at, board * .5 + rim, 5.);
  float under = box(at - vec2(0., 8.), board * .5 + rim, 5.);
  float dark = .34 * (1. - smoothstep(-14., 26., under));
  ink = vec4(vec3(.36, .06, .25) * dark, dark);
  float solid = 1. - smoothstep(-pixel * .5, pixel * .5, outside);
  vec3 color = mix(vec3(1., .982, .962), vec3(.86, .66, .74), smoothstep(-1.6 * pixel, 0., outside) * .5);
  vec3 bed = vec3(.957, .737, .824);
  bed += (sin(world.x * 1.3) * sin(world.y * 1.3)) * .012 * (1. - smoothstep(.3, .9, pixel * 1.3));
  bed = mix(bed, texture(photo, clamp(world / board, 0., 1.)).rgb, .58 * peek);
  float above = min(at.y + board.y * .5, min(at.x + board.x * .5, board.x * .5 - at.x) * 1.6);
  bed = mix(bed, vec3(.5, .13, .34), .5 * exp(-max(above, 0.) / 5.));
  color = mix(color, bed, 1. - smoothstep(-pixel * .5, pixel * .5, inside));
  ink = mix(ink, vec4(color, 1.), solid);
}`];

const PANEL = [`${HEAD}
uniform vec2 stage;
uniform vec4 area;
uniform float levels;
uniform float rank;
uniform float spread;
uniform bool isLow;
out vec2 at;

void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vec2 from = area.xy - (isLow ? vec2(0., spread) : vec2(spread, 0.));
  at = mix(from, area.zw, corner);
  gl_Position = vec4(at.x / stage.x * 2. - 1., 1. - at.y / stage.y * 2., 1. - 2. * (rank * 3. + 2.5) / (levels * 3.), 1.);
}`, `${HEAD}
uniform vec4 area;
uniform float spread;
uniform bool isLow;
in vec2 at;
out vec4 ink;

void main() {
  float deep = isLow ? at.y - area.y : at.x - area.x;
  float span = isLow ? area.w - area.y : area.z - area.x;
  if (spread > 0.) {
    float dark = deep > 0. ? 0. : .26 * pow(1. + deep / spread, 2.);
    ink = vec4(vec3(.36, .06, .25) * dark, dark);
    return;
  }
  vec3 color = mix(vec3(.93, .66, .77), vec3(.97, .79, .87), clamp(deep / span, 0., 1.));
  color = mix(color, vec3(.55, .14, .37), .5 * exp(-max(deep - 6., 0.) / 7.));
  color = mix(vec3(1., .965, .975), color, smoothstep(5.2, 6.2, deep));
  ink = vec4(color, 1.);
}`];

const MASK = [`${HEAD}
layout(location = 0) in vec2 spot;
layout(location = 2) in uint who;
uniform float cell;
uniform float across;

void main() {
  vec2 place = vec2(mod(float(who), across), floor(float(who) / across));
  gl_Position = vec4((place + spot / cell + .5) / across * 2. - 1., 0., 1.);
}`, `${HEAD}
out vec4 ink;
void main() { ink = vec4(1.); }`];

const BLUR = [`${HEAD}
out vec2 at;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  at = corner;
  gl_Position = vec4(corner * 2. - 1., 0., 1.);
}`, `${HEAD}
uniform sampler2D masks;
uniform vec2 way;
uniform vec2 wide;
in vec2 at;
out vec4 ink;

void main() {
  vec2 sum = vec2(0.);
  float all = 0.;
  for (int i = -8; i <= 8; i += 1) {
    float far = float(i) / 3.2;
    float weight = exp(-far * far * .5);
    sum.x += texture(masks, at + way * wide.x * far).r * weight;
    sum.y += texture(masks, at + way * wide.y * far).g * weight;
    all += weight;
  }
  ink = vec4(sum / all, 0., 1.);
}`];

const LARGEST = 4096;

export function createPaint(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, depth: true, powerPreference: 'high-performance' });
  if (!gl) return undefined;

  function compile([vertex, fragment]) {
    const program = gl.createProgram();
    [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].forEach(([kind, text]) => {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    });
    gl.linkProgram(program);
    const spots = new Map();
    const at = (name) => {
      if (!spots.has(name)) spots.set(name, gl.getUniformLocation(program, name));
      return spots.get(name);
    };
    return { program, at };
  }

  let programs;
  let made;
  const blank = () => { programs = undefined; made = undefined; };

  function use(name, values) {
    const { program, at } = programs[name];
    gl.useProgram(program);
    Object.entries(values).forEach(([key, value]) => {
      if (Array.isArray(value)) gl[`uniform${value.length}f`](at(key), ...value);
      else if (typeof value === 'object') {
        gl.activeTexture(gl.TEXTURE0 + value.seat);
        gl.bindTexture(gl.TEXTURE_2D, value.texture);
        gl.uniform1i(at(key), value.seat);
      } else if (typeof value === 'boolean') gl.uniform1i(at(key), Number(value));
      else gl.uniform1f(at(key), value);
    });
  }

  function texture(filter) {
    const own = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, own);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? gl.NEAREST : gl.LINEAR);
    return own;
  }

  function buffer(kind, data) {
    const own = gl.createBuffer();
    gl.bindBuffer(kind, own);
    gl.bufferData(kind, data, gl.STATIC_DRAW);
    return own;
  }

  function paintMasks({ unit, wide, tall, pieces }, cards) {
    const across = Math.ceil(Math.sqrt(pieces.length));
    const cell = Math.max(wide, tall) + unit * 1.7;
    const dots = Math.min(256, Math.floor(2048 / across));
    const size = dots * across;
    const layers = [0, 1, 2].map(() => {
      const own = texture(gl.LINEAR);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RG8, size, size);
      const frame = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, own, 0);
      return { own, frame };
    });
    gl.viewport(0, 0, size, size);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, layers[0].frame);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    use('mask', { cell, across });
    gl.bindVertexArray(made.cardShape);
    gl.drawElements(gl.TRIANGLES, cards, gl.UNSIGNED_INT, 0);
    gl.bindVertexArray(made.none);
    const wideness = [0.07, 0.19].map((share) => (share * unit) / cell / across);
    [[0, 1, [1, 0]], [1, 2, [0, 1]]].forEach(([from, to, way]) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, layers[to].frame);
      use('blur', { masks: { texture: layers[from].own, seat: 2 }, way, wide: wideness });
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    layers.forEach(({ own, frame }, i) => {
      gl.deleteFramebuffer(frame);
      if (i < 2) gl.deleteTexture(own);
    });
    return { texture: layers[2].own, across, cell };
  }

  function shapeOf(spots, order) {
    const own = gl.createVertexArray();
    gl.bindVertexArray(own);
    gl.bindBuffer(gl.ARRAY_BUFFER, spots);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, STRIDE, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.BYTE, true, STRIDE, 8);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribIPointer(2, 1, gl.UNSIGNED_SHORT, STRIDE, 12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, order);
    gl.bindVertexArray(null);
    return own;
  }

  function free() {
    if (!made || gl.isContextLost()) {
      made = undefined;
      return;
    }
    [made.photo, made.places, made.masks?.texture].forEach((some) => gl.deleteTexture(some ?? null));
    made.buffers.forEach((some) => gl.deleteBuffer(some));
    [made.faceShape, made.cardShape, made.none].forEach((some) => gl.deleteVertexArray(some));
    made = undefined;
    canvas.width = 1;
    canvas.height = 1;
  }

  function hang(picture) {
    if (!made || gl.isContextLost()) return;
    gl.deleteTexture(made.photo ?? null);
    made.photo = texture(gl.LINEAR_MIPMAP_LINEAR);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture);
    gl.generateMipmap(gl.TEXTURE_2D);
    const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  }

  function ready() {
    if (gl.isContextLost()) return;
    programs ??= Object.fromEntries(Object.entries({
      face: FACE, shade: SHADE, board: BOARD, panel: PANEL, mask: MASK, blur: BLUR,
    }).map(([name, text]) => [name, compile(text)]));
  }

  function build({ cut, shape, board, rim }) {
    free();
    ready();
    if (gl.isContextLost()) return;
    gl.bindVertexArray(null);
    const buffers = [buffer(gl.ARRAY_BUFFER, shape.spots), buffer(gl.ELEMENT_ARRAY_BUFFER, shape.faces), buffer(gl.ELEMENT_ARRAY_BUFFER, shape.cards)];
    const count = cut.pieces.length;
    made = {
      cut, board, rim, count, buffers,
      data: new Float32Array(count * 8),
      faces: shape.faces.length,
      cards: shape.cards.length,
      faceShape: shapeOf(buffers[0], buffers[1]),
      cardShape: shapeOf(buffers[0], buffers[2]),
      none: gl.createVertexArray(),
    };
    made.places = texture(gl.NEAREST);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, 2, count);
    made.masks = paintMasks(cut, shape.cards.length);
  }

  function draw({
    width, height, table, tray, panel, levels, peek, shine, isMoved,
  }) {
    if (!made?.photo || gl.isContextLost()) return;
    const { cut, board, rim, count, masks } = made;
    const stage = [width, height];
    const size = [board.width, board.height];
    const photo = { texture: made.photo, seat: 0 };
    const places = { texture: made.places, seat: 1 };
    if (isMoved) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, made.places);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 2, count, gl.RGBA, gl.FLOAT, made.data);
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.depthMask(true);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(made.none);
    const pad = rim + 40;
    use('board', {
      stage, table, area: [-pad, -pad, board.width + pad, board.height + pad], photo, board: size, rim, peek, shine: 0,
    });
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    const about = {
      places, stage, table, tray, levels, cut: [cut.wide, cut.tall, cut.columns],
    };
    use('face', {
      ...about, photo, board: size, rise: 7, thick: 0,
    });
    gl.bindVertexArray(made.faceShape);
    gl.drawElements(gl.TRIANGLES, made.faces, gl.UNSIGNED_INT, 0);
    use('face', { thick: Math.min(4, cut.unit * 0.055) });
    gl.bindVertexArray(made.cardShape);
    gl.drawElements(gl.TRIANGLES, made.cards, gl.UNSIGNED_INT, 0);
    gl.bindVertexArray(made.none);
    if (panel) {
      use('panel', { stage, area: panel.area, isLow: panel.isLow, levels, rank: panel.rank, spread: 0 });
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    gl.enable(gl.BLEND);
    gl.depthMask(false);
    if (panel) {
      use('panel', { spread: 18 });
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    use('shade', {
      ...about, masks: { texture: masks.texture, seat: 2 }, across: masks.across, cell: masks.cell, unit: cut.unit,
    });
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    if (shine > 0) {
      gl.disable(gl.DEPTH_TEST);
      use('board', { shine, area: [-2, -2, board.width + 2, board.height + 2] });
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.depthMask(true);
  }

  return {
    ready, build, hang, draw, free, blank,
    get data() { return made?.data; },
    largest: Math.min(LARGEST, gl.getParameter(gl.MAX_TEXTURE_SIZE)),
  };
}
