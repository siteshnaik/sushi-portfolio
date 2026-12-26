import { BufferGeometry, CatmullRomCurve3, ExtrudeGeometry, Float32BufferAttribute, Path, Shape, TubeGeometry, Vector3 } from 'three';
import { door, room, type Vec3 } from '@/shared/layout';
import { block, merge } from './kit';

/** Outer walls sit just outside the room, so they never cut into the interior. */
export const wall = 0.3;
const gap = 0.06;
export const half = room.width / 2 + gap + wall; // outer half width
export const front = room.facadeZ + wall; // outer face of the facade
const back = room.facadeZ - room.depth - gap - wall;
export const eaveY = room.height + 0.12;

function facade() {
  const shape = new Shape();
  shape.moveTo(-half, -0.1).lineTo(half, -0.1).lineTo(half, eaveY).lineTo(-half, eaveY).closePath();
  const w = door.width / 2 + 0.02; // tucked behind the door posts
  shape.holes.push(
    new Path().moveTo(-w, 0).lineTo(-w, door.height + 0.02).lineTo(w, door.height + 0.02).lineTo(w, 0).closePath() as Path,
  );
  return new ExtrudeGeometry(shape, { depth: wall, bevelEnabled: false }).translate(0, 0, room.facadeZ);
}

const depth = room.facadeZ - back;
const midZ = (room.facadeZ + back) / 2;
export const walls = merge([
  facade(),
  block([wall, eaveY, depth], [-half + wall / 2, eaveY / 2, midZ]),
  block([wall, eaveY, depth], [half - wall / 2, eaveY / 2, midZ]),
  block([half * 2, eaveY, wall], [0, eaveY / 2, back + wall / 2]),
  block([half * 2, 0.1, depth], [0, room.height + 0.07, midZ]),
]);

// Roof: a hipped shape with a hollow curve and lifted corners.
const overhang = 0.6;
const rise = 1.85;
const roofZ = (front + back) / 2;
const eave = { x: half + overhang, z: (front - back) / 2 + overhang };
const ridge = { x: 2.7, z: 0.22 };
export const ridgeTop: Vec3 = [0, eaveY + rise, roofZ];
export const eaveFront = roofZ + eave.z;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lift = (s: number) => 0.15 * s ** 4;

/** s runs along the eave (-1 to 1), t up the slope (0 to 1). Sides: front, right, back, left. */
function slope(side: number, s: number, t: number): Vec3 {
  const x = lerp(eave.x, ridge.x, t);
  const z = lerp(eave.z, ridge.z, t);
  const y = eaveY + rise * t ** 1.3 + lift(s) * (1 - t) ** 2;
  if (side === 0) return [s * x, y, roofZ + z];
  if (side === 1) return [x, y, roofZ - s * z];
  if (side === 2) return [-s * x, y, roofZ - z];
  return [-x, y, roofZ + s * z];
}

function grid(columns: number, rows: number, at: (s: number, t: number) => Vec3) {
  const points: number[] = [];
  const index: number[] = [];
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= columns; c++) points.push(...at((c / columns) * 2 - 1, r / rows));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const a = r * (columns + 1) + c;
      const b = a + columns + 1;
      index.push(a, a + 1, b + 1, a, b + 1, b);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

const eaveDepth = 0.2;
export const roof = merge(
  [0, 1, 2, 3].flatMap((side) => {
    const edge = (s: number, drop: number, inset: number): Vec3 => {
      const [x, y, z] = slope(side, s, 0);
      return [x * lerp(1, half / eave.x, inset), y - drop, roofZ + (z - roofZ) * lerp(1, 0.84, inset)];
    };
    return [
      grid(12, 6, (s, t) => slope(side, s, t)),
      grid(12, 1, (s, t) => edge(s, eaveDepth * (1 - t), 0)),
      grid(12, 1, (s, t) => edge(s, eaveDepth, 1 - t)),
    ];
  }),
);

const tube = (points: Vec3[], radius: number, segments: number) =>
  new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), segments, radius, 6);

const steps = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n);

/** Rounded tile ribs on the slopes the street can see. */
export const tileRibs = [0, 1, 3].flatMap((side) =>
  steps(side === 0 ? 12 : 8).map((u) => tube(steps(6).map((t) => slope(side, (u * 2 - 1) * 0.985, t)), 0.075, 8)),
);

export const eaveEdge = [0, 1, 3].map((side) =>
  tube(steps(12).map((u) => slope(side, u * 2 - 1, 0)), 0.085, 20),
);