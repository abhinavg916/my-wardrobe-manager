# Features

Everything derived (Stats, Brands, Wardrobe gaps, the styling brief's cloth lists, scores and
trip proposals) is computed from the live data on every render, so it follows each change to the
closet or the wishlist straight away; changes made outside the app arrive when the window regains
focus (queries go stale after 30 s).

## Search and actions (⌘K)

- The search icon at the end of the top bar, or ⌘K / Ctrl+K anywhere, opens one palette
  (`common/command-menu.tsx`, with the palette itself in `common/command-search.tsx` on `ui/command`, loaded the first time it opens and preloaded when the search icon is hovered or focused). Empty, it lists the actions (Add an item, Add to
  the wishlist, Request an item from Claude, Build an outfit, New trip) and the pages, including
  views like Colour combinations, Wardrobe gaps and Saved outfits, and Settings and the UI kit,
  which aren't in the nav. Typing searches pieces (by name, brand, category, product name,
  brand line, colour and tags; retired pieces left out), brands (by their lines' names too), saved outfits and trips too, eight per group;
  every word must match. Arrow keys move, Enter runs, Escape closes. Its data loads only once it
  opens.
- Actions open their dialog through the URL, so they work from any page: `/closet?open=add`,
  `/closet?status=wishlist&open=add`, `/closet?status=wishlist&open=request` and
  `/trips?open=new`. Closing the dialog drops `open`. The read-only copy shows only the pages and
  the search.

## Today

- `/` is **Today**, the first tab and where the app opens (`features/today/`): the daily loop in
  one screen. The toolbar gives the date and the season, and Hot day / Cold day / Rainy day chips
  (`?weather=`) for when the weather beats the calendar.
- **Today's look** shows straight away (there's nothing to pick first, unlike the Stylist's
  Generate outfits): `exploreIdeas` for the day, an Everyday look on weekdays and a Weekend look on
  Saturday and Sunday, from active owned pieces only (never the wishlist; pieces in the wash wait),
  seeded by the date so the day keeps its order. The card has the collage, the pieces, two
  distinctive reasons, **Wear this** (one wear log with Undo and Send to laundry, plus `worn`
  feedback for learning) and **Another look**, which steps through the day's eight (`?look=`).
  Once anything is logged for today, the card shows what was worn instead.
- **What did you wear yesterday?** appears while yesterday has no wear log: the pieces of the look
  Today would have suggested yesterday and the most-worn pieces, as tiles to tick, a "Something
  else…" picker for any owned piece, and Log (a wear log dated yesterday). Not now hides it until
  the next visit.
- Old addresses keep working: `/?status=…` and `/?open=…` redirect to the closet.

## Closet and items

- `/closet` is the closet (and `?status=wishlist` the wishlist; both are top-bar links), built to show as
  much as possible in as few clicks as possible: no page header (Add item sits in the top bar), a
  toolbar with the item summary, search, **Brand**, **Occasion** and **Season** dropdown filters
  (`FacetFilter`, each option with a live count from `facetCounts`), the Filters sheet for
  everything else, and sort; category tabs with counts (a group with nothing in it is left out
  unless it's the one picked; under a tab, quick filter chips for its categories, e.g.
  Shirts, T-shirts, Polos, Hoodies under Tops, each with a live count; several can be picked) and a
  layout switch: cards per row (Compact 8, name and colour only; Default 6; Comfortable 4, from
  `common/density.tsx`) or **List** (`layout=list`, `features/closet/item-list.tsx`): a table of
  each piece's photo, name, colours, brand and wears (price on the wishlist; that column shows
  only once a piece has a value), with the same hover actions and select mode; active filters as
  removable chips. Cards have hover quick actions: Wear today (active pieces), Mark as bought
  (wishlist) and the ⋯ menu. A photo dropped or pasted on a "No photo" card is added to it.
- **Shelves**: both layouts group the pieces by category, in the categories' order from Settings
  (T-shirts, Polos, Shirts… Jeans, Chinos & trousers…), each under its name and count, plus on the
  wishlist what that shelf costs ("Polos 21 · ₹71,287", quantity counted); the sort applies within
  each shelf (`shelve` in `features/closet/filtering.ts`). With one category picked the heading is
  left out. Shift-click ranges in select mode and the item page's previous / next follow the
  shelf order (`shelfOrder`).
- Quick chips beside the category tabs, shown only when they have pieces: **In the wash**
  (`status=laundry`), **Not worn in 90 days** (`idle`, `notWornSince`), **Needs photo**
  (`noPhoto`; turns off `withPhoto`) and **No brand** (`noBrand`; the Unbranded row on Stats opens
  it).
- **Select mode** (Select in the top bar, or `S`; Escape leaves): click pieces, Shift-click for a
  range, then act on all of them from a bar at the bottom: Wear today (one wear log), Save as
  outfit (`/outfits/new?item=…` with every piece), Laundry, Store, Back in closet, Mark as
  bought, Seasons (add or remove one on all) and Retire / Remove, each with Undo
  (`common/item-changes.ts`, one `PATCH /api/items` write).
- Filters live in URL search params, validated by `closetSearchSchema`
  (`features/closet/search.ts`): `q`, `status` (absent = owned: active+laundry+stored; `wishlist`
  is the Wishlist view), `group`, `category[]`, `brand[]`, `color[]` (families), `occasion[]` (a
  parent includes its children), `season[]`, `weather[]`, `fit[]`, `pattern[]`, `tier[]`,
  `fabric[]` (textiles, see Fabrics below), `material[]`, `tag[]`, `withPhoto` (hides items showing the "No photo" placeholder), `idle`, `noPhoto`, `noBrand`, `sort` (recent|photos|most-worn|least-worn|last-worn; the wishlist offers recent|photos|unlocks, most saved outfits a piece completes first), `density`
  (compact|comfortable; absent = default, kept when filters are cleared), `layout` (list; absent =
  cards, kept when filters are cleared). Within a filter any value
  matches; across filters all must match.
- Filters are remembered in localStorage (`rememberSearch` in `lib/remembered-search.ts`, run from
  each route's `beforeLoad`): every change is saved, and arriving at the page with no filters set
  restores the saved ones. Clearing filters on the page doesn't bring them back. The closet and
  the wishlist keep separate sets (filters, status, sort, layout and cards per row; not the search text), a
  brand page keeps its cards per row.
- `/items/$itemId` is the detail page; add/edit is `ItemDialog` (React Hook Form +
  `ItemInputSchema`). A new item can be filled from a product link (`LinkFill`: name, product
  name, article number, price, brand when it matches one, colour family, materials and up to four
  photos, read by the server from the page; retailers that block automated visits say so). Photos
  can be dropped, pasted (⌘V anywhere in the open dialog) or browsed. The
  purchase, link and notes sections fold under "More". Shortcuts on the closet: `n` adds an item, `/` focuses search, `s` selects.
- Items without photos show a "No photo" placeholder (`ItemVisual`): a line outline of the
  piece's kind (tee, polo, shirt, knit, kurta, jacket, blazer, trousers, shorts, sneaker, dress
  shoe, boot, sandal, underwear, vest, socks, cap, sunglasses, bag, belt or watch;
  `common/garment-outlines.ts`), read off the category name with its group as the fallback, and a
  hanger for garment care, laundry and anything unknown. It stays in the muted text colour, never
  the item's colours as bands or another product's photo. Closet cards show the name and
  one muted line: the brand, plus wear count or price only when there is one.
