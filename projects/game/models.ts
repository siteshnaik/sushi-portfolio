import {
  BoxGeometry, BufferGeometry, CapsuleGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry,
  Float32BufferAttribute, LatheGeometry, Matrix4, SphereGeometry, TorusGeometry, Vector2,
} from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { chefColors, food, outline as ink, theme } from '@/shared/palette';

// Every model is one geometry with its colors and its ink outline baked in, so each costs one draw call.
// The dragon flies towards -z.

type Spot = [number, number, number];

/** A piece of a model. `line` is the outline thickness in metres, 0 for none. */
function part(shape: BufferGeometry, color: string, at: Spot = [0, 0, 0], line = 0.03, turn: Spot = [0, 0, 0]) {
  const geometry = shape.index ? shape.toNonIndexed() : shape;
  geometry.deleteAttribute('uv');
  geometry.rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]).translate(...at);
  paint(geometry, color);
  if (!line) return geometry;

  // The outline is the same shape, slightly larger and inside out: only its far side is drawn.
  const hull = geometry.clone();
  hull.deleteAttribute('normal');
  hull.deleteAttribute('color');
  const smooth = mergeVertices(hull, 1e-4);
  smooth.computeVertexNormals();
  const position = smooth.getAttribute('position');
  const normal = smooth.getAttribute('normal');
  for (let i = 0; i < position.count; i++) {
    position.setXYZ(i, position.getX(i) + normal.getX(i) * line, position.getY(i) + normal.getY(i) * line, position.getZ(i) + normal.getZ(i) * line);
  }
  const index = smooth.getIndex()!;
  for (let i = 0; i < index.count; i += 3) {
    const first = index.getX(i);
    index.setX(i, index.getX(i + 1));
    index.setX(i + 1, first);
  }
  const shell = smooth.toNonIndexed();
  paint(shell, ink);
  return mergeGeometries([geometry, shell]);
}

function paint(geometry: BufferGeometry, hex: string) {
  const color = new Color(hex);
  const { count } = geometry.getAttribute('position');
  geometry.setAttribute('color', new Float32BufferAttribute(Array.from({ length: count }, () => [color.r, color.g, color.b]).flat(), 3));
}

const box = (x: number, y: number, z: number) => new BoxGeometry(x, y, z);
const ball = (radius: number, x = 1, y = 1, z = 1) => new SphereGeometry(radius, 18, 12).scale(x, y, z);
const drum = (top: number, bottom: number, height: number) => new CylinderGeometry(top, bottom, height, 20);
const lathe = (points: [number, number][]) => new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), 24);
const day = (key: keyof typeof theme) => theme[key][0];
const both = (make: (side: 1 | -1) => BufferGeometry[]) => [...make(1), ...make(-1)];

/** Half a tube lying along z, open side down: a drape of fish over rice. */
const drape = (radius: number, length: number, thick: number) => {
  const shape = new CylinderGeometry(radius, radius, length, 12, 1, false, 0, Math.PI);
  return shape.rotateX(Math.PI / 2).rotateZ(Math.PI / 2).scale(1, 1 + thick, 1);
};

