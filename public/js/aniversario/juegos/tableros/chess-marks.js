import { blank } from '../base/table-stage.js';
import { rounded, slab, THREE } from '../base/table-set.js';

const DETAIL = 256;
const INK = 'rgba(40, 24, 10, .42)';
const PAINTS = {
  lit: (brush, size) => {
    brush.fillStyle = 'rgba(255, 233, 72, .68)';
    brush.fillRect(0, 0, size, size);
  },
  dot: (brush, size) => {
    brush.fillStyle = INK;
    brush.beginPath();
    brush.arc(size / 2, size / 2, size * 0.165, 0, Math.PI * 2);
    brush.fill();
  },
  hoop: (brush, size) => {
    brush.strokeStyle = INK;
    brush.lineWidth = size * 0.085;
    brush.beginPath();
    brush.arc(size / 2, size / 2, size * 0.45, 0, Math.PI * 2);
    brush.stroke();
  },
  frame: (brush, size) => {
    const edge = size * 0.055;
    brush.strokeStyle = 'rgba(255, 255, 255, .92)';
    brush.lineWidth = edge;
    brush.strokeRect(edge / 2, edge / 2, size - edge, size - edge);
  },
  alarm: (brush, size) => {
    const glow = brush.createRadialGradient(size / 2, size / 2, size * 0.1, size / 2, size / 2, size * 0.72);
    glow.addColorStop(0, 'rgba(255, 22, 52, 1)');
    glow.addColorStop(0.55, 'rgba(255, 26, 58, .92)');
    glow.addColorStop(1, 'rgba(255, 52, 84, .72)');
    brush.fillStyle = glow;
    brush.fillRect(0, 0, size, size);
  },
};
export const markMaps = (stage) => Object.fromEntries(Object.entries(PAINTS).map(([name, paint]) => [name, stage.painting(`chess-${name}`, () => blank(DETAIL, DETAIL, paint))]));

const BADGES = {
  crown: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.4 17.6 3 8.1l5 3.5L12 5l4 6.6 5-3.5-1.4 9.5ZM5 19h14v1.8H5Z" fill="currentColor"/></svg>',
  mate: '#',
  draw: '½',
};
export function addBadge(stage, kind, at) {
  const tag = stage.tag('', at, `is-badge is-${kind}`);
  tag.element.innerHTML = BADGES[kind];
  return tag;
}

const LIFT = 1.8;
const CROSS = 0.56;
export function createOffer(stage, {
  modelOf, coat, choices, x, y, under,
}) {
  const { coats, kit } = stage;
  const way = y > 0 ? -1 : 1;
  const long = choices.length + CROSS;
  const near = stage.project(x, y);
  const above = stage.onLevel(near.x, near.y, LIFT);
  const share = stage.perUnit(x, y) / stage.perUnit(above.x, above.y, LIFT);
  const board = new THREE.Group();
  board.position.set(above.x, above.y, LIFT);
  board.scale.setScalar(share);
  const middle = way * (long / 2 - 0.5);
  const paper = stage.keep(kit.shiny({ color: '#d9c39a', roughness: 0.5, clearcoat: 0.3, envMapIntensity: 0.2 }));
  stage.add(slab(rounded(1.1, long + 0.1, 0.13), 0.1, 0.03, { segments: 4, curve: 10 }), coats.chrome, { at: [0, middle, -0.12], parent: board });
  stage.add(slab(rounded(1, long, 0.09), 0.1, 0.02, { segments: 3, curve: 10 }), paper, { at: [0, middle, -0.06], parent: board });
  const lit = stage.add(new THREE.PlaneGeometry(1, 1), stage.keep(new THREE.MeshBasicMaterial({ color: '#fffaf0', transparent: true, opacity: 0.6, depthWrite: false })), { parent: board, casts: false, gets: false, order: 6 });
  lit.visible = false;
  const lines = choices.map(({ kind }, i) => {
    const across = way * i;
    stage.add(modelOf(kind), coat, { at: [0, across - 0.09, 0], parent: board }).scale.setScalar(0.86);
    return across;
  });
  const last = way * (choices.length - 0.5 + CROSS / 2);
  [-1, 1].forEach((side) => stage.add(slab(rounded(0.3, 0.062, 0.03), 0.04, 0.012, { segments: 3, curve: 6 }), coats.deep, { at: [0, last, 0.02], turn: [0, 0, side * (Math.PI / 4)], parent: board }));
  const spot = (across) => ({ x: above.x, y: above.y + across * share, z: LIFT });
  const options = [
    ...choices.map(({ kind, label, tall }, i) => ({ ...spot(lines[i]), id: kind, label, r: 0.5 * share, tall: tall * 0.5, across: lines[i], high: 1 })),
    { ...spot(last), id: 0, label: 'Cancelar', r: 0.34 * share, across: last, high: CROSS },
  ];
  stage.world.add(board);
  if (under) under.visible = false;
  stage.tween(190, (part) => board.scale.setScalar(share * (0.86 + part * 0.14)));
  return {
    options,
    light(option) {
      lit.visible = Boolean(option);
      if (option) {
        lit.position.set(0, option.across, 0.02);
        lit.scale.set(0.94, option.high * 0.94, 1);
      }
      stage.stir();
    },
    close() {
      board.removeFromParent();
      if (under) under.visible = true;
      stage.stir();
    },
  };
}
