import { Color, DataTexture, type Material, MeshBasicMaterial, MeshToonMaterial, NearestFilter, RedFormat } from 'three';
import { theme, type ThemeColor } from './palette';

const ramp = new DataTexture(new Uint8Array([97, 184, 255]), 3, 1, RedFormat);
ramp.minFilter = ramp.magFilter = NearestFilter;
ramp.unpackAlignment = 1;
ramp.needsUpdate = true;

// All materials here are shared. Never mutate one; only ReleaseOnLeave disposes them.
const fixed = new Map<string, MeshToonMaterial>();
const lit = new Map<ThemeColor, MeshToonMaterial>();
const unlit = new Map<ThemeColor, MeshBasicMaterial>();

function cached<K, M extends Material>(map: Map<K, M>, key: K, make: () => M): M {
  let material = map.get(key);
  if (!material) map.set(key, (material = make()));
  return material;
}

/** 0 is full day, 1 is full night. Read it in useFrame; only ThemeDriver writes it. */
export const nightMix = { value: 0 };

const day = new Color();
const night = new Color();
const paint = (material: MeshToonMaterial | MeshBasicMaterial, key: ThemeColor) =>
  material.color.copy(day.set(theme[key][0])).lerp(night.set(theme[key][1]), nightMix.value);

/** Flat-shaded material in one constant color. */
export const toon = (hex: string) =>
  cached(fixed, hex, () => new MeshToonMaterial({ color: hex, gradientMap: ramp }));

/** Flat-shaded material that blends between its day and night color by itself. */
export const themed = (key: ThemeColor) =>
  cached(lit, key, () => {
    const material = new MeshToonMaterial({ gradientMap: ramp });
    paint(material, key);
    return material;
  });

/** Unlit version of `themed`, for lanterns, windows and sky. */
export const glow = (key: ThemeColor) =>
  cached(unlit, key, () => {
    const material = new MeshBasicMaterial();
    paint(material, key);
    return material;
  });

export function setNightMix(value: number) {
  nightMix.value = value;
  lit.forEach(paint);
  unlit.forEach(paint);
}
