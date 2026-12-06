# Lean down: fewer steps, fields and choices

**Status:** Future · **Written:** 6 Dec 2026

## Story

As the owner, I want every screen to ask only for what I use and every action to take one step, so
that keeping the closet current takes seconds and picking an outfit is quick. Today some statuses,
fields, filters and lists cost clicks and attention without giving anything back.

## Recommendation

Aim for simplicity, action and leanness:

- **Cut** what the data shows is unused.
- **Merge** what appears in several places.
- **Hide** the rest behind "More details".

Start with the quickest wins, which touch the least scoring logic: the statuses, the Remove action,
the outfit rating and the item form. Weather and Tier feed the stylist's scores, so they go only once
the stylist can work them out itself and its looks are no worse.

This story sits beside the [UI/UX revamp](ui-ux-revamp.md): the revamp adds a Today screen and
restructures pages, and this one removes. Do this first, so Today is built on the smaller model.
Where the two overlap (the Stylist page, the nav), the revamp's phase carries the work.

## Where things stand

| Data                        | As of 6 Dec 2026                                                                             |
| --------------------------- | -------------------------------------------------------------------------------------------- |
| Items                       | 227: 130 owned, 97 wishlist                                                                  |
| In laundry, stored, retired | 0 each, and none ever in the data's git history                                              |
| Item fields filled          | Seasons 100 %, Occasions 100 %, Weather 46 %, Tier 41 %, Pairs with 33 %, Purchase month 4 % |
| Quantity above 1            | 1 item                                                                                       |
| Outfits                     | 11, none rated                                                                               |
| Feedback, item requests     | 0 each                                                                                       |
| Wear logs                   | 1                                                                                            |
| Occasion lists              | 23 managed (6 under Fitness), 10 generator chips, 7 palette groups                           |

## Findings

### Cut: unused, or adds steps

1. **Laundry and Stored statuses** (Send to laundry, Store away, Back in closet).
   - Each wash or season costs two manual clicks, one out and one back.
   - The stylist only uses active pieces, so a forgotten "Back in closet" quietly hides a piece
     from every look.
   - Item status becomes owned, wishlist or retired. The Laundry tab (the care guide) is unrelated
     and stays.
   - Code: `ITEM_STATUSES` in `shared/model/schema.ts`, `shared/stats/wear-stats.ts` (owned =
     active, laundry and stored), `shared/wardrobe/gaps.ts`, the closet's Status filter,
     `features/closet/item-actions.tsx` and the Stats page.
2. **Outfit star rating.**
   - No outfit is rated, and the scores ignore it (decision 31).
   - The stylist reads it only as a weight on saved pairs (`shared/stylist/context.ts`,
     `scoring.ts`). A missing rating counts as 3, which is neutral, so dropping the rating changes
     no look today.
   - Save, Wear today and Skip already say what the owner likes.
3. **Item Tier** (plain, comfort, premium).
   - 59 % of items leave it empty.
   - It shares the word "tier" with the brands' S–E ranking.
   - It feeds the stylist's quality reasons (`shared/stylist/scoring.ts`) and the look score's
     quality (`shared/scores/pieces.ts`). Quality can come from the brand's tier and price band and
     the fibre instead.
   - Research suggestions carry a tier too, which would go with it.
4. **Item Weather.**
   - Filled on 46 % of items, while Seasons, which covers the same ground, is filled on all of them.
   - The stylist scores on it (`shared/stylist/candidates.ts`, `scoring.ts`, `week-plan.ts`,
     `look-search.ts`, `shared/scores/look-score.ts`, `shared/outfit-ideas/tags.ts`, `explore.ts`).
   - It can be worked out from the seasons and the fabric, whose traits already include climate,
     warmth and breathability.
5. **Pairs with** (free text).
   - Filled on 33 % of items, with notes like "All bottoms".
   - The stylist can't read it. Only the research prompt does (`shared/requests/prompt.ts`), and
     Goes well with already works pairings out.
   - Existing text moves into Notes.

### Merge: one idea shown in several places

