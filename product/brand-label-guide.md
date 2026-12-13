# Brand label guide: what each label, line and tag means

**Status:** Phases 1–3 done (13 Dec 2026), 4–5 future · **Written:** 9 Dec 2026

## Outcome (13 Dec 2026)

- **Researched:** Levi's, Zara, H&M, Uniqlo and Snitch, one research agent each. The field guides
  with every source are in [brand-labels/](brand-labels/), and the app's data is in
  `shared/brands/label-guides.ts`. Levi's and Uniqlo document their lines; Zara, H&M and Snitch do
  in part. Zara's and H&M's sites refuse automated visits, so their pages were read through search
  results.
- **Built:** the Labels and lines card and line panel on the brand page, "Worth paying for" in the
  brand hover card, the piece's line on the item page, and ⌘K search by line (decision 78). "All n
  lines" opens with Transitions.dev's accordion (decision 79).
- **Changed from the plan:** the hover card names quality steps and fabric programmes worth paying
  for and sold in India, not quality steps alone, since Uniqlo's best pieces are fabric programmes.
- **Found:** Zara's article number is model / quality / colour, where quality is the cloth or
  finish version of a model, not a fibre code. Three Zara wishlist jeans (3991/301, 3991/345,
  5585/358) are Origins, but their names don't say so: a `Line` attribute would pin them. In
  India, "Selvedge" in a Levi's name and "Linen Blend" at Snitch say little, so read the
  composition.
- **Left:** phase 4 (the other 19 brands with pieces) and phase 5 (the research prompt and the
  quality score).

## Story

As the owner, I want to know what every label, tab, badge and sub-line on my brands' clothes means,
and which of them mark a better-made piece, so that I can pick the best a brand makes in the shop or
on a product page, and recognise what I already own. Today the Brands tab says what a brand is good
at, but not how to tell its better pieces from its ordinary ones.

## Recommendation

Research it as a field guide per brand, keep the result in shared code with a source on every claim,
and show it where buying decisions are made: the brand page first, then one line in the brand's
hover card, then on each piece. No schema change and no new tab.

- **Research before building.** The value is in the research, so a pilot of five brands (Levi's,
  Zara, H&M, Uniqlo and Snitch, as the brief lists them) comes first and is reviewed as Markdown
  before any screen is built. If it wouldn't change what the owner buys, stop there.
- **Curated in code, like the laundry products.** Lines, how to spot them and their sources live in
  `shared/brands/labels.ts`, typed and reviewed in git, the way `shared/fabrics/care.ts` keeps the
  care products with the pages checked by hand. It's reference knowledge rather than the owner's
  data, it needs sources more than an edit form, and the read-only copy gets it for free.
- **Read the line off the piece, never store it.** Like `fabricOf`, a piece's line is read off its
  product name, name, tags and article number; a `Line` attribute pins it when the guess is wrong.
- **Say when there's nothing to say.** Many of the owner's brands, most of the value-band ones,
  probably document no label system. The guide says so in one sentence and gives the checks that
  apply to any piece, rather than padding.

## Where things stand

| Data                         | As of 9 Dec 2026                                                                                     |
| ---------------------------- | ---------------------------------------------------------------------------------------------------- |
| Brands                       | 88: 24 with pieces (21 owned; Uniqlo, H&M and Mango only on the wishlist), 64 with none              |
| Pieces by brand              | Zara 93 (15 owned, 78 on the wishlist), Deployed 32, Snitch 22, PUMA 8, Uniqlo 8, Fuaark 7           |
| What a brand records         | Tier, price band, core, known for (segment and specialty), notes (36 brands), website, logo          |
| Labels and lines             | Recorded nowhere. Levi's notes hold the only hint: "501 is the straight fit (511 slim, 512 tapered)" |
| Product name, article number | 147 and 112 of 227 pieces; 84 of the 93 Zara pieces carry `model/quality/colour`                     |

With 78 Zara pieces on the wishlist, knowing which Zara lines and fabrics are worth it matters most
there.

## What the research covers

From the owner's research brief (brand label intelligence and garment quality), for each brand:

1. **Labels and badges**: every tab, patch, swing tag, care-label code, sub-line and collaboration
   mark, each classed as a **quality step** (a better-made tier), **category** (a product type or
   fit), **fabric** technology (Supima, AIRism, Dri-FIT), **heritage** (a historical identifier or
   reissue), **collaboration** or **marketing** (says little about the make).
