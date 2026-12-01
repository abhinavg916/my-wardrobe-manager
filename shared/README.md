# shared/

Pure TypeScript used by both the browser app and the Node server: the data model and every rule
the app reasons with. Nothing here touches the network, the file system or React. Server code
imports it with relative `.ts` paths, app code as `#shared/<folder>/<file>.ts`.

| Folder          | What's in it                                                                                     |
| --------------- | ------------------------------------------------------------------------------------------------ |
| `model/`        | `schema.ts`: the Zod schemas and types for everything stored in `db.json`; `api.ts`: error shape |
| `calendar/`     | `dates.ts` (local ISO dates and months), `seasons.ts` (the Indian season of a date)              |
| `stats/`        | `wear-stats.ts`: wear counts, last worn, cost per wear, sorting (derived, never stored)          |
| `fabrics/`      | `taxonomy.ts` (fibres, blends, textiles), `read-fabric.ts` (a piece's fabric), `fabric-map.ts`   |
| `stylist/`      | The styling engine (see below)                                                                   |
| `outfit-ideas/` | The outfit generator: `tags.ts`, `taste.ts` (feedback), `explore.ts` (looks and next tags)       |
| `wardrobe/`     | `gaps.ts` (missing essentials, must / should / could), `balance.ts` (colours, types, seasons…)   |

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

Imports flow one way: `model` → `calendar`, `stats` → `fabrics` → `stylist` → `outfit-ideas`.
Inside `stylist/`: `context`, `garment`, `day-types`, `shoes` → `candidates` → `scoring` →
`look-search` → `week-plan`.