export const head = () => {
  const skin = food.avocado;
  return mergeGeometries([
    part(ball(0.5, 1, 0.86, 1), skin, [0, 0, 0], 0.04),
    part(ball(0.34, 1.15, 0.72, 1.05), skin, [0, -0.08, -0.5], 0.04),
    part(ball(0.3, 1.12, 0.4, 1), food.rice, [0, -0.24, -0.46], 0.03),
    part(new ConeGeometry(0.13, 0.3, 6), chefColors.apron, [0, 0.46, 0.06], 0.03, [0.45, 0, 0]),
    part(new ConeGeometry(0.11, 0.26, 6), chefColors.apron, [0, 0.3, 0.38], 0.03, [0.9, 0, 0]),
    ...both((side) => [
      part(ball(0.19, 1, 1.12, 1), '#ffffff', [side * 0.24, 0.32, -0.26], 0.03),
      part(ball(0.11, 0.9, 1.2, 0.8), chefColors.eyes, [side * 0.25, 0.35, -0.4], 0),
      part(ball(0.04), '#ffffff', [side * 0.21, 0.42, -0.485], 0),
      part(ball(0.05), food.avocadoRim, [side * 0.15, 0.05, -0.82], 0),
      part(ball(0.1, 1.2, 0.6, 0.5), chefColors.blush, [side * 0.33, -0.06, -0.66], 0),
      // Fried prawns make good horns.
      part(new CapsuleGeometry(0.085, 0.36, 3, 8), chefColors.apron, [side * 0.36, 0.52, 0.16], 0.03, [0.6, 0, side * -0.5]),
      part(new ConeGeometry(0.13, 0.24, 5), food.salmon, [side * 0.5, 0.72, 0.33], 0.025, [0.6, 0, side * -0.5]),
      part(new ConeGeometry(0.17, 0.42, 6), food.avocadoRim, [side * 0.56, 0.06, 0.18], 0.03, [0.7, 0, side * -1.2]),
      part(new CapsuleGeometry(0.025, 0.55, 2, 6), food.salmon, [side * 0.52, -0.06, -0.56], 0.015, [0.5, 0, side * -1.2]),
    ]),
  ]);
};

/** Rice in nori, standing on edge like a wheel. The colored part is separate, see `sliceFilling`. */
export const slice = () =>
  mergeGeometries([
    part(drum(0.4, 0.4, 0.34), food.nori, [0, 0, 0], 0.035, [Math.PI / 2, 0, 0]),
    part(drum(0.34, 0.34, 0.4), food.rice, [0, 0, 0], 0, [Math.PI / 2, 0, 0]),
  ]);

/** White, so each instance can have its own color. */
export const sliceFilling = () =>
  mergeGeometries([
    part(drum(0.17, 0.17, 0.43), '#ffffff', [0, 0, 0], 0, [Math.PI / 2, 0, 0]),
    part(drape(0.45, 0.32, 0.08), '#ffffff', [0, 0.02, 0], 0.025),
  ]);

export const tailFin = () =>
  mergeGeometries([
    part(new ConeGeometry(0.3, 0.6, 10), chefColors.apron, [0, 0, 0.05], 0.035, [Math.PI / 2, 0, 0]),
    ...both((side) => [part(ball(0.2, 0.75, 0.3, 1.5), food.salmon, [side * 0.15, 0.03, 0.5], 0.03, [0, side * 0.45, 0])]),
  ]);

const riceBed = () => part(new CapsuleGeometry(0.27, 0.42, 4, 12).rotateX(Math.PI / 2).scale(1.05, 0.8, 1), food.rice, [0, 0.2, 0], 0.035);

const fish = (color: string, stripe: string) => () =>
  mergeGeometries([
    riceBed(),
    part(new CapsuleGeometry(0.33, 0.5, 4, 12).rotateX(Math.PI / 2).scale(1, 0.48, 1), color, [0, 0.44, 0], 0.035),
    ...[-0.3, 0, 0.3].map((z) => part(box(0.46, 0.05, 0.07), stripe, [0, 0.585, z], 0, [0, 0.35, 0])),
  ]);

export const fillings = {
  salmon: fish(food.salmon, food.salmonStripe),
  tuna: fish(food.tuna, food.tunaStripe),
  tamago: () =>
    mergeGeometries([
      riceBed(),
      part(box(0.62, 0.24, 1.02), food.tamago, [0, 0.5, 0], 0.035),
      part(box(0.66, 0.5, 0.2), food.nori, [0, 0.39, 0], 0.02),
    ]),
};

/** Every danger stands in a soy dish with a persimmon rim, so it reads as "do not touch". */
const dish = () => [
  part(drum(0.52, 0.44, 0.1), day('roof'), [0, 0.06, 0], 0.03),
  part(new CircleGeometry(0.44, 16), food.soy, [0, 0.115, 0], 0, [-Math.PI / 2, 0, 0]),
];