2. **Collection and quality hierarchy**: the lines from entry to top, what changes between them
   (fibre, weight, construction, where it's made) and what doesn't.
3. **Hidden details**: what the article number, care label, inner tags or stitching reveal.
4. **How to find the best pieces**: what to look for on a product page and in the shop, and which
   lines are worth paying for, for the owner's style.
5. **Verification**: a source for every claim, at one of three levels kept apart: **verified** (the
   brand's own site, product pages, archive, press releases, annual reports), **interpretation**
   (trade press or a reputable reviewer reading the evidence) and **community** (forums, Reddit,
   resellers).

It ends with a cross-brand table: each brand's best line, what makes it better and how to spot it.

Names to check first in the pilot, from memory and unverified (the pilot confirms or drops each):

- **Levi's**: Red, Orange and Silver Tab, Levi's Vintage Clothing, Made & Crafted, the fit numbers.
- **Zara**: Origins, Studio, Join Life, and the middle (quality) part of the article number.
- **H&M**: Premium Selection, Studio, Conscious, the designer collaborations.
- **Uniqlo**: Uniqlo U, Uniqlo : C, +J (past), Supima, AIRism, HEATTECH, Extra Fine Merino.
- **Snitch**: none known.

## Sources and rules

- The brand's own material first, then trade press and reputable reviewers; community knowledge only
  when labelled as such.
- Every claim keeps its link (product id only, no tracking parameters) and the date it was checked.
- Say whether a line is sold in India (the brand's India site or stores), since a line sold only
  abroad helps less.
- Describe a label in words and link to where it's shown; label photos aren't copied into the
  repository (it's public). Logos are the one brand image kept so far (decision 51).
- Nothing invented: a brand that documents no label system gets "No documented label system".
- Research prompts name only the brand, never the owner's profile or closet.

## Data shape (no schema change)

```ts
// shared/brands/labels.ts
type LineKind = 'quality' | 'category' | 'fabric' | 'heritage' | 'collaboration' | 'marketing'
type Confidence = 'verified' | 'interpretation' | 'community'
type Source = { label: string; url: string; checked: string } // checked: YYYY-MM-DD

type BrandLine = {
  name: string // "Uniqlo U", "LVC"
  kind: LineKind
  spot: string // how to recognise it on the garment or the product page
  means: string // what it says about the piece
  worthIt?: 'yes' | 'sometimes' | 'no' // over the brand's main line, for the owner's style
  inIndia: boolean
  confidence: Confidence
  sources: readonly Source[]
  match?: RegExp // read off a piece's product name, name or tags
}

type BrandGuide = {
  brand: string // matched by name, ignoring case
  system: 'documented' | 'partial' | 'none'
  summary: string // one or two sentences
  lines: readonly BrandLine[] // strongest first
  checks: readonly string[] // what to check on any piece of the brand
  hidden: readonly {
    what: string
    means: string
    confidence: Confidence
    sources: readonly Source[]
  }[]
}
```

`lineOf(item, brand)` reads a piece's line the way `fabricOf` reads its cloth. Guides match brands by
name, so renaming a brand needs its guide renamed too; a check at startup could list guides that
match no brand.

## How it shows

The guide is a shopping reference, so it sits on the Brands tab (the shopping guide, decision 44)
and on the pieces, with no new tab. Calm by default: the strongest few lines, the rest on demand,
and colour only beside a word.

1. **Brand page** (`/brands/$brandId`): a **Labels and lines** card after Known for and the notes,
   before the pieces.
   - A one- or two-sentence summary of how the brand's lines work.
   - A table with the strongest four lines and "All n lines": **Line** (muted "Not sold in India"
     when so), **How to spot it**, **What it is** (the kind as an outline badge: Quality step,
     Category, Fabric, Heritage, Collaboration, Marketing), **Worth it** (Yes in green, Sometimes in
     amber, No muted) and **Your pieces** (a count linking to them, only when there are some).
   - A row opens a side panel, like a fabric on the Laundry tab: what it means, how it differs from
     the main line, how to spot it in the shop and online, and its sources with their level as a
     word (Verified, Interpretation, Community; community claims muted).
   - **What to check**: three to five checks for any piece of the brand (composition, the article
     number, seams, where it's made).
   - A brand with no documented system gets one quiet sentence ("Snitch documents no label system:
     judge each piece by its composition label") and the checks, never an empty table.
2. **Hover card** (tier list and My brands): one line under the specialities, "Better lines: Origins
   · Studio", only when the brand has a quality step worth paying for.
3. **Item page**: "Uniqlo U · quality step" beside the fabric line when a line is read off the piece,
   opening the same detail. Closet cards stay as they are (one muted line).
4. **Request item**: the research prompt carries each tier-listed brand's worth-it lines, so
   suggestions aim at the better line and say why; a product link read into the item form brings
   the line with the product name.
5. **⌘K**: typing a line ("Origins", "LVC") finds its brand and the pieces in it.
6. **Across brands**: the cross-brand table stays in the research notes at first; a Lines view on
   the Brands tab only if comparing across brands turns out to matter.

No closet filter by line: Lean down is cutting filters, and the brand page's counts and ⌘K cover
it. The read-only copy shows everything, since nothing here is editable.

## Plan

Each phase ends with typecheck, lint, Prettier, a check in the running app in light and dark mode,
docs (features.md, architecture.md) and a decision entry, then a stop for review.

1. **Pilot research.** One research agent per brand (Levi's, Zara, H&M, Uniqlo, Snitch) with web
   search and fetch, writing the sections above with sources into `product/brand-labels/<brand>.md`.
   The owner reads them and decides whether to go on and which kinds matter.
2. **The guide in code and on the brand page.** The reviewed pilot becomes `shared/brands/labels.ts`;
   the brand page gets the Labels and lines card, its side panel and What to check, and the hover
   card its line.
3. **Lines on pieces.** `lineOf` with each line's `match`, the `Line` attribute, the item page line
   and ⌘K. Check every match against the 147 product names by eye: no false positives.
4. **The other 19 brands with pieces**, most pieces first, then any brand on request.
5. **Into research and scores, if it earns it.** The Request item prompt carries the worth-it lines.
   A quality-step line may feed look and wardrobe quality, together with Lean down phase 4 (quality
   from the brand rather than the item's Tier), shipped only if the same before-and-after comparison
   shows no worse looks.

## Constraints

No schema change while the guide lives in code. No copied label photos. Desktop only, shadcn/ui's
neutral look, colour only beside a word, no comments in `src/`, no tests, calm by default
(product.md, coding-standards.md). Research sends only brand names to the web.

## Open questions

- [ ] Run the five-brand pilot first, as Markdown only?
- [ ] Which kinds matter: quality steps only, or fabric technologies and heritage marks too?
- [ ] Label photos: link out only, or keep them with the photos like logos (decision 51)?
- [ ] Keep the guide in code, or move it into db.json with an edit form and in-app research through
      the item research runner (a schema change)?
- [ ] A cross-brand Lines view on the Brands tab, or the brand pages alone?
- [ ] Should a quality-step line raise a piece's quality score?
