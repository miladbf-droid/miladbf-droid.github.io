# Milad Basirifard · Research portfolio

A static Astro site for [miladbf-droid.github.io](https://miladbf-droid.github.io/). The review branch is for inspection. It cannot deploy through the included workflow.

## Run locally

Use Node 24 LTS and npm. From the repository root run the following commands.

```sh
npm ci
npx playwright install chromium
npm run check
npm test
npm run build
npm run test:browser
npm run preview -- --host 127.0.0.1 --port 4321
```

Open [the preview](http://127.0.0.1:4321/). On Windows, use `npm.cmd` and `npx.cmd` if your shell blocks PowerShell scripts. On Linux CI, use `npx playwright install --with-deps chromium`. Export scripts fall back to installed Chrome when Playwright Chromium is unavailable.

Use `npm run dev` while editing. Both dev and build regenerate the full SVG artwork. Only the production build generates the printable CV, font credits and social preview. To inspect the compressed output used for local measurements, run `node scripts/preview.mjs --listen` after building. Stop the server with Ctrl+C.

The build emits real routes under `dist/`. All essential navigation, reading and contact links work with JavaScript disabled. Scripts add selectable tributaries, history, search, the hydrograph and copy buttons. There are no tracking scripts or runtime API keys.

## Update the content

- **Profile and CV** — Edit `src/data/profile.ts`. For example, change `profile.updated` and the relevant appointment dates together. The HTML CV and PDF use these records and the bibliography. Review print pagination in `src/pages/cv.astro` when adding long entries. Keep private files outside the repository.
- **Portrait** — Place an approved portrait at `public/images/portrait.webp` and change `profile.portrait` to `'images/portrait.webp'`. The illustration returns when the value is `undefined`.
- **Papers and talks** — Append an object to `works` in `src/data/works.ts`. For a journal article, copy the existing `article({ id: 'lstm', … })` example. Replace the ID, ordered authors, year, title, journal, volume, issue if present, pages or article number, DOI, topics and associated project. Use `me` at the correct author position. Include `open` only for a verified full-text URL. Use the appropriate separate type for conferences, preprints and books. Keep unpublished research details private. Set `recent` in `src/data/projects.ts` to select homepage records.
- **Projects** — Edit `projects` in `src/data/projects.ts`. Its first four records correspond to the four map controls. Keep their order aligned with the source channels in `src/lib/rivers.mjs`. Each slug generates a project page and joins works through `project`. A lead paper must reference that same slug. Provide a matching illustration through `scripts/plates.mjs` and `src/components/Plate.astro`.
- **Feature order** — For example, set `featured` to `['reservoir-releases','water-demand','flood-forecasting']`. The first entry is the lead story. The remaining entries are text links.

Run the full checks above after changes. The tests exercise conservation at all 24 time constants, base paths, a local link crawl, reflow, accessibility, navigation without JavaScript, clipboard fallback, downloadable citations, history and browser interactions.

## Deploy after approval

1. Keep the review branch separate until the previews have been approved. Confirm the account plan permits Pages at the current repository visibility. A private source repository needs an eligible plan, and the published site can be public. See [GitHub Pages availability](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
2. In repository **Settings → Pages**, choose **GitHub Actions** for the publishing source. Leave DNS and any custom domain alone. Follow the [Astro guide](https://docs.astro.build/en/guides/deploy/github/) for hosting settings.
3. Review the build check and merge the approved branch into `main`. The workflow installs locked dependencies, validates, builds, tests and uploads only `dist/`. Pull requests and pushes to `review/**` run checks only. A push to `main` or a manual run on `main` can deploy. Check the Pages environment URL and open the homepage, a project deep link, bibliography, CV PDF and 404 on the deployed origin.
4. `destination.mjs` derives the host and base from `GITHUB_REPOSITORY`. Its local default is this user site. For a different project path, build with the corresponding owner/repository value. If a custom domain is already configured, set the Actions variable `SITE_URL` to that exact HTTPS URL including any path and trailing slash. This variable affects generated URLs only.

## Evidence and credits

Professional details, status and author order follow the November 2026 CV. Entries link to their sources. Research pages describe broad professional expertise. Full titles and author lists stay in the bibliography and CV. The separate linear-reservoir experiment in `src/lib/reservoir.ts` uses synthetic inflow.

The conceptual watershed, engraved scenes, logo and shoreline are original SVG drawings. Terrain generation uses d3-contour and simplify-js at build time. Newsreader, IBM Plex Sans and IBM Plex Mono are self-hosted from Fontsource. The production build copies the SIL Open Font License notices to `font-licenses.txt`. No external maps or photos are required.
