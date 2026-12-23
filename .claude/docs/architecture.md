# Architecture

## Stack (decided: don't substitute; ask before adding any dependency)

- Vite + React + TypeScript (strict, `noUncheckedIndexedAccess`). **TypeScript is pinned to
  ~6.0**: TS 7 is out, but typescript-eslint only supports TypeScript below 6.1.
- Base UI (`@base-ui/react`, renamed from `@base-ui-components/react`). Check base-ui.com for the
  current API rather than relying on memory.
- shadcn/ui (style base-nova, neutral, on Base UI; `components.json`): its components are copied
  into `src/components/shadcn/` by the `shadcn` CLI (a dev dependency), with
  `class-variance-authority` for variants, `cn` for class merging, `tw-animate-css` for the
  open and close animations and `@fontsource-variable/geist` for the type.
- Tailwind CSS v4 via `@tailwindcss/vite`, CSS-first config (`@theme` in CSS, no
  tailwind.config.js).
- TanStack Router, file-based (`src/routes/`). Search params are validated with Zod schemas. In
  `vite.config.ts`, `tanstackRouter()` must stay before `react()` in the plugin list.
- TanStack Query for all API calls.
- React Hook Form + Zod (`zodResolver`) for forms, using the schemas from `shared/model/schema.ts`.
- Icons: `lucide-react`, plus the animated icons the app uses, copied from lucide-animated (MIT)
  into `src/components/icons/` rather than installed (the package ships all 432 icons in one
  file that can't be tree-shaken; decision 60). They need `motion`, loaded lazily: the app is
  wrapped in `IconMotion` (`MotionConfig reducedMotion="user"` around a strict `LazyMotion`
  whose animation features load after the first paint), and the icons draw with `m.*` from
  `motion/react-m` (a `motion.*` element would throw under strict mode; decision 74).
- Zod 4 (`import * as z from 'zod'`).
- es-toolkit for small data helpers (`sum`, `sumBy`, `mean`, `meanBy`, `maxBy`, `minBy`,
  `countBy`…) in the app, `shared/` and the server, always from its main entry; react-hotkeys-hook
  for keyboard shortcuts, only through `useShortcut` (`src/lib/shortcuts.ts`). ESLint keeps both
  that way (decision 67).
- Server: Hono + `@hono/node-server`, lowdb (JSON file), sharp (images).
- ESLint (flat config) + Prettier (no semicolons, single quotes, 100 cols).
- **Not allowed:** lodash, ramda and other helper libraries (es-toolkit covers them), Redux/Zustand, SSR/Next.js, auth, localStorage/IndexedDB as storage for closet
  data, any UI kit other than shadcn/ui on Base UI. localStorage only remembers UI preferences (filters, sort,
  cards per row) through `lib/remembered-search.ts`; everything else lives in the URL or the API.

## Layout

```text
shared/                 Pure TS for client AND server (shared/README.md maps it):
                        model/ (schemas, API error), calendar/ (dates, seasons), stats/,
                        fabrics/ (taxonomy, read-fabric, fabric-map, care), stylist/ (context,
                        garment, day types, candidates, scoring, look search, week plan,
                        shoes, pairs-well-with, gaps), outfit-ideas/ (tags, festivals, taste, explore), brands/ (tiers, cores, label guides),
                        wardrobe/ (essential gaps, balance, style brief), requests/ (prompt,
                        research result), bills/ (prompt, answer, code matching), profile/ (sizes, proportions), scores/ (look, trip day, trip and
                        wardrobe scores out of 10)
server/                 Hono app. db/ (store, migrate, integrity, seed), routes/, images.ts,
                        research/ (runner: item requests and bills via headless Claude Code),
                        bills/ (a bill's files in the temp folder, PDF pages via PDFKit),
                        product-page.ts (reads a product page: JSON-LD, then Open Graph),
                        export-static.ts (read-only snapshot)
src/components/shadcn/  shadcn's components (CLI output). With ui/, the only code that imports Base UI.
src/components/ui/      The app's wrappers, built on shadcn's components and Base UI.
src/components/icons/   Animated icons copied from lucide-animated, on one `animatedIcon` factory
src/components/layout/  App shell (sidebar nav), Page, EmptyState
src/common/             What several pages use: closet-data, closet-lookups, labels, colors,
                        density, weather-icons, item-visual, garment-outlines, item-picker, options, outfit-items,
                        outfit-collage, image-prompt, use-wear-today, use-look-feedback, stylist-context, score-badge,
                        tones, facet-filter, item-changes, use-photo-drop, request-item-dialog,
                        command-menu (the ⌘K button) + command-search (the palette, loaded on first open)
src/features/           One folder per page, named like the nav: today/, closet/ (+ item-form/),
                        stylist/ (+ generator/), outfits/ (saved-outfit pages), trips/, stats/, brands/,
                        settings/ (+ kit/). Features never import each other.
src/lib/                cn() (utils.ts), form helpers, formatting (₹, dates), read-only flag,
                        keyboard shortcuts (shortcuts.ts), identity memos (memo.ts)
src/lib/api/            Typed fetch client (client.ts) + query options/mutations (queries.ts)
src/routes/             TanStack Router file routes (thin: validateSearch + loader + a feature component;
                        each schema comes from the feature's small search.ts, see Client data flow)
data/                   db.json + images/ + archive/ (pre-migration backups) (DATA_DIR; committed to git)
product/                Future feature stories in Markdown (README.md lists them), brand-labels/ (the
                        researched label guides)
.github/workflows/      pages.yml: builds and deploys the read-only copy
```

## Server

- **The server runs TypeScript directly in Node (type stripping), with no build step.**
- **Startup** (`server/db/store.ts` → `openStore`): read the file → `migrate()` (keyed on
  `schemaVersion`) → validate with `DbSchema` → `findIntegrityIssues()`. On any failure, refuse to
  start and print the exact path, e.g. `items[3].status (item "Black tee")`. Never silently "fix"
  the owner's data. A missing file is created, seeded with default categories and occasions.
- **Every write goes through `store.update(draft => …)`**: clone → mutate (synchronously) →
  integrity check → atomic save (lowdb/steno writes `.db.json.tmp`, then renames it). Single
  writer; last write wins.
- Images are never stored in the JSON: `DATA_DIR/images/{id}.webp` (max 1200px) and
  `{id}-thumb.webp` (max 300px). Uploads are auto-rotated, stripped of metadata and converted to
  webp. Unreferenced image files older than 24h are removed on startup. Brand logos are images
  too (`brands[].logoId`): uploaded with `kind=logo`, they're first made an opaque 256px square on
  white (`squareLogo`), so they read the same in light and dark mode.

## API

REST under `/api`: `categories`, `occasions`, `brands`, `items`, `outfits`, `wear-logs`, `trips`,
`feedback`, `requests`, `bills`
(GET list, POST, PUT `/:id` = full replace, DELETE `/:id`; items, outfits and trips also have
GET `/:id`; items have PATCH `/:id` = partial merge, re-validated in full, and PATCH `/` with `{ changes: [{ id, patch }] }` for bulk actions in one write). Requests also have `POST /:id/retry`, `PATCH
/:id/suggestions/:sid` (`{ verdict: 'skipped' | null }`) and `POST /:id/suggestions/:sid/add` (creates
the wishlist item, and its brand when new, in one write). Bills are created by `POST /api/bills`
(multipart, one or more `file` fields: a PDF or photos, 80 MB in all) and have `POST /:id/retry`,
`PATCH /:id/lines/:lid` (`{ verdict }`) and `POST /:id/lines/:lid/add` (`{ categoryId?,
wishlistItemId? }`: creates the owned item, or marks that wishlist piece as bought, in one
write). `POST /api/imports/product` (`{ url }`)
reads a product page and returns a draft for the item form (photos already saved), or 422
`unreadable_page`. `GET` / `PUT /api/profile` read and
replace the single profile. Every body is validated
with the shared Zod schemas. Errors are `ApiErrorBody` (`shared/model/api.ts`):
`{ error, code?, issues?[{ path, message }] }`. `POST /api/images` takes a multipart `file` field
(plus `kind=logo` for a brand logo) and returns `{ id }`. `GET /images/{id}.webp` and `/images/{id}-thumb.webp` are served with
`immutable` caching.

## App shell

- **The window never scrolls.** The shell (`components/layout/app-shell.tsx`) is exactly the
  viewport's height (`h-dvh`, body `overflow: hidden`): the top navigation bar (`h-12`) holds the
  tabs Today, Stylist, Brands, Closet, Wishlist, Trips, Stats, Laundry and My profile (Settings is reached by its address
  or the ⌘K palette; there is no sidebar), then the page's actions and the search icon (`search`
  slot: the ⌘K palette), and each page fills the rest.
