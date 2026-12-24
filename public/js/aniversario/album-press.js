import * as THREE from '../../assets/librerias/three.module.min.js';
import { board } from './lobby-paint.js';
import { createBrush, photosOf } from './album-paint.js';
import { PAPER } from './album-pages.js';

// The press: it paints the pages that are about to be seen while nothing moves,
// and keeps only a few of them in the graphics card. Whatever is asked before its
// time gets a small, rough version that takes almost nothing.

const KEPT = 10;
const ROUGH = 14;
const PICTURES = 90;
// How tall the small picture of each photo is
const SMALL = 380;
// How long, in milliseconds, rough pages can be painted for in one frame
const SLICE = 4;

function createShelf(most, drop) {
  const items = new Map();
  return {
    get(key) {
      const item = items.get(key);
      if (item) {
        items.delete(key);
        items.set(key, item);
      }
      return item;
    },
    set(key, item) {
      items.set(key, item);
      if (items.size <= most) return;
      const [oldest, old] = items.entries().next().value;
      items.delete(oldest);
      drop?.(old);
    },
    has: (key) => items.has(key),
    clear() {
      items.forEach((item) => drop?.(item));
      items.clear();
    },
  };
}

// `calm()` waits until there is time to paint.
export function createPress(renderer, first, { anisotropy, calm, onReady }) {
  let pages = first;
  const pictures = createShelf(PICTURES);
  const small = createBrush(224);
  let brush;
  let canvas;
  let slots = [];
  let turn = 0;
  let wanted = [];

  const load = (address) => {
    if (!pictures.has(address)) {
      const item = { picture: undefined };
      const image = new Image();
      image.decoding = 'async';
      image.src = address;
      // One that is lost on its way is asked for again.
      const again = () => new Promise((resolve) => { setTimeout(resolve, 900); }).then(() => {
        image.src = address;
        return image.decode();
      });
      item.ready = image.decode().catch(again).then(() => { item.picture = image; }, () => {});
      pictures.set(address, item);
    }
    return pictures.get(address);
  };

  // On a page with a lot of photos the small ones are big enough.
  const sharpOf = (page, photo) => {
    const print = page.prints?.find((some) => some.photo === photo);
    return print && (print.height / PAPER.width) * brush.width < SMALL * 1.1 ? photo.small : photo.medium;
  };
  // The best picture there is right now for each photo
  const chosen = (page, sharp) => new Map(photosOf(page).map((photo) => [
    photo, (sharp && load(sharpOf(page, photo)).picture) || load(photo.small).picture,
  ]));

  const newTexture = (image) => {
    const texture = new THREE.Texture(image);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = anisotropy;
    return texture;
  };

  // With no time left in this frame, a page is only paper until the next one.
  let started = 0;
  let painted = 0;
  const empty = [0, 1].map((number) => {
    const [picture, context] = board(small.width, small.height);
    small.paint(context, number, { kind: 'photos', prints: [], seed: 1 }, new Map());
    return newTexture(picture);
  });
  empty.forEach((texture) => { texture.needsUpdate = true; });

  const rough = createShelf(ROUGH, ({ texture }) => texture.dispose());
  function getRough(number) {
    const page = pages[number];
    const known = rough.get(number);
    const now = photosOf(page).filter(({ small: address }) => load(address).picture).length;
    if (known && known.pictures >= now) return known.texture;
    if (painted && performance.now() - started > SLICE) {
      onReady(number);
      return known?.texture ?? empty[number % 2];
    }
    painted += 1;
    const [picture, context] = known ? [known.canvas, known.canvas.getContext('2d')] : board(small.width, small.height);
    small.paint(context, number, page, chosen(page));
    const texture = known?.texture ?? newTexture(picture);
    texture.needsUpdate = true;
    if (known) known.pictures = now;
    else rough.set(number, { texture, canvas: picture, pictures: now });
    return texture;
  }

  const slotOf = (number) => slots.find((slot) => slot.number === number);

  // The next page takes the place of the one that is farther from being needed.
  function emptySlot() {
    if (slots.length < KEPT) {
      slots.push({ number: -1, texture: newTexture(canvas) });
      return slots.at(-1);
    }
    return slots.filter(({ number }) => !wanted.includes(number)).sort((a, b) => a.used - b.used)[0];
  }

  async function print(number, sharp, mine) {
    await calm(number);
    if (mine !== turn) return;
    const slot = slotOf(number) ?? emptySlot();
    if (!slot) return;
    brush.paint(canvas.getContext('2d'), number, pages[number], chosen(pages[number], sharp));
    slot.number = number;
    slot.sharp = sharp;
    slot.used = performance.now();
    slot.texture.needsUpdate = true;
    // The canvas is free for the next page as soon as this one is up.
    renderer.initTexture(slot.texture);
    onReady(number);
  }

  async function run(mine) {
    for (const [i, number] of wanted.entries()) {
      const slot = slotOf(number);
      if (slot) slot.used = performance.now();
      if (slot?.sharp) continue;
      const photos = photosOf(pages[number]);
      const sharp = Promise.all(photos.map((photo) => load(sharpOf(pages[number], photo)).ready));
      // What is in sight does not wait for its big pictures.
      if (!slot && i < 2) {
        const soon = await Promise.race([sharp.then(() => true), Promise.all(photos.map((photo) => load(photo.small).ready)).then(() => false)]);
        if (mine !== turn) return;
        if (!soon) await print(number, false, mine);
      }
      await sharp;
      if (mine !== turn) return;
      await print(number, true, mine);
      if (mine !== turn) return;
    }
  }

  return {
    // How wide a page has to be painted. The ones there were are of no use then.
    resize(width) {
      const next = Math.min(1060, Math.max(560, Math.ceil(width / 90) * 90));
      if (brush?.width === next) return;
      brush = createBrush(next);
      [canvas] = board(brush.width, brush.height);
      slots.forEach(({ texture }) => texture.dispose());
      slots = [];
      turn += 1;
      if (wanted.length) run(turn);
    },
    // The pages that will be needed, the closest ones first
    want(numbers) {
      const next = numbers.filter((number) => pages[number]);
      if (next.join() === wanted.join()) return;
      wanted = next;
      turn += 1;
      run(turn);
    },
    // Before asking for the textures of a frame
    begin() {
      started = performance.now();
      painted = 0;
    },
    texture(number) {
      return slotOf(number)?.texture ?? getRough(number);
    },
    has: (number) => Boolean(slotOf(number)),
    // Another album, with some more photos or without one
    change(next) {
      pages = next;
      slots.forEach((slot) => Object.assign(slot, { number: -1, sharp: false, used: 0 }));
      rough.clear();
      wanted = [];
      turn += 1;
    },
    // The graphics card forgot everything.
    renew() {
      slots.forEach(({ texture }) => texture.dispose());
      slots = [];
      rough.clear();
      turn += 1;
      run(turn);
    },
  };
}
