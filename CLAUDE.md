# Sushi Portfolio

Cartoon 3D sushi restaurant portfolio. Vite, React 19, TypeScript, React Three Fiber, GSAP, zustand. Static site for GitHub Pages, no backend.

## Commands (PowerShell; use `npm.cmd` if `npm` is blocked)
- `npm run typecheck`, `npm test`: independent, run them in parallel.
- One test file while working: `npx vitest run src/shared`
- `npm run check -- e2e/<name>.spec.ts`: builds, then runs those Firefox tests. Agents queue automatically, so always use this instead of `build` or `e2e`.
- Project apps test in their own queue, built alone: `npm run check -- --app tasks e2e/tasks.spec.ts`. The app is served at `/projects/tasks/index.html`.
- Browser runs are slow and shared. Batch your changes, use `-g` for single tests, and run your full spec only at the end.
- Without Firefox (cloud machines), prefix with `CHECK_BROWSER=chromium`, and say so in your report.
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
- `routes.ts`: every view has an address (`#/project/tasks`, `#/menu`, `#/wall`, `#/quick`, `#/cv`, `#/contact`). It follows the store by itself.
- `can3d` is false without WebGL or after the 3D failed; then only the Quick Menu shows.
- `panel` opens HTML sheets, `scene`/`sceneReady` say if the 3D is wanted and drawn, `viewed` lists served projects.
- `Sheet.tsx` is the modal for every panel. `styles.css` has the color variables, `.panel`, `.button` and `.button.primary`.
- `say(text)` makes the chef call out a line, such as `chefLines.bell`.
- HTML parts load before the 3D, so `src/ui` and every `Panel.tsx` must never import three, drei or a scene file.
- drei `<Html>` needs a fixed `portal`, as in `scene/chef/Bubble.tsx`.
- `docs/design.md` is the approved design. Follow it.

## Draw call limits per folder
restaurant 40, street 40, chef 40, dishes 22, wall 12, extras 14. Hide what the current view cannot see.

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
