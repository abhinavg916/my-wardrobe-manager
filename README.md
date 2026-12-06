# Closetmate

A personal stylist and closet manager: catalogue clothes, build and generate outfits, plan a week
of looks, track what's worn and see where the wardrobe has gaps. It's a single-user app that runs
locally on a laptop; a browse-only copy is published to GitHub Pages.

## Run it

Needs Node 24 or newer.

```sh
npm install
npm start            # the app on http://localhost:5173 with the API, live: changes show straight away
npm run serve        # build once and serve the build (restart it to pick up changes)
```

Before committing: `npm run typecheck`, `npm run lint` and `npm run format:check`.

## Where things live

| Folder                    | What's in it                                                                |
| ------------------------- | --------------------------------------------------------------------------- |
| `shared/`                 | The data model and every rule the app reasons with; see `shared/README.md`  |
| `server/`                 | The local API (Hono) over `data/db.json`, and the static export for Pages   |
| `src/features/`           | One folder per page, named like the nav (closet, stylist, trips, stats…)    |
| `src/common/`             | What several pages use (closet data, labels, item visuals, outfit helpers…) |
| `src/components/`         | The UI kit (shadcn/ui on Base UI, and its wrappers) and the app shell       |
| `src/lib/`, `src/routes/` | API client and helpers; file-based routes                                   |
| `data/`                   | `db.json`, photos, and `archive/` with older schema versions                |
| `product/`                | Feature stories not built yet                                               |
| `.claude/docs/`           | Conventions, architecture, data model, features and the decision log        |