- `Page` stacks three parts: the header, a locked `toolbar` slot for the page's second section
  (summary line, search and filters, tabs, overview figures), and the content, which is the only
  part that scrolls (vertically; never horizontally). Put anything that should stay in view in
  `toolbar`; sticky elements inside the content are relative to the scrolling area (`top-10`).
- Top-level pages (today, closet, outfits, stylist, trips, log, stats, brands, settings) are `bare`: no
  page header, their actions render in the top bar through `TopBarActions` (a portal into the
  bar's slot) and their subtitle becomes the summary line above the toolbar. Detail pages (item,
  outfit, outfit builder, trip) have a `Page` header (`h-16`) for the back button and title.
- `Page` widths: `full` (edge to edge: closet, outfits, brands, stylist, trip), `default`
  (`max-w-6xl`) and `narrow` (`max-w-3xl`).

## Client data flow

- Route loaders call `loadClosetData(queryClient)` (plus `tripsQuery` on trip routes);
  components read it with `useClosetData()` (`common/closet-data.ts`: suspense queries + lookups
  - wear index).
- `useClosetData()` and `useStylistContext()` return **the same object until the data changes**,
  in every component and across pages (module-level `lastResult` memos from `lib/memo.ts`, keyed
  on the query arrays, which TanStack Query keeps identical while unchanged). So `useMemo` on
  `data` or `ctx` holds across re-renders, and heavy stylist work that pages share is cached by
  identity: trip scores, better looks and stylist's picks per trip (`resultPer`), Today's looks
  for today and yesterday (`lastResult`). Garment profiles are cached per item object in
  `profileLookup` (`shared/stylist/context.ts`). Query data is never mutated, so an edit is a new
  object and misses the cache (decision 74).
