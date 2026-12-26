import { type BufferGeometry, Color, Euler, Matrix4, MeshBasicMaterial, Quaternion, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Vec3 } from '@/shared/layout';
import { nightMix } from '@/shared/toon';

/** Bakes a position, rotation and scale into a geometry. */
export function place<G extends BufferGeometry>(geometry: G, at: Vec3, turn: Vec3 = [0, 0, 0], scale: Vec3 = [1, 1, 1]): G {
  const rotation = new Quaternion().setFromEuler(new Euler(...turn));
  return geometry.applyMatrix4(new Matrix4().compose(new Vector3(...at), rotation, new Vector3(...scale)));
}

/** Joins static parts that share a material into one draw call. */
export function merge(parts: BufferGeometry[]): BufferGeometry {
  const plain = parts.map((part) => {
    const flat = part.index ? part.toNonIndexed() : part;
    for (const name of Object.keys(flat.attributes)) {
      if (name !== 'position' && name !== 'normal') flat.deleteAttribute(name);
    }
    flat.clearGroups();
    return flat;
  });
  // Indexed on purpose: drei Outlines rewrites the normals of a non-indexed geometry.
  const merged = mergeVertices(mergeGeometries(plain));
  for (const part of [...parts, ...plain]) part.dispose();
  return merged;
}

export function block(size: Vec3, at: Vec3, turn?: Vec3) {
  const radius = Math.min(0.15, Math.max(0.01, Math.min(...size) * 0.12));
  return place(new RoundedBoxGeometry(...size, 1, radius), at, turn);
}

const blends: { material: MeshBasicMaterial; day: Color; night: Color }[] = [];

/** Unlit color pair for backdrop shapes that have no palette entry. */
export function blend(day: string, night: string) {
  const material = new MeshBasicMaterial({ color: day });
  blends.push({ material, day: new Color(day), night: new Color(night) });
  return material;
}

let painted = -1;
export function paintBlends() {
  if (painted === nightMix.value) return;
  painted = nightMix.value;
  for (const { material, day, night } of blends) material.color.lerpColors(day, night, painted);
}