import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { heartModel, heartRelief } from '../../acceso/heart-lock.js';
import { joined, rounded, slab } from '../../lobby/lobby-kit.js';
import { FINE } from '../../comun/sharpness.js';
import { blank } from './table-stage.js';

export const HEART = new Path2D('M0 34C-28 13-40-1-40-16C-40-29-31-37-20-37C-11-37-4-32 0-24C4-32 11-37 20-37C31-37 40-29 40-16C40-1 28 13 0 34Z');
const TAU = Math.PI * 2;

export function drawHeart(brush, x, y, width, fill, lean = 0) {
  brush.save();
  brush.translate(x, y);
  brush.rotate(lean);
  brush.scale(width / 80, width / 80);
  brush.fillStyle = fill;
  brush.fill(HEART);
  brush.restore();
}

export function lathe(points, { segments = 64, bevel = 0.014 } = {}) {
  const profile = [];
  points.forEach(([radius, height], i) => {
    const [before, after] = [points[i - 1], points[i + 1]];
    if (!before || !after || !bevel) {
      profile.push([radius, height]);
      return;
    }
    const cut = ([x, y]) => {
      const length = Math.hypot(x - radius, y - height) || 1;
      const part = Math.min(0.45, bevel / length);
      return [radius + (x - radius) * part, height + (y - height) * part];
    };
    const [from, to] = [cut(before), cut(after)];
    const middle = [(from[0] + to[0] + radius * 2) / 4, (from[1] + to[1] + height * 2) / 4];
    profile.push(from, middle, to);
  });
  return new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(Math.max(1e-4, x), y)), segments).rotateX(Math.PI / 2);
}

export function flat(geometry) {
  const { position, normal } = geometry.attributes;
  for (let i = 0; i < position.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => position.getZ(i + k));
    if (Math.abs(a - b) + Math.abs(b - c) > 1e-5) continue;
    const way = Math.sign(normal.getZ(i));
    for (let k = 0; k < 3; k += 1) normal.setXYZ(i + k, 0, 0, way);
  }
  return geometry;
}

export function ball(radius, at = [0, 0, 0], detail = 28) {
  return new THREE.SphereGeometry(radius, detail, Math.round(detail * 0.7)).translate(...at);
}

export function arcProfile(center, radius, from, to, steps = 10) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = from + ((to - from) * i) / steps;
    return [Math.cos(angle) * radius, center + Math.sin(angle) * radius];
  });
}

export function ringPart(inner, outer, from, to, depth, at = 0) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outer, from, to, false);
  shape.absarc(0, 0, inner, to, from, true);
  shape.closePath();
  return slab(shape, depth, 0.012, { segments: 3, curve: 9 }).translate(0, 0, at);
}

export const heartPieces = [heartRelief, () => heartModel().small];

export function trayPieces({ wide, tall, thick, rim = 0.5, radius = 0.45 }) {
  const [fullWide, fullTall] = [wide + rim * 2, tall + rim * 2];
  const line = 0.055;
  return [
    () => flat(slab(rounded(fullWide, fullTall, radius), thick - 0.1, 0.05, { segments: 6, curve: 28 })),
    () => {
      const edge = rounded(wide + line * 2, tall + line * 2, 0.09);
      edge.holes.push(rounded(wide, tall, 0.04, THREE.Path));
      return slab(edge, 0.05, 0.012, { segments: 3, curve: 8 });
    },
    () => {
      const belt = rounded(fullWide + 0.03, fullTall + 0.03, radius + 0.015);
      belt.holes.push(rounded(fullWide - 0.1, fullTall - 0.1, radius - 0.05, THREE.Path));
      return slab(belt, 0.045, 0.012, { segments: 3, curve: 28 });
    },
  ];
}

export function tray(stage, { coat = 'walnut', trim = 'chrome', parent, ...sizes }) {
  const { coats } = stage;
  const { thick } = sizes;
  const [body, edge, belt] = trayPieces(sizes).map((make) => make());
  stage.add(edge, coats[trim], { at: [0, 0, 0.004], parent });
  stage.add(belt, coats[trim], { at: [0, 0, -thick + 0.16], parent });
  return stage.add(body, coats[coat] ?? coat, { at: [0, 0, -thick / 2 - 0.03], parent });
}

export function sheet(stage, map, wide, tall, { z = 0, gloss = true, ...options } = {}) {
  const material = stage.keep(gloss ? stage.kit.shiny({ map, color: '#f8f8f4', roughness: 0.6, envMapIntensity: 0.1, clearcoat: 0.12, specularIntensity: 0.5, ...options }) : new THREE.MeshLambertMaterial({ map, ...options }));
  return stage.add(new THREE.PlaneGeometry(wide, tall), material, { at: [0, 0, z], casts: false });
}

export const checks = (stage, name = 'checks', options = {}) => stage.painting(name, () => paintChecks(options));

