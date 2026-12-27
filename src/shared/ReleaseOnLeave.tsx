import { useThree } from '@react-three/fiber';
import { useLayoutEffect } from 'react';
import type { Mesh } from 'three';

/**
 * Shared materials and geometry outlive the scene, and each one keeps every renderer
 * that ever drew it alive until it is disposed. They stay usable: the next renderer
 * uploads them again. Must be the first child, so it runs while the others still exist.
 */
export function ReleaseOnLeave() {
  const scene = useThree((s) => s.scene);
  useLayoutEffect(
    () => () =>
      scene.traverse((object) => {
        const { geometry, material } = object as Partial<Mesh>;
        geometry?.dispose();
        if (material) for (const one of [material].flat()) one.dispose();
      }),
    [scene],
  );
  return null;
}
