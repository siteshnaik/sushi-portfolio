import {
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  PlaneGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { food, hoverOutline, outline, theme } from '@/shared/palette';
import { border, type Frame, frames, pictureSize } from './frames';
import { paintPicture } from './paint';

// One texture holds every picture, plus a row of plain colors for the wood and nails.
const atlas = { width: 2048, height: 1024, scale: 6.4, gap: 8, swatch: 24 };
const swatches = [...new Set([outline, hoverOutline, food.plate, food.plateRim, theme.roof[0], theme.woodLight[0], ...frames.map((f) => f.color)])];

/** Top left corner of each picture in the texture, in pixels. */
const spots = new Map<string, [number, number]>();
let x: number = atlas.gap;
let y: number = atlas.gap;
let rowHeight = 0;
for (const frame of [...frames].sort((a, b) => pictureSize(b)[1] - pictureSize(a)[1])) {
  const [w, h] = pictureSize(frame).map((cm) => Math.ceil(cm * atlas.scale));
  if (x + w + atlas.gap > atlas.width) {
    x = atlas.gap;
    y += rowHeight + atlas.gap;
    rowHeight = 0;
  }
  spots.set(frame.id, [x, y]);
  x += w + atlas.gap;
  rowHeight = Math.max(rowHeight, h);
}

export function paintAtlas(name: string) {
  const canvas = document.createElement('canvas');
  canvas.width = atlas.width;
  canvas.height = atlas.height;
  const ctx = canvas.getContext('2d')!;
  for (const frame of frames) {
    ctx.save();
    ctx.translate(...spots.get(frame.id)!);
    paintPicture(ctx, frame, name, atlas.scale);
    ctx.restore();
  }
  swatches.forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.fillRect(i * atlas.swatch, atlas.height - atlas.swatch, atlas.swatch, atlas.swatch);
  });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const cm = 0.01;
const tau = Math.PI * 2;

/** Points every corner of a shape at one plain color of the texture. */
function plain(shape: BufferGeometry, color: string) {
  const geometry = shape.index ? shape.toNonIndexed() : shape;
  const u = ((swatches.indexOf(color) + 0.5) * atlas.swatch) / atlas.width;
  const uv = Array.from({ length: geometry.attributes.position.count }, () => [u, (0.5 * atlas.swatch) / atlas.height]);
  geometry.setAttribute('uv', new Float32BufferAttribute(uv.flat(), 2));
  geometry.clearGroups();
  return geometry;
}

const bar = (w: number, h: number, d: number, at: [number, number, number], color: string, turn = 0) =>
  plain(new RoundedBoxGeometry(w * cm, h * cm, d * cm, 2, Math.min(w, h, d) * 0.3 * cm), color)
    .rotateZ(turn)
    .translate(at[0] * cm, at[1] * cm, at[2] * cm);

