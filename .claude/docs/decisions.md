# Decision log

Newest last. Each entry: what was decided, why, and what it means for the code.

1. **Local, single-user, desktop-only app** (Nov 2026). It's a personal tool on one laptop. No
   auth, deployment, multi-tenancy, breakpoints or touch handling.
2. **Stack** (Nov 2026): Vite + React + TS, Base UI, Tailwind v4, TanStack Router/Query, React Hook
   Form + Zod, Hono + lowdb + sharp. Chosen for a fast local UI with a typed, validated data
   layer and no database server. Don't substitute; ask before adding dependencies.
3. **TypeScript pinned to ~6.0** (Nov 2026). typescript-eslint doesn't support TS 7 yet.
4. **No tests** (Nov 2026). The owner's choice: verify with typecheck, lint and the running app.
5. **No comments in frontend code** (Nov 2026). Names should explain the code; lint-enforced in
   `src/`. Server and shared code may comment the _why_.
6. **Monochrome editorial look** (Nov 2026): black and white, sharp corners, no shadows, Helvetica
   Neue, uppercase tracked labels. Item colours appear only in swatches and photos. Replaced by
   decision 52.
7. **JSON file store with strict schemas** (Nov 2026). `db.json` is hand-editable, validated on
   startup and before every write, migrated by `schemaVersion`, and never silently fixed.
8. **Derived stats** (Nov 2026). Wear counts, last worn and cost per wear are computed from wear
   logs, never stored.
9. **Data in git** (Nov 2026). `data/` (db.json + images) is committed so the wardrobe is
   versioned and backed up with the code.
10. **Purchase month only** (2026-11-29). The owner tracks when, not the exact day: `purchasedAt`
    is `YYYY-MM` (schema v2), picked from a month list.
11. **Read-only copy on GitHub Pages** (2026-11-29). To view the closet from any computer, a static,
    browse-only build is published on every push. Edit controls are hidden with `readOnly`.
12. **Public repository** (2026-11-29). Needed for Pages on the free plan; the owner accepted that
    the full history (data and photos) is public. Never commit secrets.
13. **Trips as their own collection** (2026-11-29). Trips hold days and looks that point at saved
    outfits (schema v3), so looks stay editable in the outfit builder. No trip editor yet.
14. **Retailer fallback** (2026-11-29). If the brand's site doesn't have a product, look on
    Myntra, Amazon.in and Flipkart before using a labelled stand-in.
15. **Product shot as cover** (2026-11-30). Grid covers show the product itself, model shots
    follow, so pieces can be compared at a glance.
16. **Conventions live in `.claude/`** (2026-11-30). One place for preferences, architecture,
    standards and decisions, imported by `CLAUDE.md` for Claude Code and readable by developers.
17. **Top navigation and a dense closet** (2026-11-30). To see more at once with fewer clicks, the
    sidebar became a top bar holding each page's main action, top-level pages lost their header
    band, grid pages run edge to edge, and grids use a cards-per-row switch (8 / 6 / 4). Brands
    and occasions are dropdown filters with counts (the owner preferred filters over sub-tabs), and
    item cards have hover quick actions. The Closet / Wishlist / All tabs were dropped because the
    top bar already links to Closet and Wishlist.
18. **Trips show just the days and looks** (2026-11-30). The owner removed "To buy" and the packing
    list; the
    Goa looks were rebuilt from the curated Zara catalogue (regular, boxy and straight fits).
19. **Trips as day cards with prompt generation** (2026-11-30). The day-by-day page was too wordy,
    so a trip is a grid of day cards (shared cards-per-row switch); a day opens its own page with
    that day's looks. Detail moved into ChatGPT image prompts (per look, per day and a whole-trip
    collage), marked with a wand icon because they generate prompts rather than share.
20. **Seasons per item** (2026-11-30). Each item lists the Indian seasons its fabric suits
    (`seasons`, schema v4; several per item), shown on the detail page and filterable in the
    closet. Kept separate from `weather`, which the stylist scores on.
21. **A weekly stylist built on a styling brief** (2026-11-30). The stylist plans Monday to Sunday
    (weekday everyday or street fits, a weekend date night and party) instead of four looks for
    today. Looks are scored on sixteen parameters that encode the owner's brief (broader
    shoulders, cleaner chest, narrower waist, longer legs, relaxed and comfortable); silhouette
    and proportion details are derived from existing fields rather than stored, so there's no
    schema change. Body measurements stay out of the repository because it's public.
22. **A fabric taxonomy and a stylist's fabric map** (2026-12-01). Fibres, blends and textiles
    (Oxford, denim, jersey, dry-fit…) are a fixed list in `shared/fabrics/` rather than a
    managed list, because the pairing map encodes stylist rules per textile. The textile is
    derived from existing fields (no schema change) and can be pinned with a `Fabric` attribute.
    The map decides which cloths go together on top and below for the owner's build, and feeds
    the weekly planner, "Goes well with", the item page and a closet filter.
23. **Outfits become a tag-based generator that learns from feedback** (2026-12-01). The owner
    wanted suggestions on request instead of a list of pre-made outfits, so the 36 seeded outfits
    were deleted (the Goa trip days kept their slots without outfits) and `/outfits` became a tag
    picker with predicted next tags and generated looks. Save, Wear today and Skip record feedback
    (schema v5) so the owner's taste can be learned; for now it steers the generator with simple
    rules, and the stylist stays in TypeScript (product/learning-suggestions.md).
24. **Filters remembered in localStorage** (2026-12-01). The owner wanted filters, sort and the
    cards-per-row view to survive leaving a page. localStorage is now allowed for UI preferences
    only (never closet data, which stays in db.json); the URL is still the source of truth, and
    the saved preferences fill it in when a page is opened without any.
25. **Folders by topic, features that don't import each other** (2026-12-01). The code had grown
    past its first layout: `shared/` was eleven flat files, three over 700 lines, and pages
    reached into each other's folders. `shared/` is now grouped by topic (model, calendar, stats,
    fabrics, stylist, outfit-ideas) with big files split at their sections; the app has
    `src/common/` for what several pages use, feature folders named like the nav, and an ESLint
    rule that keeps features independent. Moves only: outputs were checked byte-for-byte.
