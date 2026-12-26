import type { IngredientId } from '@/shared/projects';

export const ingredientIds: IngredientId[] = ['rice', 'fish', 'nori', 'soy', 'wasabi'];

export const SLIDE = 0.6; // seconds
export const LIFT = 0.45;
export const LIFT_HEIGHT = 0.18; // metres
const SQUASH = 0.3;
const PULSE = 0.4;
const STAGGER = 0.13;
/** Seconds after ordering when nothing moves any more. */
export const ARRIVED = SLIDE + SQUASH + STAGGER * (ingredientIds.length - 1) + PULSE;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const bump = (v: number) => Math.sin(Math.PI * clamp(v));
const easeOut = (v: number) => 1 - (1 - v) ** 3;
const easeInOut = (v: number) => v * v * (3 - 2 * v);

/** How far the plate has slid out, 0 to 1. */
export const slid = (t: number) => easeOut(clamp(t / SLIDE));

/** Extra height of the dish: it stretches a little on the way and squashes as it stops. */
export const stretch = (t: number) => 0.04 * bump(t / SLIDE) - 0.12 * bump((t - SLIDE * 0.8) / SQUASH);

/** Extra size of one ingredient, so each shows once that it can be picked up. */
export const pulse = (t: number, index: number) => 0.13 * bump((t - SLIDE - SQUASH * 0.5 - index * STAGGER) / PULSE);

/** Splits one lift into its beats: the chopsticks come in, then the part comes forward and up. */
export function liftAt(progress: number) {
  const rise = clamp((progress - 0.25) / 0.75);
  return {
    sticks: easeOut(clamp(progress / 0.3)),
    forward: easeOut(clamp(rise * 1.6)),
    up: easeInOut(rise) + 0.12 * bump((rise - 0.5) * 2),
  };
}
