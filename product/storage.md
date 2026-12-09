# Storage: the wardrobe drawn to scale, with every piece in its place

**Status:** Future · **Written:** 10 Dec 2026

## Story

As the owner, I want a Storage tab that plans my actual wardrobe with IKEA India organisers, sorted
by fit and then colour, and keeps the plan in step with the closet, so that I can buy the right
organisers once, see where every piece goes, and know when a section will run out of room. The
owner's research brief (an IKEA wardrobe organisation and storage system) asks for the plan,
shopping list, diagrams, mockup, budget and setup steps. Closetmate already knows what a
photograph can only estimate: how many of each piece there are, in which fit and colour.

## Recommendation

Do it in two parts, and build the tab only if the first part works in the real wardrobe.

- **Research and set up first, without code.** The research writes the plan as Markdown from the
  closet's exact counts, the measured dimensions and the photo. The owner buys the essentials and
  sets them up. Buying the right organisers is most of the value, and needs no screen.
- **Then a Storage tab keeps the plan alive.** The wardrobe is drawn to scale. Each section shows
  what it holds and how full it is, counted from the closet as it changes. A piece bought off the
  wishlist shows where it goes, or that there's no room for it.
- **Fill in the fits first.** The plan sorts by fit, then colour, but 77 of the 97 owned clothes
  have no fit, and none of their names gives it. Those are filled in by hand before the research
  runs.
- **Plan for the wishlist too.** Buying the wishlist would take jeans from 10 to 30 and polos from 5
  to 26. Organisers sized for today would be full in a season, so the plan needs a stated target:
  today, or with the wishlist.

## Where things stand

The wardrobe, as the brief gives it (internal usable sizes, in cm):

| Section                  | Width | Depth | Height      |
| ------------------------ | ----- | ----- | ----------- |
| Left hanging compartment | 53    | 49    | Full height |
| Right shelves 1, 2 and 3 | 31    | 49    | 34 each     |
| Middle pull-out drawer   | 54    | 43    | 10          |
| Bottom compartments 1, 2 | 86    | 49    | 34 each     |

The closet, against where the brief puts things:

| The brief's area                    | Owned (130 pieces), as of 10 Dec 2026                                                         | On the wishlist                    |
| ----------------------------------- | --------------------------------------------------------------------------------------------- | ---------------------------------- |
| Hanging: shirts, blazers, jackets   | 12 shirts, 2 overshirts, 1 jacket, no blazers                                                 | 13 shirts, 2 overshirts, 3 jackets |
| Shelves: tees, polos, hoodies       | 39 tees (9 regular, 3 oversized, 27 with no fit; 24 black), 5 polos, 3 hoodies, 1 knit        | 11 tees, 21 polos, 4 knits         |
| Gym, home, sleep and event tees     | Read off occasions: 25 tees tagged Fitness, 6 Home, 2 Sleep, 2 Party (a tee can have several) |                                    |
| Drawer: innerwear, handkerchiefs    | 2 underwear; no vests, socks or handkerchiefs recorded                                        |                                    |
| Bottom 1: jeans                     | 10 (4 straight, 6 with no fit): grey 4, black 3, white, cream, navy                           | 20                                 |
| Bottom 2: chinos, cargos, pyjamas   | 4 chinos and trousers, 5 cargos, no pyjamas                                                   | 12 chinos and trousers             |
| Accessories: watches, belts, scents | No watches or belts recorded; perfumes aren't a closet category                               | 2 caps, 1 pair of sunglasses       |
| Not in the brief                    | 8 joggers, 7 shorts, 30 pairs of shoes, 1 bag                                                 | 6 shorts, 3 pairs of shoes         |

## What the brief leaves open

1. **Measurements the plan needs.**
   - The hanging compartment's height, and the rail's height above the floor. These decide whether
     anything fits below the shirts.
   - The opening above the drawer: a 10 cm inside can still catch on the frame above it.
   - How far the drawer pulls out, and how far the door hinges reach into each opening.
2. **The inventory differs from the closet.** Grey is the largest group of jeans, not black, white
   or blue. Joggers (8) and shorts (7) have no place. Innerwear and accessories mostly aren't
   recorded. Either they're added to the closet with quantities, which also corrects the innerwear
   gaps, or the plan holds them as plain counts ("12 handkerchiefs").
3. **Deep, narrow shelves.** At 31 × 49 cm, a second row of folded clothes behind the first is
   hidden. Boxes that pull out like drawers are worth checking against plain dividers.
4. **Shoes.** 30 pairs are outside the brief. Leave them out, or plan a rack later.
5. **The photo.** It isn't in the repository yet. It shows part of the owner's home, and the
   repository and its Pages copy are public.

## What the research covers

From the brief:

- **The layout.** Every category in a section. Fit comes first: a separate stack or slot for each.
  Colour comes second, ordered within the slot with flexible dividers rather than a box for each
  colour.
- **The calculations, per section.**
  - The floor area, and each organiser's footprint in both orientations, including its walls.
  - How many organisers fit, and the room left for the door, the hinges and the drawer.
  - Vertical clearance.
  - Garment volume when file-folded.
- **The shopping list.** For each product: its name and article number, size (W × D × H),
  material, colour, price in India, link, quantity, where it goes and what it holds. It's split
  into essentials and optional upgrades, with totals. Candidate families to check: SKUBB, STUK,
  BAXNA, NOJIG, KOMPLEMENT, SAMLA, PÄRKLA, KUGGIS, hangers, drawer and shelf organisers, and boxes.