26. **Calm screens: more space, less text** (2026-12-01). The owner found the screens crowded. Every
    route was reviewed: explanatory subtitles, repeated rows, empty placeholders and "Optional"
    labels went; long lists show their strongest few with the rest on demand; secondary controls
    became quiet; spacing grew. The rules are in coding-standards.md ("Calm by default").
27. **Bordered buttons and a fixed frame** (2026-12-01). The owner found borderless buttons hard to
    spot, so every button has a border again. The window no longer scrolls: the top bar and each
    page's second section (summary, filters, tabs, overview) stay in place and only the content
    below scrolls, via the `toolbar` slot on `Page`. The button borders were replaced by
    decision 53 (shadcn's defaults); the fixed frame stays.
28. **One Stylist tab, no Log tab, essential gaps, balance stats** (2026-12-01). The Outfits tab
    merged into Stylist (generator, wardrobe gaps, saved outfits), and the Log tab went: wears are
    logged with Wear today. The weekly planner is off the screen until the owner asks for it; its
    code in `shared/stylist/` stays unchanged. Wardrobe gaps now cover only core essentials
    (including innerwear, garment care and laundry), judged on the closet plus the wishlist and
    ranked must / should / could (`shared/wardrobe/gaps.ts`). Stats show wardrobe balance and no
    prices (`shared/wardrobe/balance.ts`). Everything clickable shows the pointer cursor.
29. **Brands first, Settings off the nav** (2026-12-01). The nav is Brands, Closet, Wishlist,
    Stylist, Trips and Stats, in one row; Brands uses a stamp icon. Settings left the nav but the
    page still works at `/settings` for managing categories and occasions.
30. **Stylist first, a bare Brands page, saved outfits back** (2026-12-01). The nav is Stylist,
    Trips, Closet, Wishlist, Stats and Brands. The Brands page lost its toolbar (search, segment
    chips, brand count) and its New brand button: it's a reference shelf, and brands are created
    from the item form. Outfits made with Build your own are listed on the Stylist page again,
    after the generated looks; trip outfits stay with their trip.
31. **Scores out of 10, breakdown on hover** (2026-12-01). The owner wanted a personal rating for
    each trip look, each trip day, the whole trip and the wardrobe (owned and with the
    wishlist). Scores are fixed-weight averages of parameters a stylist would judge, reusing the
    stylist's look scoring; only the number shows, the breakdown opens on hover, and the outfit
    star rating isn't used. Trips got an optional `climate` (schema v6) because the calendar
    season is wrong for Goa in December.
32. **A placeholder instead of stand-ins** (2026-12-01). Colour bands and stand-in photos (Uniqlo
    tees for graphic tees, other colourways of the same product) misled at a glance, so an item
    without photos of its own colourway shows a single "No photo" placeholder. The "Photo note"
    attribute is no longer used.
33. **Score breakdowns in a modal** (2026-12-01). The owner preferred clicking a score to hovering
    it: the number is a dialog trigger, and the breakdown opens in a modal that closes on an
    outside click, Escape or the X. The tooltip panel built for it was removed.
34. **The styling brief on the Stylist page** (2026-12-01). The owner wanted the notes on their
    build at hand as a reminder. The page shows the brief the stylist scores on (aims, what to
    wear and skip, the cloths that work) rather than any body details: measurements stay out of
    the public repository and its Pages copy.
35. **Insights follow the catalogue; trip upgrades are proposals** (2026-12-01). The owner wanted
    every insight to re-run when the closet or wishlist changes. Stats, Brands, gaps and scores
    already did; generated looks now regenerate on a catalogue change, and trips re-search each
    look for a combination that scores at least 0.5 higher. Those are shown as proposals with one
    click to apply (and Undo) rather than applied silently, because trip looks are hand-picked and
    their notes name pieces.
36. **Request item: research by headless Claude Code** (2026-12-02). The owner wanted to describe
    a piece in words and tags and get researched suggestions to review into the wishlist. Of the
    options (Claude Code on request, headless Claude Code started by the server, the Anthropic
    API), they chose the server starting `claude -p` on their laptop: no API key or new
    dependency, results arrive on their own. The agent only gets web search and fetch, the
    answer is schema-checked, photos are downloaded by the server, and nothing is added to the
    wishlist without the owner's approval.
37. **The profile is committed** (2026-12-02). The owner asked for a My profile tab with body
    stats, shape, sizes and goals, and decided it should live in db.json and the public
    repository like the rest of the data. This replaces the earlier rule that measurements stay
    out of the repository (decisions 21 and 34). A slider-shaped goal figure with an outfit
    overlay shows the proportions; research prompts carry the profile.
38. **Measurements in inches, height in cm** (2026-12-02). The owner measures girths in inches,
    height in cm, and buys shoes by UK size or foot length in cm, so the profile stores them that
    way (schemas v9 and v10) and keeps two tables from their July 2026 sizing: the body, and the
    clothes that fit. Target measurements sit beside the current ones.
    Sizes for a target body follow the ease and trouser offset those two tables show.
39. **Golden-aesthetic proportions and a recomposition target** (2026-12-02). The owner set the
    rules (shoulder to waist ~1.6 : 1 by girth, chest to waist 1.3–1.4, waist 43–45 % of height,
    thigh to waist 0.70–0.75, arm = calf = neck) and a target of 80 kg at 15 % body fat, so the
    profile gained shoulder girth, upper arm and calf (schema v11), the proportions check those
    rules, and the target measurements meet all of them. Top sizes go to the nearest chart size.
40. **A fuller profile: two waists, composition, target clothes** (2026-12-02). The owner shared a
    full tape and smart-scale report, so the profile keeps the navel waist (the proportions
    waist) and the pelvis waist (where trousers sit), flexed and relaxed arms and forearms, the
    scale's composition, and what clothes will measure at the target body (schemas v12, v13).
41. **Body shape worked out, sizes beside the clothes** (2026-12-02). The owner preferred seeing
    the shape now and at the target over picking one, so it's derived from the girths (schema
    v14 drops the stored field), and the sizes moved into Clothes that fit so each measurement
    sits next to the size it buys.
