# Sushi Portfolio

Cartoon 3D sushi restaurant portfolio. Vite, React 19, TypeScript, React Three Fiber, GSAP, zustand. Static site for GitHub Pages, no backend.

## Commands (PowerShell; use `npm.cmd` if `npm` is blocked)
- `npm run typecheck`, `npm test`: independent, run them in parallel.
- One test file while working: `npx vitest run src/shared`
- `npm run check -- e2e/<name>.spec.ts`: builds, then runs those Firefox tests. Agents queue automatically, so always use this instead of `build` or `e2e`.
- If `node` is not found: `$env:Path = "$env:LOCALAPPDATA\Programs\nodejs;$env:Path"`

## Ownership (this prevents clashes)
- Edit only the folders your brief gives you. Need a change elsewhere? Put it in your summary.
- Lead only: `src/shared`, `src/App.tsx`, `src/scene/Scene.tsx`, `src/styles.css`, `e2e/smoke.spec.ts`, config files, `package.json`, git commits.
- Scene folders: `src/scene/{street,camera,restaurant,chef,dishes,wall,extras}`. UI: `src/ui/{menu,quick}`. Apps: `projects/{tasks,game,weather,beats}`.
- Each folder exports from its `index.tsx`. Import another folder only through `src/shared`.

## Shared contracts
- `layout.ts`: positions, sizes, camera shots in metres. Never hard-code your own.
- `store.ts`: the only place for stage, project, ingredient, time, quality, sound, name.
- `projects.ts`, `identity.ts`: all content. Always show the name from the store, never a literal.
- `palette.ts`, `toon.ts`: `themed('roof')` for colors that change with day and night, `glow('lantern')` for unlit ones, `toon(food.rice)` for constant ones.
- `copy.ts`: chef lines and labels. Fill `{name}` with `withName(text, name)`.
- Signals: `skips` changes when the visitor skips, so jump to the end state. `served` turns true when the chef calls `finishServing()`.
- Open any view directly: `?stage=dish&project=game&time=night`, plus `&fps` for the counter.
- `docs/design.md` is the approved design. Follow it.

## Rules
- 3D: follow the `toon-3d` skill. Whole scene under 120 draw calls and 150k triangles per view. No real-time shadows, no downloaded models or textures.
- Per-frame work goes in `useFrame` with refs. No React state per frame, no allocations inside the loop.
- Respect `prefers-reduced-motion`. Sound is off until the visitor turns it on.
- UI: real buttons and links, visible focus, 44px targets, WCAG AA contrast, works at 360px wide.
- Everything clickable in 3D also has a keyboard-reachable DOM control.
- Sample content stays visibly labelled as sample. Forms send nothing.
- Render user text as text, never as HTML.
- Small, plain code. Comment only the non-obvious. No unused code, no new packages (ask the lead).

## Summary format for agents
At most 15 lines: files changed, what works, checks run with results, known problems, requests for the lead.
