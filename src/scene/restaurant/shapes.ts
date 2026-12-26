import {
  type BufferGeometry,
  CircleGeometry,
  CylinderGeometry,
  Euler,
  LatheGeometry,
  Matrix4,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Vec3 } from '@/shared/layout';

const still: Vec3 = [0, 0, 0];

/** Moves a shape into place and drops what merging does not need. */
export function place(shape: BufferGeometry, at: Vec3, turn: Vec3 = still) {
  const geometry = shape.index ? shape.toNonIndexed() : shape;
  geometry.deleteAttribute('uv');
  geometry.clearGroups();
  return geometry.applyMatrix4(
    new Matrix4().compose(
      new Vector3(...at),
      new Quaternion().setFromEuler(new Euler(...turn)),
      new Vector3(1, 1, 1),
    ),
  );
}

/** Rounded box, corner radius 12% of its shortest side. `at` is its centre. */
export function box([w, h, d]: Vec3, at: Vec3, turn?: Vec3) {
  const short = Math.min(w, h, d);
  const radius = Math.min(0.15, Math.max(short * 0.12, Math.min(0.01, short * 0.45)));
  return place(new RoundedBoxGeometry(w, h, d, short > 0.25 ? 2 : 1, radius), at, turn);
}

export const cylinder = (top: number, bottom: number, height: number, at: Vec3, turn?: Vec3, sides = 16) =>
  place(new CylinderGeometry(top, bottom, height, sides), at, turn);

export const ring = (radius: number, tube: number, at: Vec3, turn?: Vec3, sides = 24, tubeSides = 5) =>
  place(new TorusGeometry(radius, tube, tubeSides, sides), at, turn);

export const ball = (radius: number, at: Vec3, squash = 0.9) =>
  place(new SphereGeometry(radius, 14, 9).scale(1, squash, 1), at);

/** Spins an outline of [radius, height] points around y. `at` is its base. */
export const turned = (points: [number, number][], at: Vec3, turn?: Vec3, sides = 16) =>
  place(new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), sides), at, turn);

/** Flat ellipse lying on a surface, for contact shadows. */
export const shadow = (rx: number, rz: number, [x, y, z]: Vec3) =>
  place(new CircleGeometry(1, 20).scale(rx, rz, 1), [x, y + 0.004, z], [-Math.PI / 2, 0, 0]);

export function merge(parts: BufferGeometry[]) {
  // Must be indexed: drei Outlines rewrites the normals of a non-indexed geometry in place.
  return mergeVertices(mergeGeometries(parts));
}
