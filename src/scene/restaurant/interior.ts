import { type BufferGeometry, CircleGeometry, type Material, MeshBasicMaterial, PlaneGeometry } from 'three';
import { anchors, counter, room, type Vec3 } from '@/shared/layout';
import { food, outline } from '@/shared/palette';
import { glow, themed, toon } from '@/shared/toon';
import { ball, box, cylinder, merge, place, ring, shadow, turned } from './shapes';

type Parts = BufferGeometry[];

const shadowMaterial = new MeshBasicMaterial({
  color: outline,
  transparent: true,
  opacity: 0.25,
  depthWrite: false,
});

// One list per draw call. `line` lists also get an outline.
const shell = { wall: [], tile: [], beam: [], panel: [], glow: [] } as Record<string, Parts>;
const line = { dark: [], light: [], top: [], cushion: [], lantern: [], white: [], blue: [], orange: [], green: [], brown: [], tuna: [], leaf: [] } as Record<string, Parts>;
const plain = { rib: [], stripe: [] } as Record<string, Parts>;
const shadows: Parts = [];

const halfWidth = room.width / 2;
const back = -room.depth;
const tilt = (degrees: number): Vec3 => [0, 0, (degrees * Math.PI) / 180];
const sides = [-1, 1];

function buildRoom() {
  const thick = 0.12;
  const middleZ = back / 2;
  // walls grow outward so their inner faces sit exactly on the floor plan
  shell.wall.push(
    box([room.width + thick * 2, room.height, thick], [0, room.height / 2, back - thick / 2]),
    ...sides.map((s) => box([thick, room.height, room.depth], [s * (halfWidth + thick / 2), room.height / 2, middleZ])),
    box([room.width, 0.06, room.depth], [0, room.height + 0.03, middleZ]),
  );

  const tile = 1;
  shell.beam.push(box([room.width, 0.04, room.depth], [0, -0.03, middleZ]));
  for (let x = 0; x < room.width / tile; x++)
    for (let z = 0; z < room.depth / tile; z++)
      shell.tile.push(
        place(new PlaneGeometry(tile - 0.03, tile - 0.03), [-halfWidth + (x + 0.5) * tile, 0, -(z + 0.5) * tile], [-Math.PI / 2, 0, 0]),
      );

  // low wood panelling with a chunky rail
  const panel = 0.8;
  shell.panel.push(
    ...sides.map((s) => box([0.04, panel, room.depth], [s * (halfWidth - 0.02), panel / 2, middleZ])),
    box([room.width, panel, 0.04], [0, panel / 2, back + 0.02]),
  );
  shell.beam.push(
    ...sides.map((s) => box([0.1, 0.09, room.depth], [s * (halfWidth - 0.05), panel, middleZ])),
    ...sides.map((s) => box([0.05, 0.06, room.depth], [s * (halfWidth - 0.025), 2.98, middleZ])),
    ...sides.map((s) => box([0.16, 0.2, room.depth], [s * (halfWidth - 0.08), room.height - 0.1, middleZ])),
    box([room.width, 0.24, 0.18], [0, room.height - 0.12, back + 0.09]),
    ...sides.map((s) => box([0.24, room.height, 0.24], [s * (halfWidth - 0.12), room.height / 2, back + 0.12])),
    ...[-1.4, -3, -4.6].map((z) => box([room.width, 0.22, 0.2], [0, room.height - 0.11, z])),
  );
}

/** Round paper window behind the chef: the brightest shape in the room frames his head. */
function buildWindow() {
  const radius = 0.86;
  const at: Vec3 = [0, 1.62, back + 0.03];
  shell.glow.push(place(new CircleGeometry(radius, 40), at));
  line.dark.push(ring(radius, 0.075, at, undefined, 40));
  for (const x of [-0.43, 0.43]) {
    shell.beam.push(box([0.035, 2 * Math.sqrt(radius ** 2 - x ** 2), 0.03], [x, at[1], at[2] + 0.01]));
  }
  shell.beam.push(box([radius * 2, 0.035, 0.03], [0, at[1] + 0.36, at[2] + 0.01]));
}

