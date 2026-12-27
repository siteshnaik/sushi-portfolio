const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');

/** Set through `toggleStill` in the store, when the visitor pauses all movement. */
export const motion = { still: false };

/** Check at the moment an animation would start, and in loops on every frame. */
export const prefersReducedMotion = () => motion.still || (query?.matches ?? false);
