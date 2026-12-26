# Cloud build: instructions for the lead session

You are the lead. Finish the site unattended: the owner is asleep and cannot answer. Make sensible choices, note them in `docs/progress.md`, and keep going. Read `CLAUDE.md`, `docs/design.md`, `docs/progress.md` and `src/shared` first.

## Limits
- Work only in this repository. Do not touch any other repository, change settings or visibility, turn on GitHub Pages, publish anywhere, or open issues.
- No force-push and no history rewriting.
- Push finished work to `main`. If that is refused, push to the branch `claude/build` and say so in `docs/progress.md`.
- Commit and push after setup, after every finished folder and after every round of fixes. The session may stop at any time, and unpushed work is lost.
- Commit as `Sushi Portfolio <portfolio@example.invalid>`. Never write personal details of the owner into files or commits.
- Only the owner's sample identity is allowed: no real schools, employers, awards or contact details.

## Setup (Linux)
`npm ci`, then `npx playwright install --with-deps firefox`. The PowerShell notes in `CLAUDE.md` do not apply here; use bash. If the Firefox download is blocked, look for another official way to get it. If there is none, continue with type checks, unit tests and builds, and state clearly in `docs/progress.md` that browser tests did not run.
Then run `npm run typecheck`, `npm test` and `npm run check`, and fix anything the groundwork commit broke before starting agents. On a machine with more than 4 cores you may raise `workers` in `playwright.config.ts`.

## Step 3: nine builders, together
Give each agent its own brief: read `CLAUDE.md`, `docs/design.md`, the skills and `src/shared`; edit only its folders and `e2e/<name>.spec.ts`; no git, no packages, no sub-agents; look at its own screenshots and improve them at least twice; no page or console errors; summary of at most 15 lines. Only the lead commits.
Use Opus for 1 to 6 and Sonnet for 7 to 9.

1. **Sushi maker**, `src/scene/dishes`. Four dishes at `anchors.dish`, about 1.6x real size, shown when `served`: salmon nigiri, dragon roll, tuna maki, tamago nigiri, each on a plate with separate rice, fish, nori, soy and wasabi parts (for tamago, "fish" is the egg). Slide in over 0.6 s with a small squash. Clicking a part calls `lift(id)`: it rises 0.18 m on chopsticks and the rest dims; `lift(null)` puts it back. Ingredients pulse once on arrival. `viewed` projects leave stacked plates at `anchors.viewedPlates`. Food must look delicious.
2. **Menu and cards**, `src/ui/menu`. Replaces the placeholder controls but keeps their button names. Landing overlay with name, role, tagline, "Enter restaurant" and "Quick Menu", visible before any 3D loads, plus a loading state until `sceneReady`. Persistent bar: Projects, Wall, CV, Contact, day/night, Quick Menu. Menu panel with the project name first and dish as subtitle. Project card on the right on desktop and as a bottom sheet on phones: summary, problem, decision, always-visible ingredient list with plain category labels, "Open live project", "Copy link". Clickable name sign opening `panel: 'name'`: Rohan, Souta-kun, any name, and reset. Back goes up one level. Sheets trap focus, close on Esc and return focus.
3. **Quick Menu and CV**, `src/ui/quick`. A complete, attractive 2D version with the same content, from the same data files. On phones it is the recommended choice, with a button to open the 3D. The CV (`panel: 'cv'`) is a plain one-page sheet that prints cleanly, with a Print button and a visible "Sample" mark on screen and paper.
4. **Wall**, `src/scene/wall` and its `Panel.tsx`. Framed degree and five achievements around `anchors.wall`, plus a "How this shop was built" frame with true facts, including that it was built with Claude Code. Each frame opens a readable HTML detail. The sample notice is always visible.
5. **Extras**, `src/scene/extras` and its `Panel.tsx`. Skill plates on a conveyor at `anchors.belt`, seen in the wall view. Counter bell with short chef-friendly reactions, waving lucky cat with a hidden surprise after several clicks, order ticket form (`panel: 'contact'`) from `copy.ts` that sends nothing, and generated Web Audio sounds with a visible toggle, off by default.
6. **Arcade game**, `projects/game`. A small, genuinely fun Three.js game with a sushi theme and models made in code. Fixed-timestep logic separate from drawing and unit tested, keyboard, mouse and touch controls, start, pause and game-over screens, best score in localStorage, low draw calls, rendering paused when hidden. Controls are shown before play.
7. **Task board**, `projects/tasks`. React board with three columns: add, edit, delete, drag by mouse and touch, full keyboard moving with announcements, example tasks on first visit, saved in localStorage, safe with corrupt data.
8. **Weather**, `projects/weather`. City search and forecast from Open-Meteo (geocoding and forecast, no key): now, next hours, this week. Loading, empty, error and retry states, outdated replies ignored, last city remembered, unit switch, the credit "Weather data by Open-Meteo.com". Tests use mocked replies, plus one manual live check if the network allows it.
9. **Beat maker**, `projects/beats`. Web Audio step sequencer with generated drums and a melody row, look-ahead scheduling, tempo, volume, clear, a few presets, visualizer, pattern saved in localStorage. Audio starts only on a click. Usable by keyboard.

Every app is its own page at `projects/<id>/index.html` with its own polished look related to the site, works at 360 px, meets WCAG AA, renders user text as text, and has a "Back to restaurant" link to `../../index.html#/project/<id>`. Each app agent also checks that its text in `src/shared/projects.ts` is true and reports corrections to the lead.

## Joining
Remove the leftover placeholder styles, correct any untrue copy, add page metadata and a favicon, and check every view at 1280x720 and 390x844 yourself. Stay within 120 draw calls and 150k triangles per view.

## Step 4: five testers, together, reports only
Desktop visitor, phone visitor, speed and memory, accessibility, code review (bugs, security, dead code). Test against the must-haves in `docs/design.md`. Rank the findings, send fixes to one agent per folder, and do at most two rounds. Then run `npm run typecheck`, `npm test`, `npm run build` and the full `npm run check`.

## Finish
Write a short `README.md` (what it is, how to run it, how to change the name and sample content). Prepare a GitHub Pages workflow file at `docs/pages-workflow.yml`, not in `.github/workflows`, so nothing deploys yet. Update `docs/progress.md` with what is done, exact test results, known problems, and what the owner must decide. Report failures plainly. Push.
