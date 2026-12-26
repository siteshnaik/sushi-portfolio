# Progress

## Cloud environment (checked 2026-12-26 UTC)
- **Installed:** `npm ci` worked, 140 packages, 0 known vulnerabilities.
- **Blocked:** Firefox. The network settings refuse `cdn.playwright.dev`, `playwright.download.prss.microsoft.com` and Mozilla's own download hosts, so **no Firefox test has run in the cloud**.
- **Used instead:** the Chromium that comes with the cloud machine: `CHECK_BROWSER=chromium npm run check`. Without that variable the tests still use Firefox.
- **Blocked:** `api.open-meteo.com` and `geocoding-api.open-meteo.com`, so the weather app can only be tested with mocked replies here.
- **Passed:** type check, 17 of 17 unit tests, 27 of 27 browser tests (Chromium). The groundwork broke nothing except a missing favicon, which is now added.

## Done
- Step 0 setup, Step 1 ideas (`docs/design.md`), Step 2 prototype: restaurant, street, camera, chef.
- Shared groundwork for Step 3: routing, panels, empty slots for the new parts, a separate test queue for the project apps.

- Step 3: all nine parts are built and joined. Chromium: 136 of 136 browser tests, 129 of 129 unit tests, type check clean.

## In progress
- Step 4: five testers, then at most two rounds of fixes.

## Choices made while the owner was away
- Chromium stands in for Firefox in the cloud (see above).
- `scripts/check.mjs` waits up to 40 minutes for its turn instead of 8, because nine agents share it.

## Open for the owner
- Run `npm run check` once on your own computer, to get a real Firefox result.
- The real fps on the Radeon R4 is still unknown. Open the site with `?fps`.