function buildCounter() {
  const { width, depth, topY, z } = counter;
  const slab = 0.12;
  const front = z + depth / 2 - 0.1;
  const body = topY - slab;
  line.top.push(box([width, slab, depth], [0, topY - slab / 2, z]));
  line.dark.push(
    box([width - 0.2, body - 0.1, depth - 0.24], [0, body / 2 + 0.05, z]),
    box([width - 0.1, 0.12, depth - 0.12], [0, 0.06, z]),
  );
  // faint inlaid grain, kept off the middle where the plate lands
  for (const [x, dz, length] of [[-1.75, 0.2, 1.1], [-1.5, -0.27, 0.7], [1.6, 0.24, 1.2], [1.95, -0.3, 0.8], [-0.95, 0.29, 0.4], [0.9, 0.12, 0.3]]) {
    shell.panel.push(place(new PlaneGeometry(length, 0.012), [x, topY + 0.001, z + dz], [-Math.PI / 2, 0, 0]));
  }
  const slats = 12;
  const pitch = (width - 0.3) / slats;
  for (let i = 0; i < slats; i++) {
    line.light.push(box([pitch - 0.06, body - 0.2, 0.07], [(i - (slats - 1) / 2) * pitch, body / 2 + 0.05, front]));
  }
}

function buildStools() {
  const seat = 0.6;
  for (const x of [-2, -1, 0, 1, 2]) {
    const z = counter.z + counter.depth / 2 + 0.42;
    line.cushion.push(
      turned([[0, 0], [0.17, 0], [0.2, 0.03], [0.2, 0.08], [0.16, 0.12], [0, 0.13]], [x, seat - 0.13, z]),
    );
    line.light.push(cylinder(0.18, 0.18, 0.05, [x, seat - 0.15, z]));
    for (const a of [45, 135, 225, 315]) {
      const r = (a * Math.PI) / 180;
      line.light.push(
        cylinder(0.026, 0.032, 0.46, [x + Math.cos(r) * 0.14, 0.23, z + Math.sin(r) * 0.14], [Math.sin(r) * -0.12, 0, Math.cos(r) * 0.12], 8),
      );
    }
    shadows.push(shadow(0.26, 0.24, [x, 0.002, z]));
  }
}

const bowlShape: [number, number][] = [
  [0, 0], [0.06, 0], [0.065, 0.02], [0.115, 0.05], [0.14, 0.11], [0.125, 0.11], [0.1, 0.06], [0, 0.04],
];
const bottleShape: [number, number][] = [
  [0, 0], [0.065, 0], [0.075, 0.02], [0.075, 0.17], [0.03, 0.24], [0.03, 0.3], [0, 0.3],
];

function bowls(list: Parts, [x, y, z]: Vec3, count: number, lean = 0) {
  for (let i = 0; i < count; i++) list.push(turned(bowlShape, [x, y + i * 0.055, z], tilt(lean), 14));
  shadows.push(shadow(0.13, 0.1, [x, y, z]));
}

function bottle(list: Parts, [x, y, z]: Vec3, lean = 0) {
  list.push(turned(bottleShape, [x, y, z], tilt(lean), 12));
  line.light.push(cylinder(0.034, 0.03, 0.04, [x - Math.sin((lean * Math.PI) / 180) * 0.31, y + 0.31, z], tilt(lean), 10));
  shadows.push(shadow(0.1, 0.08, [x, y, z]));
}

function towels([x, y, z]: Vec3, count: number) {
  for (let i = 0; i < count; i++) {
    const list = i % 2 ? line.blue : line.white;
    list.push(box([0.32, 0.065, 0.22], [x + (i % 2) * 0.012, y + 0.033 + i * 0.066, z], [0, i * 0.05, 0]));
  }
  shadows.push(shadow(0.2, 0.13, [x, y, z]));
}