- `autoCodeSplitting` splits only a route's components: whatever `validateSearch`, `beforeLoad`
  and `loader` import lands in the startup script, together with every module it shares with a
  page. So route files import their search schema from the feature's `search.ts`, which imports
  only Zod, `shared/model/schema.ts` and small constants (`shared/fabrics/textiles.ts`,
  `shared/fabrics/machines.ts`), never the page or its logic (the closet's filtering lives in
  `features/closet/filtering.ts`).
- Mutations live in `lib/api/queries.ts` and update the cache with the server's response. A
  failed mutation shows an error toast automatically (`MutationCache.onError`) unless its
  `meta.silent` is set.
- Undoable deletes hide the entity through `pendingDeletes` (filtered out by `useClosetData()`)
  and send the DELETE only when the Undo toast closes (see coding-standards.md).

## Read-only copy (GitHub Pages, temporary)

The one exception to "no deployment": a browse-only copy so the closet can be viewed from any
computer. It is public and only ever contains what's committed.

- `npm run build:pages` builds with `VITE_READ_ONLY=true` and `--base=./` into `dist-pages/`, then
  `server/export-static.ts` validates `data/db.json` (migrate + schema + integrity, no writes) and
  writes `dist-pages/api/<collection>.json` plus the referenced images.
- `readOnly` (`src/lib/read-only.ts`) switches the client: `request()` reads `api/<path>.json` and
  rejects every write, image URLs use `import.meta.env.BASE_URL`, the router uses hash history
  (Pages can't route deep links), and Log/Settings leave the nav.
- `.github/workflows/pages.yml` rebuilds and deploys on every push to `main`. To take the copy
  down, turn Pages off in the repo settings and delete the workflow.

## Item research (Claude Code, headless)

`server/research/runner.ts` researches queued item requests one at a time: it runs `claude -p
<prompt>` in an empty temp directory with only WebSearch and WebFetch (`--restricted`,
`--permission-prompts none`, `--json-schema` for the result), using the Claude Code login on
this laptop. It downloads the photos Claude names through `saveImage`, falling back to the
product page's own preview photo (og:image) when Claude names none, and stores the suggestions
for review. A request interrupted by a restart is queued again; a run is stopped after 25
minutes. The prompt is built from the closet, wishlist, profile and brand tiers when the request is made
(`shared/requests/prompt.ts`) and stored with it. Item requests aren't exported to the read-only
copy; the profile is.

Bills share the queue (oldest first across both). A bill's upload and page images live in
`<tmpdir>/closetmate-bills/<id>/`, outside `DATA_DIR`, because they carry personal details and
`data/` is public; the runner renders the pages (`server/bills/pages.ts`: PDFs through
`render-pdf.swift`, compiled with `xcrun swiftc` on first use and cached beside them, so PDFs
need the Xcode Command Line Tools; photos through sharp), then runs Claude with Read, WebSearch
and WebFetch in the `pages/` folder, which `--restricted` confines Read to. The prompt is built
then (`shared/bills/prompt.ts`) and stored; the lines' photos are downloaded like suggestions'.
The files are deleted once the bill is read, when it's deleted, and at startup for bills that
no longer need them.
