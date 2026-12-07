# UI/UX revamp: from a beautiful catalogue to a daily habit

**Status:** Done · **Written:** 6 Dec 2026 · **Built:** 7 Dec 2026

## Outcome (7 Dec 2026)

Every phase is built or settled. What shipped, phase by phase:

| Phase             | Outcome                                                                                                                                                                                                                 |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Quick wins     | Done. No "Not worn yet", Active chip or empty Outfits heading; the article number hides when it repeats the product name; the photo shows whole; Wishlist badges on trip days; Unbranded, last; unsaved-profile warning |
| 2. Today          | Done (decision 62). The first tab and home address: today's look at once, Wear this, Another look, weather chips, and "What did you wear yesterday?"                                                                    |
| 3. Closet         | Done (decisions 56, 61). Outlines instead of hangers, Photos first sort, a List layout, Needs photo and No brand chips, paste in the item dialog                                                                        |
| 4. Stylist        | Settled. The page has views (Looks, Saved, Colours, Gaps, Your build) instead of tabs; looks wait for Generate outfits (decision 57) and Wardrobe gaps stay there, both by the owner's choice                           |
| 5. Readability    | Settled by shadcn/ui (decision 52): sentence case, larger type, and `muted-foreground` passes 4.5 : 1 in both modes                                                                                                     |
| 6. Filter pattern | Done. Brands and Colour combinations use `FacetFilter` dropdowns with counts                                                                                                                                            |
| 7. Performance    | Done (decision 60). Pages already loaded per route; the animated icon package shipped all 432 icons, so the 17 in use were copied in: main script 1.68 MB → 1.12 MB (412 → 358 KB compressed)                           |

Next: the daily loop now has a front door, so the [learning plan](learning-suggestions.md) waits
for Today's wears and feedback to reach 50–100 signals.

## Story

As the owner, I want Closetmate to be the first thing I open when I get dressed, so that it tells me
what to wear today, logs what I wore in one click, and keeps learning from it. Today it's a
beautiful reference I visit to browse and plan.

## Recommendation

Keep the look, the stack and Base UI. Change the **flow** and the **structure**: add a Today screen
that makes the daily loop take one click, fix the closet's first impression, split the overloaded
Stylist page, and raise readability. Do it in the phases below, stopping for review after each, as
every feature is built (workflow.md).

No other UI library is needed. The problems are about structure, content and type size, not the
building blocks.

## Review (6 Dec 2026)

A review from the angles of interface design, user experience, product and customer experience,
based on screenshots of every main page (light and dark mode, 1440 × 900 and 1280 × 800), the code
and the data.

**Overall: 7 / 10.**

| Area                              | Score | Why                                                                                                                         |
| --------------------------------- | ----- | --------------------------------------------------------------------------------------------------------------------------- |
| Visual design and consistency     | 8.5   | One strict editorial language, dark mode as good as light, a disciplined token system                                       |
| Interaction details               | 8     | Undo instead of confirm dialogs, filters in the URL and remembered, live facet counts, keyboard shortcuts                   |
| Trust and explainability          | 8     | Every score opens a breakdown, every look gives its reasons, tiers explain themselves on hover                              |
| Information architecture          | 6     | Eight top tabs; the Stylist page does five different jobs                                                                   |
| The daily loop (wear, log, learn) | 4.5   | It exists, but nothing pulls the owner into it (see the data below)                                                         |
| Readability and accessibility     | 6     | Many 9–11px uppercase labels; the lightest grey fails the contrast minimum for small text                                   |
| Performance                       | 7     | Fast on the laptop, but one 1.6 MB script (400 KB compressed) carries every page's logic and data, including the Pages copy |

### What already works (keep it)