- **Top-view diagrams** in cm for the drawer, both bottom compartments and each shelf.
- **A mockup** of the actual wardrobe with the organisers in it, keeping the frame, the shelves, the
  rail and the drawer.
- **The setup steps**, the most useful first.
- **The rules.**
  - IKEA India's own pages only.
  - Nothing invented: what can't be verified is marked unverified.
  - The fewest products that do the job, and nothing taller than its space.
  - Estimates are said to be estimates.

## The tab

**Storage**, after Laundry in the nav. Like Laundry, it's about looking after the clothes rather
than wearing them. It has two views (`?view=`): **Layout** (the default) and **Shopping**.

1. **Layout**
   - **The wardrobe's front, drawn to scale** from its dimensions, the way Physique draws the
     figures: the rail, the three shelves, the drawer and the two compartments.
     - Each section is labelled with what it holds ("Regular tees") and how full it is: a bar with
       the count beside it, such as "17 of about 20".
     - The bar's tone is green when there's room, amber when it's nearly full and orange when it's
       over, always beside the word.
     - **With the wishlist** (`?wishlist=true`, as on Stats) shows the same wardrobe after buying
       the wishlist.
   - **A section's top view.** Clicking a section draws it to scale, in cm, beside the front.
     - Organisers appear as rounded boxes. Each slot shows its fit and count, with a strip of
       colour swatches in the order the pieces sit.
     - A slot opens the closet filtered to its pieces.
   - **Pieces with no place** get one quiet line ("Joggers 8, shorts 7 have no place"), never an
     empty panel.
2. **Shopping**
   - **Two tables, Essentials and Optional.** Columns: product, article number, size, colour,
     where it goes, quantity, price, total, and a link to IKEA India.
   - **Totals:** each list's, and the two together.
   - **Prices**, with the date they were checked ("Prices as of …"). Laundry products show no
     prices, but here the budget is part of the plan, and IKEA's prices change less often.
   - **Setup steps** below the tables, numbered and side by side like Laundry's Basics.
3. **The top bar.**
   - The wand copies the mockup's image prompt (`common/image-prompt.ts`): the sections, the
     organisers and the labels, plus "keep the frame as it is"; the photo is attached in ChatGPT.
   - **Edit wardrobe** opens a dialog for the sections' sizes.
   - Both are hidden on the read-only copy.
4. **Elsewhere.**
   - The item page gets one line, "Lives in: right shelf 1, regular tees", linking to that section.
   - Marking a piece as bought that overfills its section says so in the toast.

Calm by default: no explanations on the page, and numbers always sit with their words. Item colours
appear only as swatches.

## Data and logic

- **Organisers: curated in code.** `shared/storage/ikea.ts` holds the researched organisers, like
  the laundry products: name, article number, size, material, colour, price, the date checked and
  the page.
- **The wardrobe: the owner's data, in db.json.** A `storage` root, like the profile, holds the
  sections (kind, size, order), the organisers placed in them (product, position, turned or not),
  the slots, and the photo when the owner chooses.
  - Each slot names the categories, fits and occasions it holds, or a plain count for what the
    closet doesn't record.
  - This needs a new schema version and a migration.
- **The logic in `shared/storage/`.**
  - **Placement:** each owned piece goes to the slot that matches its category, fit and occasion.
    Gym, home and event tees are told apart by occasion. Colour sets the order within the slot.
  - **Capacity:** a width per piece for each kind, folded and hanging. These are estimates,
    calibrated by measuring a few real stacks.
  - **Fit checks:** organisers stay inside their section with clearance, never taller than the
    space, and never overlapping.
  - **Server checks:** the server's integrity checks refuse a plan that breaks the fit checks, the
    same way they refuse bad data today.
- **The count includes quantities.** Six vests recorded as one item with quantity 6 fill six
  places.

## Plan

Every phase that builds something ends with typecheck, lint, Prettier, a check in the running app
in light and dark mode, the docs and a decision entry. Then it stops for review.

1. **The data first.**
   - Fill in the fits of the 77 clothes.
   - Record innerwear, socks, belts and watches with quantities.
   - Take the four missing measurements.
   - Decide whether to plan for today or with the wishlist.
2. **Research the plan** (Markdown only, in `product/storage/`). A research session gets IKEA
   India, the dimensions, the photo and the closet's counts by category, fit, colour and occasion,
   and writes the brief's deliverables. The owner reviews them, buys the essentials and sets them
   up.
3. **The Storage tab.** The schema and migration, the catalogue from the research, the Layout view
   and the Edit wardrobe dialog.
4. **Shopping and the mockup.** The Shopping view, the setup steps and the image prompt.
5. **Pieces in their place.** The item page line, and the warning when a bought piece overfills its
   section.

## Constraints

- Desktop only, shadcn/ui's neutral look, and colour only beside a word.
- No comments in `src/` and no tests.
- Drawings are plain SVG, like the profile figures, so no new dependency.
- Migrations back up the old file to `data/archive/`.
- The read-only copy hides Edit wardrobe, and the photo too unless the owner chooses to publish it.

## Open questions

- [ ] A tab of its own (as asked), or a view under Laundry, renamed Care?
- [ ] Plan for today's closet or with the wishlist?
- [ ] Add innerwear, belts, watches and handkerchiefs to the closet with quantities, or keep them as
      counts in the plan? Perfumes aren't clothes either way.
- [ ] Commit the wardrobe photo (public, like the profile), or keep it on the laptop and out of git?
- [ ] Shoes: out of scope, or a rack in a later phase?
- [ ] Where do joggers and shorts go?
