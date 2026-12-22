# Data model

`shared/model/schema.ts` is the source of truth for every shape. Current `SCHEMA_VERSION`: **22**.

## db.json

- Root: `{ schemaVersion, categories, occasions, brands, items, outfits, wearLogs, trips, feedback,
requests, bills, profile }`.
- The owner hand-edits it. The schemas are strict (unknown keys are errors, to catch typos), and
  lists and defaults fill in when left out. **Stop the server before hand-editing.**
- Ids come from `crypto.randomUUID()` (image ids too, because they become file names).
  Timestamps are ISO strings. Calendar dates (`WearLog.date`, trip days) are `YYYY-MM-DD`, using
  the _local_ date on the client (`toLocalIsoDate`). `purchasedAt` keeps only the month:
  `YYYY-MM` (`toLocalIsoMonth`).
- **Don't store wear counts.** Derive wear count, last worn and cost per wear from `wearLogs` with
  `shared/stats/wear-stats.ts`. Wearing something more than once on the same day counts as one wear.

## Entities

- **Category**: garment type (T-shirts, Chinos…) with a `group` (tops, bottoms, outerwear,
  footwear, innerwear, accessories); body part comes from the group.
- **Occasion**: managed list, optional `parentId` (one level: Fitness › Running).
- **Brand**: `name`, `rank?` (the owner's tier list: S | A+ | A | B+ | B | C | D | E), `priceBand?` (value |
  mid | premium | luxury; see catalog-curation.md), `core?` (formal | ethnic | footwear | casual |
  street | active | smart | basics | accessories: what the brand is at heart), `knownFor[{ segment,
specialty? }]`, website, notes, `logoId?` (a square logo stored with the photos in
  `DATA_DIR/images`). Doubles as a shopping guide.
- **Item**: name, categoryId, brandId, productName, articleNo, link,
  `colors[{ family, name?, hex? }]` (the first is the main colour), pattern, materials, fit,
  sleeve, size (free text), tier (plain|comfort|premium), occasionIds, weather, seasons, tags,
  price,
  quantity, purchasedAt (YYYY-MM), status (wishlist|active|laundry|stored|retired), pairsWith,
  notes, `attributes` (free key→value), imageIds (the first is the cover), createdAt, updatedAt.
- **Seasons** (`SEASONS`, Indian calendar): spring Feb–Mar, summer Apr–Jun, monsoon Jul–Sep,
  autumn Oct–Nov, winter Dec–Jan. An item lists every season its fabric suits (see
  catalog-curation.md); `weather` stays separate (the stylist scores on it).
- **Outfit**: name?, itemIds, occasionIds, tags, rating 1–5, notes, createdAt.
- **WearLog**: date, itemIds, outfitId?.
- **Trip**: name, destination?, notes?, climate? (hot | mild | cold | rainy: the weather to dress
  for, which overrides the calendar season in the scores; Goa in December is hot), days (date,
  label?, places?, dressCode?, vibe?, looks of `{ label, outfitId?, notes?, ideal? }`), createdAt. A
  date can have several rows (`label` Day / Night). `ideal` is a top stylist's no-budget pick for
  the look: pieces (name, brand, category by name, colours, materials, fit?, sleeve?, pattern?) and
  notes. It's described rather than linked, so it never blocks deleting categories or items.
- **Feedback**: what the owner did with a generated look: verdict (saved|skipped|worn), itemIds,
  tags (the generator's tag ids, e.g. `occasion:date`), scores (the stylist's total per
  parameter), outfitId? (the outfit a saved look became), createdAt. The raw material for
  learning the owner's taste.
- **ItemRequest**: text, filters (categoryId?, occasionIds, seasons, colors, textiles, fits,
  patterns, sleeve?, tiers, brandIds, budget?, pairsWith, retailers, count), prompt (as sent),
  status (queued|researching|ready|failed), startedAt?, finishedAt?, error?, summary?, costUsd?,
  suggestions (name, productName?, brand?, retailer?, link?, articleNo?, price?, categoryId?,
  colors, materials, fit?, sleeve?, pattern?, tier?, seasons, why?, imageIds, verdict?
  (added|skipped), itemId?). Ids inside a request are history, never blocking deletes.