- **The wishlist reads like a real store**, thanks to the product-shot cover rule (decision 15).
- **The trip day page** (closet look beside the stylist's pick, both scored, both with prompts) is
  the best screen: clear, comparable, actionable.
- **A fixed frame with locked toolbars** and the written "Calm by default" rules
  (coding-standards.md), followed everywhere.
- **Reversibility:** undo toasts, and proposals the owner applies rather than silent changes.

## Where things stand

| Data                | As of 6 Dec 2026                       |
| ------------------- | -------------------------------------- |
| Owned pieces        | 130, of which 103 (79 %) have no photo |
| Wishlist pieces     | 97, of which 18 have no photo          |
| Wear logs           | 1                                      |
| Feedback on looks   | 0                                      |
| Saved outfits       | 11 (all from the Goa trip)             |
| Main script (Pages) | 1.6 MB minified, 400 KB gzipped        |

The weekly planner (`shared/stylist/week-plan.ts`) is built but has had no screen since
decision 28. The learning loop in [learning-suggestions.md](learning-suggestions.md) needs
50–100 feedback signals before a taste model can beat the hand-tuned weights; at 0 it can't start.

## Findings, most important first

1. **The daily loop isn't happening.** One wear logged and no feedback means wear stats, rotation,
   cost per wear and taste learning have nothing to work on. Logging takes a hunt: find the piece
   or outfit, then press Wear today. Nothing greets the owner with "here's today".
2. **The closet opens on a wall of "No photo".** With 79 % of owned pieces photo-less, the default
   view (recently added, 6 per row) fills the first screen with hanger placeholders in light and dark
   mode. The main tab looks empty although the closet is full.
3. **The Stylist page does five jobs:** a tool (the outfit generator), reference reading (Dressing
   your build), a catalogue (119 colour combinations), a to-do list (Wardrobe gaps) and a library
   (Saved outfits). Its first screen is tag chips over a wall of text; the payoff, the looks, needs
   a click.
4. **Small, faint type.** 74 places use 9–11px text, much of it uppercase with wide tracking.
   `fg-subtle` (`oklch(0.6 0 0)`) is 3.95 : 1 on white and 4.33 : 1 on black (dark mode), under
   the WCAG AA minimum of 4.5 : 1 for small text. Item names in grids are uppercase too, which
   slows scanning.
5. **Two filter patterns.** The closet uses dropdown facets with counts (`FacetFilter`); the Brands
   tier list uses 27 chips over three rows, taking about 190px of the locked toolbar on a 900px
   screen, and Colour combinations uses three chip rows.
6. **Smaller issues seen on screen:**
   - The item page shows "Not worn yet" (`features/closet/item-detail-page.tsx`), which the calm
     rules ban.
   - The item page repeats the product name as the article number when they're the same (SM-439),
     shows an Active chip for the default state, and an Outfits heading with no outfits.
   - The item page's cover is cropped (`object-cover` in a 2:3 frame cuts off a sneaker), and
     "Goes well with" mixes model photos with flat product shots.
   - On a trip day, owned and wishlist pieces differ only by black and grey text, with no legend.
   - Stats lists "No brand" (19 pieces) as if it were a brand.
   - My profile is a long form saved from the top bar, with no warning before leaving unsaved changes.
   - Page widths change from tab to tab: closet and brands run edge to edge; stats, profile and the
     item page sit in a narrower column.
   - Hover-only actions (card quick actions, row menus) have no visible hint until hovered.

## Plan

Each phase ends with typecheck, lint, Prettier, a check in the running app in light and dark mode,
docs and a decision entry, then a stop for review.

1. **Quick wins.** Each is small and independent.
   - Remove "Not worn yet". Hide the Active chip, empty Outfits heading and a repeated article
     number on the item page.
   - Show the item cover whole (`object-contain` on the product shot).
   - Tag wishlist pieces on the trip day ("Wishlist") instead of relying on grey.
   - Show "No brand" as "Unbranded", last.
   - Warn before leaving My profile with unsaved changes.
2. **A Today screen, the new first tab.**
   - It shows today's look for the season or weather, from the weekly planner's scoring, with
     Wear this (one click, with Undo) and Another look.
   - A quiet row asks "What did you wear yesterday?" with the likely pieces to tick.
   - Logs then feed wear stats and feedback, so the learning plan can start.
   - Owned pieces only: the wishlist never goes in a wear log (data-model.md).
3. **The closet's first impression.**
   - Pieces with photos first in the default sort, or the `withPhoto` filter on by default.
   - A list layout beside the grid (swatch, name, brand, category, wears), like the Brands table.
   - A "Needs photo" view, and pasting an image from the clipboard into the item dialog. Colour
     bands stay out (decision 32).
4. **Split the Stylist page.**
   - Stylist keeps the generator and saved outfits, and shows a first set of looks for the current
     season without a click.
   - A Guide tab (or a Stylist sub-tab) holds Dressing your build and Colour combinations.
   - Wardrobe gaps move to the Wishlist, where "Add to wishlist" lands.
5. **Readability.** Changes the written standard, so it needs the owner's approval first.
   - A 12px floor for reading text.
   - Uppercase only for labels, buttons, tabs and headings, with item names in sentence case.
   - `fg-subtle` darkened to pass 4.5 : 1 in both modes (check with the dataviz validator's
     contrast check).
6. **One filter pattern.** The Brands "Known for" and price band filters, and the colour
   combination rows, become `FacetFilter` dropdowns with counts, freeing the toolbar.
7. **Performance.** Load the large data modules (colour palettes, care guide, prompts, stylist
   search) only on the routes that use them, so the main script shrinks. No new dependency.

## UI library

**Settled since:** the app moved to shadcn/ui on Base UI (decision 52), which also brought
sentence case and larger type, so phase 5's uppercase point no longer applies. The reasoning below
is kept for the record.

**Keep Base UI with Tailwind.** It gives accessible, unstyled building blocks (focus, keyboard,
ARIA) with no visual language of its own, which suits a bespoke editorial look, and only
`components/ui` imports it, so a change would be cheap anyway. MUI, Mantine, Chakra or Ant would
bring a design language to fight; shadcn/ui is the same idea on Radix, which Base UI succeeds.

Worth considering later, only with the owner's approval (architecture.md: ask before adding any
dependency):

| Library          | For                                                           | When                          |
| ---------------- | ------------------------------------------------------------- | ----------------------------- |
| dnd-kit          | Dragging brands between tiers, pieces into the outfit builder | If drag and drop is wanted    |
| TanStack Virtual | Long grids and lists                                          | Only past ~1,000 items        |
| TanStack Table   | Sortable, resizable tables (brands, a closet list)            | If tables need column sorting |

A command palette can be built from Base UI's own combobox; charts stay plain HTML and CSS bars
(coding-standards.md).

## Constraints

Desktop only, shadcn/ui's neutral look with colour only where it means something (decision 54),
no comments in `src/`, no tests, and calm by default
(product.md, coding-standards.md). Every edit control stays hidden on the read-only copy.

## Open questions

- [x] Should Today replace Stylist as the first tab, or sit before it? Before it, as the first tab
      and the home address.
- [x] Bring back the weekly planner's week view on Today, or only today's look? Only today's look.
- [x] Approve the readability changes to the written standard? Settled by shadcn/ui (decision 52).
- [x] Guide as its own tab, or as a sub-tab of Stylist? Neither: Dressing your build and Colour
      combinations are views of the Stylist page.
- [x] Where should Wardrobe gaps live: the Wishlist, or Today? They stay on the Stylist.
