# Features

## Closet and items

- `/` is the closet (and `?status=wishlist` the wishlist; both are top-bar links), built to show as
  much as possible in as few clicks as possible: no page header (Add item sits in the top bar), a
  toolbar with the item summary, search, **Brand**, **Occasion** and **Season** dropdown filters
  (`FacetFilter`, each option with a live count from `facetCounts`), the Filters sheet for
  everything else, and sort; category tabs with counts and a cards-per-row switch (Compact 8, name
  and colour only; Default 6; Comfortable 4, from `common/density.tsx`); active filters as
  removable chips. Cards have hover quick actions: Wear today (active
  pieces), Mark as bought (wishlist) and the ⋯ menu.
- Filters live in URL search params, validated by `closetSearchSchema`
  (`features/closet/search.ts`): `q`, `status` (absent = owned: active+laundry+stored; `wishlist`
  is the Wishlist view), `group`, `category[]`, `brand[]`, `color[]` (families), `occasion[]` (a
  parent includes its children), `season[]`, `weather[]`, `fit[]`, `pattern[]`, `tier[]`,
  `fabric[]` (textiles, see Fabrics below), `material[]`, `tag[]`, `noPhoto`, `sort` (recent|most-worn|least-worn|last-worn), `density`
  (compact|comfortable; absent = default, kept when filters are cleared). Within a filter any value
  matches; across filters all must match.
