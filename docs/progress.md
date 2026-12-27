# Progress

Last updated 2026-12-27. The site is finished and pushed to `main`. It is **not published**.

## What works
- **Restaurant:** street, flight through the door, chef Daichi, menu, four dishes with liftable ingredients, achievements wall, skill belt, bell, lucky cat, day and night, sound (off by default), Pause motion.
- **Pages:** landing, project cards, Quick Menu (the full 2D version), printable CV, order ticket that sends nothing, name sign.
- **Projects:** task board, arcade game "Dragon Roll Rush", weather dashboard, beat maker. Each is its own page and links back to its dish.
- Every view has its own address and tab title. The browser's Back button follows them.
- Phones get the Quick Menu first and load the 3D only when asked. Without WebGL, or if the 3D fails, the Quick Menu takes over.

## Test results
- Type check: clean. Unit tests: 136 of 136 passed.
- Browser tests: the final full run is still under way. Its result will replace this line.

All browser tests ran in **Chromium, not Firefox**. The cloud machine blocks the Firefox download, so nothing here has been checked in Firefox, the browser this project targets.

Five testers checked the site (desktop, phone, speed and memory, accessibility, code). Their findings were fixed, a second round checked the fixes, and its findings were fixed too, except those listed below.

Draw calls peaked at 109 (limit 120) and triangles at 133,000 (limit 150,000), measured before the first round of fixes. The built site is 1.7 MB.

## Not checked
- Firefox, real phones, real screen readers, and how the sounds actually sound.
- Real speed. The cloud machine draws 3D on the processor, so its frame rate says nothing about the Radeon R4.
- The weather app with live data. Open-Meteo is blocked in the cloud, so its tests use made-up replies in the documented format.

## Known problems
- Names with letters outside the Latin set, such as Vietnamese, Cyrillic or Japanese, show partly or fully in a system font. Vietnamese accents can sit slightly off in titles.
- While the chef speaks at the wall, his bubble covers one or two skill signs for about 5 seconds.
- On the smallest screens his bubble can cover his eyes for a moment, and the last line of his greeting can sit under the buttons.
- The game's difficulty was tuned with a computer player, not people.
- The build warns that the Three.js file is over 500 kB. It loads only with the 3D or the game.

## For the owner to decide
1. **Firefox:** run `npx playwright install firefox` and `npm run check` on your own computer. To do it in the cloud, allow `cdn.playwright.dev` in the environment's network settings.
2. **Speed:** open the site with `?fps` on the Radeon R4 PC. If it stays under 30, it lowers its own resolution after 3 seconds.
3. **Weather:** search for one city, to confirm it works with live data.
4. **Code link:** the design asks for one on each project. Put the address in `codeUrl` in `src/shared/identity.ts`. It is empty, because making the code public is your choice.
5. **Your real details:** replace the sample content in `src/shared/identity.ts`, then set `sample` to `false`.
6. **Publishing:** `docs/pages-workflow.yml` is ready, with instructions at the top.

## Choices made along the way
- Chromium stands in for Firefox in the cloud: `CHECK_BROWSER=chromium npm run check`.
- Only Latin letters and the few Japanese words on the site are shipped as fonts. This cut the site from 7.8 to 1.7 MB and shows the first text sooner.
- On phones, project links open the finished card over a drawn backdrop, without loading the 3D.
- Low quality draws at 75% resolution, and the 3D rests while the CV, ticket or name dialog is open.
- Day or night, served dishes and the wish for 3D are remembered until the tab closes. The name, tasks, best score, city and beat stay in the browser.
