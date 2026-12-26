---
name: firefox-check
description: How to test the sushi portfolio in the Firefox test browser and take screenshots. Use to check a visual change or before saying a feature works.
---

# Firefox check

1. `npm run check -- e2e/<your-file>.spec.ts`. It builds, serves and tests, and waits its turn if another agent is testing. Open views directly with `?stage=counter&time=night`.
2. Put your tests in `e2e/<your-folder>.spec.ts`. Collect `pageerror` and console errors and expect none, as in `e2e/smoke.spec.ts`.
3. Save screenshots to `screenshots/<name>.png`, then open them with the Read tool and actually look. Check overlap, clipping, wrong colors and unreadable text.
4. Sizes to cover: 1280x720 and 390x844.
5. Wait on `main[data-stage]` or visible elements, never on fixed sleeps. For a finished camera move, use `page.emulateMedia({ reducedMotion: 'reduce' })`.
6. The test browser may draw WebGL on the CPU. Its fps says nothing about real smoothness; only the user's own Firefox with `?fps` does.
7. One browser run at a time on this PC. Use only the test browser, never the user's Firefox.
