import type { Stage } from './store';

/**
 * Shared floor plan, in metres. Every scene folder builds to these numbers so
 * separately built parts line up. +y up, the street is +z, inside is -z.
 */
export type Vec3 = [x: number, y: number, z: number];

export const room = { width: 8, depth: 6, height: 3.4, facadeZ: 0 } as const;
export const door = { width: 1.8, height: 2.3 } as const;
export const counter = { width: 5, depth: 0.8, topY: 1.05, z: -3 } as const;

export const anchors = {
  chef: [0, 0, -4.2], // feet, facing +z
  dish: [0, 1.05, -2.85], // centre of the plate's underside
  wall: [-4, 1.9, -2.5], // centre of the achievements wall, facing +x
  viewedPlates: [-0.8, 1.05, -2.8], // stack of plates from projects already viewed
  bell: [0.85, 1.05, -2.75],
  luckyCat: [-1.35, 1.05, -3.1],
  belt: [-3.65, 0.85, -2.5], // skill plates, along z under the achievements
} satisfies Record<string, Vec3>;

export const cameraShots: Record<Stage, { position: Vec3; target: Vec3 }> = {
  street: { position: [0, 3, 11], target: [0, 2, 0] },
  counter: { position: [0, 1.85, -0.7], target: [0, 1.4, -4] },
  menu: { position: [0, 1.8, -1.3], target: [0, 1.45, -4] },
  dish: { position: [0, 1.9, -1.6], target: [0, 1.2, -2.85] },
  wall: { position: [-0.9, 1.9, -2.5], target: [-4, 1.9, -2.5] },
};
