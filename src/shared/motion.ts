const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');

/** Check at the moment an animation would start. */
export const prefersReducedMotion = () => query?.matches ?? false;
