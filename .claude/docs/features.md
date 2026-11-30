# Features

## Closet and items

- `/` is the closet (and `?status=wishlist` the wishlist; both are top-bar links), built to show as
  much as possible in as few clicks as possible: no page header (Add item sits in the top bar), a
  toolbar with the item summary, search, **Brand**, **Occasion** and **Season** dropdown filters
  (`FacetFilter`, each option with a live count from `facetCounts`), the Filters sheet for
  everything else, and sort; category tabs with counts and a cards-per-row switch (Compact 8, name
  and colour only; Default 6; Comfortable 4, from `features/items/density.tsx`); active filters as
  removable chips. Cards have hover quick actions: Wear today (active
  pieces), Mark as bought (wishlist) and the ⋯ menu.
- Filters live in URL search params, validated by `closetSearchSchema`
  (`features/items/search.ts`): `q`, `status` (absent = owned: active+laundry+stored; `wishlist`
  is the Wishlist view), `group`, `category[]`, `brand[]`, `color[]` (families), `occasion[]` (a
  parent includes its children), `season[]`, `weather[]`, `fit[]`, `pattern[]`, `tier[]`, `material[]`,
  `tag[]`, `noPhoto`, `sort` (recent|most-worn|least-worn|last-worn), `density`
  (compact|comfortable; absent = default, kept when filters are cleared). Within a filter any value
  matches; across filters all must match.
- `/items/$itemId` is the detail page; add/edit is `ItemDialog` (React Hook Form +
  `ItemInputSchema`). Shortcuts on the closet: `n` adds an item, `/` focuses search.
- Items without photos show their colours as bands (`ItemVisual`; pass `showNoPhotoMark={false}`
  for small thumbnails and collages).
- Item detail: Wear today (owned items), Create outfit (`/outfits/new?item=…`), outfit tiles,
  wear history, "Goes well with" (`pairsWellWith`). Marking a wishlist item as bought sets
  `purchasedAt` to the current month.

## Outfits and wear log

- `/outfits` lists outfits as collages (`OutfitCollage`, ordered outerwear → tops → bottoms →
  footwear → accessories via `slotRank`), with the same toolbar as the closet: summary,
  cards-per-row switch, search, Brand (outfits containing a piece of that brand) and Occasion
  dropdowns with counts (`outfitFacetCounts`), sort. Search params (`outfitsSearchSchema`): `q`,
  `brand[]`, `occasion[]`, `sort` (recent|rating|most-worn|least-worn), `density`.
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

- `/stats`: summary tiles, days logged per week (12 weeks), main colours, most/least worn, best
  value and highest cost per wear, not worn in 90+ days, pieces by category, spend by brand. All
  numbers come from pure functions in `shared/stats.ts`.
- `/settings` (`?tab=occasions`): categories per group and occasions (parents with children),
  each with add/edit dialogs, move up/down (rewrites `sortOrder` 0..n) and delete with undo.
  Delete is disabled with a tooltip when something still uses the entry.
- `/brands` (`?q=`, `?segment[]=`): brand cards with `knownFor` chips, piece thumbnails, owned /
  wishlist counts and spend; add/edit via `BrandDialog`. Brands used by any item can't be
  deleted.

## Stylist

- `shared/stylist.ts` is pure and deterministic (seeded PRNG), and every result explains itself:
  - `suggestOutfits(ctx, { occasionId, weather, includeWishlist, seed, count })`: fills top,
    bottom and shoes (plus outerwear when cold or rainy, optional when mild, never when hot) from
    active pieces (laundry/stored are unavailable; wishlist only when asked). Scores occasion fit,
    weather fit (only pieces made purely for the opposite weather are excluded), freshness,
    saved-outfit ratings, pairs already saved or worn together, colour harmony (neutrals: black,
    grey, white, cream, beige, brown, navy, olive, and blue on bottoms; at most one accent) and at
    most one loud pattern. Picks differ by at least two pieces where the closet allows.
  - `pairsWellWith(ctx, itemId)`: pieces from complementary slots, spread across slots.
  - `findGaps(ctx)`: wishlist pieces that would complete saved outfits, slots with nothing owned,
    weather (cold/rain) coverage, and occasions missing a slot.
- `/stylist` (`?occasion=`, `?weather=`, `?wishlist=true`, `?seed=`): four looks with Wear today
  and Save as outfit, then the wardrobe gaps. Without `seed`, the day's date seeds it; Shuffle
  sets a random seed.

## Trips

- `/trips` lists trips (newest first) with look previews. `/trips/$tripId` is a quiet grid of
  **day cards**, one per date (Day and Night rows of a date merge; `tripDays` in
  `features/trips/trip-utils.ts`), with the shared cards-per-row switch (`?density=`). A card's
  cover is the look's collage on one-look days, or one lead piece per look; the caption is the
  date and look count, plus the dress code (Default) and look names (Comfortable).
- Clicking a day opens `/trips/$tripId/$date`: places on one line, then each look with its collage
  (links to the outfit), pieces (owned in black, wishlist in grey) and note. The header has
  previous / next day buttons.
- Prompt generation (wand icon, `features/trips/look-prompt.ts`, copied by `copy-prompt.ts`):
  "Copy collage prompt" on the trip (every look, one panel each, in day order), "Copy day prompt"
  on a day, and a button per look. Pieces are listed as category, brand, product name, article
  number, colour, fit and fabric.
- Looks are saved outfits (the Goa ones are tagged `goa`); edit their pieces in the outfit
  builder. There's no trip editor yet: trips are created and changed through `/api/trips`.

## Seed data

`data/db.json` was seeded from the owner's "Capsule Wardrobe – Zara · Uniqlo · H&M (India)" sheet
(wishlist, brands, outfits) and shoe list, and has been curated since (see catalog-curation.md).