function buildBackWall() {
  const depth = 0.34;
  const thick = 0.07;
  const z = back + depth / 2 + 0.02;
  const [low, high] = [1.42, 2.02];
  const centre = 2.2;
  for (const s of sides) {
    for (const y of s < 0 ? [low, high] : [low]) {
      line.light.push(box([1.9, thick, depth], [s * centre, y - thick / 2, z]));
      shell.glow.push(box([1.6, 0.025, 0.03], [s * centre, y - thick - 0.012, back + 0.06]));
      for (const x of [-0.75, 0.75]) line.dark.push(box([0.07, 0.16, 0.26], [s * centre + x, y - thick - 0.08, back + 0.13]));
    }
  }

  // plain wooden order slats on a rail, in place of the upper right shelf
  line.dark.push(box([1.8, 0.06, 0.06], [centre, 2.36, back + 0.06]));
  for (let i = 0; i < 5; i++) {
    line.light.push(box([0.2, 0.46, 0.035], [centre + (i - 2) * 0.34, 2.1, back + 0.07], tilt([0, 3, 0, -2, 0][i])));
  }

  bowls(line.blue, [-2.9, low, z], 3);
  bowls(line.white, [-2.5, low, z], 2);
  towels([-2.02, low, z], 3);
  bowls(line.orange, [-1.52, low, z], 1, 3);
  bottle(line.green, [-2.95, high, z]);
  bottle(line.brown, [-2.72, high, z], -3);
  bottle(line.green, [-2.48, high, z]);
  bowls(line.blue, [-2.05, high, z], 1, 3);
  bowls(line.white, [-1.6, high, z], 3);

  bottle(line.brown, [1.5, low, z]);
  bottle(line.green, [1.73, low, z], 3);
  bowls(line.white, [2.2, low, z], 3);
  bowls(line.blue, [2.62, low, z], 2);
  bowls(line.orange, [2.98, low, z], 2);
}

function buildBackCounter() {
  const top = 0.92;
  const depth = 0.6;
  const z = back + depth / 2;
  line.dark.push(box([6.8, top - 0.09, depth - 0.08], [0, (top - 0.09) / 2, z]));
  line.top.push(box([7, 0.09, depth], [0, top - 0.045, z]));
  // cupboard doors either side; the middle stays dark so the chef stands out
  for (const s of sides) {
    for (const x of [1.35, 2.2, 3.05]) {
      line.light.push(box([0.76, 0.6, 0.04], [s * x, 0.42, z + depth / 2 - 0.03]));
      shell.beam.push(box([0.2, 0.04, 0.04], [s * x, 0.6, z + depth / 2]));
    }
  }

  // rice tub with a mound of rice
  line.light.push(cylinder(0.29, 0.26, 0.22, [-1.45, top + 0.11, z + 0.02], undefined, 20));
  for (const y of [0.06, 0.16]) line.dark.push(ring(0.278 + y * 0.06, 0.014, [-1.45, top + y, z + 0.02], [Math.PI / 2, 0, 0]));
  line.white.push(ball(0.25, [-1.45, top + 0.17, z + 0.02], 0.5));
  shadows.push(shadow(0.34, 0.27, [-1.45, top, z + 0.02]));

  // teapot
  line.blue.push(
    ball(0.17, [1.45, top + 0.15, z], 0.85),
    cylinder(0.03, 0.045, 0.17, [1.27, top + 0.19, z], tilt(50), 8),
    ball(0.035, [1.45, top + 0.32, z]),
  );
  line.dark.push(ring(0.14, 0.018, [1.45, top + 0.29, z], undefined, 16));
  shadows.push(shadow(0.22, 0.18, [1.45, top, z]));
  for (const x of [1.82, 2.02]) {
    line.white.push(cylinder(0.055, 0.045, 0.11, [x, top + 0.055, z + 0.05], undefined, 12));
    shadows.push(shadow(0.075, 0.065, [x, top, z + 0.05]));
  }

  // potted plant
  line.white.push(cylinder(0.16, 0.12, 0.2, [2.75, top + 0.1, z]));
  line.leaf.push(ball(0.19, [2.75, top + 0.36, z]), ball(0.13, [2.6, top + 0.28, z + 0.06]), ball(0.14, [2.89, top + 0.3, z + 0.04]));
  shadows.push(shadow(0.2, 0.17, [2.75, top, z]));
}