42. **Goals first, as a reminder; one Body table** (2026-12-02). The owner wanted the target at
    the top in plain words rather than goal chips (schema v15 drops them; research prompts read
    the text), and the body measurements and scale composition in one table.
43. **One place to set targets** (2026-12-02). The goal physique's sliders, Reset to now and
    Sizes at your target repeated the Body table's Target column and the Clothes that fit table,
    so they went: the figures, proportions and outfit overlay stay. (The `Slider` wrapper stays
    in the UI kit.)
44. **A brand tier list on the Brands tab** (2026-12-02). The owner wanted brands ranked, each
    with what it's known for, and both the owner's own ranking and a price band. It lives on the
    Brands tab rather than a new tab, because brands already carry `knownFor` and the page is the
    shopping guide: brands gained `rank` (S / A / B / C) and `priceBand` (schema v17), and the tab
    shows a Tier list (every brand in rows by rank, filtered by price band and segment) beside My
    brands (the earlier cards, now only brands with pieces). Add brand is back, on the tier list
    only: decision 30 dropped it when the page listed just the brands with pieces, but brands the
    owner doesn't own yet now belong there. Claude drafted the first ranks; the owner adjusts
    them. Research prompts carry the tier list so suggestions lean on the brands the owner rates.
45. **Colour combinations: curated, rule-checked and scored** (2026-12-03). The owner wanted colour
    combinations to shop and dress by, one colour per slot (outerwear, upper, lower, footwear) as hex
    codes. They're a curated list in `shared/wardrobe/` rather than generated, so each reads as a
    stylist's pick with a brand to look in, but every palette must pass the stylist's own colour and
    proportion rules (white shoes only under light trousers; suits the one exception to the waist
    contrast, bridged by the jacket). A score out of 10 grades the same rules by degree plus occasion,
    cloth and what the closet already holds, so many palettes can be ranked once a filter shows them.
    The owner asked for its own section, filters by style, colour and grouped occasions (the shoe
    filter and the fifteen separate occasions were too many), and a ChatGPT prompt per palette drawn
    from the profile as he is now.
46. **Palettes graded rather than gated, and built around the closet** (2026-12-03). The first
    rules required a lighter top, a darker layer and shoes in the trousers' tone, which shut out
    what the owner wears most: 24 black tees, six pairs of white sneakers, grey jeans. Palettes now
    only have to pass what the stylist penalises (one accent, no dark top over light bottoms, no
    unbridged break at the waist, no shoes that cut the leg, no brown under black, no very light
    evenings); what it merely rewards is graded by the palette score. The outerwear slot became
    optional for days too hot for a layer, and the set grew to 119 with palettes built from the
    owner's own pieces, hot-weather three-pieces, party, travel, beach, monsoon, winter, trek and
    interview looks, and Indo-western, athleisure, preppy and smart-sporty styles.
47. **A stylist's no-budget pick beside every trip look** (2026-12-03). The owner wanted the trip's
    itinerary as context and, for each look, what a top stylist would choose with no budget, side by
    side with the closet look, both scored and both with prompts. The pick is stored on the trip
    look (`ideal`, schema v18) as described pieces rather than items, so it never touches the
    closet, the wishlist or the stats; to compare fairly it's scored by the same look scorer through
    stand-in items, tagged for the occasion and weather as a stylist would pick and without personal
    taste. The trip page leads with the itinerary; the day page shows the day's plan, then each
    look's two sides.
48. **A Laundry tab built on the fabric taxonomy** (2026-12-06). The owner wanted care tips for
    every fabric, from washing to drying to ironing and conditioner, to keep clothes looking good
    for years. Care is keyed by textile (how the cloth is made decides shrinking, stretching and
    creasing) in `shared/fabrics/care.ts`, typed by the textile list so it can't fall behind; blends
    add fibre notes. The tab leads with the fabrics the owner actually owns, read off the pieces
    with the same `fabricOf` the closet filter uses, and is written for Indian conditions: hard
    water, strong sun and the monsoon.