- **Bill**: a shop's bill read by Claude: prompt (as sent), status (queued|researching|ready|
  failed), startedAt?, finishedAt?, error?, store?, purchasedAt? (YYYY-MM, from the bill's date),
  summary?, costUsd?, lines (name, productName?, brand?, articleNo? (without the size), size?,
  quantity, price? (listed, before discounts), link?, categoryId?, colors, materials, fit?,
  sleeve?, pattern?, tier?, seasons, note?, imageIds, verdict? (added|skipped), itemId?). The
  bill itself is never stored, nor anything personal on it. Ids inside a bill are history.
- **Profile** (one): body as the owner measures it, height in cm and the rest in inches (heightCm, weightKg, bodyFatPct,
  shoulderIn (width), shouldersAroundIn (girth), chestIn, waistIn (navel), lowWaistIn (pelvis),
  hipsIn, neckIn, armIn (flexed), armRelaxedIn, forearmIn (flexed), forearmRelaxedIn, thighIn,
  calfIn, inseamIn), composition (a smart-scale report: age, BMR, lean and muscle mass,
  skeletal muscle, protein, bone, hydration, subcutaneous and visceral fat, metabolic age,
  obesity degree, mineral, standard and best visual weight, weight / fat / muscle control) and
  goalComposition (the same figures to reach at the target), measuredAt? (YYYY-MM),
  garmentFit and targetGarmentFit (inches measured on clothes that fit well now, and what they
  will measure at the target body: chestIn, shoulderIn, lengthIn, sleeveIn, waistIn, waistMaxIn,
  hipIn), sizes and targetSizes (top, waistIn, inseamIn, shoeUk,
  footCm), goalNotes? (the target as a reminder, in the owner's words), goalBody (the target measurements, also set by the sliders),
  updatedAt?.

## Referential rules (server/db/integrity.ts + routes)

- An item referenced by an outfit or wear log can only be retired (DELETE → 409 `item_in_use`). An
  unreferenced item is hard-deleted along with its image files.
- Categories, brands and occasions in use (or occasions with children) can't be deleted
  (409 `in_use`).
- Deleting an outfit keeps its wear logs, trip looks and feedback; they just lose `outfitId`.
- Feedback never blocks deleting an item: hard-deleting an item drops the feedback entries that
  include it. Feedback item and outfit ids must exist.
- Wishlist items can be in outfits but never in wear logs.
- Occasion, category and brand names are unique, ignoring case.
- Trip looks may only point at existing outfits.

## Changing the schema

Bump `SCHEMA_VERSION` and add `MIGRATIONS[oldVersion]` in `server/db/migrate.ts` (add the
migration before bumping the version, so a running dev server never restarts into a state it
can't load). Before upgrading, the old file is copied to `data/archive/db.backup-v{n}.json`,
which is committed for history; the app never reads the archive.

| Version | Change                                                 |
| ------- | ------------------------------------------------------ |
| 1       | Initial schema                                         |
| 2       | `items[].purchasedAt` keeps only the month (`YYYY-MM`) |
| 3       | `trips` collection                                     |
| 4       | `items[].seasons` (empty until filled in)              |
| 5       | `feedback` collection                                  |
| 6       | `trips[].climate` (optional; no data change)           |
| 7       | `requests` collection (item research)                  |
| 8       | `profile` (body stats, sizes, goals)                   |
| 9       | Profile measurements in inches; `garmentFit`, `footCm` |
| 10      | Profile height back in cm (`heightCm`)                 |
| 11      | Profile shoulder girth, upper arm, calf (optional)     |
| 12      | Profile `targetGarmentFit` (optional)                  |
| 13      | Pelvis waist, arm detail, `composition` (optional)     |
| 14      | Profile `shape` dropped (worked out from measurements) |
| 15      | Profile `goals` chips dropped (goalNotes says it)      |
| 16      | Profile `goalComposition` (optional)                   |
| 17      | Brand `rank` and `priceBand` (optional)                |
| 18      | Trip looks' `ideal` (optional)                         |
| 19      | Brand tiers D and E; brand `core` (optional)           |
| 20      | Brand `logoId` (optional)                              |
| 21      | Brand tiers A+ and B+ (no data change)                 |
| 22      | `bills` collection (pieces bought in store)            |