- Filters are remembered in localStorage (`rememberSearch` in `lib/remembered-search.ts`, run from
  each route's `beforeLoad`): every change is saved, and arriving at the page with no filters set
  restores the saved ones. Clearing filters on the page doesn't bring them back. The closet and
  the wishlist keep separate sets (filters, status, sort, cards per row; not the search text), a
  trip page keeps its cards per row, and brands keep their segment filter.
- `/items/$itemId` is the detail page; add/edit is `ItemDialog` (React Hook Form +
  `ItemInputSchema`). Shortcuts on the closet: `n` adds an item, `/` focuses search.
- Items without photos show their colours as bands (`ItemVisual`). Closet cards show the name and
  one muted line: the brand, plus wear count or price only when there is one.
- Item detail: Wear today (owned items), Create outfit (`/outfits/new?item=…`), outfit tiles,
  wear history (only once worn), "Goes well with" (`pairsWellWith`), and the derived fabric
  ("Oxford cloth · pure cotton") with the cloths it pairs best with from the fabric map. Rows
  that repeat the header (category, brand) or the price are left out, as are empty sections. Marking a wishlist item as bought
  sets `purchasedAt` to the current month.

## Fabrics

- `shared/fabrics/taxonomy.ts` holds the fabric taxonomy: `FIBRES` (cotton, linen, wool, viscose,
  polyester, elastane…), `BLENDS` (pure, natural blend, natural with stretch, natural–synthetic,
  viscose-type, synthetic, leather or suede) and `TEXTILES`, how the cloth is made (poplin,
  Oxford, linen, seersucker, textured weave, viscose, satin, flannel, twill, denim, corduroy, wool
  suiting, canvas, nylon shell, leather, suede, jersey, piqué, rib, waffle, fine / chunky / open
  knit, fleece, dry-fit). Each textile has traits (weight, structure, cling, sheen, texture,
  breathability, climate, dress level) and what it does on the owner's build worn on top or below.
- `fabricOf(item, category)` reads the textile and fibre shares off the materials, product name,
  notes ("59% linen, 41% cotton"), tags and category; nothing is stored. Fibres it had to assume
  show as "likely cotton". A `Fabric` attribute pins the textile.
- The fabric map pairs textiles as a stylist would for the owner (classic, good, fine, clash,
  avoid, each with a one-line reason): `fabricPairing` (top over bottoms), `layerPairing` (a
  layer over a top) and `fabricPartners` (the item page's list). Unlisted pairs are judged on
  dress level, climate and shine.
- The weekly planner scores the fabric parameter from the map (the pairing, the layer over the
  top, each cloth's effect on the build, texture up top rather than below, one shiny piece at
  most); breathability and warmth for the season count under the season parameter.
  `pairsWellWith` adds the map's score too.

## Outfits and wear log

- `/outfits` is the outfit generator (`shared/outfit-ideas/`; UI in `features/outfits/generator/`). The owner picks tags: an
  occasion (Everyday, Street, Date night, Party, Office, Smart casual, Weekend, Travel, Beach,
  Event), a season or weather, moods (Resort, Minimal, Layered, Tonal, Light and airy, Dark
  palette, Smart, Relaxed, Textured, One print), pieces (categories), colours and fabrics. With no
  picks it starts with the occasions; after each pick it suggests the five tags most worth adding
  next, judged on the best looks the closet can make for the current picks (a tag about half of
  them answer narrows the choice without emptying it). "All tags" lists every tag by kind; a
  second occasion replaces the first, a season replaces a weather, and conflicting moods drop out.
- Generate outfits (`exploreIdeas`) builds looks with the weekly planner's scoring
  (`searchLooks` in `shared/stylist/look-search.ts`): picked pieces, colours and fabrics must appear, moods must
  hold, and the results vary (each top once, a layer or bottoms twice, shoes three times before
  the limits loosen). Six looks show, each with its collage, pieces, three strongest reasons and
  Save, Wear today and Skip; a skipped look is replaced by the next one. More ideas reshuffles
  (`?seed=`); a wand copies a ChatGPT image prompt per look and a collage prompt for all six
  (`common/image-prompt.ts`, shared with trips). Results stay put while the owner acts on them and
  update on the next Generate. Saved outfits are listed below; Build your own opens the builder.
- Every Save, Wear today and Skip records feedback (`/api/feedback`: verdict, pieces, the tags
  and the stylist's per-parameter scores). The generator learns from it straight away: a skipped
  look never comes back, and pieces and pairs from saved or worn looks rank higher, those from
  skipped looks lower ("You've liked … with … before"). Fitting the parameter weights to it is the
  next step (product/learning-suggestions.md). Search params (`outfitIdeasSearchSchema`):
  `tags[]`, `go`, `seed`, `wishlist`.
- `/outfits/new` (`?item=` preselects a piece) and `/outfits/$outfitId/edit` are full pages built
  on `OutfitBuilder`: `ItemPicker` on the left, a sticky form on the right. Outfits can mix owned
  and wishlist pieces.
- `/outfits/$outfitId`: pieces, rating, occasions, tags, notes and wear history, with Wear today,
  Edit, Duplicate and Delete. Wear today is disabled while any piece is still on the wishlist.
- `/log`: pick a date (Today/Yesterday, no future dates), then an outfit (only outfits made
  entirely of owned pieces) or individual owned pieces; history grouped by month, with edit
  (dialog) and delete (undo). `useLogWear()`/`useWearToday()` create logs with an Undo toast.
- Wear count for an outfit = distinct dates of logs with its `outfitId` (`outfitWear`).

## Stats, settings, brands

- `/stats`: summary figures, then (once something is logged) days logged per week (12 weeks),
  most/least worn, best value and highest cost per wear and not worn in 90+ days; until then a
  single line points to the log. Main colours, pieces by category and spend by brand follow. All
  numbers come from pure functions in `shared/stats/wear-stats.ts`.
- `/settings` (`?tab=occasions`): categories per group and occasions (parents with children),
  each with add/edit dialogs, move up/down (rewrites `sortOrder` 0..n) and delete with undo; the
  row actions appear on hover or focus.
  Delete is disabled with a tooltip when something still uses the entry.
- `/brands` (`?q=`, `?segment[]=`): brand cards with `knownFor` chips, piece thumbnails, owned /
  wishlist counts and spend; add/edit via `BrandDialog`. Brands used by any item can't be
  deleted.

## Stylist

- The stylist plans a **week**: Monday to Friday mix everyday and street fits, Saturday and Sunday
  are a date night and a party (the seed picks the weekday pattern and the weekend order). All
  logic is pure and deterministic in `shared/` (seeded PRNG), so the plan recomputes whenever an
  item is added or changed, and the same week, closet and seed give the same plan. Wear logs only
  count up to the Monday, so logging this week's wears doesn't reshuffle it.
- `shared/stylist/garment.ts` derives a garment profile per item (neckline, shoulder structure, cling,
  banded hem, fabric weight, breathability, warmth, texture, top length, rise, leg shape and
  length, waistband, stripe direction, dress level 1–5, street / resort / evening mood, colour
  lightness and tone) from the category, fit, sleeve, materials, product name, notes and tags.
  Attributes override a wrong guess (see catalog-curation.md). Each profile carries the piece's
  fabric (see Fabrics).
- `shared/calendar/seasons.ts`: the Indian season of a date; within a week of a change the neighbouring
  season's pieces still count (with a small penalty).
- `shared/stylist/week-plan.ts` → `planWeek(ctx, { weekStart, includeWishlist, seed, weather })`:
  - Candidates are active pieces (wishlist only when asked) whose `seasons` include the day's
    season, minus sportswear, swimwear, sleepwear and ethnic wear, pieces tagged only Home or
    Sleep, and gym-only pieces (except tees on a street day). Evenings drop shorts, joggers and
    sandals. A weather override replaces the calendar season (hot → summer, cold → winter,
    rainy → monsoon).
  - A look is a top, bottoms and shoes, optionally an outerwear layer or a shirt worn open over a
    tee, plus a cap or sunglasses on daytime looks when available. It's scored on sixteen
    parameters (silhouette, proportion, fit, fabric, colour, pattern, neckline, footwear, dress
    level, occasion, season, pieces, brand, aesthetic, rotation, history), each with signed
    scores and one-line reasons. The rules encode the owner's styling brief (build the shoulder
    line, clean chest, skim the waist, lengthen the leg, relaxed resort feel); body measurements
    are never stored.
  - The week is assembled greedily (weekend first and calendar order; the better week wins) with
    variety rules: a top once a week, bottoms twice and never on neighbouring days, shoes three
    times, a layer three times, every look at least two pieces different. When the closet is too
    small, the day first looks past used pieces, then bends only the short slot, step by step,
    and says so ("Repeats the white linen trousers…"). Shortages become "This week" gaps with
    the wishlist pieces that would fill them.
- `pairsWellWith(ctx, itemId)` (item detail): complementary slots, scored on saved/worn pairs,
  accents, patterns, shoe–trouser pairing, the fabric map, dress level, shared occasions and
  shared seasons.
- `findGaps(ctx)`: wishlist pieces that complete saved outfits, slots with nothing owned, seasons
  without an owned top, bottoms or shoes, and occasions missing a slot (sportswear and the like
  don't count).
- `/stylist` (`?week=` any date in the week, `?day=`, `?wishlist=true`, `?weather=`, `?seed=`):
  seven day cards (collage and day type; "Repeats" or "Worn" marks), then the selected day
  (today by default) with its pieces, the bent rules and its four strongest reasons ("All
  reasons" shows every parameter), Wear today (today only) and Save as outfit. Top bar: Shuffle
  week. Toolbar: previous / this / next week, a weather select, Include wishlist. Wardrobe gaps
  follow, three at a time.

## Trips

- `/trips` lists trips (newest first) with look previews. `/trips/$tripId` is a quiet grid of
  **day cards**, one per date (Day and Night rows of a date merge; `tripDays` in
  `features/trips/trip-utils.ts`), with the shared cards-per-row switch (`?density=`). A card's
  cover is the look's collage on one-look days, or one lead piece per look; the caption is the
  date and look count, plus the dress code (Default) and look names (Comfortable).
- Clicking a day opens `/trips/$tripId/$date`: places on one line, then each look with its collage
  (links to the outfit), pieces (owned in black, wishlist in grey) and note. The header has
  previous / next day buttons.
- Prompt generation (wand icon, `features/trips/look-prompt.ts`, built and copied with `common/image-prompt.ts`):
  "Copy collage prompt" on the trip (every look, one panel each, in day order), "Copy day prompt"
  on a day, and a button per look.
- Looks point at saved outfits; edit their pieces in the outfit builder. The Goa trip's 11 outfits
  (tagged `goa`) were deleted with the other seeded outfits on 1 Dec 2026 and recreated the same
  day from `data/archive/db.backup-v4.json`, one per look, day by day. There's no trip editor yet: trips are
  created and changed through `/api/trips`. Pieces in prompts are listed as category, brand,
  product name, article number, colour, fit and fabric (from the fabric map).

## Seed data

`data/db.json` was seeded from the owner's "Capsule Wardrobe – Zara · Uniqlo · H&M (India)" sheet
(wishlist, brands, outfits) and shoe list, and has been curated since (see catalog-curation.md).
