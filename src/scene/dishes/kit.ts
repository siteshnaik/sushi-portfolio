import {
  BackSide,
  BufferGeometry,
  CapsuleGeometry,
  Color,
  Euler,
  Float32BufferAttribute,
  LatheGeometry,
  Matrix4,
  MeshBasicMaterial,
  Quaternion,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Vec3 } from '@/shared/layout';
import { hoverOutline, outline } from '@/shared/palette';
import { toon } from '@/shared/toon';

const INK = 0.005;

export const inkMaterial = new MeshBasicMaterial({ color: outline, side: BackSide });
export const hoverInkMaterial = new MeshBasicMaterial({ color: hoverOutline, side: BackSide });

/** Toon material that takes its colors from the vertices. Each caller gets its own copy, so it may be tinted. */
export function vertexToon() {
  const material = toon('#ffffff').clone();
  material.vertexColors = true;
  return material;
}

export interface Piece {
  geo: BufferGeometry;
  color: string;
  /** False leaves this piece out of the ink line. */
  ink?: boolean;
}

/** One draw call for the colored shape and one for its ink line. */
export interface Model {
  body: BufferGeometry;
  ink: BufferGeometry;
}

/** Merges pieces into one model around `pivot`. */
export function model(pieces: Piece[], pivot = new Vector3()): Model {
  const shift = pivot.clone().negate();
  const bodies = pieces.map(({ geo, color }) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.deleteAttribute('uv');
    g.clearGroups();
    const colors = new Float32Array(g.getAttribute('position').count * 3);
    const rgb = new Color(color);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    return g.setAttribute('color', new Float32BufferAttribute(colors, 3));
  });
  return {
    body: mergeGeometries(bodies).translate(...shift.toArray()),
    ink: mergeGeometries(pieces.filter((p) => p.ink !== false).map((p) => hull(p.geo))).translate(...shift.toArray()),
  };
}

/** A slightly larger copy. Corners are welded first so the line has no gaps. */
function hull(source: BufferGeometry) {
  const g = smooth(source.clone());
  const p = g.getAttribute('position');
  const n = g.getAttribute('normal');
  for (let i = 0; i < p.count; i++)
    p.setXYZ(i, p.getX(i) + n.getX(i) * INK, p.getY(i) + n.getY(i) * INK, p.getZ(i) + n.getZ(i) * INK);
  g.deleteAttribute('normal');
  return g;
}

/** Welds seams and recomputes soft normals. */
export function smooth(geo: BufferGeometry) {
  geo.deleteAttribute('uv');
  geo.deleteAttribute('normal');
  const g = mergeVertices(geo, 1e-5);
  g.computeVertexNormals();
  return g;
}

export const placing = (at: Vec3, turn: Vec3 = [0, 0, 0], size: Vec3 = [1, 1, 1]) =>
  new Matrix4().compose(
    new Vector3(...at),
    new Quaternion().setFromEuler(new Euler(...turn)),
    new Vector3(...size),
  );

/** Moves every piece by the same amount. */
export const move = (pieces: Piece[], matrix: Matrix4) =>
  pieces.map((p) => ({ ...p, geo: p.geo.clone().applyMatrix4(matrix) }));

/** Half sizes and roundness of a squarish pebble: 2 is an ellipsoid, higher is boxier. */
export interface Pebble {
  a: number;
  b: number;
  c: number;
  n: number;
}

export function pebble({ a, b, c, n }: Pebble, detail = 20) {
  const geo = new SphereGeometry(1, detail, Math.round(detail * 0.7));
  const p = geo.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const s = (Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n) ** (-1 / n);
    p.setXYZ(i, x * s * a, y * s * b, z * s * c);
  }
  return smooth(geo);
}

/** Drops each point by an amount that depends on where it is, like a slice draped over rice. */
export function drape(geo: BufferGeometry, drop: (x: number, z: number) => number) {
  const p = geo.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - drop(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals();
  return geo;
}

/** Paints a line across the top of a pebble. `path` gives x and z for -1..1, as shares of the half sizes. */
export function streak(on: Pebble, path: (t: number) => [number, number], width: number, steps = 14) {
  const lift = 0.0012;
  const centre = new Vector2();
  const ahead = new Vector2();
  const points: number[] = [];
  const index: number[] = [];
  const across = 2;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * 2 - 1;
    centre.set(...path(t));
    ahead.set(...path(t + 0.01)).sub(centre);
    ahead.set(ahead.x * on.a, ahead.y * on.c).normalize();
    const half = (width / 2) * Math.sqrt(Math.max(0.03, 1 - t ** 4));
    for (let j = 0; j <= across; j++) {
      const side = (j / across) * 2 - 1;
      const x = Math.max(-0.995, Math.min(0.995, centre.x + (ahead.y * half * side) / on.a));
      const z = Math.max(-0.995, Math.min(0.995, centre.y - (ahead.x * half * side) / on.c));
      const y = Math.max(0, 1 - Math.abs(x) ** on.n - Math.abs(z) ** on.n) ** (1 / on.n);
      const normal = new Vector3(
        (Math.sign(x) * Math.abs(x) ** (on.n - 1)) / on.a,
        y ** (on.n - 1) / on.b,
        (Math.sign(z) * Math.abs(z) ** (on.n - 1)) / on.c,
      ).setLength(lift);
      points.push(x * on.a + normal.x, y * on.b + normal.y, z * on.c + normal.z);
      if (i < steps && j < across) {
        const k = i * (across + 1) + j;
        index.push(k, k + across + 1, k + 1, k + 1, k + across + 1, k + across + 2);
      }
    }
  }
  const geo = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(points, 3)).setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

/** Spins an outline of [radius, height] points, listed counter-clockwise from the bottom. */
export const turned = (points: [number, number][], segments = 24) =>
  new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), segments);

/** A flat patch facing up, with the same squarish outline as a plate. */
export const patch = (rx: number, rz: number, at: Vec3, n = 2, segments = 24) =>
  squarish(turned([[1, 0], [0.5, 0], [0, 0]], segments), rx, rz, n).translate(...at);

/** Turns a round shape of radius 1 into a rounded rectangle or an oval. */
export function squarish(geo: BufferGeometry, rx: number, rz: number, n: number) {
  const p = geo.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)];
    const r = Math.hypot(x, z);
    if (r < 1e-6) continue;
    const s = (Math.abs(x / r) ** n + Math.abs(z / r) ** n) ** (-1 / n);
    p.setX(i, x * s * rx).setZ(i, z * s * rz);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Repeatable random numbers, so the rice looks the same on every visit. */
export function dice(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

const grainShape = smooth(new CapsuleGeometry(0.0052, 0.0095, 1, 5));
const UP = new Vector3(0, 1, 0);

/** One rice grain lying on a surface with the given normal. */
export function grain(at: Vector3, normal: Vector3, turn: number) {
  const flat = new Quaternion().setFromUnitVectors(UP, normal);
  const lie = new Quaternion().setFromEuler(new Euler(Math.PI / 2, 0, turn));
  return grainShape.clone().applyMatrix4(new Matrix4().compose(at, flat.multiply(lie), new Vector3(1, 1, 1)));
}
