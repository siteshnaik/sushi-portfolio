# Progress

Paused 2026-12-27 at the user's request.

## Done
- Step 0 setup, Step 1 ideas (`docs/design.md`), Step 2 prototype: restaurant, street, camera, chef. All 27 Firefox tests passed on it, up to commit ea0b45f.
- Shared groundwork for Step 3: routing, panels, empty slots for the new parts, a separate test queue for the project apps. Type check and 17 unit tests pass. **Its Firefox run was stopped before giving a result, so run it first.**

## Next
1. `npm run check`, and fix anything the groundwork broke.
2. Step 3, nine agents, one per folder: `scene/dishes`, `ui/menu`, `ui/quick`, `scene/wall`, `scene/extras` and `projects/game` on Opus; `projects/tasks`, `projects/weather`, `projects/beats` on Sonnet.
   - Keep the button names used by tests: Enter restaurant, See the menu, Look at the wall, Back, Order <project>.
   - Project apps link back to `../../index.html#/project/<id>` and check that their copy in `projects.ts` is true.
3. Join everything, then Step 4: five testers, at most two rounds of fixes.
4. Step 5: GitHub Pages. The user signs in and must approve publishing first.

## Open
- The user approved continuing but has not reported the real fps on their Radeon R4. Ask for it.