export const wasabi = () =>
  mergeGeometries([
    ...dish(),
    part(lathe([[0.001, 0], [0.42, 0.04], [0.44, 0.2], [0.33, 0.33], [0.35, 0.46], [0.22, 0.58], [0.22, 0.68], [0.001, 0.98]]), food.wasabi, [0, 0.1, 0], 0.04),
    ...both((side) => [
      part(ball(0.1, 1, 1.1, 0.7), '#ffffff', [side * 0.14, 0.5, 0.33], 0.015),
      part(ball(0.05), chefColors.eyes, [side * 0.12, 0.49, 0.41], 0),
      part(box(0.22, 0.06, 0.07), ink, [side * 0.15, 0.63, 0.37], 0, [0, 0, side * 0.45]),
    ]),
    part(ball(0.09, 1.3, 0.7, 0.5), food.soy, [0, 0.31, 0.41], 0),
  ]);

export const bottle = () =>
  mergeGeometries([
    ...dish(),
    part(lathe([[0.001, 0], [0.36, 0.02], [0.38, 0.5], [0.3, 0.72], [0.15, 0.88], [0.15, 1.02], [0.001, 1.02]]), food.soy, [0, 0.1, 0], 0.04),
    part(lathe([[0.4, 0.17], [0.405, 0.47]]), food.plate, [0, 0.1, 0], 0),
    part(ball(0.1, 1, 1, 0.3), food.tuna, [0, 0.42, 0.39], 0),
    part(drum(0.17, 0.2, 0.22), food.tuna, [0, 1.2, 0], 0.035),
    part(box(0.12, 0.09, 0.26), food.tuna, [0, 1.27, 0.18], 0.03),
  ]);

/** Two sticks pinching the belt, tips down. */
export const chopsticks = () =>
  mergeGeometries([
    ...dish(),
    ...both((side) => [
      part(drum(0.1, 0.055, 2.5), food.tuna, [side * 0.3, 1.32, 0], 0.035, [0, 0, side * -0.17]),
      part(drum(0.112, 0.108, 0.2), chefColors.apron, [side * 0.43, 2.05, 0], 0, [0, 0, side * -0.17]),
    ]),
  ]);

export const plate = () =>
  mergeGeometries([
    part(lathe([[0.001, 0.02], [0.6, 0.02], [1.02, 0.14], [1.02, 0.18], [0.62, 0.08], [0.001, 0.08]]), food.plate, [0, 0, 0], 0.04),
    part(new TorusGeometry(0.98, 0.05, 6, 28), food.plateRim, [0, 0.17, 0], 0, [Math.PI / 2, 0, 0]),
    part(new TorusGeometry(0.58, 0.022, 4, 24), food.plateRim, [0, 0.09, 0], 0, [Math.PI / 2, 0, 0]),
  ]);

/** The arrow that floats above a plate. */
export const marker = () =>
  mergeGeometries([
    part(new ConeGeometry(0.34, 0.42, 4), chefColors.apron, [0, 0, 0], 0.045, [Math.PI, 0, 0]),
    part(box(0.2, 0.34, 0.2), chefColors.apron, [0, 0.36, 0], 0.045),
  ]);

/** Rice grain and steam puff in one: only its scale and color differ. */
export const crumb = () => part(ball(0.1, 1, 0.8, 1.2), '#ffffff', [0, 0, 0], 0);

// The street: one block that repeats.
export const BLOCK = 24;
const BLOCKS = 4;

const repeat = (parts: BufferGeometry[]) => {
  const block = mergeGeometries(parts);
  return mergeGeometries(Array.from({ length: BLOCKS }, (_, i) => block.clone().applyMatrix4(new Matrix4().makeTranslation(0, 0, BLOCK * (1 - i)))));
};

