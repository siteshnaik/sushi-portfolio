import {
  BackSide,
  type BufferGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  Color,
  Euler,
  Float32BufferAttribute,
  LatheGeometry,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Vec3 } from '@/shared/layout';
import { outline } from '@/shared/palette';
import { toon } from '@/shared/toon';

// Every rigid part is one mesh with its colors stored per vertex, plus one
// slightly larger inside-out copy that draws the ink line.
export const bodyMaterial = toon('#ffffff').clone();
bodyMaterial.vertexColors = true;
export const faceMaterial = new MeshBasicMaterial({ vertexColors: true });
export const inkMaterial = new MeshBasicMaterial({ color: outline, side: BackSide });

const INK = 0.012;

export interface Piece {
  geo: BufferGeometry;
  color: string;
  /** Thickness of the ink line. 0 leaves this piece out of it. */
  ink?: number;
  /** Lights the front as if it were nearly flat, so shadow bands stay off a face. */
  soft?: boolean;
}
export interface PartGeometry {
  body: BufferGeometry;
  ink: BufferGeometry | null;
}

/** Merges pieces that never move relative to each other. */
export function part(pieces: Piece[]): PartGeometry {
  const color = new Color();
  const flat = pieces.map(({ geo, color: hex, ink = INK, soft = false }) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute('uv');
    color.set(hex);
    const count = g.getAttribute('position').count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) color.toArray(colors, i * 3);
    g.setAttribute('color', new Float32BufferAttribute(colors, 3));
    return { g, ink, soft };
  });
  const hulls = flat.filter((p) => p.ink).map((p) => inflate(p.g, p.ink));
  for (const { g, soft } of flat) if (soft) flattenLight(g);
  return {
    body: mergeGeometries(flat.map((p) => p.g)),
    ink: hulls.length ? mergeGeometries(hulls) : null,
  };
}

function flattenLight(g: BufferGeometry) {
  const n = g.getAttribute('normal');
  const v = new Vector3();
  const front = new Vector3(0.12, 0.42, 0.9);
  for (let i = 0; i < n.count; i++) {
    v.fromBufferAttribute(n, i);
    v.lerp(front, 0.85 * Math.min(1, Math.max(0, v.z * 1.6))).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
}

function inflate(source: BufferGeometry, by: number) {
  const g = source.clone();
  g.deleteAttribute('color');
  const p = g.getAttribute('position');
  const n = g.getAttribute('normal');
  for (let i = 0; i < p.count; i++) {
    p.setXYZ(i, p.getX(i) + n.getX(i) * by, p.getY(i) + n.getY(i) * by, p.getZ(i) + n.getZ(i) * by);
  }
  return g;
}

/** Moves a geometry into place, in part space. */
export function put(geo: BufferGeometry, at: Vec3, turn: Vec3 = [0, 0, 0], size: Vec3 = [1, 1, 1]) {
  return geo.applyMatrix4(
    new Matrix4().compose(
      new Vector3(...at),
      new Quaternion().setFromEuler(new Euler(...turn)),
      new Vector3(...size),
    ),
  );
}

export const ball = (at: Vec3, size: Vec3, turn?: Vec3, detail = 20) =>
  put(new SphereGeometry(1, detail, Math.round(detail * 0.7)), at, turn, size);

export const pill = (radius: number, length: number, at: Vec3, turn?: Vec3, size?: Vec3) =>
  put(new CapsuleGeometry(radius, length, 4, 10), at, turn, size);

export const slab = (size: Vec3, radius: number, at: Vec3, turn?: Vec3) =>
  put(new RoundedBoxGeometry(...size, Math.min(...size) < 0.01 ? 1 : 2, radius), at, turn);

/** Spins a [radius, height] outline, listed bottom to top. */
export const turned = (outlinePoints: [number, number][], segments = 20) =>
  new LatheGeometry(
    outlinePoints.map(([r, y]) => new Vector2(r, y)),
    segments,
  );

/** A hair strand: a tube that swells and then narrows to a point. */
export function strand(points: Vec3[], radius: number, flat = 1) {
  const rings = 10;
  const around = 8;
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)));
  const geo = new TubeGeometry(curve, rings, 1, around);
  const p = geo.getAttribute('position');
  const c = new Vector3();
  for (let i = 0; i <= rings; i++) {
    const u = i / rings;
    curve.getPointAt(u, c);
    const r = radius * Math.max(0.03, Math.sqrt(1 - u) * (0.75 + 0.5 * u));
    for (let j = 0; j <= around; j++) {
      const k = i * (around + 1) + j;
      p.setXYZ(k, c.x + (p.getX(k) - c.x) * r, c.y + (p.getY(k) - c.y) * r, c.z + (p.getZ(k) - c.z) * r * flat);
    }
  }
  return geo;
}

/** Height of the front of a rounded shape above the point (x, y). */
export type Surface = (x: number, y: number) => number;
type Curve = (x: number) => number;

/** Paints the area between two curves onto a surface, like a sticker. */
export function patch(on: Surface, x0: number, x1: number, bottom: Curve, top: Curve, lift: number, cols = 20, rows = 5) {
  const geo = new PlaneGeometry(1, 1, cols, rows);
  const p = geo.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = x0 + (x1 - x0) * (p.getX(i) + 0.5);
    const low = bottom(x);
    const y = low + (Math.max(low, top(x)) - low) * (p.getY(i) + 0.5);
    p.setXYZ(i, x, y, on(x, y) + lift);
  }
  geo.computeVertexNormals();
  return geo;
}

export const oval = (on: Surface, x: number, y: number, rx: number, ry: number, lift: number) => {
  const h = (at: number) => ry * Math.sqrt(Math.max(0, 1 - ((at - x) / rx) ** 2));
  return patch(on, x - rx, x + rx, (at) => y - h(at), (at) => y + h(at), lift, 16, 4);
};

/** Paints a line of varying width through 2D points onto a surface. */
export function ribbon(on: Surface, points: [number, number][], width: number, lift: number, blunt = false) {
  const steps = 18;
  const curve = new CatmullRomCurve3(points.map(([x, y]) => new Vector3(x, y, 0)));
  const geo = new PlaneGeometry(1, 1, steps, 2);
  const p = geo.getAttribute('position');
  const at = new Vector3();
  const along = new Vector3();
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5;
    curve.getPointAt(u, at);
    curve.getTangentAt(u, along);
    const half = p.getY(i) * width * (blunt ? 1 : Math.sqrt(Math.max(0.02, 1 - (2 * u - 1) ** 4)));
    const x = at.x - along.y * half;
    const y = at.y + along.x * half;
    p.setXYZ(i, x, y, on(x, y) + lift);
  }
  geo.computeVertexNormals();
  return geo;
}