/** The picture itself, showing its part of the texture. */
function picture(frame: Frame, depth: number) {
  const [w, h] = pictureSize(frame);
  const [left, top] = spots.get(frame.id)!;
  const round = frame.look === 'round';
  const geometry = (round ? new CircleGeometry((w / 2) * cm, 40) : new PlaneGeometry(w * cm, h * cm, 12, 10)).toNonIndexed();
  const { uv, position } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(
      i,
      (left + uv.getX(i) * w * atlas.scale) / atlas.width,
      1 - (top + (1 - uv.getY(i)) * h * atlas.scale) / atlas.height,
    );
    position.setZ(i, (depth + curl(frame, position.getX(i) / cm, position.getY(i) / cm)) * cm);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** How far loose paper bends away from the wall: the free lower corners lift. */
function curl({ look, size: [w, h] }: Frame, px: number, py: number) {
  if (look !== 'paper') return 0;
  const corner = Math.max(0, Math.abs(px) / (w / 2) - 0.35) * Math.max(0, -py / (h / 2) - 0.1);
  return corner ** 1.5 * (px > 0 ? 13 : 7);
}

/** A flat backing, `margin` cm larger than the frame. It reads as the ink line around it. */
function backing(frame: Frame, margin: number, depth: number, color: string) {
  const [w, h] = frame.size;
  if (frame.look === 'round') return plain(new CircleGeometry((w / 2 + margin) * cm, 48).translate(0, 0, depth * cm), color);
  if (frame.look === 'sticks') {
    return mergeGeometries(
      sticks(frame).map(([sw, sh, at]) => bar(sw + margin * 2, sh + margin * 2, 0.3, [at[0], at[1], depth], color)),
    );
  }
  if (frame.look === 'paper') {
    const sheet = new PlaneGeometry((w + margin * 2) * cm, (h + margin * 2) * cm, 12, 10);
    const { position } = sheet.attributes;
    for (let i = 0; i < position.count; i++) {
      position.setZ(i, (depth + curl(frame, position.getX(i) / cm, position.getY(i) / cm)) * cm);
    }
    return plain(sheet, color);
  }
  return bar(w + margin * 2, h + margin * 2, 0.3, [0, 0, depth], color);
}

/** Four chopsticks laid across each other, with their ends sticking out. */
function sticks({ size: [w, h] }: Frame): [w: number, h: number, at: [number, number, number]][] {
  const thick = 4;
  const over = 3;
  return [
    [w + over * 2, thick, [0, h / 2 - thick / 2, 3.6]],
    [w + over * 2, thick, [0, -h / 2 + thick / 2, 3.6]],
    [thick, h + over * 2, [w / 2 - thick / 2, 0, 2.4]],
    [thick, h + over * 2, [-w / 2 + thick / 2, 0, 2.4]],
  ];
}

function surround(frame: Frame): BufferGeometry[] {
  const { look, color } = frame;
  const [w, h] = frame.size;
  const b = border[look];
  if (look === 'paper') {
    return [-1, 1].map((s) =>
      plain(new SphereGeometry(2.3 * cm, 12, 8), theme.roof[0]).translate(s * (w / 2 - 5) * cm, (h / 2 - 4.5) * cm, 2 * cm),
    );
  }
  if (look === 'round') {
    return [plain(new TorusGeometry((w / 2 - b / 2) * cm, (b / 2) * cm, 8, 40), color).translate(0, 0, 2.2 * cm)];
  }
  if (look === 'sticks') {
    // lashed together at the crossings
    const knots = [-1, 1].flatMap((sx) =>
      [-1, 1].map((sy) => bar(5.6, 2, 5, [sx * (w / 2 - 2), sy * (h / 2 - 2), 3.4], food.plateRim, (sx * sy * Math.PI) / 4)),
    );
    return [...sticks(frame).map(([sw, sh, at]) => bar(sw, sh, 3, at, color)), ...knots];
  }
  return [
    ...[-1, 1].map((s) => bar(w, b, 4.4, [0, s * (h / 2 - b / 2), 2.4], color)),
    ...[-1, 1].map((s) => bar(b, h - b * 1.6, 4, [s * (w / 2 - b / 2), 0, 2.4], color)),
  ];
}

/** Extras for the largest frame: a gold lip and a ribbon on the corner. */
function honours({ size: [w, h] }: Frame): BufferGeometry[] {
  const [iw, ih] = [w / 2 - 5.2, h / 2 - 5.2];
  const [rx, ry] = [-w / 2 + 5, h / 2 - 5];
  const tail = (s: number) => bar(5, 15, 1, [rx + s * 3.6, ry - 9, 5.4], food.plateRim, s * 0.32);
  return [
    ...[-1, 1].map((s) => bar(iw * 2, 1.3, 2, [0, s * ih, 3.6], hoverOutline)),
    ...[-1, 1].map((s) => bar(1.3, ih * 2, 2, [s * iw, 0, 3.6], hoverOutline)),
    tail(-1),
    tail(1),
    ...Array.from({ length: 10 }, (_, i) =>
      plain(new SphereGeometry(2.5 * cm, 8, 6), theme.roof[0]).translate(
        (rx + Math.cos((i / 10) * tau) * 5.4) * cm,
        (ry + Math.sin((i / 10) * tau) * 5.4) * cm,
        6.4 * cm,
      ),
    ),
    plain(new CylinderGeometry(5.4 * cm, 5.4 * cm, 2.4 * cm, 20).rotateX(Math.PI / 2), hoverOutline).translate(rx * cm, ry * cm, 7.4 * cm),
    plain(new CylinderGeometry(3.2 * cm, 3.2 * cm, 1 * cm, 16).rotateX(Math.PI / 2), food.plate).translate(rx * cm, ry * cm, 8.6 * cm),
  ];
}

const nailAbove = 5;

/** String from a nail down to the back of the frame. */
function hanging({ look, size: [w, h] }: Frame): BufferGeometry[] {
  if (look === 'paper') return [];
  const reach = w * 0.22;
  const drop = nailAbove + 3;
  const length = Math.hypot(reach, drop);
  return [
    ...[-1, 1].map((s) =>
      bar(length, 0.7, 0.7, [(s * reach) / 2, h / 2 + nailAbove - drop / 2, 0.8], outline, -s * Math.atan2(drop, reach)),
    ),
    plain(new SphereGeometry(1.5 * cm, 10, 8), theme.roof[0]).translate(0, (h / 2 + nailAbove) * cm, 1.2 * cm),
  ];
}

export interface Hanging {
  frame: Frame;
  geometry: BufferGeometry;
  halo: BufferGeometry;
  /** The nail, which the frame turns around. */
  pivot: [number, number, number];
  tilt: number;
  /** From the nail down to the middle of the frame, in metres. */
  drop: number;
}

export const hangings: Hanging[] = frames.map((frame) => {
  const drop = (frame.look === 'paper' ? 0 : frame.size[1] / 2 + nailAbove) * cm;
  const tilt = (frame.tilt * Math.PI) / 180;
  const parts = [
    backing(frame, 1.3, 0.3, outline),
    picture(frame, frame.look === 'paper' ? 0.7 : 1.6),
    ...surround(frame),
    ...hanging(frame),
    ...(frame.id === 'degree' ? honours(frame) : []),
  ].map((g) => g.translate(0, -drop, 0));
  return {
    frame,
    geometry: mergeGeometries(parts),
    halo: backing(frame, 3.4, 0, hoverOutline).translate(0, -drop, 0),
    pivot: [frame.at[0] * cm - Math.sin(tilt) * drop, frame.at[1] * cm + Math.cos(tilt) * drop, 0],
    tilt,
    drop,
  };
});

/** Flat shade on the wall behind every frame. */
export const shadows = mergeGeometries(
  frames.map((frame) => {
    const [w, h] = frame.size;
    const shape = frame.look === 'round' ? new CircleGeometry((w / 2 + 1.3) * cm, 32) : new PlaneGeometry((w + 2.6) * cm, (h + 2.6) * cm);
    return shape
      .rotateZ((frame.tilt * Math.PI) / 180)
      .translate((frame.at[0] + 2.5) * cm, (frame.at[1] - 3.5) * cm, 0);
  }),
);