49. **Laundry per machine, with products** (2026-12-06). The owner asked for the method itself
    (cycle, spin, water temperature, how long to soak) for both front- and top-loading machines, and
    two or three products per need in budget and premium. Settings are stored per machine for each
    textile (top loaders get cold tap water, since many in India don't heat), the machine is a
    remembered switch rather than a profile field, and products are real ones checked on Indian
    retailers, named by brand with imports marked and no prices.
50. **Six brand tiers with their reasons, and colour-coded cores** (2026-12-06). The owner wanted a
    one-word category per brand with colours to read the tier list at a glance, tiers S to E, and
    the points behind each tier under its letter with the detail on hover. Tiers D and E split the
    old C (D: only if nothing else; E: avoid) and brands gained an optional `core` (schema v19),
    curated for all and otherwise read off the first known-for segment. The cores break the
    monochrome rule on purpose and only as swatches and tile edges: seven hues from the validated
    categorical palette (no red, which means errors) plus grey, nine cores at most so the colours
    stay distinguishable, each always beside its word.
51. **Brand logos, kept in the repository** (2026-12-06). The owner wanted small square logos on the
    Brands tab (tier list and My brands, grid and table) to tell brands apart at a glance, kept in
    the repository rather than loaded from elsewhere. A logo is the brand's own content, like a
    product photo, so it doesn't break "no brand assets", which is about the app's own look. Brands
    gained `logoId` (schema v20): the logo is stored like item photos, uploaded with `kind=logo` to
    become an opaque square on white (so dark mode doesn't swallow a black mark) and exported with
    the read-only copy. They were downloaded once from each brand's published icons and reviewed by
    eye; marketplace or parent-store icons (NNNOW, Lenskart) and photos were left out, and a brand
    without a logo shows its initials. The brand dialog uploads, replaces and removes a logo.
52. **shadcn/ui, all over** (2026-12-06). After comparing Wishlist and Brands mockups in twelve UI
    libraries on looks and measured performance, the owner chose shadcn/ui and its full look:
    rounded corners, subtle shadows, Geist and sentence case on neutral black and white. It
    replaces decision 6's editorial look (sharp corners, no shadows, Helvetica Neue, uppercase
    tracked labels). shadcn's base-nova style is built on Base UI, so the stack stays; its
    components are copied into `src/components/shadcn/` by its CLI, and the wrappers in
    `src/components/ui` keep their APIs and are rebuilt on them, so every page changed at once.
    New dependencies, approved by the owner: `class-variance-authority`, `cn`, `tw-animate-css`,
    `@fontsource-variable/geist`, and the `shadcn` CLI as a dev tool. Old token names stay as
    aliases and the inline uppercase labels became sentence case; a page-by-page polish follows.
    Every button keeps a border (decision 27), and the brand cores keep their colours.
53. **shadcn's defaults, not a retailer's look** (2026-12-06). Midway through the page-by-page
    polish the owner dropped the idea of looking like (or being inspired by) a fashion retailer's
    site and asked to keep everything as the component library ships it. The wrappers in
    `src/components/ui` stopped restyling shadcn's components: buttons keep shadcn's variants
    (which replaces decision 27's extra borders on ghost, secondary and destructive buttons),
    dialogs and sheets use shadcn's header, close button and footer, inputs are shadcn's Input
    and InputGroup, chips and toggles press to the muted state, and the quiet select went. Pages
    are built from shadcn's components: item tiles are Cards, lists are Items, tables are Tables,
    notices are Alerts, empty states are Empty, and single-share bars are Progress (Table, Item,
    Alert, Empty and Progress were added with the shadcn CLI; no new dependencies). Classes on
    them are for layout only.
54. **Colour with a job** (2026-12-07). The owner found the app too black and white and asked for
    colour where it helps. Colour now marks meaning and nothing else, always beside a word or
    number: scores (green, amber, orange), item status (wishlist violet, laundry blue), brand
    tiers, gap priority, seasons (five hues validated as a categorical set in light and dark),
    Stats bars (item colours in their own colour, the rest one blue, the season table as a heat
    map), distance to a profile target, laundry water temperature. The surfaces and the black
    primary buttons stay as shadcn ships them; the tones are theme tokens, and badges take them
    as tints like shadcn's destructive badge. Red stays for errors and destructive actions. This
    loosens decision 53's "no restyling" for these tones only.
55. **Trips edited in the app** (2026-12-07). Trips were created and changed through the API only
    (decision 13). The owner asked to streamline every screen, so trips now have New, Edit and
    Delete, a day editor and a look's outfit picker, all saving the whole trip through `PUT
/api/trips/:id` with Undo (no schema change). A look's "Pick pieces" edits its own outfit, or
    makes a new one when another look shares it, as applying a better look already did. Decision
    18 still holds: no To buy or packing list; wishlist pieces only carry a badge.
56. **An outline of the piece instead of one hanger** (2026-12-07). With most pieces still
    unphotographed, a grid of identical hangers hid what each card was. The placeholder now draws
    a line outline of the piece's kind, read off its category (a tee, jeans, a boot), with the
    hanger left for care products and unknown categories. Decision 32 still holds: the outline is
    generic and stays in the muted text colour, so it can't be mistaken for the piece's photo or
    colours, and the "No photo" label stays where the card is wide enough.
57. **Looks wait for Generate outfits** (2026-12-07). The Stylist's split into views had made
    looks appear at once and follow every pick, dropping the Generate outfits button. The owner
    wants the button kept: picks are made first and the looks appear when asked for (`?go=true`),
    so they don't shift while tags are being chosen. Changing a pick clears them until the next
    Generate, as before the split; the next-tag suggestions still update live.
58. **Brands as a wall of logos with a hover card** (2026-12-07). The owner wanted the Brands grid
    to show only logos, with what each brand is known for, its price segment and the rest on hover.
    Both grids (Tier list and My brands) are now walls of square logos: a tier row reads at a
    glance, like a tier list, and the whole list fits about one screen. Hovering or focusing a logo
    opens shadcn's hover card (Base UI's PreviewCard, added with the shadcn CLI; no new dependency)
    with the tier, the price band and its rupee range, the specialities, notes, the owner's pieces
    and spend, and the website, so nothing from the old cards is lost. A small count on each logo
    keeps "which of these do I own" visible. The core colours left the tiles (decision 50's tile
    edges): beside no word they'd be decoration, so they show in the hover card and the tables.
    My brands is sorted by owned pieces so the counts read in order.
59. **Trips as a timeline** (2026-12-07). The trip page showed every day twice, as the Itinerary
    table (what's planned) and the day cards (what's worn), so the owner scrolled between the two,
    and the cards cut off the dress code and mixed one piece from each look into a cover. The
    owner chose one timeline: a row per date with the plan beside that day's looks, each look
    opening the day page at that look. The cards-per-row switch went with the cards, which
    replaces decision 19's day-card grid (the prompts stay). On the day page the previous / next
    buttons became a strip of every date with its score (arrow keys still step), and each part's
    plan sits above its own looks. The trips list says when each trip is and, for upcoming trips,
    what still needs doing (looks without an outfit, better looks found); decision 18 still
    holds, so there is no packing or to-buy list.
60. **Animated icons copied in, not installed** (2026-12-07). The UI/UX story's performance phase
    measured the main script at 1.68 MB, a third of it `lucide-animated`: the package ships its
    432 icons in one file whose components can't be tree-shaken, and the app uses 17. Those 17
    were copied into `src/components/icons/` (MIT), sharing one `animatedIcon` factory for the
    hover and ref behaviour, and the dependency was removed: the main script is now 1.12 MB
    (358 KB compressed, from 412 KB). The icons look and move as before; new ones are copied the
    same way, like shadcn's components.
61. **A closet list, and Needs photo beside No brand** (2026-12-07). From the UI/UX story's closet
    phase: with 103 of 130 owned pieces still unphotographed, a grid of outlines is a slow way to
    scan the closet, so the layout switch gained **List**, a table like the Brands one (photo,
    name, colours, brand, category, wears or price), with the hover actions and select mode. The
    Needs details chip mixed "no photo" with "no brand"; the owner chose two chips, **Needs
    photo** and **No brand**, and Stats' Unbranded row opens the second. Photos can now be pasted
    into the item dialog too.
62. **Today, the first tab and the home address** (2026-12-07). The UI/UX story's main point: with
    one wear logged and no feedback, the wear stats, rotation and taste learning had nothing to
    work on, because nothing greeted the owner with "here's today". The owner chose a Today tab
    first, opening the app (the closet moved from `/` to `/closet`; old `/?status=` and `/?open=`
    links redirect), showing today's look at once with Wear this and Another look, and only
    today's look (the weekly planner stays off the screen, decision 28). The look appears without
    a Generate step because there are no picks to make first; the Stylist keeps its button
    (decision 57). A quiet "What did you wear yesterday?" row logs yesterday from likely pieces.
    Wear this records `worn` feedback, so learning can start. Wardrobe gaps stay on the Stylist.
63. **Laundry as wash day, with the guide in views** (2026-12-07). The Laundry tab was one long
    scroll of reference (basics, a card per fabric, the shelf) with the pieces actually in the wash
    as a strip on top, so on wash day the owner had to find each piece's fabric card and work out
    the loads. The owner chose to lead with **Wash day**: the hamper sorted into loads (darks and
    lights, each split by care class, run at the gentlest member's settings, so one sturdy piece
    never sets a harsh cycle for a delicate one), each with its settings and a Washed button, and a
    picker to add pieces as they go in. The reference moved into views beside it: Fabrics as one
    scannable table whose rows open a side panel with the full care and products, the Shelf, and
    the Basics. The machine switch, All washed and the per-piece Washed stay. The view isn't
    remembered (only the machine is), so the tab always opens on what's in the wash. Loads are
    worked out in `shared/fabrics/wash-loads.ts`; no schema change.
64. **Laundry without wash day: Fabrics, Products and a routine** (2026-12-07). The owner didn't
    need Wash day (decision 63), so it went with its load planner: the tab opens on the Fabrics
    table, and pieces in the wash are handled from the closet (In the wash chip, Back in closet).
    The Shelf became **Products**, a table like Fabrics (product type, the owner's fabrics that need
    it, pieces covered, budget and premium picks with where to buy), so it reads as what to buy
    and why rather than a wall of cards; the name matches the Fabrics column "Products and how
    often". Basics became a routine in four steps (before the wash, in the machine, after the
    wash, between wears), each habit where it's used and the machine's own habits badged; two
    habits joined Between wears (treat stains at once, store clean and dry). No schema change.
65. **Stats lead with what would raise the score** (2026-12-07). Stats was a row of figures and
    twelve equal cards, with the score's reasons hidden in its modal and nothing saying what
    stands out or what to do. The page now opens with the three score parameters that cost the
    most points, each with what full marks would add and a link to act on it (Wardrobe gaps,
    Your build, Today, or the closet filtered to the alike pieces, carried as a score part's
    `focus`). The cards below are grouped under When you can wear it, What it's made of and What
    you wear; the wear lists say when there's too little logged to judge, and least worn waits
    for two weeks of wears. The toolbar, its score modal, the wishlist switch, the "All" toggles
    and the row links stay. No schema change.
66. **The trip timeline lists what to wear; notes are editable** (2026-12-07). The timeline showed
    each look as a small collage with its name, and most pieces have no photo yet, so a look like
    Wed 30 Dec read as four outlines and the day page had to be opened to see what's worn. Each
    part's plan now spans the row with its looks below, each look listing its pieces beside the
    collage (wishlist pieces in grey, said once above the timeline rather than a badge on every
    piece). Six of the Goa trip's eleven look notes named pieces their outfits no longer had,
    because outfits change in the builder without touching the note and notes had no editor, so
    a look's note is now edited in place on the day page, with Write from the pieces to start
    from the outfit as it is. Change outfit became a labelled button beside it. During a trip,
    today's row is badged and scrolled to, and the trips list links to today's looks. Decisions
    18 and 59 still hold: no packing or to-buy list, one timeline, a day page per date. No schema
    change.
67. **es-toolkit and react-hotkeys-hook, enforced by lint, and unused code removed** (2026-12-07).
    The owner asked for utility libraries in the frontend, then for ESLint rules that keep the
    codebase consistent with them, and for anything unused to go. es-toolkit (typed,
    tree-shakeable, and runs in Node with type stripping, so `shared/` can use it) replaced the
    hand-written sums, averages, sort-to-pick-first and string-keyed tallies in `shared/` and the
    app with `sum`, `sumBy`, `mean`, `meanBy`, `maxBy`, `minBy` and `countBy`; every shared
    calculation (scores, gaps, balance, the generator, the planner, palettes, fabrics, trips) gave
    byte-identical output on the same data before and after. Tallies whose Map is passed on, or
    keyed by an enum, stay Maps. react-hotkeys-hook replaced the five hand-written keydown
    listeners (closet, item page, trip day, profile save and the ⌘K palette) through one
    `useShortcut` hook that holds the field and dialog guards, and each shortcut was checked in the
    browser. ESLint now rejects lodash-style libraries, es-toolkit's subpaths, `reduce` with a `0`
    or no start value, sorting to take one end, importing react-hotkeys-hook outside the hook and
    keydown listeners on the window. Every dependency was in use. The unused code went: the price
    and logging summaries Stats no longer shows (`wardrobeSummary`, `costPerWearRanking`,
    `countByCategory`, `countByMainColor`, `daysLoggedByWeek`, `wearCount`, `lastWorn`,
    `startOfWeek`), `scoreBand`, `BLEND_LABELS`, `closetQueries`, the closet's `groupLabel`, the
    requests' `toReview` and Stats' `Quiet`. The weekly planner and its gap finder stay (decision
    28), as do the schema's type aliases, which name every stored shape.
68. **The trips list shows each trip's itinerary** (2026-12-07). The list's card showed eight
    collages of the trip's outfits, mostly outlines, with no day, place or look named, so it
    said little more than that a trip existed, and the to-do footer didn't say which day needed
    work. The owner asked to rethink this screen alone: an upcoming trip's card is now a table
    with a row per date (plan, dress code, looks, day score), each row opening that day, with the
    looks that need an outfit and the better looks found marked on their own day. That replaces
    the collage previews, the footer and its Today link (today's row is highlighted instead), and
    the "1 trip" count line went. Past trips keep only their header. Decisions 18, 59 and 66 still
    hold: no packing or to-buy list, one timeline and a page per day. No schema change.
69. **Goal physique on one screen, with today's torso on the target** (2026-12-07). The view was
    two 42rem figures in frames with the proportions below the fold, a right column holding only
    the Add outfit switch, an explanatory line, and proportions shown without colour (off-target
    values faded, mixed decimals). Side by side, the figures hid the change that matters: the
    waist moves about 7px a side, 350px apart. The owner asked to rethink this view alone: the
    figures became two cards with their weight and body fat; the Target figure carries the sides
    of today's torso dashed (the whole outline was tried first, but the arms hang over the waist
    and hid it); the proportions moved beside them, coloured by distance from the aim
    (`Proportion.gap` in `shared/profile/proportions.ts`, the Body table's tones); and the outfit
    pickers sit in a card under them with their labels inline, so the dressed view fits too. The
    switch stays, and the explanatory line went. No schema change.
70. **Profile targets locked; Goals and body and Clothes that fit regrouped** (2026-12-07). The
    owner set the target to 82 kg at 15 % body fat (from 80 kg), had every target worked out for
    it (girths, the scale readings, the target clothes and sizes), and asked for the Target values
    to be locked. They're plain text until Unlock targets in the top bar, and the target clothes
    stop recomputing while locked, so re-measuring the body now can't quietly move a target.
    The lock is page state, not stored (no schema change): the page always opens locked and saving
    locks again. The Goals and body tab was one 2,400 px table mixing tape and scale rows; Body and
    Composition are now two cards side by side (all 20 scale readings stay in view: folding the
    rarely used ones under a toggle was tried, and the owner wanted them expanded), and the body shape left the column headers (the Goal card already shows it). Clothes
    that fit was one five-column table with empty size cells on most rows and an explanatory line;
    it's now Tops, Trousers and Shoes cards with Now and Target, each size in its own row. The form
    also takes outside changes to the saved profile when nothing is unsaved.
71. **Laundry fabrics grouped by how they're cleaned** (2026-12-07). The Fabrics view was one
    eight-column table of all 26 textiles, so every row wrapped and nothing stood out, and three
    columns (made of, season, occasion) said nothing about washing. The owner asked to rethink this
    view alone. The textiles are now grouped by their care level, already in the care data
    (machine wash, gentle cycle, hand wash, no water), so the first sorting call reads off the
    headings; each group is a card with Fabric, Pieces, Machine settings (named for what to set, since the
    toolbar already picks the machine), Soak and Products and how often,
    and the no-water card has one How to clean column. Made of, season and occasion stay in the
    side panel. Fabrics the owner doesn't own are hidden until "Show n fabrics you don't own",
    which adds them, muted, to their groups, rather than a second list at the bottom. This isn't
    decision 63's load planner (decision 64 stands): nothing is sorted from the hamper, the guide
    is just ordered the way laundry is sorted. No schema change.
72. **My profile's tabs named by what they hold** (2026-12-07). "Goals and body", "Clothes that
    fit" and "Goal physique" said "goal" twice (and the first tab's top card is itself Goal) and
    read as phrases. The owner asked for better names: **Measurements** (the goal, the body and the
    smart-scale composition, now and target), **Sizes** (what tops, trousers and shoes measure and
    the size to buy, now and target) and **Physique** (the figures, proportions and outfit
    overlay). The addresses stay (`?view=clothes`, `?view=physique`), so old links keep working.
73. **Closet and wishlist on shelves** (2026-12-07). Both pages were one stream of 130 and 97 cards
    in the order they were added, so finding "my tees" or comparing the six black trousers on the
    wishlist meant scrolling the lot, and the list layout's Category column was the only grouping.
    The owner asked to rethink both: pieces now sit on a shelf per category, in the Settings
    order, each headed by its name and count and, on the wishlist, what the shelf costs; the
    chosen sort orders each shelf, so "Recently added" puts a new piece first on its own shelf
    rather than first on the page. The list layout uses the same shelves and drops its Category
    column. Category tabs with nothing in them (the wishlist's Innerwear 0) are hidden. Every
    control stays: tabs, quick chips, filters, sort, cards per row, list, select mode and the
    hover actions. No schema change.
74. **A performance pass: less at startup, stable data, cached stylist work** (2026-12-07). The
    owner asked what would make the app faster, then to apply it. Measured on a production build:
    the startup script was 1,135 KB (367 KB compressed), because route files took their search
    schemas from page modules, and whatever `validateSearch` or a loader imports lands in the
    startup script along with every module it shares with the page. Schemas now sit in small
    `search.ts` files (the closet's filtering moved to `filtering.ts`, the textile and machine
    lists to their own shared files), the ⌘K palette loads the first time it opens, and the
    animated icons load motion's animation features after the first paint (`LazyMotion`, `m.*`):
    716 KB (234 KB compressed). `useClosetData()` returned a new object on every render, so
    every memo keyed on it (the stylist context, Today's looks, trip scores and better looks)
    recomputed on any re-render, and each page recomputed what the last one had just worked out.
    The closet data and stylist context are now one object per data version, and shared stylist
    results are cached by identity: trips list to a trip to a day went from 90, 80 and 77 ms of
    script to 19, 13 and 10, Another look from about 50 to 6, and returning to Today from 73 to 11. Garment profiles are cached per item object (the stylist's outputs were checked
    byte-identical before and after). Closet cards and list rows mount their hover actions on
    first hover or focus (about 1,000 fewer elements on the closet), and shelves use
    `content-visibility: auto`, with 4px of room so card rings aren't clipped. Tried and left
    out: Vite 8's bundled dev mode (6 requests instead of 240, but no faster on localhost). The
    React Compiler (`oxc-transform-react`, experimental) took typing in the closet search from
    about 57 to 40 ms of script, but it's a new dependency, so it waits for the owner. No schema
    change.
75. **Looks from the closet, the wishlist or both** (2026-12-08). The owner asked for toggles to
    include the closet and the wishlist when generating outfits, with the generator adapting to
    them. The Include wishlist switch didn't add the wishlist so much as swap the closet out: with
    it on, all six looks carried wishlist pieces for every pick tried, and none of the 18 found
    was owned pieces alone, because the curated wishlist outscores most of the closet. Two toggle
    chips, Closet and Wishlist, replace the switch (`?closet=false` joins `?wishlist=true`, so old
    links still work). Each combination now answers its own question: Closet, what to wear;
    Wishlist, what the wishlist makes on its own (scored as if owned, without the owned-first
    penalty or the "still on the wishlist" note, which would only lower every look); both, what
    the wishlist pieces go with in the closet (every look mixes the two, and owned pieces still
    win close calls, so looks need as few new pieces as they can). Wear today stays disabled on
    looks with wishlist pieces. The closet-only looks, trip scores and Goes well with are
    byte-identical before and after. No schema change.
76. **Colour combinations by occasion, with what's owned on every piece** (2026-12-08). The owner
    asked to rethink the Colours view. It opened on 4 of 119 palettes, three of them date nights,
    with the rest behind a quiet "All 119" and most of the screen empty; the occasion, the usual
    way in ("what do I wear to a wedding"), was hidden in a dropdown; and the footer's "4/4 in
    your closet" counted wishlist pieces as owned (only 7 palettes are wholly owned) without
    saying which piece was missing, so Find's target was a guess. A palette without a layer drew
    an empty white swatch that read as a white jacket. Now the occasion groups are tabs with
    counts under the view switch (Style and Colour stay dropdowns), All shows a shelf per group
    with its best four and an All n that opens the group, Ready to wear lists the palettes the
    closet answers today, each piece's line says In your closet, On your wishlist or the brand to
    look in (so the footer's count went), and a missing layer is a dashed empty box. The score,
    its modal, the wand, Build and Find stay. The occasion filter went from several groups at once
    to one tab at a time, like the closet's category tabs. No schema change.
77. **Colour combinations as worn in the weather** (2026-12-08). The owner noted that summer
    outfits shouldn't lean on layers. 105 of the 119 palettes carry one (64 jackets, bombers or
    blazers, 25 overshirts), palettes had no season, and the score favoured layers: no-layer
    palettes averaged 7.8 against 8.1–8.2, since a layer earns the slimming column and helps the
    shoulder lift while costing little climate (a quarter of the breathability blend, weight 8).
    Rather than store a version per season, the Colours view gained a Weather select (Hot, Mild,
    Cold, Rainy, the words trips use, or Any weather) that starts on the current season's weather
    and adapts each palette (`shared/wardrobe/palette-weather.ts`). On a hot day light layers stay,
    formal occasions keep their tailored layer in linen, and any other layer comes off when the
    palette holds without it, shown on the card as off in the heat because the palette's why
    often names it; palettes that need their layer (a bridged waist, the only accent, the piece
    they're named for, an evening that would turn light) are left out rather than given an
    invented replacement. Cold, rainy and mild days leave out what doesn't suit them (summer cloth
    and no layer in the cold, suede in the rain, winter and monsoon palettes out of their
    weather). The score follows the palette as worn, asking for warmth on a cold day. Any weather
    gives every palette and score as before, byte for byte. The Monsoon and winter tab stays until
    the owner decides whether the weather select replaces it. No schema change.
78. **The brand label guide, researched and built** (2026-12-13). The owner asked to build the
    story (`product/brand-label-guide.md`) through its first three phases. One research agent per
    pilot brand (Levi's, Zara, H&M, Uniqlo, Snitch) wrote a sourced field guide
    (`product/brand-labels/`) and the data for the app, which was checked, lightly curated (shorter
    line names, the owner addressed as "you", no match for H&M's fit names, which only repeated the
    item's Fit) and generated into `shared/brands/label-guides.ts`. It's kept in code like the
    laundry products, since it's research rather than the owner's data, so there's no schema
    change. It shows on the brand page (a Labels and lines card, a side panel per line at
    `?line=`), in the brand hover card, on the item page (the piece's line, read off its product
    name) and in ⌘K. The hover card names the lines **worth paying for**: quality steps and fabric
    programmes rated worth it and sold in India, widened from the story's quality steps alone
    because Uniqlo's best pieces are its fabric programmes (Supima Cotton, Premium Linen). Eight
    Uniqlo pieces match their line by name and nothing matches falsely; three Zara wishlist jeans
    are Origins by their article numbers, which their names don't carry. Zara's and H&M's own
    sites refuse automated visits, so their pages were read through search results, as their
    guides say. The other brands (phase 4) and feeding the research prompt and quality score
    (phase 5) wait for the owner.
79. **Transitions.dev for motion** (2026-12-13). The owner asked to add Transitions.dev, a
    collection of CSS transitions that ships as an agent skill. It's installed as a project skill
    in `.claude/skills/transitions-dev/`, read first and checked for anything beyond CSS guidance,
    and git-ignored: its licence allows using it in any project but not republishing the library,
    and the repository is public (workflow.md says how to install it again). shadcn's components
    keep their own animations (decision 53); motion beyond them comes from the skill, adapted to
    the code rules (no comments, state from React or Base UI rather than its JavaScript, the
    reduced-motion guard kept). First use: the accordion expand behind the new `Reveal` wrapper,
    which opens the label guide's "All n lines" and "All n details". Reviewing the rest of the app
    for it (`transitions review`) waits for the owner. No new dependency.
80. **Tiers A+ and B+** (2026-12-15). With 20 more brands added, A held 23 brands and B 40: A
    put brands close to S (Selected Homme, Mango, Levi's) beside narrow specialists, and B mixed
    near-A brands with ones barely above C. The owner chose two in-between tiers over re-lettering
    or a finer scale: **A+** (rebuy after a fit check: close to S in what it makes, held back by
    one thing) and **B+** (reliable for its speciality, a notch below A). Plus tiers take their
    letter's colour, so colour still names the family and no new hue was needed, and no tier was
    added below B, where the tiers already sort clearly. Schema v21 widens `rank` with no data
    change; every existing rank kept its meaning. Claude drafted the first moves (six brands up to
    A+, seven up to B+); research prompts prefer S, A+ and A, then B+.
81. **Brand table and Known for, rethought** (2026-12-16). The owner asked to improve how Known
    for and the category read on the Brands tab, then to rethink the table. Category (nine cores)
    and Known for (22 segments) were two overlapping word lists that never connected: "Smart
    casual" was the category of 24 brands and a segment of 32, Casual sat beside Casualwear, the
    category couldn't be filtered, and the Known for filter was a flat list of 22 in no useful
    order. They're now one list in two levels: the categories, each with its swatch, and the
    distinctive segments indented under them; segments that only rename a category fold into it,
    and a category matches every brand good at it (71 of the 119 brands are known for something
    outside their own category). While a filter is on, the matching specialities lead and the rest
    turn grey, and clicking a category anywhere on the tab filters by it. In the table, the pieces
    column was empty on 95 of 119 rows and the website column was 176px of addresses that repeat
    the brand name, while the notes (buying tips on 67 brands) only showed in the hover card. Pieces
    became one narrow number like the grid's corner count, the website an icon beside the ⋯ menu
    on hover, and the notes a grey line under the specialities, which now fit on one line in most
    rows; My brands shows the tier as its coloured letter and owned and wishlist as two number
    columns. Nothing left the tab: the addresses and tier lines are a hover away. No data or schema
    change (the URL gained `core[]`; `segment[]` keeps working).
82. **Known for as bullet points, category words on hover** (2026-12-16). The owner asked for
    bullet points in the table's Known for column and for the category names to explain
    themselves on hover. Each speciality is now its own bullet, so a brand's strengths read as a
    list rather than one run-on line (rows grow to the number of specialities), and the row's
    first lines sit level now that cells align to the top. Hovering a category, in the table, the
    hover card or the Known for filter, gives its meaning and words for what falls under it
    (`BRAND_CORE_NOTES`). The category then left its own column for a second line under the
    brand's name: three words (smart casual, casual, active) filled 65 of the 119 rows, the
    bullets no longer needed the width, and the space under the name had been empty since the
    rows grew, while the swatch, the click to filter and the hover stay. No data or schema change.
83. **Add from a bill, read by headless Claude Code** (2026-12-23). The owner asked to add pieces
    bought in store by uploading the shop's bill: find each article's name and number, look the
    piece up online and add it to the closet. The sample, a Snitch bill, is a PDF of page images
    with no text layer, so a PDF text library couldn't read it; the bill goes to the same headless
    Claude Code runner as item requests (decision 36), which reads the pages and researches each
    code, so no new dependency or API key. PDF pages are rendered with macOS's own PDFKit through a
    small Swift tool compiled on first use, since Claude Code's own PDF reading needs poppler and
    the sample (19 MB) was too large to send whole; photos of a paper bill work without it. The
    bill carries the owner's name, phone and payment and `data/` is public, so the upload and its
    pages live in the system's temporary folder until read and the stored bill keeps only the
    pieces (schema v22, `bills`), with no field for anything personal. As with requests, nothing
    joins the closet without review: each piece is added, skipped or, when its code matches a
    wishlist piece, marked as bought. Pieces found online come with the product page and its
    photo; pieces that can't be found keep their line from the bill with no photos, never a
    stand-in (decision 32). The price stored is the listed rate before discounts, as
    catalog-curation.md asks.
84. **H&M's lines graded by the owner** (2026-12-24). The owner gave a grade for each of H&M's
    store-tag lines: Studio premium, Premium high, Divided good, Trend standard, Conscious fast
    fashion made more sustainable, L.O.G.G. standard and old-fashioned, Basics low. They're the
    labels Elite Daily decoded from H&M's tags in 2015, so the four the guide lacked (Divided,
    Trend, L.O.G.G., Basics) were added with that article and what else could be found, and
    "Premium" is the guide's Premium Selection (older tags read Premium Quality). The grades
    lead each line's meaning and set its worth it, including where the research read a line
    differently: decision 78 had Studio as directional rather than better-made, and it's now a
    quality step worth paying for, beside Premium Selection in the brand's hover card. The facts
    stay with their sources (Studio's India pages are womenswear; Divided, Trend, L.O.G.G. and
    Basics weren't found on H&M India). No schema change.
85. **Festivals in the outfit generator** (2026-12-24). The owner asked to dress for the most
    common Hindu, Sikh and Christian festivals through the year from the Stylist's tags. The 23
    come from DoPT's 2027 gazetted and restricted holidays (plus Lohri, which isn't on them but is
    kept across the north); regional new years, Karwa Chauth, the smaller days of the Diwali week,
    Rath Yatra and Guru Teg Bahadur's martyrdom day were left out. A festival is its own tag kind
    that stands in for the occasion rather than another occasion, because it also brings a season,
    colours and rules: covered and modest at a place of worship, slip-ons where shoes come off,
    no black top at a puja, natural fibres near open flames, white for Holi, quiet colours for Good
    Friday. Those run through the generator's existing boost and judge hooks, so every other look,
    the weekly planner and the scores are byte-identical. Kurtas and juttis, left out of every
    look as specialist pieces, join festival looks; the closet holds one pair of juttis and no
    kurtas yet, so most festival looks are Indo-western. Festivals keep the dates DoPT lists
    rather than a lunar calendar: next year's are added each July, and until then a festival still
    works but isn't suggested as coming up. The next two within a fortnight lead the starter tags.
    No schema change.
