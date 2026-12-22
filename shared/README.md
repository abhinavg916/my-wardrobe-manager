# shared/

Pure TypeScript used by both the browser app and the Node server: the data model and every rule
the app reasons with. Nothing here touches the network, the file system or React. Server code
imports it with relative `.ts` paths, app code as `#shared/<folder>/<file>.ts`.

| Folder          | What's in it                                                                                                                                                                                                                                  |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `model/`        | `schema.ts`: the Zod schemas and types for everything stored in `db.json`; `api.ts`: error shape                                                                                                                                              |
| `calendar/`     | `dates.ts` (local ISO dates and months), `seasons.ts` (the Indian season of a date)                                                                                                                                                           |
| `stats/`        | `wear-stats.ts`: wear counts, last worn, cost per wear, sorting (derived, never stored)                                                                                                                                                       |
| `fabrics/`      | `taxonomy.ts` (fibres, blends, textiles; the textile list itself in `textiles.ts`), `read-fabric.ts` (a piece's fabric), `fabric-map.ts`, `care.ts` (laundry care; `machines.ts`)                                                             |
| `stylist/`      | The styling engine (see below)                                                                                                                                                                                                                |
| `outfit-ideas/` | The outfit generator: `tags.ts`, `taste.ts` (feedback), `explore.ts` (looks and next tags)                                                                                                                                                    |
| `wardrobe/`     | `gaps.ts` (missing essentials), `balance.ts` (colours, types…), `style-brief.ts` (build tips), `colour-palettes.ts` (colour combinations), `palette-weather.ts` (a palette as worn in the weather), `palette-prompt.ts` (their image prompts) |
| `brands/`       | `tiers.ts`: what each brand tier means, brand cores and `brandCore`; `labels.ts`: the label guide's shapes, `guideFor` and `lineOf` (a piece's line), with the researched guides in `label-guides.ts`                                         |
| `requests/`     | Item requests: `prompt.ts` (the research brief), `research.ts` (answer schema, clean links)                                                                                                                                                   |
| `bills/`        | Bills: `prompt.ts` (the brief sent with the pages), `reading.ts` (answer schema, no personal fields), `matching.ts` (a line's code against the closet and wishlist)                                                                           |
| `profile/`      | `sizes.ts` (sizes from measurements), `proportions.ts` (BMI, ratios and balanced ranges)                                                                                                                                                      |
| `scores/`       | Scores out of 10 with their breakdown: look, trip day, trip and wardrobe (see below)                                                                                                                                                          |

## stylist/

| File                 | What's in it                                                                  |
| -------------------- | ----------------------------------------------------------------------------- |
| `context.ts`         | `StylistContext`, seeded random, colour rules, cached profiles, affinity      |
| `garment.ts`         | Garment profiles: what the stylist reads off a piece beyond its stored fields |
| `day-types.ts`       | Everyday, street, date night and party: mood, dress level, occasions          |
| `candidates.ts`      | Which pieces can go into a day's look, and a quick score per piece            |
| `scoring.ts`         | The 16 parameters and the owner's styling brief: `scoreLook`, `summarise`     |
| `look-search.ts`     | A day's best combinations (`rankDay`); one-off searches for the generator     |
| `week-plan.ts`       | `planWeek`: assembling the week with variety rules, relaxations and week gaps |
| `shoes.ts`           | Shoes against bottoms                                                         |
| `pairs-well-with.ts` | "Goes well with" on the item page                                             |
| `gaps.ts`            | Wardrobe gaps                                                                 |

## scores/

| File                | What's in it                                                                       |
| ------------------- | ---------------------------------------------------------------------------------- |
| `score.ts`          | `Score` and `ScorePart`, `combine` (weighted average of the parts, ×10, caps)      |
| `pieces.ts`         | Per-piece measures: quality (tier and fibres), breathability, care                 |
| `look-score.ts`     | One look: eight of the stylist's parameters, quality and personal taste            |
| `ideal-look.ts`     | A trip look's stylist pick as stand-in items, to score and prompt like the owner's |
| `trip-score.ts`     | Trip days (looks, activity fit, flow, owned) and the whole trip                    |
| `trip-upgrades.ts`  | Better looks for a trip: the best combination per look when it beats the current   |
| `palette-score.ts`  | One colour combination: colour rules by degree, occasion, cloth and the closet     |
| `wardrobe-score.ts` | The wardrobe as a whole: nineteen parameters, owned or with the wishlist           |

Imports flow one way: `model` → `calendar`, `stats` → `fabrics` → `stylist` → `outfit-ideas` →
`wardrobe` → `scores`.
Inside `stylist/`: `context`, `garment`, `day-types`, `shoes` → `candidates` → `scoring` →
`look-search` → `week-plan`.
