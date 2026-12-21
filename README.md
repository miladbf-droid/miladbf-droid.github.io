# Milad Basirifard · Research portfolio

A static Astro site for [miladbf-droid.github.io](https://miladbf-droid.github.io/). The `redesign` and `review/**` branches run checks. Only `main` can deploy through the workflow.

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

The build emits real routes under `dist/`. All essential navigation, reading and contact links work with JavaScript disabled. Scripts add the selectable tributaries, six-chapter watershed, publication network, Ctrl/Cmd + K search, hydrograph, Pareto comparison, color theme and copy controls. There are no tracking scripts or runtime API keys.

## Update the content

- **Profile and CV** — Edit `src/data/profile.ts`. For example, change `profile.updated` and the relevant appointment dates together. The HTML CV and PDF use these records and the bibliography. Review print pagination in `src/pages/cv.astro` when adding long entries. Keep private files outside the repository.
- **Portrait** — Place an approved portrait at `public/images/portrait.webp` and change `profile.portrait` to `'images/portrait.webp'`. The illustration returns when the value is `undefined`.
- **Papers and talks** — Edit `src/data/research.json`. For a journal article, copy the object with ID `lstm` under `works`. Replace the ID, ordered authors, year, title, short title, journal, volume, issue if present, pages or article number, DOI and associated project. Preserve your exact author name as given in `author`. Edit `topicIds` and `methodIds` to refer to the corresponding records in the same file. Adding a new connection updates the force graph. The optional query `/map/?node=lstm` opens the corresponding record. Include `open` only for a verified full-text URL. Use the appropriate separate type for conferences, preprints and books. Keep unpublished research details private. Set `recent` in `src/data/projects.ts` to select homepage records.
- **Projects** — Edit `projects` in `src/data/projects.ts`. Its first four records correspond to the four map controls. Keep their order aligned with the feature coordinates in `src/scenes/watershed.ts`. Each slug generates a project page and joins works through `project`. A lead paper must reference that same slug. Provide a matching illustration through `scripts/plates.mjs` and `src/components/Plate.astro`.
- **Feature order** — For example, set `featured` to `['reservoir-releases','water-demand','flood-forecasting']`. The first entry is the lead story. The remaining entries are text links.

Run the full checks above after changes. The tests exercise conservation at all 24 time constants, base paths, a local link crawl, reflow, accessibility, navigation without JavaScript, clipboard fallback, downloadable citations, history and browser interactions.

## Interactive watershed and Water lab

The homepage follows a single continuous landscape from the valley to open water. Use the wheel, touch, keyboard or six chapter links to move through it. The four Research labels and desktop markers select areas. Share a selection with `/?project=water-quality#focus`. The landscape is an illustration. It represents no specific place.

`src/components/Watershed.astro` persists across Astro route changes. `src/lib/story.ts` binds chapter measurements, GSAP ScrollTrigger, history and the storage slider to the same scene. In `src/scenes/`, edit `watershed.ts` for the camera path, forest and resolution limits, `catchment.ts` for terrain, `surfaces.ts` for shading and `spillway.ts` for the dam. The 36-second ambient cycle in `src/scenes/daylight.ts` carries the light from dawn to noon, sunset and night. It is independent of scroll direction and the reading theme. Pausing freezes water and daylight. Time in a hidden tab is excluded. Reduced motion or missing WebGL uses static renders in `public/river.webp` and `public/river-mobile.webp`. All links remain available.

The Water lab uses the deterministic model in `src/lib/reservoir.ts` for both the hydrograph and the worker in `src/lab/worker.ts`. The synthetic triangular pulse, time step, range and assumptions are documented in the page and the model. `src/lab/comparison.ts` compares maximum storage and peak release for each time constant. Selecting a point updates the hydrograph and the link to the downstream visualization. The schematic pulse animates the relative peak reduction and delay. Use the hydrograph for numerical values.

## Deployment

1. Keep the review branch separate until the previews have been approved. Confirm the account plan permits Pages at the current repository visibility. A private source repository needs an eligible plan, and the published site can be public. See [GitHub Pages availability](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
2. In repository **Settings → Pages**, choose **GitHub Actions** for the publishing source. Leave DNS and any custom domain alone. Follow the [Astro guide](https://docs.astro.build/en/guides/deploy/github/) for hosting settings.
3. Review the build check and merge the approved branch into `main`. The workflow installs locked dependencies, validates, builds, tests and uploads only `dist/`. Pull requests and pushes to `redesign` or `review/**` run checks only. A push to `main` or a manual run on `main` can deploy. Check the Pages environment URL and open the homepage, a project deep link, bibliography, CV PDF and 404 on the deployed origin.
4. `destination.mjs` derives the host and base from `GITHUB_REPOSITORY`. Its local default is this user site. For a different project path, build with the corresponding owner/repository value. If a custom domain is already configured, set the Actions variable `SITE_URL` to that exact HTTPS URL including any path and trailing slash. This variable affects generated URLs only.

## Evidence and credits

Professional details, status and author order follow the November 2026 CV. Entries link to their sources. Research pages describe broad professional expertise. Full titles and author lists stay in the bibliography and CV. The separate linear-reservoir experiment in `src/lib/reservoir.ts` uses synthetic inflow.

The conceptual watershed, engraved scenes, logo and shoreline are original SVG drawings. The 3D scene uses original generated geometry and shaders, Three.js and GSAP. D3 drives the searchable publication graph. Terrain generation uses d3-contour and simplify-js at build time. Newsreader, IBM Plex Sans and IBM Plex Mono are self-hosted from Fontsource. The production build copies the SIL Open Font License notices to `font-licenses.txt`. No external maps or photos are required.