function shop(side: 1 | -1, z: number, wall: string, cloth: string) {
  const x = side * 7.6;
  const front = side * 5.9;
  return [
    part(box(3.4, 0.5, 5.4), day('woodDark'), [x, -0.55, z], 0.05),
    part(box(3, 2.6, 4.4), wall, [x, 1, z], 0.06),
    part(box(4.2, 0.3, 5.4), day('roof'), [x - side * 0.1, 2.5, z], 0.06, [0, 0, side * 0.12]),
    part(box(2.6, 0.45, 3.6), day('roof'), [x, 2.95, z], 0.06),
    part(box(0.35, 0.3, 4), day('trim'), [x, 3.3, z], 0.05),
    ...[-0.95, 0, 0.95].map((offset) => part(box(0.08, 0.75, 0.85), cloth, [front, 1.55, z + offset], 0.03, [0, 0, side * 0.08])),
    part(box(0.5, 0.12, 3.6), day('woodLight'), [front, 0.35, z], 0.04),
  ];
}

function boat(x: number, z: number, hull: string) {
  return [
    part(new CapsuleGeometry(0.7, 1.9, 3, 10).rotateX(Math.PI / 2).scale(1, 0.6, 1), hull, [x, -0.65, z], 0.05),
    part(box(1.2, 0.2, 2.6), day('woodLight'), [x, -0.25, z], 0.04),
    part(box(0.8, 0.8, 0.9), day('trim'), [x, 0.2, z + 0.4], 0.05),
    part(box(1.05, 0.14, 1.15), day('roof'), [x, 0.66, z + 0.4], 0.04),
  ];
}

const posts = [-9, -3, 3, 9];

export const street = () =>
  repeat([
    ...shop(-1, -6, day('building'), day('noren')),
    ...shop(1, 5, day('trim'), chefColors.cap),
    ...boat(7.4, -5, day('noren')),
    ...boat(-7.6, 5.5, food.tuna),
    ...posts.flatMap((z) =>
      both((side) => [
        part(drum(0.09, 0.11, 3.6), day('woodDark'), [side * 3.75, 0.9, z], 0.035),
        part(box(0.75, 0.1, 0.1), day('woodDark'), [side * 3.5, 2.6, z], 0.03),
        part(drum(0.13, 0.13, 0.08), ink, [side * 3.25, 2.42, z], 0),
        part(drum(0.13, 0.13, 0.08), ink, [side * 3.25, 1.76, z], 0),
      ]),
    ),
    // Small waves on the water.
    ...[[-5.2, -1], [-9.5, 1], [5.4, 0.5], [9.4, -1.5], [-6, 10], [6, 11], [-11, -10], [11, 9], [5.6, -10]].map(([x, z], i) =>
      part(new CapsuleGeometry(0.05, 0.7 + (i % 3) * 0.3, 2, 6), food.plate, [x, -0.98, z], 0, [0, 0, Math.PI / 2]),
    ),
  ]);

/** Unlit parts of the street: lanterns and windows. */
export const lights = () =>
  repeat([
    ...posts.flatMap((z) => both((side) => [part(ball(0.33, 1, 1.05, 1), '#ffffff', [side * 3.25, 2.09, z], 0)])),
    ...[[-1, -6], [1, 5]].flatMap(([side, z]) => [part(box(0.06, 0.9, 3), '#ffffff', [side * 6.08, 1, z], 0)]),
  ]);

export const SLAT = 1.2;
const LENGTH = 100;
const START = 34; // the belt runs from here to z = START - LENGTH

/** The belt's moving top. */
export const slats = () =>
  mergeGeometries(
    Array.from({ length: LENGTH / SLAT }, (_, i) => part(box(5.7, 0.1, SLAT - 0.07), i % 2 ? '#4E8C93' : '#5B9AA0', [0, -0.05, START - i * SLAT], 0)),
  );

export const rails = () =>
  mergeGeometries([
    part(box(5.9, 0.3, LENGTH), '#2F5558', [0, -0.27, START - LENGTH / 2], 0),
    ...both((side) => [
      part(box(0.42, 0.42, LENGTH), day('counter'), [side * 3.08, -0.02, START - LENGTH / 2], 0.045),
      part(box(0.42, 0.9, LENGTH), day('woodDark'), [side * 3.08, -0.6, START - LENGTH / 2], 0),
    ]),
  ]);
