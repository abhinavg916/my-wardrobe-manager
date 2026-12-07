# Product and preferences

Closetmate is the owner's personal stylist and closet manager: catalog clothes, build outfits,
track what's worn and help decide what to wear. Single user, runs locally on the owner's laptop.
Optimize for simplicity and a fast, polished UI over scalability.

## Standing preferences (don't change without asking the owner)

- **Desktop only.** No phone or responsive layouts, no breakpoints, no touch handling.
- **No auth, no deployment, no multi-tenancy.** The one exception is the browse-only copy on
  GitHub Pages (see architecture.md).
- **No tests of any kind** (unit, integration, e2e): no test files, runners or testing libraries.
  Verify with `typecheck`, `lint` and by running the app.
- **No comments in frontend code** (see coding-standards.md). Comments in `server/` and `shared/`
  are fine.
- **Look:** shadcn/ui (its base-nova style, built on Base UI) with its defaults, neutral black and
  white: rounded corners, subtle shadows, Geist, sentence case (decisions 52 and 53). No
  retailer-inspired styling and no restyling of the components. Aesthetic only, no brand assets.
  Colour carries meaning (scores, statuses, tiers, seasons, charts; decision 54), never
  decoration. Light and dark mode follow the system.
- **Icons:** `lucide-react` (static) and animated ones from lucide-animated, copied into
  `src/components/icons/` (decision 60).
- **Stack is decided.** Don't substitute libraries; ask before adding any dependency.
- **Data lives in git:** `data/` (db.json + images) is committed. The repo is **public**, so never
  commit secrets or anything the owner wouldn't publish.
- **The profile is public too:** body stats, shape, sizes and goals (My profile) live in db.json
  and are committed, by the owner's choice (2026-12-02, decision 37).
- **Money and dates:** prices in ₹ (INR); purchases keep only the month and year.
- **Curation style:** "core essentials" from Zara (jeans, shirts, overshirts) and Uniqlo Supima
  crew-neck tees as layering bases; see catalog-curation.md.