function paintChecks({
  size = FINE, light = ['#f7ecd6', '#ecdcbc'], dark = ['#417a6b', '#2b5b50'], seams = ['rgba(255, 255, 255, .85)', 'rgba(8, 32, 26, .5)'], isDarkFirst = true,
}) {
  return blank(size, size, (brush) => {
    const cell = size / 8;
    for (let row = 0; row < 8; row += 1) {
      for (let column = 0; column < 8; column += 1) {
        const isDark = ((row + column) % 2 === 1) === isDarkFirst;
        const [x, y] = [column * cell, row * cell];
        const coat = brush.createLinearGradient(x, y, x + cell * 0.7, y + cell);
        (isDark ? dark : light).forEach((color, i) => coat.addColorStop(i, color));
        brush.fillStyle = coat;
        brush.fillRect(x, y, cell, cell);
        brush.save();
        brush.beginPath();
        brush.rect(x, y, cell, cell);
        brush.clip();
        brush.lineWidth = cell * 0.007;
        const seed = (row * 37 + column * 61) % 17;
        for (let i = 0; i < 26; i += 1) {
          const wave = Math.sin(i * 0.9 + seed) * 0.05;
          brush.strokeStyle = isDark ? `rgba(206, 240, 222, ${0.03 + ((i * 7 + seed) % 5) * 0.012})` : `rgba(150, 108, 58, ${0.025 + ((i * 7 + seed) % 5) * 0.012})`;
          brush.beginPath();
          brush.moveTo(x, y + cell * (i / 25 + wave));
          brush.bezierCurveTo(x + cell * 0.3, y + cell * (i / 25 + wave + 0.03), x + cell * 0.7, y + cell * (i / 25 + wave - 0.05), x + cell, y + cell * (i / 25 + wave * 0.4));
          brush.stroke();
        }
        brush.restore();
        brush.lineWidth = cell * 0.022;
        brush.strokeStyle = seams[Number(isDark)];
        brush.strokeRect(x + cell * 0.011, y + cell * 0.011, cell * 0.978, cell * 0.978);
      }
    }
  });
}

export function letterFrame(stage, wide, rim, isTurned = false) {
  const side = wide + rim * 2;
  const detail = Math.round(FINE / 1.5);
  const map = stage.painting(isTurned ? 'letters-turned' : 'letters', () => blank(detail, detail, (brush, size) => {
    const unit = size / side;
    brush.font = `600 ${unit * 0.25}px Bricolage, sans-serif`;
    brush.textAlign = 'center';
    brush.textBaseline = 'middle';
    brush.fillStyle = '#d5e6df';
    for (let i = 0; i < 8; i += 1) {
      const along = (rim + i + 0.5) * unit;
      [rim * 0.46, side - rim * 0.46].forEach((across) => {
        brush.fillText('abcdefgh'[isTurned ? 7 - i : i], along, across * unit);
        brush.fillText(String(isTurned ? i + 1 : 8 - i), across * unit, along);
      });
    }
  }));
  const material = stage.keep(new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: 0.86 }));
  stage.add(new THREE.PlaneGeometry(side, side), material, { at: [0, 0, 0.026], casts: false, gets: false, order: 1 });
}

export function scatter(stage, pictures, [wide, high = wide], own) {
  const { width, height, thick } = stage.view;
  const isUpright = height > width * 1.25;
  if ((width / height < 1.45 && !isUpright && !own) || !pictures.length) return;
  const low = -thick;
  const size = own?.size ?? (isUpright ? wide * 0.36 : wide * 0.27);
  const places = own?.places ?? (isUpright
    ? [[-0.27 * wide, high * 0.5 + wide * 0.3, 0.13], [0.27 * wide, high * 0.5 + wide * 0.25, -0.1], [-0.25 * wide, -high * 0.5 - wide * 0.27, -0.14], [0.28 * wide, -high * 0.5 - wide * 0.24, 0.12]]
    : [[-0.75, 0.27, 0.13], [0.79, 0.2, -0.1], [-0.83, -0.26, -0.16], [0.75, -0.29, 0.15]].map(([x, y, lean]) => [x * wide, y * high, lean]));
  places.forEach(([x, y, lean], i) => {
    const picture = pictures[i];
    const { y: down } = stage.project(x, y, low);
    const room = stage.perUnit(x, y, low) * size * 0.45;
    if (!picture || down < room || down > height - room * 0.4) return;
    const ratio = Math.min(1.5, Math.max(0.67, picture.naturalWidth / picture.naturalHeight));
    const [across, tall] = ratio > 1 ? [size, size / ratio] : [size * ratio, size];
    const edge = size * 0.055;
    const detail = Math.round(FINE / 3);
    const canvas = blank(detail, Math.round(detail / ((across + edge * 2) / (tall + edge * 2))), (brush, width, height) => {
      brush.fillStyle = '#fffaf5';
      brush.fillRect(0, 0, width, height);
      const border = (edge / (across + edge * 2)) * width;
      const [roomWide, roomTall] = [width - border * 2, height - border * 2];
      const zoom = Math.max(roomWide / picture.naturalWidth, roomTall / picture.naturalHeight);
      const [cutWide, cutTall] = [roomWide / zoom, roomTall / zoom];
      brush.drawImage(picture, (picture.naturalWidth - cutWide) / 2, (picture.naturalHeight - cutTall) / 2, cutWide, cutTall, border, border, roomWide, roomTall);
    });
    const material = stage.keep(new THREE.MeshLambertMaterial({ map: stage.picture(canvas) }));
    const sheetOf = new THREE.PlaneGeometry(across + edge * 2, tall + edge * 2, 10, 1);
    const { position } = sheetOf.attributes;
    for (let k = 0; k < position.count; k += 1) position.setZ(k, 0.05 * ((position.getX(k) / across) * 2) ** 2);
    sheetOf.computeVertexNormals();
    stage.add(sheetOf, material, { at: [x, y, low + 0.03 + i * 0.004], turn: [0, 0, lean] });
  });
}

export function settle(piece, at) {
  piece.position.set(...at);
  piece.userData.home = [...at];
}

export { joined, rounded, slab, TAU, THREE };
