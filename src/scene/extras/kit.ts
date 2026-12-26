import {
  BoxGeometry,
  type BufferGeometry,
  CapsuleGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  Euler,
  Float32BufferAttribute,
  LatheGeometry,
  Matrix4,
  MeshBasicMaterial,
  MeshToonMaterial,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Vec3 } from '@/shared/layout';
import { food, outline } from '@/shared/palette';
import { toon } from '@/shared/toon';

/** Colors come from the geometry, so a prop in many colors is still one draw call. */
export const painted = new MeshToonMaterial({ vertexColors: true, gradientMap: toon(food.plate).gradientMap });

export const shade = new MeshBasicMaterial({ color: outline, transparent: true, opacity: 0.25, depthWrite: false });

const tint = new Color();

/** Places a shape and colors it. */
function part(hex: string, shape: BufferGeometry, at: Vec3, turn: Vec3 = [0, 0, 0], scale: Vec3 = [1, 1, 1]) {
  const geometry = shape.index ? shape.toNonIndexed() : shape;
  geometry.deleteAttribute('uv');
  geometry.clearGroups();
  tint.set(hex);
  const { count } = geometry.attributes.position;
  geometry.setAttribute('color', new Float32BufferAttribute(Array.from({ length: count }, () => tint.toArray()).flat(), 3));
  const rotation = new Quaternion().setFromEuler(new Euler(...turn));
  return geometry.applyMatrix4(new Matrix4().compose(new Vector3(...at), rotation, new Vector3(...scale)));
}

export const ball = (hex: string, [x, y, z]: Vec3, at: Vec3, turn?: Vec3) =>
  part(hex, Math.max(x, y, z) > 0.1 ? new SphereGeometry(1, 18, 12) : new SphereGeometry(1, 12, 8), at, turn, [x, y, z]);

/** Rounded, unless it is so thin that nobody could tell. */
export function box(hex: string, size: Vec3, at: Vec3, turn?: Vec3) {
  const thin = Math.min(...size);
  return part(hex, thin < 0.012 ? new BoxGeometry(...size) : new RoundedBoxGeometry(...size, 1, thin * 0.3), at, turn);
}

export const cylinder = (hex: string, top: number, bottom: number, height: number, at: Vec3, turn?: Vec3, scale?: Vec3) =>
  part(hex, new CylinderGeometry(top, bottom, height, 20), at, turn, scale);

export const capsule = (hex: string, radius: number, length: number, at: Vec3, turn?: Vec3) =>
  part(hex, new CapsuleGeometry(radius, length, 4, 12), at, turn);

export const ring = (hex: string, radius: number, tube: number, at: Vec3, turn?: Vec3, arc?: number, scale?: Vec3) =>
  part(hex, new TorusGeometry(radius, tube, 6, 20, arc), at, turn, scale);

/** Spins an outline of [radius, height] points around y. */
export const turned = (hex: string, points: [number, number][], at: Vec3 = [0, 0, 0], scale?: Vec3) =>
  part(hex, new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), 22), at, undefined, scale);

/** The top of a sphere, for a patch of fur. */
export const patch = (hex: string, angle: number, at: Vec3, turn: Vec3, scale: Vec3) =>
  part(hex, new SphereGeometry(1, 16, 5, 0, Math.PI * 2, 0, angle).rotateX(turn[0]).rotateZ(turn[2]), at, undefined, scale);

/** Indexed on purpose: drei Outlines rewrites the normals of a non-indexed geometry. */
export const merge = (parts: BufferGeometry[]) => mergeVertices(mergeGeometries(parts));

/** Flat ellipse for a contact shadow. */
export const shadow = (rx: number, rz: number) => new CircleGeometry(1, 24).scale(rx, rz, 1).rotateX(-Math.PI / 2);

/** For timelines that wait for a click: without the second part GSAP shows their first frame at once. */
export const waiting = { paused: true, defaults: { immediateRender: false } };