- Item detail: Wear today (owned items), Create outfit (`/outfits/new?item=…`), previous / next
  piece (arrow keys) in the order of the closet's remembered filters and sort, outfit tiles (only
  when there are some), wear history (only once worn), "Goes well with" (`pairsWellWith`), and
  the derived fabric ("Oxford cloth · pure cotton") with the cloths it pairs best with from the
  fabric map, and the brand line it belongs to ("Supima Cotton · Fabric", from the brand label
  guide; hovering shows what it means, clicking opens it on the brand's page). The photo shows whole, at its own shape (a square shoe shot isn't cropped to the
  card's 2:3). Seasons, occasions and tags are edited in place; photos can be added, dropped or
  pasted. Rows that repeat the header (category, brand), the price, or an article number that only
  repeats the product name ("SM 439" under "SM-439") are left out, as are empty sections. Marking a wishlist item as bought sets `purchasedAt` to the current month.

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

## Stylist: outfit generator, saved outfits and wardrobe gaps

- `/stylist` has five views in its toolbar (`?view=`): **Looks** (the default), **Saved**,
  **Colours**, **Gaps** and **Your build**, each with its own controls beside the switch.
- **Looks** is the outfit generator (`shared/outfit-ideas/`; UI in `features/stylist/`; the old
  `/outfits` address redirects here). The owner picks tags: an occasion (Everyday, Street, Date
  night, Party, Office, Smart casual, Weekend, Travel, Beach, Event) or a festival, a season or
  weather, moods (Resort, Minimal, Layered, Tonal, Light and airy, Dark palette, Smart, Relaxed,
  Textured, One print), pieces (categories), colours and fabrics. With no picks it starts with the
  next two festivals within a fortnight, then the occasions; after each pick it suggests the five tags most worth adding next, judged on the best looks the
  chosen pieces can make for the current picks (a tag about half of them answer narrows the choice
  without emptying it). Picks and suggestions share one row. "All tags" lists every tag by kind; a second occasion or festival replaces the first,
  a season replaces a weather, and conflicting moods drop out.
- **Festivals** (`shared/outfit-ideas/festivals.ts`): 23 Hindu, Sikh and Christian festivals, in
  calendar order, from the Government of India's 2027 gazetted and restricted holidays plus Lohri:
  Lohri, Makar Sankranti, Guru Gobind Singh Gurpurab, Vasant Panchami, Maha Shivratri, Holi, Good
  Friday, Easter, Vaisakhi, Ram Navami, Raksha Bandhan, Janmashtami, Ganesh Chaturthi, Onam,
  Navratri, Durga Puja, Dussehra, Diwali, Bandi Chhor Divas, Chhath Puja, Guru Nanak Gurpurab,
  Christmas Eve and Christmas. Hovering one gives its next date (DoPT's for Delhi in 2027; fixed
  ones every year) and what to wear. A festival stands in for the occasion (its mood, dress level,
  closet occasions, image-prompt setting and the occasion a saved look is filed under) and brings
  its season unless a season or weather is picked (Christmas with Hot day for Goa). It adds what
  the day asks of the clothes: its own colours lead ("The red polo brings Diwali's jewel tones"),
  quieter ones suit it; kurtas and juttis join the looks for Hindu and Sikh festivals (they're
  left out of every other look); slip-ons where shoes come off (gurdwara, temple, pandal, ghat);
  no shorts, joggers, graphic tees or ripped denim except at Holi and Makar Sankranti; no black
  top where many avoid black (pujas, Navratri, Diwali); no synthetic top or layer near diyas, a
  bonfire or lamps; no layer for Navratri's garba; a white top and no layer for Holi, with
  leather and suede shoes marked down; only solid, quiet colours for Good Friday; and no cap or
  sunglasses except at Holi and Makar Sankranti. Next year's dates go in each July, when DoPT
  publishes them.
- **Where the pieces come from**: two toggles beside Generate outfits, **Closet** and
  **Wishlist** (`?wishlist=true`, `?closet=false`; at least one stays on, so clicking the only
  one left does nothing). Closet alone (the default) uses active owned pieces. Wishlist alone uses
  only wishlist pieces, scored as if owned: the small penalty that lets an owned piece win a close
  call and the "still on the wishlist" note are dropped, since every piece is on it. Both makes
  every look a mix, at least one owned piece and one from the wishlist (the two alone already
  give the pure looks, and the curated wishlist would otherwise crowd the closet out of every
  look), with owned pieces still winning close calls so each look needs as few new pieces as it
  can. The tags and suggestions follow the chosen pieces, and the empty states name them. Wishlist
  pieces are greyed in a look only when it mixes owned and wishlist pieces.
- **Generate outfits** (the primary button, `?go=true`) shows the looks
  for the current picks; until then the view asks for picks. Changing a pick or where the pieces
  come from clears the looks until the next Generate, while the suggestions keep following every
  pick (`exploreIdeas`, already run for them). It builds looks with the stylist's scoring (`searchLooks` in
  `shared/stylist/look-search.ts`): picked pieces, colours and fabrics must appear, moods must
  hold, and the results vary (each top once, a layer or bottoms twice, shoes three times before
  the limits loosen). Six looks show, each with its collage, pieces, two distinctive reasons and
  Save, Wear today and Skip; a skipped look is replaced by the next one. More ideas reshuffles
  (`?seed=`); a wand copies a ChatGPT image prompt per look and a collage prompt for all six
  (`common/image-prompt.ts`, shared with trips). Results stay put while the owner acts on them (Save,
  Wear today and Skip don't reshuffle them) and regenerate, with the same picks and seed, as soon
  as the catalogue changes: an item added, edited, bought or retired, on the closet or the
  wishlist, or a category changed (a fingerprint of item ids, `updatedAt` and categories). Top bar: Build your own (the outfit builder).
- Every Save, Wear today and Skip records feedback (`/api/feedback`: verdict, pieces, the tags
  and the stylist's per-parameter scores). The generator learns from it straight away: a skipped
  look never comes back, and pieces and pairs from saved or worn looks rank higher, those from
  skipped looks lower ("You've liked … with … before"). Fitting the parameter weights to it is the
  next step (product/learning-suggestions.md). Search params (`outfitIdeasSearchSchema`):
  `view`, `tags[]`, `go`, `seed`, `wishlist`, `closet`.
- **Gaps** (`shared/wardrobe/gaps.ts` → `wardrobeGaps`): only core
  essentials that get most occasions dressed (headwear, upper and lower wear, footwear, innerwear,
  everyday accessories, garment care, cleaning and laundry), judged on the closet **plus the
  wishlist** (a wishlist piece will be bought soon, so it fills its gap). Each gap is ranked must,
  should or could, sorted that way, and carries a tip; care checks only apply when relevant
  (shoe trees once there are leather shoes, suede care once there's suede), and innerwear counts
  quantities (a week of underwear and socks). Five show at first; "Add to wishlist" files the
  suggested piece in the right category, and Find opens Request item prefilled with it. Care and laundry pieces live in the Accessories
  categories "Garment care" and "Laundry & cleaning".
- **Your build** (Dressing your build): the owner's styling brief as tips to
  recall (`shared/wardrobe/style-brief.ts`): shoulders, chest, waist, legs, footwear and mood, each with
  its aim, what to wear and what to skip, then the best and worst cloths on top and below,
  read off the fabric map (the best kept to casual and smart cloth; hover a cloth for why). Aims
  only (the numbers live on My profile). Keep the tips in step with `stylist/scoring.ts` and
  `stylist/shoes.ts`.
- **Colours** (colour combinations, `features/stylist/colour-palettes.tsx`): 119 palettes (`shared/wardrobe/colour-palettes.ts`),
  each one colour for outerwear (left out on days too hot for a layer; the card then shows "No
  layer" beside a dashed empty swatch), upper, lower and footwear with its hex code and a brand the owner shops for that piece
  and shade (Zara, H&M, Uniqlo, Rare Rabbit, Jockey, Mango, Deployed; Massimo Dutti for old-money
  pieces and suits, Raymond and Louis Philippe for suits, Manyavar and Tasva for ethnic wear,
  Decathlon, Nike, Adidas, PUMA, Gymshark and Fuaark for gym, running and trail gear: where to look,
  not a product), the occasion and why it works. Some are built around what the owner owns most
  (black tees, white sneakers, grey and black jeans, beige suede boots, white shirts) and reuse
  those pieces' hex codes. Each card has a score out of 10 (`shared/scores/palette-score.ts`, see
  Scores) and palettes are listed best first. A **Weather** select at the end of the toolbar (Hot,
  Mild, Cold or Rainy day, or Any weather; not remembered) starts on the current season's weather
  (summer hot, monsoon rainy, winter cold, spring and autumn mild) and shows each palette as worn
  in it (`paletteInWeather` in `shared/wardrobe/palette-weather.ts`), with the tabs, counts, Ready
  to wear, Build, Find, the score and the image prompt all following:
  - **Hot day**: a light layer (a shirt worn open, linen) stays, and the tailored layer a formal
    occasion asks for (suit, blazer, Nehru jacket, bandhgala, for office, conference, interview,
    semi-formal, wedding, engagement and festive) stays in linen ("Navy suit jacket, in linen",
    the suit trousers too; velvet or wool becomes linen). Any other layer comes off when the
    palette holds without it; the card keeps the row as "Black overshirt: off in the heat", since
    the palette's why often names it. The palette is left out instead when the layer bridges a
    hard light–dark break at the waist, is its only accent or what it's named for ("Black
    leather", "Olive and sand"), or keeps an evening dark enough, and when the top or bottoms are
    cloth for the cold (fleece joggers, flannel, velvet), as are the winter and monsoon palettes.
  - **Cold day**: every palette needs a layer; linen and seersucker, shorts (except for the gym or
    a run) and sandals, and the beach, resort and monsoon palettes are left out. The climate part
    of the score asks for warmth.
  - **Rainy day**: palettes with any suede are left out (it spots), as are winter, beach and resort
    ones.
  - **Mild day**: everything except the winter and monsoon palettes.
  - **Any weather**: every palette as curated.

  Under the view switch, a row of occasion tabs with
  live counts (All, then the groups by `occasionGroup`, a group with nothing in it left out) and,
  at its end, **Ready to wear** (palettes whose every piece is already owned, wishlist not counted);
  two dropdowns beside the view switch (`FacetFilter`, each option with a live count given the
  others and hidden when empty) filter by Style (several: suits, old money, streetwear, printed
  shirts, ethnic, pastels, Indo-western, athleisure, preppy and smart sporty as tagged; monochrome,
  denim and linen read off the pieces by `paletteStyles`; hovering a style shows what it is, how it
  looks, what it emphasises and when to wear it, from `PALETTE_STYLE_NOTES`), Colour (any of red,
  maroon, butter and mustard, lavender, pink, off-white, blues, blacks, olive greens, teal and
  emerald, peach and coral, greys, earth tones). The occasion groups: casual for everyday, weekend
  and street; work for office, conference, interview and smart casual; night out for date night,
  evening and party; events for semi-formal, wedding, engagement (ring ceremony) and festive;
  holiday and travel for resort, beach and travel; monsoon and winter; sport for gym (eight
  palettes, a six-day week with spares), running and trek. On All, the palettes sit on a shelf per
  group, each headed by its name, count and what it holds (`OCCASION_GROUP_HINTS`) and showing its
  best four, with **All n** opening that group's tab (and scrolling back to the top); a picked
  group shows all of its palettes without a heading. The card keeps the specific occasion, and the
  prompt and score use it. Each piece's line says where it stands (`palettePieces`: the same kind
  of piece in that colour, owned before wishlist): **In your closet**, **On your wishlist** (in the
  wishlist's violet) or, when neither has it, the brand to look in. The footer has **Build** (the
  outfit builder with the pieces found, owned or wishlist, from two) and **Find** (Request item
  prefilled for the first piece neither has: its name, hex, category, colour family and the pieces
  it goes with). Every palette must pass what the stylist
  penalises: at most one accent, never a dark top over light bottoms, a hard light–dark break at the
  waist only under a darker layer that bridges it, shoes that never cut the leg and no brown under
  black, and evenings not very light. What the stylist only rewards is graded by the score instead
  of required, so tonal and all-black bases (a black tee and black jeans with a lighter overshirt),
  all-white linen and white sneakers under mid-tone jeans are allowed. Ethnic palettes put a kurta
  lighter than the pyjama under a darker Nehru jacket (black and red is a deep red kurta under
  black, not a black kurta under red), and printed shirts are worn on their own or open over a plain
  tee. Each card's wand copies a ChatGPT image prompt (`shared/wardrobe/palette-prompt.ts`) that
  draws the owner as he is now from My profile (height, weight, body fat, body shape and girths, not
  idealised), with his sizes and fit rules, how each piece sits, the occasion's setting, the styling
  aims and the exact hex codes (and says when there's no layer); an attached photo keeps his face.
  Keep the palettes and their score in step with `stylist/scoring.ts`.

- **Saved**: outfits made with Build your own (or saved from a generated look), newest first;
  outfits used by a trip stay with their trip. `/outfits/new` (`?item=` preselects a piece) and
  `/outfits/$outfitId/edit` are full pages built on `OutfitBuilder`: `ItemPicker` on the left, a
  sticky form on the right; outfits can mix owned and wishlist pieces. Once a piece is picked,
  each category tab lists the best matches for the picks first (`pairsWellWith`), the tabs count
  the picked pieces, the form shows the look score (from two pieces) and, when every piece is
  active, Save and wear today. `/outfits/$outfitId` shows pieces, rating, tags, notes and wear
  history, with Wear today, Edit, Duplicate and Delete (Wear today is disabled while any piece is
  still on the wishlist; Mark all as bought, or Mark as bought on a piece, fixes that).
- Wears are logged with the Wear today buttons (closet cards, item and outfit pages, generated
  looks) through `useWearToday()`, with an Undo toast; there is no separate log page. Wear count
  for an outfit = distinct dates of logs with its `outfitId` (`outfitWear`).

## Laundry

- `/laundry` (a tab after Stats, kept on the read-only copy) is a care guide for long-term quality
  (`shared/fabrics/care.ts`). Three views in the toolbar (`?view=`, not remembered, so the tab
  opens on Fabrics): **Fabrics**, **Products** and **Basics**, with a Front load / Top load switch
  at the end (`?machine=`, remembered like filters; front by default) that sets every machine
  instruction and product pick. Pieces in the wash are handled in the closet (the In the wash
  chip, and Back in closet in select mode); Wear today's toast offers Send to laundry, so the
  stylist only suggests clean pieces.
- **Fabrics** groups the owner's textiles (`fabricOf`) by how they're cleaned, the first call on
  wash day: one card each for **Machine wash**, **Gentle cycle**, **Hand wash** and **No water:
  specialist care** (the textile's care `level`), each a table with the most pieces first; a group
  with nothing in it is left out. Rows are by how the cloth is made rather than by fibre, since
  that decides the care (a cotton tee, cotton jeans and a cotton shirt wash differently). Columns:
  **Fabric** (with what's made of it as secondary text: the categories of the owner's pieces in
  it, "Sneakers · Formal shoes", or what it usually makes); **Pieces** (linking to the closet
  filtered by that fabric); **Machine settings** (the cycle, then water and spin for the chosen machine:
  rpm on a front load, low / medium / high with cold tap water on a top load); **Soak**; and
  **Products and how often** (the fabric's `routine`: each product type with how often, where the
  wash product's is how often to wash the piece: "Everyday detergent: after every wear", "Leather
  care: cream or polish every 2–3 months"). The No water card has one **How to clean** column in
  place of Machine settings and Soak. "Show n fabrics you don't own" adds the rest of the taxonomy to
  their groups, muted, after the owner's (not remembered). What a cloth is made of
  (`fibreSummary`: "Cotton", "Leather 15, faux leather 3", "Likely cotton", "Usually wool") and
  its season and occasions (`TEXTILE_WEAR`) are in the side panel only, since they don't change
  how it's washed. A row opens that side panel: the machine settings, what it's made of, its
  season and occasions, how to wash, dry, iron and condition it, one habit that adds the most
  years, fibre notes (stretch, wool, silk, viscose, polyester) only when the owner's pieces in
  that cloth list the fibre, **Products and how often** (each step with its budget and premium
  pick for that machine) and a link to the pieces.
- **Products** is one table of the product types laundry calls for (everyday detergent, wool and
  delicates wash, fabric conditioner, activewear wash, stain and collar pre-treat, leather, suede
  and sneaker care), the ones the owner's fabrics need first (most pieces first), then the rest
  under "Not needed by your fabrics yet". Each row has the product type with the owner's fabrics
  that need it as secondary text, how many pieces that covers, and the **Budget** and **Premium**
  picks for the chosen machine: real products sold in India (imports marked; no prices, they
  change weekly), each with where to buy it: Amazon.in and Flipkart always (the product page when
  one was checked, otherwise a search for the product, marked with a search icon), then any other
  shop whose page was checked (BigBasket, Ubuy for imports, the brand's own shop). Product pages
  are stored on the product (`pages`, product id only, no tracking parameters) and searches are
  built by `shopLinks`. How often to use each is on Fabrics, per cloth.
- **Basics** is the laundry routine in four numbered steps, side by side (`LAUNDRY_STAGES`):
  **Before the wash** (sort and prep, less detergent, the machine's detergent), **In the machine**
  (30 °C is enough, conditioner selectively; don't overfill a top loader), **After the wash**
  (unload promptly, shade rather than sun, monsoon drying; door ajar after a front-load wash) and
  **Between wears** (wash less, treat stains at once, store clean and dry). The habits that change
  with the machine switch carry its name as a badge. Written for the owner's conditions: hard
  water, strong sun and the monsoon.
- `TEXTILE_CARE` is typed by the textile list in `taxonomy.ts`, so a new textile won't compile
  without its care.

## Stats, settings, brands

- `/stats` (`?wishlist=true` includes the wishlist) is about **wardrobe balance, never price**
  (`shared/wardrobe/balance.ts` → `wardrobeBalance`). The locked toolbar has the wardrobe score
  (its breakdown in the modal) and pieces, tops, bottoms, footwear and layers, then four sections:
  - **Raise the score**: the three parameters that cost the most points (`scoreGains`: what full
    marks on each would add, shown as +0.7), each with its own score, note and where to act on it:
    essentials, occasions and shoes open Wardrobe gaps, flatters the build opens Your build, the
    wear habits open Today, and duplicates open the closet filtered to the alike pieces (the
    part's `focus`). Parameters gaining less than 0.05 are left out.
  - **When you can wear it**: a season × slot table, dress level (active and lounge, casual,
    smart casual, dressy) and occasions.
  - **What it's made of**: colours (with the share of neutral clothes; very light and very dark
    bars outlined), types (most first), fabrics, brands (pieces without one as Unbranded, last),
    patterns and fits.
  - **What you wear**: until two weeks of wears are logged, one line says how many days are
    logged and that rotation, evenness and outfit variety join the score at 14 (with Log today's
    look); once any are logged, most worn and not worn in 90+ days (its count opens the closet's
    idle filter), plus least worn from two weeks on (`shared/stats/wear-stats.ts`).

  Long lists show eight with "All". Each row (and each season in the table) opens the closet
  filtered to it.

- `/settings` (`?tab=occasions`; not in the nav, open it by its address): categories per group
  and occasions (parents with children),
  each with add/edit dialogs, move up/down (rewrites `sortOrder` 0..n) and delete with undo; the
  row actions appear on hover or focus.
  Delete is disabled with a tooltip when something still uses the entry.
- `/brands` (the second tab, after Stylist) has two views (`?view=`, remembered with the filters):
  - **Tier list** (the default): every brand in rows by the owner's ranking (S, A+, A, B+, B, C, D,
    E, then Not ranked), alphabetical within a row. Each row's heading shows the letter, a short line on
    what the tier means and the brand count; hovering it lists the points behind it
    (`BRAND_RANK_NOTES` in `shared/brands/tiers.ts`: S rebuy without thinking, A+ rebuy after a
    fit check, A trusted specialists, B+ reliable for its speciality, B good for a specific need, C budget and occasional, D only if nothing else, E
    avoid). In the grid each row is a wall of square logos and nothing else (`BrandLogoTile` in
    `features/brands/brand-tile.tsx`); a brand without a logo shows its name in the square. A
    small count in the corner gives the owned pieces, or the wishlist ones in violet when none are
    owned. Hovering a logo, or tabbing to it, opens a hover card: the name and core (swatch and
    word; clicking it filters by that category), the tier with its short line, the price band with what it means in rupees for that kind
    of brand (`priceBandRange`: tees, shoes or ethnic sets), the first four specialities (the rest
    on one "Also" line), the lines worth paying for from the label guide ("Worth paying for: Zara
    Origins · Supima": quality steps and fabric programmes rated worth it and sold in India), the
    notes, up to six of the owner's pieces with the owned / wishlist counts
    and spend, and the website. Clicking a logo opens the brand; its ⋯ menu (in the corner on
    hover) edits it, moves it to another tier or deletes it, and a logo can be dragged onto another
    tier's row (moves show an Undo toast). Known for and Price dropdowns (`FacetFilter`, live
    counts) filter it. **Known for** is one list in two levels (`features/brands/known-for.tsx`):
    the categories (the cores, each with its swatch, in dress order: formal, smart casual, casual,
    street, active, basics, ethnic, footwear, accessories) with their distinctive segments indented
    under them (Linen, Knitwear and Partywear under smart casual; Denim under casual; Gymwear,
    Running, Outdoor… under active). A category (`core[]`) matches every brand good at it, its
    own core or any segment that belongs to it, so Uniqlo (basics) shows under smart casual for its
    linen; a segment (`segment[]`) narrows to that speciality. Segments that are a category by
    another name (Casualwear, Officewear, Streetwear, Ethnicwear, Smart casual, Basics, Footwear,
    Accessories; `coreNamedBy` in `shared/brands/tiers.ts`) fold into it, so each word appears
    once, and old links with them still work. While it's on, the specialities that match come
    first in the text colour and the rest turn grey, in the hover card and the table. Clicking a
    category anywhere on the tab (the table, the hover card, also on My brands) shows the tier list
    filtered to it; clicking it again clears that. Hovering a category's name (there or in the
    filter) says what it means and lists words for what falls under it (`BRAND_CORE_NOTES` in
    `shared/brands/tiers.ts`: smart casual is "Dressed up without a suit: linen, knitwear, polos,
    Oxford shirts, chinos, overshirts, partywear"). Add brand sits in the top bar. A Grid / Table
    switch (`layout=table`, remembered with the filters) shows the same rows as a table instead:
    tier (the same heading and hover, staying in view while its rows scroll), brand (logo and
    name, with its category under the name), price band, **known for** (every speciality as a bullet point, the widest
    column, with the brand's notes as a smaller grey line under them: its buying tips) and **pieces** (one number,
    like the grid's corner count: owned, or the wishlist in violet; the full count on hover). The
    website and the ⋯ menu appear at the row's end on hover (`RowActions`: an open-site icon whose
    tooltip gives the address).
  - **My brands**: brands with pieces, most owned first (then most on the wishlist), as the same
    wall of logos with the same counts, hover card and ⋯ menu. The same Grid / Table switch shows
    them as a table: brand (with its category under the name), tier (the coloured letter; its
    short line and points on hover), price band, known for (with the notes line), **owned** and **wishlist** as two
    number columns, and the website icon and ⋯ menu on hover (spend stays in the hover card).
  - A brand's **core** is what it is at heart, in a word or two (`brandCore`): formal, ethnic,
    footwear, casual (with denim), street, active (with outdoor), smart casual (with linen), basics
    (with innerwear) or accessories. It's stored when curated and otherwise read off the first
    "known for" segment. Each core has a colour token (`--color-core-*` in `styles.css`, light and
    dark): seven hues from the validated categorical palette (red left out, since red means errors)
    and grey for basics; accessories show an outlined square. The colours are checked with the
    dataviz validator and always sit beside their word: in the hover card and the tables, not on
    the logos.
  - A brand's **logo** is a small square kept in the repository with the photos (`logoId`, see
    architecture.md); a brand without one shows its initials in the same square. Logos were
    downloaded once from the icons each brand publishes (its site's app icon or favicon, or its
    iPhone app's icon), never linked to the brand's site, and checked by eye.
  - Brands are edited in `BrandDialog` (name, website, logo, tier, price band, core, known for, notes);
    the segment field suggests the standard segments (`features/brands/brand-labels.ts`) and those
    in use. Brands used by any item can't be deleted.
- Clicking a brand opens `/brands/$brandId`: tier, core, price band and counts in the header, the
  known-for chips and notes, the **Labels and lines** card when the brand has a label guide (see
  below), then every piece of the brand in a grid, owned first and then the
  wishlist (each in category order), with the shared cards-per-row switch (`?density=`), the
  website link and Edit.
- **Brand label guide** (`shared/brands/labels.ts`, the researched data in `label-guides.ts`): what
  each brand's labels, tabs, sub-lines and fabric programmes mean and which mark a better-made
  piece, for Levi's, Zara, H&M, Uniqlo and Snitch so far (researched 13 Dec 2026; the readable
  field guides with every source are in `product/brand-labels/`). H&M's lines carry the owner's own
  grades (Studio premium, Premium Selection high, Divided good, Trend and L.O.G.G. standard,
  Conscious sustainable fast fashion, Basics low; 24 Dec 2026): each line's meaning opens with its
  grade and its worth it follows it. On the brand page, the card has
  the brand's summary, a table of its lines (the strongest four, then "All n lines": line, how to
  spot it, what it is as a word (Quality step, Fabric, Category, Heritage, Collaboration,
  Marketing), worth it (Yes green, Sometimes amber, No muted) and, when any are, how many of the
  owner's pieces are in it), then **What to check** on any piece of the brand and **Hidden
  details** (what article numbers, care labels and tags reveal; three, then "All n details"), each
  with its sources' sites, and a word when it's an interpretation or community knowledge rather
  than the brand's own. A line opens a side panel (`?line=`): what it means, how to spot it, worth
  it, how sure the claim is, whether it's sold in India, the owner's pieces in it and its sources.
  A piece's line is read off its product name, name and tags (`lineOf`, each line's `match`) and
  can be pinned with a `Line` attribute. Brands without a guide show nothing; a researched brand
  that names no lines still gets its summary and checks. Every claim carries the page it came from
  and the day it was checked.

## Weekly planner (logic only, not on screen)

The weekly planner below lives in `shared/stylist/` and is kept for later; no screen shows it now
(the Stylist tab is the outfit generator). Its scoring powers the generator.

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
    line, clean chest, skim the waist, lengthen the leg, relaxed resort feel).
  - The week is assembled greedily (weekend first and calendar order; the better week wins) with
    variety rules: a top once a week, bottoms twice and never on neighbouring days, shoes three
    times, a layer three times, every look at least two pieces different. When the closet is too
    small, the day first looks past used pieces, then bends only the short slot, step by step,
    and says so ("Repeats the white linen trousers…"). Shortages become "This week" gaps with
    the wishlist pieces that would fill them.
- `pairsWellWith(ctx, itemId)` (item detail): complementary slots, scored on saved/worn pairs,
  accents, patterns, shoe–trouser pairing, the fabric map, dress level, shared occasions and
  shared seasons.
- `findGaps(ctx)` (`shared/stylist/gaps.ts`, the planner's older gap finder, unused on screen):
  wishlist pieces that complete saved outfits, slots with nothing owned, seasons without an owned
  top, bottoms or shoes, and occasions missing a slot.

## Scores

Scores out of 10 in `shared/scores/`, each a weighted average of fixed parameters (0..1 each)
with a one-line note. Only the number shows (`ScoreBadge` in `common/score-badge.tsx`, e.g.
`7.3/10`); clicking it opens the breakdown in a modal (closed by clicking outside, Escape or
the X), heaviest parameters first, two columns when there are more than ten, leaving out
parameters with nothing to judge yet. Weights are fixed in code; the outfit star rating plays no
part.

- **Look** (`look-score.ts`, per trip look): colour 15, silhouette and proportion 15, texture 12,
  occasion and dress level 12, weather 10, personal taste 10 (from save / wear / skip feedback;
  left out until there is some), fit 8, quality 7, footwear 6, pattern 5. The first eight come
  from the stylist's own `scoreLook` (unchanged), mapped from signed totals to 0..1. The occasion
  is read off the look's words (row label, look label, and the row's dress code when it holds
  one look or is labelled): party / club, casino / dinner, trek / waterfall, beach / kayaking,
  smart casual, night. A look without shoes is capped at 5, without a top or bottoms at 4.
- **Day** (`trip-score.ts`): look quality 70, activity fit 15 (water days want shorts or
  quick-dry cloth and sandals, trails want grip, casinos and clubs closed shoes, long trousers
  and a collar), day-to-night flow 10 (pieces carried between the day's looks), ready to wear 5
  (owned share). A day with no outfit is capped at 4.
- **Trip**: look quality 25, variety 15, volume (packing: pieces per look, pairs of shoes, heavy
  cloth) 15, mix and match 10, dress-code coverage 10, climate fit 10, ready to wear 10, care on
  the go 5. A trip's optional `climate` overrides the calendar season everywhere in its scores.
- **Colour combination** (`palette-score.ts`, each palette on the Stylist page): shoulder lift 15
  (the top 0.3–0.45 lighter than the bottoms is best; one tone top to bottom 0.6, or 0.7 under a
  lighter layer that brings light to the shoulders; a jacket bridging a bigger gap 0.8), leg line 15
  (shoes against the trousers; white sneakers under mid-tone jeans about 0.4), colour harmony 15
  (one accent on neutrals best, warm earthy palettes a little more), occasion fit 15 (deep for
  evenings, light in the sun, quiet for work, a festive colour for weddings, dark bottoms for the
  gym, trails and the monsoon, no suede in the rain, deep tones in winter, a bright top for
  running), in your closet 12 (the same kind of piece in that colour, read off the name: a kurta for
  a kurta, loafers for loafers; owned counts fully, on the wishlist half, and the note names the
  owner's pieces), slimming column 10 (the layer against the top; left out without a layer),
  flatters the build 10 (the fabric map's body effect, the cloth read off each piece's name) and
  Indian climate 8 (breathability; warmth instead for winter palettes and on a cold day). The
  palette is scored as worn in the weather picked on the Colours view, so a layer left off in the
  heat doesn't count.
- **Wardrobe** (`wardrobe-score.ts`, Stats toolbar, owned or with the wishlist; the hint shows
  the other): essentials 12 (`essentialsCoverage`, must 3 / should 2 / could 1), versatility 12,
  flatters the build 10, balance 8, colour cohesion 8, season coverage 8, occasion coverage 8
  (judged on the pieces, since occasion tags are sparse), quality 8, few duplicates 5 (a spare is
  fine), in rotation 5, basics and statements 4, Indian climate 4, brand spread 3, shoes for every
  level 3, easy care 3, comfort 3, coherent style 3, wear evenness 2, outfit variety 2. The wear
  habits count after two weeks of logged wears. Prices never count.

## Trips

- `/trips` lists trips in two groups, **Upcoming** (soonest first, including one under way) and
  **Past** (newest first); the headings show only when both have trips, and there's no count
  line. Each card's header has the name, destination, dates and the weather to dress for, when
  it is (`tripStatus`: "In 19 days", "Tomorrow", or "Day 2 of 6" in green while it's on) and the
  trip score; the header opens the trip. An upcoming trip's card is its **itinerary at a glance**:
  a table with a row per date (Day and Night rows merged, as on the timeline) giving the date,
  the plan (places, with the dress code below), the looks by name and the day score (left out
  while none of the day's looks has an outfit). A look without an outfit is grey with "No
  outfit"; a better look the stylist found shows its gain in green ("+0.7 better look", or "Look
  found" for a look with no outfit), hidden on the read-only copy. Each row opens that day's page;
  while the trip is on, today's row is highlighted with a Today badge. A past trip's card is
  only its header.
- `/trips/$tripId` is one **timeline** of what to wear: the trip's notes, then one row per date
  (Day and Night rows of a date merge; `tripDays` in `features/trips/trip-utils.ts`). Each row has
  the date (linking to the day) and the day score, then each part of the day: its label, places,
  dress code and vibe across the row, and that part's looks below, three to a row. Each look shows
  its collage beside its name, score and pieces (owned in the text colour, wishlist pieces in grey,
  with one line above the timeline saying so, since most pieces have no photo yet and the collage
  alone can't tell them apart), plus "+0.8 better look" when the stylist has one. A look opens the
  day page scrolled to it (`#look-<row>-<look>`, `lookAnchor`); a look without an outfit shows a
  dashed "No outfit". While the trip is on, today's row carries a Today badge and the page opens
  scrolled to it. The subtitle adds the weather and when the trip is.
- Scores: the trip page header shows the trip score and the timeline each day's and look's score;
  the day page shows the day score, one per day in its day strip and one per look (see Scores).
- **Better looks** (`shared/scores/trip-upgrades.ts`) are re-analysed whenever the data changes:
  for each look the stylist searches the closet and wishlist for its occasion again and proposes
  the best combination when it scores at least 0.5 higher (or any good one for a look with no
  outfit). A proposal must dress every activity the look or its day's places mention at least as
  well (water, trail, venue), never repeats a top another look wears or is proposed, and keeps
  the look's cap and sunglasses. Proposals are never applied on their own, since look notes name
  pieces: the day page shows "A better look" under the look (pieces, score, In / Out, Use this
  look), the timeline shows the possible gain under the look (+1.0), the trips list counts them,
  and the trip header has Update n looks. Applying
  rewrites the look's outfit (or creates one and points the look at it when the outfit is shared
  or missing), with Undo, and rewrites the look's note (it named the old pieces) from the new
  pieces and the strongest reason. New proposals can follow, since swapped-out tops become free.
- Clicking a day opens `/trips/$tripId/$date`. A **day strip** under the header lists every date
  of the trip with its day score (the current one pressed; ← and → step through them). Each part
  of the day then shows its places, dress code and vibe right above its looks (a look named like
  its part, such as a lone Day look under Day, isn't named twice), one row per look comparing **From your closet** (its collage linking to the
  outfit, pieces with a Wishlist badge on wishlist ones, note, Change outfit and Edit note, and
  any better look) with the
  **Stylist's pick** (the look's `ideal`: what a top stylist would curate for that plan with no
  budget, each piece with a colour swatch, brand, cloth and hex, and a note). Both sides have a
  score and an image prompt. The stylist's pieces become stand-in items
  (`shared/scores/ideal-look.ts`, premium tier, category matched by name) and are scored by the same
  look scorer (`itemScorer`), counted as tagged for the look's occasion and weather and without
  personal taste, so the two numbers compare fairly.
  A look's note is edited in place (Edit note, or Add a note): Save keeps it with Undo, Escape
  cancels, ⌘Enter saves, and **Write from the pieces** fills the box with the pieces and the look
  score's strongest reason (the same note Use this look writes), for notes that still name
  pieces the outfit no longer has. The subtitle is the trip's name, plus Today on today's date.
  The Goa trip's picks were curated by Claude on 3 Dec 2026 to the styling brief (Loro Piana, Brunello Cucinelli, Zegna, Orlebar Brown, Hermès, Gucci, Saint Laurent, Arc'teryx…); each beats its closet look by 0.1 to 1.2.
- Prompt generation (wand icon, `features/trips/look-prompt.ts`, built and copied with
  `common/image-prompt.ts`): "Copy collage prompt" on the trip and "Copy day prompt" on a day lay
  the looks out in two columns, one row per look in day order: the outfit from his closet on the
  left, the stylist's pick on the right, each piece listed the same way and each panel captioned (a
  trip with no stylist's picks keeps the one-panel-per-look collage). Each look also has a button
  per side (the stylist's prompt names each piece's brand and says it's dressed by a top stylist
  with no budget).
- Looks point at saved outfits; edit their pieces in the outfit builder. The Goa trip's 11 outfits
  (tagged `goa`) were deleted with the other seeded outfits on 1 Dec 2026 and recreated the same
  day from `data/archive/db.backup-v4.json`, one per look, day by day. Trips are edited in the app (`features/trips/trip-edits.ts`, every change with Undo):
  New trip on the list and Edit trip in the trip page's menu (name, destination, dates, the
  weather to dress for, notes; dates make one row per day with a Day look, and narrowing them says
  how many planned days go), Delete trip (its outfits stay), Edit day on a day page (each part's
  label, dress code, places, vibe and look names; add a part such as Night, or a look), and a
  look's Change outfit (a saved outfit, or Pick pieces, which edits the look's own outfit or makes
  one when it's shared). Wishlist pieces in a look carry a Wishlist badge. Pieces in prompts are listed as
  category, brand, product name, article number, colour, fit and fabric (from the fabric map),
  then the piece's product page when it has one, with a line asking the model to open each page
  and match that exact product (going by the description when a page won't open). The Stylist's
  look and collage prompts share this (`pieceLine` in `common/image-prompt.ts`); the stylist's
  picks have no pages, so only the closet's pieces carry links.

## Request item (wishlist research by Claude)

- The Wishlist's top bar has **Request item** (and **Requests** once there are some, with what's
  researching or waiting for review). The form takes a sentence plus tags: piece, budget per
  piece, occasions, fabric, season, colour, and under More details brands to try, pieces it must
  go with, fit, pattern, sleeve, quality tier, where to shop and how many options (3–8). It
  previews the exact prompt, which also carries the owner's profile and brand tier list (S, A+ and A
  brands preferred, then B+; C only when nothing better fits).
- On submit the server builds the prompt (`shared/requests/prompt.ts`: tagged sections for the
  request, the wearer and styling aims, the physique and goals from My profile, what's already
  owned, sourcing rules and the answer's shape) and queues it; Claude Code researches it headless
  (see architecture.md). It usually takes 2–10 minutes; the pages poll every 5 s meanwhile.
- `/requests` lists them (status, tags, progress); `/requests/$requestId` shows Claude's summary
  and the suggestions (photo, name, brand, price, why, retailer link) with **Add to wishlist**
  (creates the item with its photos, category, colours, materials, fit, seasons, the request's
  occasions, the owner's size for that kind of piece and the brand, added when new) and **Skip**.
  **Find more** researches again past the earlier suggestions; added ones stay. Products whose
  pages wouldn't open are marked "Unverified:" in their why.

## Add from a bill (pieces bought in store, read by Claude)

- The closet's top bar has a receipt icon, **Add from a bill** (also in ⌘K, and
  `/closet?open=bill`): drop or browse a shop's bill, as a PDF or photos of a paper bill (up to
  ten files), and **Read the bill**. The dialog says the bill itself isn't kept.
- The server keeps the upload in the system's temporary folder, never in `data/` (the bill has
  the owner's name, phone and payment, and the repository is public), turns it into page images
  (PDFs through macOS's PDFKit, `server/bills/render-pdf.swift`, compiled once; photos through
  sharp) and queues it for the same runner as item requests. Claude Code reads the pages and
  finds each piece online by its code, the brand's India site first, then Myntra, Amazon.in,
  Flipkart and AJIO (`shared/bills/prompt.ts`), never a similar product or another colour: a
  piece it can't find keeps its line from the bill (name, code, size, price) with a note and no
  photos. The answer has no field for anything personal (`shared/bills/reading.ts`). Once read,
  the bill's files are deleted; a failed bill keeps them for **Try again**. It usually takes 3–10
  minutes (the Snitch bill of seven pieces: 4.5 minutes, $1.18).
- `/bills/$billId` shows the store and month, Claude's summary and a card per piece (photo, name,
  brand, size, listed price, the product name when it says more than the name, the product link
  or Claude's note) with **Add to closet** (an owned item with the bill's month as `purchasedAt`,
  the size on the bill, the listed price before discounts, quantity, code, category, colours,
  materials, fit, seasons and photos; the brand is added when new) and **Skip**. **Add all n**
  adds every open piece at once. A piece whose code matches a wishlist piece (case and a size
  at the end ignored, `shared/bills/matching.ts`) says "On your wishlist" and offers **Mark as
  bought**, which moves that piece to the closet with the bill's month and size and fills its
  missing code, link and photos; one that matches an owned piece says "Already in your closet"
  and offers **Add anyway**. A piece without a category asks for one first.
- `/bills` lists them (store, month, progress, status); the closet's top bar links to it while
  a bill is being read or has pieces to review ("Bills · 2 to review"), and ⌘K always does.
  Deleting a bill (with Undo) keeps the pieces it added. Bills aren't exported to the read-only
  copy.

## My profile

- `/profile` (the last tab) has three tabs in its toolbar (`?view=`): **Measurements** (`body`,
  the default), **Sizes** (`clothes`) and **Physique** (`physique`), all one form (switching keeps edits). Unsaved changes show a badge beside
  Save; Cmd/Ctrl+S saves and leaving asks first. When the saved profile changes outside the page
  (through the API) and nothing is unsaved, the form takes the new values.
- **Targets are locked.** Every Target value (body, composition, clothes and sizes) shows as plain
  text, and the target clothes don't recompute, until **Unlock targets** in the top bar
  (Measurements, Sizes). Unlocked, they're fields again and the clothes recompute as below;
  **Lock targets** or saving locks them again, and the page always opens locked (the lock is not
  stored). The read-only copy is always locked.
- **Measurements**: **Goal**, the target as a reminder in the owner's words, shown as text with
  Edit (a textarea until Done; saved with the rest), then the headline figures now → target with
  the distance to go as the Change badges colour it: weight, body fat, chest, navel waist,
  shoulder to waist and the body shape at the target (figures already on target are left out).
  Below it, two cards side by side, each a table of Now, Target and Change: **Body** (with the
  month measured in its header): height in cm (feet and inches beside the unit), weight, body
  fat, shoulder width and girth, chest, waist at the navel and at the pelvis, hips, neck, upper
  arm and forearm flexed and relaxed, thigh, calf and inseam in inches (height and inseam have no
  target); **Composition**, the smart-scale report: fat mass (worked out from weight and body
  fat), lean and muscle mass, skeletal muscle, subcutaneous and visceral fat, protein, hydration,
  bone, BMR, metabolic age, mineral salt, obesity degree, standard and best visual weight, the
  three controls and age (no target), all 20 always shown (the owner wants every reading in
  view). The body shape is worked out from the girths (`shared/profile/shape.ts`).
- **Sizes**: three cards, **Tops** (size, chest, shoulder, length, sleeve),
  **Trousers** (size in UK inches with the EU size beside it, waist, waist up to, hip, inseam)
  and **Shoes** (UK size, foot length cm), each a table of Now and Target. Empty sizes and target
  clothes values are prefilled from the body when the page opens, and while the targets are
  unlocked they recompute whenever a body measurement, a target, a current clothes measurement or
  a current size changes: each garment measurement moves with the body under it (today's ease
  kept) and the sizes follow. Saved with Save and committed with the rest of the data, by the
  owner's choice. The proportions use the navel waist; trouser sizes and garment waists follow
  the pelvis waist.
- The target is 82 kg at 15 % body fat at 179.5 cm (set 7 Dec 2026): fat 12.3 kg, lean mass
  69.7 kg (FFMI 21.6, BMI 25.4). The scale readings are the July report scaled to it: muscle,
  skeletal muscle, protein, water, bone and mineral by lean mass, subcutaneous and visceral fat by
  fat, BMR by Katch–McArdle (370 + 21.6 × lean mass, which matches the report), obesity degree by
  weight for height (about 21 % at 82 kg whatever the body fat), the controls against the
  standard weight and fat; standard and best visual weight depend on height only. The target
  clothes and sizes come from the app's own rules (top XXL by the ease worn today, trousers UK
  30).
- **Physique** fits one screen: two figure cards on the left, Now and Target, each with its
  weight and body fat (`features/profile/body-figure.tsx`, front view drawn to scale from the
  Body table, typical values filling gaps): deltoid width from the shoulder width or girth,
  chest, the navel and pelvis waists (the belly shows), hips, thigh, calf, relaxed upper arm and
  forearm; chest, ab and deltoid definition appears as body fat drops below about 22 %. The
  Target figure carries the sides of today's torso as a dashed line (legend "Now"), so the
  narrower shoulders and wider waist of now read against the target; it goes while the figures
  wear clothes. On the right, **Proportions** (Now, Target and the aim, each value coloured by
  its distance from the aim's range like the Body table's changes: on target green, within 10 %
  amber, further orange; ratios to two decimals, BMI to one), then **Outfit**, whose switch
  dresses both figures in a saved outfit or a chosen top, layer, bottoms and shoes (labels beside
  the pickers; their colours, fits, sleeves and lengths). The clothes follow the body under them: shoulder
  seams on the deltoids, the chest plus the fit's room, then a little drape from chest to waist
  (5 % of the step for slim, 15 % regular, 35 % relaxed; boxy and oversized hang straight from the
  chest), so the target's broader chest and narrower waist show through the outfit. A target navel
  waist without a pelvis waist moves the pelvis waist by a third as much for the trousers. Targets are set only in the Body table's Target
  column. Proportions follow the owner's golden-aesthetic rules (`shared/profile/proportions.ts`):
  shoulder to waist ~1.6 (girths; by width when the shoulder girth isn't measured), chest to
  waist 1.3–1.4, waist 43–45 % of height, thigh to waist 0.70–0.75, arm = calf = neck, plus BMI
  and leg to height; every rule either column has gets a row.
- Item research uses the profile (sizes for the suggestions, physique and goals in the prompt).

## Seed data

`data/db.json` was seeded from the owner's "Capsule Wardrobe – Zara · Uniqlo · H&M (India)" sheet
(wishlist, brands, outfits) and shoe list, and has been curated since (see catalog-curation.md).
