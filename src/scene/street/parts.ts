import { type BufferGeometry, CapsuleGeometry, CircleGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { door, type Vec3 } from '@/shared/layout';
import type { ThemeColor } from '@/shared/palette';
import { block, merge, place } from './kit';
import { eaveEdge, eaveY, front, half, ridgeTop, tileRibs } from './shell';

const cylinder = (top: number, bottom: number, height: number, at: Vec3, turn?: Vec3) =>
  place(new CylinderGeometry(top, bottom, height, 16), at, turn);
const ball = (radius: number, at: Vec3, scale: Vec3 = [1, 0.9, 1]) =>
  place(new SphereGeometry(radius, 20, 14), at, undefined, scale);

const parts: Partial<Record<ThemeColor, BufferGeometry[]>> = {};
const add = (color: ThemeColor, ...geometry: BufferGeometry[]) => (parts[color] ??= []).push(...geometry);
const shadows: BufferGeometry[] = [];
const shadow = (x: number, z: number, rx: number, rz = rx * 0.7) =>
  shadows.push(place(new CircleGeometry(1, 20), [x, 0.006, z], [-Math.PI / 2, 0, 0], [rx, rz, 1]));

// Roof trimmings
const [, topY, topZ] = ridgeTop;
add('roof', ...tileRibs);
add('trim', ...eaveEdge, block([6, 0.36, 0.62], [0, topY + 0.02, topZ]));
add('roof', ball(0.3, [-3, topY + 0.08, topZ]), ball(0.3, [3, topY + 0.08, topZ]));

// Facade: posts, base course, door frame
const jamb = door.width / 2 + 0.09;
add('woodDark', block([0.18, door.height + 0.2, 0.4], [-jamb, door.height / 2 + 0.1, front - 0.09]));
add('woodDark', block([0.18, door.height + 0.2, 0.4], [jamb, door.height / 2 + 0.1, front - 0.09]));
add('woodDark', block([door.width + 0.7, 0.24, 0.44], [0, door.height + 0.12, front - 0.09]));
for (const side of [-1, 1]) {
  const width = half - jamb - 0.05;
  add('trim', block([0.3, eaveY - 0.15, 0.2], [side * (half - 0.12), eaveY / 2 - 0.05, front]));
  add('noren', block([width, 0.5, 0.12], [side * (half - width / 2), 0.25, front + 0.02]));
}
add('woodLight', block([2.6, 0.12, 0.9], [0, 0.03, front + 0.5]));

// Windows with a shelf of silhouettes
const pane: Vec3 = [1.75, 1.25, 0.06];
const windowY = 1.72;
const silhouettes: BufferGeometry[] = [];
for (const side of [-1, 1]) {
  const x = side * 2.88;
  add('glow', block(pane, [x, windowY, front]));
  add('woodDark', block([pane[0] + 0.24, 0.13, 0.2], [x, windowY + pane[1] / 2, front + 0.03]));
  add('woodLight', block([pane[0] + 0.4, 0.13, 0.36], [x, windowY - pane[1] / 2, front + 0.12]));
  for (const post of [-1, 0, 1]) {
    add('woodDark', block([post ? 0.13 : 0.07, pane[1], 0.14], [x + (post * pane[0]) / 2, windowY, front + 0.03]));
  }
  add('woodDark', block([pane[0], 0.06, 0.1], [x, windowY + 0.28, front + 0.03]));
  const bottom = windowY - pane[1] / 2 + 0.06;
  [0.34, 0.5, 0.26, 0.42, 0.3].forEach((height, i) => {
    const at = x - side * (0.62 - i * 0.31);
    const radius = i % 2 ? 0.07 : 0.1;
    silhouettes.push(place(new CylinderGeometry(radius * 0.8, radius, height, 8), [at, bottom + height / 2, front + 0.035], undefined, [1, 1, 0.1]));
    if (i % 2) silhouettes.push(place(new CylinderGeometry(0.03, 0.05, 0.16, 8), [at, bottom + height + 0.06, front + 0.035], undefined, [1, 1, 0.1]));
  });
}

// Noren rod
add('woodLight', cylinder(0.04, 0.04, 2.6, [0, door.height + 0.12, front + 0.24], [0, 0, Math.PI / 2]));

// Pine in a cobalt pot, left
const pine: Vec3 = [-4.95, 0, 1.1];
add('noren', cylinder(0.42, 0.3, 0.55, [pine[0], 0.28, pine[2]]));
add('trim', cylinder(0.46, 0.46, 0.1, [pine[0], 0.56, pine[2]]));
add('woodDark', cylinder(0.07, 0.1, 1.1, [pine[0] + 0.05, 1.1, pine[2]], [0, 0, -0.1]));
const leaves = [
  ball(0.62, [pine[0] - 0.12, 1.45, pine[2]], [1, 0.5, 0.8]),
  ball(0.5, [pine[0] + 0.22, 1.9, pine[2]], [1, 0.52, 0.8]),
  ball(0.34, [pine[0] + 0.02, 2.28, pine[2]], [1, 0.6, 0.85]),
];
shadow(pine[0], pine[2], 0.75);

// Bench under the left window
add('woodLight', block([1.5, 0.13, 0.45], [-2.75, 0.5, 1.15]));
for (const x of [-3.3, -2.2]) add('woodDark', block([0.13, 0.46, 0.36], [x, 0.23, 1.15]));
add('noren', cylinder(0.12, 0.09, 0.15, [-2.35, 0.64, 1.15]));
shadow(-2.75, 1.2, 0.95, 0.4);

// Sake barrels, right
for (const [x, y] of [[3.05, 0.36], [3.85, 0.36], [3.45, 1.06]] as const) {
  add('trim', cylinder(0.36, 0.34, 0.68, [x, y, 1.1]));
  add('woodDark', place(new TorusGeometry(0.36, 0.035, 6, 16), [x, y + 0.22, 1.1], [Math.PI / 2, 0, 0]));
  add('woodDark', place(new TorusGeometry(0.355, 0.035, 6, 16), [x, y - 0.22, 1.1], [Math.PI / 2, 0, 0]));
  add('roof', place(new CylinderGeometry(0.16, 0.16, 0.04, 16), [x, y, 1.45], [Math.PI / 2, 0, 0]));
}
shadow(3.45, 1.15, 1, 0.5);

// Menu board by the door
const lean = -0.16;
add('woodLight', block([0.78, 1.02, 0.07], [1.75, 0.52, 1.75], [lean, -0.12, 0.02]));
add('woodDark', block([0.62, 0.8, 0.05], [1.755, 0.55, 1.78], [lean, -0.12, 0.02]));
add('trim', block([0.36, 0.07, 0.03], [1.75, 0.82, 1.765], [lean, -0.12, 0.02]));
[0.36, 0.44, 0.3].forEach((width, i) =>
  add('trim', block([width, 0.035, 0.03], [1.75, 0.62 - i * 0.12, 1.8 + i * 0.02], [lean, -0.12, 0.02])),
);
shadow(1.75, 1.75, 0.6, 0.32);

// Street lamp, right
add('woodDark', cylinder(0.06, 0.09, 3.1, [5.9, 1.55, 1.3]), cylinder(0.18, 0.22, 0.2, [5.9, 0.1, 1.3]));
add('woodDark', cylinder(0.05, 0.26, 0.18, [5.9, 3.62, 1.3]));
add('lantern', ball(0.27, [5.9, 3.34, 1.3], [1, 1, 1]));
shadow(5.9, 1.3, 0.4);

// Bollards and quay edge
for (const x of [-13, -9.5, -6.5, 6.5, 9.5, 13]) {
  add('woodDark', cylinder(0.2, 0.17, 0.55, [x, 0.27, -7.4]), cylinder(0.26, 0.26, 0.14, [x, 0.56, -7.4]));
}
add('trim', block([60, 0.16, 0.5], [0, 0.06, -8]));

// Fishing boat, far left, and lighthouse, far right
const boat: Vec3 = [-9.6, -0.3, -13];
add('noren', place(new CapsuleGeometry(0.75, 3, 5, 14), boat, [0, 0.25, Math.PI / 2], [0.75, 1, 1]));
add('trim', block([3.7, 0.16, 1.4], [boat[0], 0.2, boat[2]], [0, 0.25, 0]));
add('trim', block([1.1, 1, 0.9], [boat[0] + 0.7, 0.75, boat[2]], [0, 0.25, 0]));
add('roof', block([1.35, 0.16, 1.15], [boat[0] + 0.7, 1.3, boat[2]], [0, 0.25, 0]));
add('woodDark', cylinder(0.05, 0.07, 2.4, [boat[0] - 0.7, 1.4, boat[2]]));
add('glow', block([0.6, 0.35, 0.06], [boat[0] + 0.8, 0.88, boat[2] + 0.47], [0, 0.25, 0]));
const light: Vec3 = [12.5, 0, -24];
add('trim', cylinder(0.65, 0.95, 4, [light[0], 2.4, light[2]]));
add('roof', cylinder(0.79, 0.85, 0.9, [light[0], 2.4, light[2]]), cylinder(0.1, 0.8, 0.7, [light[0], 5.6, light[2]]));
add('lantern', cylinder(0.5, 0.5, 0.8, [light[0], 4.8, light[2]]));
add('ground', ball(2.6, [light[0], -0.4, light[2]], [1, 0.4, 0.8]));

// Flat warm pools of light, shown at night
const pool = (at: Vec3, rx: number, ry: number, upright = false) =>
  place(new CircleGeometry(1, 28), at, upright ? undefined : [-Math.PI / 2, 0, 0], [rx, ry, 1]);
export const lightPools = merge([
  pool([0, 0.012, 1.9], 2.3, 1.5),
  pool([0, 0.016, 1.7], 1.5, 1),
  pool([5.9, 0.012, 1.5], 1.7, 1.1),
  pool([5.9, 0.016, 1.45], 1, 0.65),
  pool([-1.62, 2.35, front + 0.004], 0.95, 0.95, true),
  pool([-2.9, 0.012, 1.7], 1.5, 0.7),
  pool([2.9, 0.012, 1.7], 1.5, 0.7),
]);

// The shop itself, grounded
shadow(0, front + 0.1, half + 0.6, 1.1);

// Giant nigiri on the ridge
add('woodLight', block([1.9, 0.12, 0.8], [0, topY + 0.38, topZ + 0.05], [0, 0, 0.03]));
add('woodDark', block([0.16, 0.24, 0.6], [-0.6, topY + 0.24, topZ]), block([0.16, 0.24, 0.6], [0.6, topY + 0.26, topZ]));
const nigiri: Vec3 = [0, topY + 0.36, topZ + 0.1];
const tilt = 0.06;
const bend = (geometry: BufferGeometry, amount: number) => {
  const p = geometry.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - amount * p.getX(i) ** 2);
  geometry.computeVertexNormals();
  return geometry;
};
const onRoof = (geometry: BufferGeometry) => place(geometry, nigiri, [0.12, 0, tilt], [1.2, 1.2, 1.2]);
add('trim', onRoof(place(new CapsuleGeometry(0.42, 0.95, 6, 16), [0, 0.4, 0], [0, 0, Math.PI / 2], [0.8, 1, 1])));
const fishAt: Vec3 = [0, 0.74, 0];
const fishScale: Vec3 = [0.55, 1, 1.25];
export const salmon = onRoof(
  bend(place(new CapsuleGeometry(0.42, 1.25, 6, 16, 10), fishAt, [0, 0, Math.PI / 2], fishScale), 0.2),
);
export const stripes = merge(
  [-0.55, -0.25, 0.05, 0.35, 0.65].map((x) =>
    onRoof(place(new TorusGeometry(0.425, 0.035, 6, 14, Math.PI), [x, fishAt[1] - 0.2 * x * x, 0], [0, Math.PI / 2 + 0.25, 0], [1.25, 0.55, 1.25])),
  ),
);

export const foliage = merge(leaves);
export const windowShapes = merge(silhouettes);
export const contactShadows = merge(shadows);
export const themedParts = (Object.keys(parts) as ThemeColor[]).map((color) => ({ color, geometry: merge(parts[color]!) }));