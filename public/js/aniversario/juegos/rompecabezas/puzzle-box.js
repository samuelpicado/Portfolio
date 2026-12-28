const HEAD = { low: 54, side: 104 };
const PAD = 12;
const SPREAD = 1.5;
const SHARE = { low: 0.64, side: 0.5 };
const FOLLOW = 85;
const FRICTION = 380;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function createBox() {
  const box = {
    isOn: false, isLow: true, isBig: false, isEdges: false, isHues: false,
    shown: [], hidden: [], lanes: 1, pitch: 1, zoom: 1, size: 0, goal: 0, scroll: 0, speed: 0, base: 0,
  };
  let stage = { width: 1, height: 1 };

  const long = () => (box.isLow ? stage.width : stage.height - HEAD.side);
  const most = () => Math.max(0, Math.ceil(box.shown.length / box.lanes) * box.pitch + PAD * 2 - long());
  const edge = () => (box.isLow ? stage.height : stage.width) - box.size;

  function spotOf(i) {
    const along = PAD + (Math.floor(i / box.lanes) + 0.5) * box.pitch;
    const across = ((i % box.lanes) + 0.5) * box.pitch;
    return box.isLow ? { x: along, y: HEAD.low + across } : { x: PAD + across, y: along };
  }
  const reflow = () => box.shown.forEach((group, i) => { group.to = spotOf(i); });

  const views = {
    get tray() { return box.isLow ? [box.zoom, -box.scroll, edge()] : [box.zoom, edge(), HEAD.side - box.scroll]; },
    get panel() { return { area: box.isLow ? [0, edge(), stage.width, stage.height] : [edge(), 0, stage.width, stage.height], isLow: box.isLow }; },
  };
  const toScreen = ({ x, y }) => {
    const [, left, top] = views.tray;
    return [x + left, y + top];
  };
  const toBox = (x, y) => {
    const [, left, top] = views.tray;
    return { x: x - left, y: y - top };
  };

  return Object.assign(box, {
    toScreen,
    toBox,
    view: () => views.tray,
    panel: () => views.panel,
    count: () => box.shown.length + box.hidden.length,
    all: () => [...box.shown, ...box.hidden],

    clear() {
      Object.assign(box, { isOn: false, isBig: false, isEdges: false, isHues: false, shown: [], hidden: [], scroll: 0, speed: 0, size: 0, goal: 0 });
    },
    lay(area, { wide, tall }, isQuick) {
      stage = area;
      box.isLow = stage.width < stage.height * 0.9;
      const isSmall = Math.min(stage.width, stage.height) < 560;
      const width = isSmall ? 44 : 56;
      box.zoom = width / Math.max(wide, tall);
      box.pitch = width * SPREAD;
      const room = box.isLow ? stage.height : stage.width;
      const usual = box.isLow ? (stage.height > 620 ? 2 : 1) : clamp(Math.round((stage.width * 0.17) / box.pitch), 2, 4);
      const big = Math.floor((room * SHARE[box.isLow ? 'low' : 'side']) / box.pitch);
      box.lanes = box.isBig ? Math.max(usual, big) : usual;
      const deep = (lanes) => (box.isOn ? lanes * box.pitch + (box.isLow ? HEAD.low + 6 : PAD * 2) : 0);
      box.isEmpty = !box.count();
      box.base = deep(box.isEmpty && box.isLow ? 0 : usual);
      box.goal = box.isBig ? deep(box.lanes) : box.base;
      if (isQuick) box.size = box.goal;
      box.scroll = clamp(box.scroll, 0, most());
      reflow();
    },
    contains: (x, y) => box.isOn && (box.isLow ? y > edge() : x > edge()),
    hit(x, y) {
      const spot = toBox(x, y);
      let near;
      box.shown.forEach((group) => {
        const far = Math.hypot(group.at.x - spot.x, group.at.y - spot.y);
        if (far < box.pitch * 0.62 && (!near || far < near.far)) near = { group, far };
      });
      return near?.group;
    },
    take(group) {
      const { shown, lanes } = box;
      let i = shown.indexOf(group);
      if (i < 0) {
        box.hidden = box.hidden.filter((some) => some !== group);
        return;
      }
      for (; i + lanes < shown.length; i += lanes) shown[i] = shown[i + lanes];
      const last = shown.pop();
      if (i < shown.length) shown[i] = last;
      box.scroll = clamp(box.scroll, 0, most());
      reflow();
    },
    put(group, x, y) {
      const { shown, lanes } = box;
      const spot = toBox(x, y);
      const [along, across] = box.isLow ? [spot.x, spot.y - HEAD.low] : [spot.y, spot.x - PAD];
      const lane = clamp(Math.floor(across / box.pitch), 0, lanes - 1);
      const goal = clamp(Math.floor((along - PAD) / box.pitch), 0, Math.ceil(shown.length / lanes)) * lanes + lane;
      let i = shown.length;
      shown.push(group);
      while (i % lanes !== lane && i > 0) {
        [shown[i - 1], shown[i]] = [shown[i], shown[i - 1]];
        i -= 1;
      }
      for (; i - lanes >= goal; i -= lanes) [shown[i - lanes], shown[i]] = [shown[i], shown[i - lanes]];
      group.at = spot;
      reflow();
    },
    add(groups) {
      groups.forEach((group) => { (box.isEdges && !group.pieces[0].isEdge ? box.hidden : box.shown).push(group); });
      reflow();
    },
    sift(isEdges) {
      const all = box.all();
      const back = box.hidden;
      box.isEdges = isEdges;
      box.shown = isEdges ? all.filter(({ pieces }) => pieces[0].isEdge) : all;
      box.hidden = isEdges ? all.filter(({ pieces }) => !pieces[0].isEdge) : [];
      box.scroll = 0;
      reflow();
      back.forEach((group) => { group.at = { ...group.to }; });
    },
    sort(order) {
      box.shown.sort(order);
      box.hidden.sort(order);
      box.scroll = 0;
      reflow();
    },
    slide(distance) { box.scroll = clamp(box.scroll + distance, 0, most()); },
    step(passed, isQuick) {
      let isBusy = false;
      const follow = isQuick ? 1 : 1 - Math.exp(-passed / FOLLOW);
      if (box.size !== box.goal) {
        box.size += (box.goal - box.size) * follow;
        if (Math.abs(box.goal - box.size) < 0.4) box.size = box.goal;
        isBusy = true;
      }
      if (box.speed) {
        box.slide(box.speed * passed);
        box.speed *= Math.exp(-passed / FRICTION);
        if (Math.abs(box.speed) < 0.012 || box.scroll <= 0 || box.scroll >= most()) box.speed = 0;
        isBusy = true;
      }
      let isMoved = false;
      box.shown.forEach((group) => {
        const { at, to } = group;
        if (group.wait > 0 && !isQuick) {
          group.wait -= passed;
          isMoved = true;
          return;
        }
        if (at.x === to.x && at.y === to.y && group.scale === 1) return;
        isMoved = true;
        at.x += (to.x - at.x) * follow;
        at.y += (to.y - at.y) * follow;
        group.scale += (1 - group.scale) * follow;
        if (Math.abs(at.x - to.x) + Math.abs(at.y - to.y) + Math.abs(group.scale - 1) * 40 < 0.4) {
          Object.assign(at, to);
          group.scale = 1;
        }
      });
      return { isBusy: isBusy || isMoved, isMoved };
    },
  });
}