/** Prep and condiments stay at least 0.75 m either side of the served dish. */
function buildCounterProps() {
  const y = counter.topY;
  const dishX = anchors.dish[0];

  const board = dishX + 1.2;
  const boardZ = counter.z - 0.08;
  line.light.push(box([0.62, 0.06, 0.36], [board, y + 0.05, boardZ]));
  line.dark.push(...sides.map((s) => box([0.05, 0.05, 0.36], [board + s * 0.2, y + 0.02, boardZ])));
  line.tuna.push(box([0.24, 0.09, 0.12], [board - 0.12, y + 0.125, boardZ - 0.05], [0, 0.05, 0]));
  line.orange.push(box([0.2, 0.08, 0.1], [board + 0.15, y + 0.12, boardZ - 0.07], [0, -0.06, 0]));
  for (const i of [-1, 0, 1]) {
    plain.stripe.push(
      box([0.012, 0.006, 0.11], [board - 0.12 + i * 0.065, y + 0.171, boardZ - 0.05], [0, 0.45, 0]),
      box([0.012, 0.006, 0.09], [board + 0.15 + i * 0.055, y + 0.161, boardZ - 0.07], [0, 0.45, 0]),
    );
  }
  line.white.push(box([0.3, 0.012, 0.06], [board - 0.06, y + 0.087, boardZ + 0.11], [0, 0.06, 0]));
  line.dark.push(box([0.15, 0.03, 0.04], [board + 0.17, y + 0.095, boardZ + 0.096], [0, 0.06, 0]));
  shadows.push(shadow(0.38, 0.23, [board, y, boardZ + 0.02]));

  const tray = dishX - 1.25;
  bottle(line.brown, [tray - 0.2, y, counter.z], 0);
  line.blue.push(cylinder(0.065, 0.055, 0.14, [tray + 0.03, y + 0.07, counter.z - 0.03], undefined, 12));
  for (const [dx, lean] of [[-0.02, 8], [0.01, -4], [0.03, -10]]) {
    line.dark.push(cylinder(0.009, 0.007, 0.26, [tray + 0.03 + dx, y + 0.19, counter.z - 0.03], tilt(lean), 6));
  }
  shadows.push(shadow(0.09, 0.075, [tray + 0.03, y, counter.z - 0.03]));
}

const lanternShape: [number, number][] = [
  [0.1, -0.2], [0.16, -0.18], [0.2, -0.13], [0.225, -0.06], [0.23, 0], [0.225, 0.06], [0.2, 0.13], [0.16, 0.18], [0.1, 0.2],
];

function buildLanterns() {
  const hang = (x: number, y: number, z: number, size: number) => {
    const at: Vec3 = [x, y, z];
    line.lantern.push(turned(lanternShape.map(([r, h]) => [r * size, h * size]), at, undefined, 20));
    for (const [r, h] of [[0.217, -0.09], [0.232, 0], [0.217, 0.09]]) {
      plain.rib.push(ring(r * size, 0.007 * size, [x, y + h * size, z], [Math.PI / 2, 0, 0], 20, 3));
    }
    for (const s of sides) line.dark.push(cylinder(0.11 * size, 0.11 * size, 0.05 * size, [x, y + s * 0.215 * size, z]));
    const cord = room.height - y - 0.2 * size;
    shell.beam.push(cylinder(0.01, 0.01, cord, [x, room.height - cord / 2, z], undefined, 6));
  };
  // clear of the sight lines to the chef and to the achievements wall
  for (const s of sides) {
    hang(s * 0.95, 2.42, -3.75, 0.88);
    hang(s * 2.05, 2.6, -4.6, 0.75);
  }
}

buildRoom();
buildWindow();
buildCounter();
buildStools();
buildBackWall();
buildBackCounter();
buildCounterProps();
buildLanterns();

export interface Batch {
  geometry: BufferGeometry;
  material: Material;
  outlined: boolean;
}

const batch = (parts: Parts, material: Material, outlined = false): Batch => ({
  geometry: merge(parts),
  material,
  outlined,
});

/** The whole interior, one entry per material. */
export const batches: Batch[] = [
  batch(shell.wall, themed('interior')),
  batch(shell.tile, themed('ground')),
  batch(shell.beam, themed('woodDark')),
  batch(shell.panel, themed('woodLight')),
  batch(shell.glow, glow('glow')),
  batch(line.dark, themed('woodDark'), true),
  batch(line.light, themed('woodLight'), true),
  batch(line.top, themed('counter'), true),
  batch(line.cushion, themed('noren'), true),
  batch(line.lantern, glow('lantern'), true),
  batch(line.white, toon(food.plate), true),
  batch(line.blue, toon(food.plateRim), true),
  batch(line.orange, toon(food.salmon), true),
  batch(line.green, toon(food.nori), true),
  batch(line.brown, toon(food.soy), true),
  batch(line.tuna, toon(food.tuna), true),
  batch(line.leaf, toon(food.avocadoRim), true),
  batch(plain.rib, toon(food.salmon)),
  batch(plain.stripe, toon(food.salmonStripe)),
  batch(shadows, shadowMaterial),
];
