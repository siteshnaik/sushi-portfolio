---
name: toon-3d
description: How to build 3D models for the sushi restaurant so they match in style and stay fast. Use before writing or changing anything in src/scene or projects/game.
---

# Toon 3D models

Read `docs/design.md` for colors and shapes, and `src/shared/layout.ts` for positions.

1. **Primitives only:** box, cylinder, capsule, sphere, lathe, extrude, drei `RoundedBox`. Chunky, rounded, slightly exaggerated.
2. **Material:** `themed()`, `toon()` or `glow()` from `@/shared/toon` with colors from `@/shared/palette`. They are shared, so never mutate them.
3. **Outlines:** drei `<Outlines>` on main silhouettes only. Each one is an extra draw call. Always pass `screenspace`: despite its name, that is what makes `thickness` count in metres (without it, pixels). Run merged geometry through `mergeVertices` first, because Outlines recomputes the normals of non-indexed geometry and spoils its shading.
4. **Segments:** cylinders 16, spheres 20x14, small parts 8. Nobody sees more in flat shading.
5. **Repeats:** three or more of the same thing means `<Instances>` or a merged geometry.
6. **Static parts:** build geometry at module level or in `useMemo`. Set `matrixAutoUpdate={false}` on large static groups after placing them.
7. **Lights:** only `scene/street` adds lights, three at most. Fake shadows with a flat dark ellipse.
8. **Clicks:** put handlers on one simple invisible hit box per object, call `event.stopPropagation()`, and set the cursor on hover.
9. **Animation:** GSAP for one-off moves, `useFrame` for loops. Kill tweens on unmount. Jump to the end state under reduced motion.
10. **Text in 3D:** draw to a small canvas texture once, redraw only when the text changes, dispose on unmount.

Before finishing: look at a screenshot (see `firefox-check`), and count draw calls with `?fps`.
