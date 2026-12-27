# Sushi Portfolio

**Live site: https://siteshnaik.github.io/sushi-portfolio/**

![The restaurant at night, with the landing card](docs/preview.png)

A web developer portfolio served as a cartoon 3D sushi restaurant. Walk in from the street, order a project from chef Daichi, and lift the ingredients to see what it is made of. There is also a fast 2D version, the Quick Menu, with the same content.

Four small working apps are on the menu: a task board, an arcade game, a weather dashboard and a beat maker.

It is a static site: Vite, React, TypeScript, React Three Fiber, GSAP and zustand, with no backend. Every 3D model is made in code. It was built with Claude Code.

**The person shown is a sample.** The name, degree and achievements are placeholders.

## Run it

You need Node.js 22.22.2 or newer (or 24.15 or newer).

```
npm ci
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run build` | Builds the site into `dist` |
| `npm run preview` | Serves the built site |
| `npm run typecheck` and `npm test` | Type check and unit tests |
| `npm run check` | Builds, then runs the browser tests in Firefox. First run `npx playwright install firefox` once |

On a machine without Firefox, set `CHECK_BROWSER=chromium`.

Add `?fps` to the address to see frames per second and draw calls.

## Make it yours

- **Name for every visitor:** change `name` in `src/shared/identity.ts`. A visitor can also click the name sign, which changes it only in their own browser.
- **Role, skills, degree, achievements:** `src/shared/identity.ts`. Once everything is real, set `sample` to `false` there and all "Sample" marks go away. `codeUrl` is where the "View the code" links go; leave it empty to hide them.
- **Tagline, bio, chef's lines, order ticket:** `src/shared/copy.ts`
- **Projects:** `src/shared/projects.ts`
- **Colors:** `src/shared/palette.ts`, plus the variables at the top of `src/styles.css`

The order ticket is a demo and sends nothing.

## Publish it

Every push to `main` publishes the site with GitHub Pages, through `.github/workflows/pages.yml`. It runs the type check and unit tests first and stops if they fail. In a copy of this repository, first set Settings > Pages > Source to "GitHub Actions".

## More

`docs/design.md` is the design, `docs/progress.md` says what is done and what is open, and `CLAUDE.md` holds the rules for working on the code.