1. **Retire, Remove from wishlist and Delete.**
   - The ⋯ menu already shows only one of them: Delete when nothing uses the piece, otherwise
     Retire (called Remove from wishlist on the wishlist).
   - That's three words for one slot, and the owner has to know which applies.
   - Better: one **Remove**, with the toast saying what happened ("Removed", or "Kept for the 2
     outfits that use it") and offering Undo. Bring back stays for retired pieces.
2. **Three occasion lists.**
   - The 23 managed occasions on items.
   - The generator's 10 occasion chips, each mapped to managed occasions **by name** in
     `shared/outfit-ideas/tags.ts`. All the names match today, but renaming an occasion in Settings
     would silently break the link.
   - The colour combinations' 7 occasion groups, over their own occasion words.

   Make one list lead: the generator chips and the palette groups become views over it, linked by
   id rather than by name.

3. **My brands into the Tier list.**
   - My brands is the tier list limited to brands with pieces, plus thumbnails and spend.
   - An **Owned** filter on the tier list, keeping Grid and Table, would do the same in one view.
   - This undoes part of the My brands table work of 6 Dec, so it's the owner's call.

### Simplify: too many steps or choices

1. **Add item: 24 fields plus photos in one dialog.**
   - Up front: photos, name, category, brand, colour and size.
   - Everything else goes under More details, closed by default.
   - The status comes from where the owner adds the item (the closet adds owned, the wishlist adds
     wishlist), so the status select leaves the add form.
2. **Closet toolbar: 9 controls.**
   - Today: search, the Brand, Occasion and Season dropdowns, Filters, sort, category tabs,
     category chips and cards per row. Brand and Occasion appear both as dropdowns and in the
     Filters sheet.
   - Keep search, the category tabs with their chips, one Filters button and sort, plus cards per
     row with two sizes instead of three.
   - Filters holds brand, colour, season, occasion, fit, fabric and has-photo.
   - Drop the Material filter (Fabric covers it) and the Tags filter. Weather and Tier go with
     their fields.
3. **Stylist generator.**
   - Today: six kinds of tags, predicted next tags, an All tags list and conflict rules.
   - Better: pick an occasion, take the season from today's date, and show looks at once. Moods,
     pieces, colours and fabrics become optional refinements.
   - This overlaps revamp phase 4, which carries it.
4. **Image-prompt wands.**
   - They appear on each of 119 palettes, every generated look, both sides of each trip look, each
     day and the trip.
   - Move them into each card's ⋯ menu, with at most one visible per page.
5. **Request item.**
   - Today: a sentence plus more than 10 kinds of tags, and no requests made yet.
   - Better: the sentence and a budget up front, the rest under More details.
6. **Profile composition.**
   - About 20 smart-scale figures (BMR, metabolic age, visceral fat…) that no clothing decision
     uses.
   - Collapse them, closed by default. The owner asked for them (decision 40), so it's their call.
7. **Eight nav tabs.**
   - Laundry, Stats and My profile are reference pages, visited rarely.
   - With Today added (revamp phase 2), group them to six, for example a Guide tab holding Dressing
     your build, Colour combinations and Laundry. The revamp carries it.

### Keep as they are

Wear today with Undo, Mark as bought, undo instead of confirm dialogs, filters in the address and
remembered, the trip day comparison, Goes well with, and the Laundry guide's content.

## What it adds up to

|                    | Now                                                        | After                                 |
| ------------------ | ---------------------------------------------------------- | ------------------------------------- |
| Item statuses      | 5                                                          | 3: owned, wishlist, retired           |
| Owned item ⋯ menu  | 4: Edit, Send to laundry, Store away, and Retire or Delete | 2: Edit, Remove                       |
| Add item           | 24 fields plus photos                                      | 6 up front                            |
| Item fields in all | 24                                                         | 21: Tier, Weather and Pairs with gone |
| Closet toolbar     | 9 controls                                                 | 5                                     |
| Occasion lists     | 3, linked by name                                          | 1 leading, linked by id               |
| Brand views        | 2                                                          | 1, with an Owned filter               |

## Plan

Each phase ends with typecheck, lint, Prettier, a check in the running app in light and dark mode,
docs (features.md, data-model.md) and a decision entry, then a stop for review. For a schema change,
add the migration before bumping `SCHEMA_VERSION` (data-model.md).

1. **Statuses, Remove and the rating** (schema v21).
   - The migration maps laundry and stored to active (none today) and drops outfit ratings.
   - Remove the menu items, the Status filter options and the Stats labels. Owned means active.
   - One Remove label, with its toast.
   - Check: a fixed seed gives the same generated looks before and after. They can't change, since
     no piece is in laundry or stored and no outfit is rated.
2. **The item form.** Six fields up front, More details below, and the status taken from the page.
   No schema change.
3. **The closet toolbar.**
   - The dropdowns move into Filters. Drop the Material and Tags filters, and keep two card sizes.
   - Filters remembered in localStorage may still hold the dropped values, so check that
     `closetSearchSchema` and `rememberSearch` drop them quietly rather than failing.
4. **Weather and Tier worked out, then dropped with Pairs with** (schema v22).
   - First teach the stylist: weather from the seasons and the fabric's traits, quality from the
     brand's tier, price band and fibre.
   - Compare before and after with a one-off script kept out of the repository: the same seeds,
     the generator's looks per occasion, the trip look scores and the wardrobe score. Ship only if
     nothing gets worse.
   - Then the migration drops `tier` and `weather` from items (and `tier` from research
     suggestions), and appends any `pairsWith` text to `notes`.
   - The Weather and Tier filters and the item page rows go too.
5. **One occasion list.** Settle which list leads, then map the generator chips and palette groups
   to it by id.
6. **Brands.** If the owner agrees, an Owned filter on the tier list replaces My brands.
7. **Small trims.** Wands into ⋯ menus, More details on Request item, and composition collapsed on
   My profile.

The stylist tag picker and the nav go with revamp phases 4 and 2.

## Constraints

Desktop only, monochrome editorial, sharp corners, no shadows, every button bordered, no comments
in `src/`, no tests, calm by default (product.md, coding-standards.md). Migrations map data
explicitly and back up the old file to `data/archive/`. Nothing is silently fixed (decision 7).
Removed controls simply disappear from the read-only copy, so there's nothing new to hide.

## Open questions

- [ ] Remove the Laundry and Stored statuses? The Laundry care tab stays.
- [ ] One Remove label for Retire, Remove from wishlist and Delete, with the toast saying which
      happened?
- [ ] Drop the outfit star rating?
- [ ] Judge quality from the brand's tier, price band and fibre instead of the item's Tier?
- [ ] Which occasion list leads: the 23 managed occasions or the generator's 10?
- [ ] Fold My brands into the tier list with an Owned filter?
- [ ] Collapse or cut the profile composition (decision 40)?
- [ ] Which two card sizes stay: Compact and Default, or Default and Comfortable?
