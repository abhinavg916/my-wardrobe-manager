# Catalog curation

How wardrobe data gets into Closetmate, so every item looks and reads the same.

## Finding products

1. Start with the brand's official India site.
2. If it isn't there, or has no usable photo (discontinued, not listed, page unreadable), look on
   **Myntra, Amazon.in, Nykaa (Nykaa Fashion, Nykaa Man), AJIO and Flipkart**. Use the product id
   only, never order or tracking parameters from the owner's links.
3. Then a **Google search**: results, or image results, that lead to a page showing the exact
   product, which is then read like any other.
4. If the product still can't be found in the owner's colourway and version, leave it without
   photos: the app shows its "No photo" placeholder. Never use a stand-in, whether another
   product (no Uniqlo basics in place of a graphic tee) or the same product in another colour.

- Read product pages like a browser (headless Chrome): Zara exposes `window.zara.viewPayload`,
  Myntra `window.__myx`. Don't call retailers' private APIs with made-up headers.
- Amazon hides out-of-stock listings from search, even with "include out of stock". Read the
  brand's Amazon store product lists instead (they stop at 500 per list, alphabetically).
- Uniqlo photos come from the public image CDN by product and colour code
  (`ingoods_{colour}_{product}_3x4.jpg`).
- **Check shades in the photos.** Retailer colour names and hex codes are unreliable (Zara has
  sold a grey-blue as "Light blue" and a near-black as "Navy blue").
- For core essentials, skip unbranded marketplace stretch denim and other low-rated items.

## Photos

- **The cover (first photo) is the plain product shot** (Zara's `plain` media, `…-e1`; PUMA's side
  view; Myntra's first image), so items can be compared at a glance in the grid.
- After it, up to three model/detail shots for the detail page.
- Photos are downloaded and uploaded through `POST /api/images` (webp, 1200px + 300px thumb).
  **Always keep them in the repository** (`data/images`, committed with the data), never as a
  link to the retailer's image: products get discontinued and their pages and photos go away,
  and the closet should still show every piece.

## Item fields

| Field                        | Convention                                                                                                                                                                      |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`                       | Short: colour + garment, plus the fit when it disambiguates ("Black regular jeans")                                                                                             |
| `productName`                | The retailer's product name in title case                                                                                                                                       |
| `articleNo`                  | Zara `model/quality/colour` (`0774/360/802`); Uniqlo `product-colour` (`455365-09`); PUMA `style-colourway` (`403701-01`); Deployed model (`D-552BT`)                           |
| `link`                       | Product page (Uniqlo with `?colorDisplayCode=`), never an order link                                                                                                            |
| `colors`                     | First is the main colour; hex picked from the photo                                                                                                                             |
| `materials`, `notes`         | From the composition label; notes summarise fabric and construction                                                                                                             |
| `price`                      | The retailer's listed price (sale prices aren't tracked)                                                                                                                        |
| `purchasedAt`                | Month and year only, when known                                                                                                                                                 |
| `size`                       | The owner's sizes: tops **L**, bottoms **EU 42 (UK 32)**, shoes **UK 10**                                                                                                       |
| `seasons`                    | Every season the fabric suits (see below)                                                                                                                                       |
| `attributes` for the stylist | `Neckline`, `Rise`, `Leg`, `Length`, `Weight`, `Stripes`, `Formality` (1–5), `Fabric` (a textile) or `Line` (a brand line from the label guide) when the derived value is wrong |

## Seasons

Pick by fabric first, then garment type; several seasons are normal.

| Fabric / piece                                                 | Seasons                         |
| -------------------------------------------------------------- | ------------------------------- |
| Cotton tees (short sleeve), sneakers, sports shoes, innerwear  | all five                        |
| Linen, seersucker, short-sleeve shirts, non-denim shorts, swim | spring, summer, monsoon, autumn |
| Sandals, caps                                                  | spring, summer, monsoon, autumn |
| Knit polos (short sleeve), light/white denim, cotton-hemp      | spring, summer, autumn          |
| Long-sleeve shirts, chinos, leather shoes, suede sneakers      | spring, summer, autumn, winter  |
| Mid/dark denim, cotton knits, long-sleeve tees, overshirts     | spring, autumn, winter          |
| Boots (suede and leather)                                      | spring, autumn, winter          |
| Wool, leather/suede jackets, bombers, beanies                  | autumn, winter                  |

## Brands

- **Tier** (`rank`) is the owner's own ranking, S best and E worst: S rebuy without thinking
  (natural fibres, fits that stay true, built to last, core essentials), A+ rebuy after a fit check
  (close to S in what it makes, held back by one thing: price, a narrower range or fits that change
  by season), A trusted specialists (excellent at one thing, worth the price, consistent sizing), B+
  reliable for its speciality (a notch below A; check each piece), B good for a specific need, C budget
  and occasional, D only if nothing else (synthetic-heavy, inconsistent sizing, inflated MRPs,
  merch) and E avoid (closed or unverifiable stores, authenticity concerns). The points live in
  `shared/brands/tiers.ts` and show on hover. The first ranks were drafted by Claude from each
  brand's reputation and the owner's style; the owner moves brands from the tier list's menu.
- **Core** (`core`): the one or two words the brand is at heart, from a fixed list (formal, ethnic,
  footwear, casual, street, active, smart casual, basics, accessories); denim counts as casual,
  outdoor as active, linen as smart casual, innerwear as basics. Left empty, it's read off the first
  "known for" segment.
- **Price band**, from the core men's range at full price in India:

  | Band    | Tees / shirts               | Footwear      | Ethnic sets   |
  | ------- | --------------------------- | ------------- | ------------- |
  | Value   | < ₹700 / < ₹1,500           | < ₹2,500      | < ₹2,000      |
  | Mid     | ₹700–1,500 / ₹1,500–3,000   | ₹2,500–6,000  | ₹2,000–6,000  |
  | Premium | ₹1,500–4,000 / ₹3,000–7,000 | ₹6,000–15,000 | ₹6,000–20,000 |
  | Luxury  | above                       | > ₹15,000     | > ₹20,000     |

- **Known for**: one entry per thing the brand is genuinely good at. The segment comes from the
  standard list (Basics, Casualwear, Smart casual, Officewear, Denim, Linen, Knitwear, Graphic
  tees, Streetwear, Partywear, Ethnicwear, Sportswear, Gymwear, Running, Outdoor, Footwear,
  Innerwear, Loungewear, Travel); the specialty is a short phrase ("Supima cotton tees",
  "Running shoes"). Most important first. Every entry has a specialty that names the pieces: a
  fabric, cut, model or line ("Samba and Gazelle sneakers", "Italian-made jeans"). Leave out
  price words (budget, affordable, premium, discounted: the price band says it) and words that
  fit any brand (minimal, trend-led, designer, quiet luxury). Skip a bare segment ("Travel",
  "Footwear", "Formal") that adds nothing to the category under the brand's name.
- **Website**: the brand's India homepage, without tracking parameters.

## When something on the wishlist is bought

Add the bought piece as owned. If a wishlist entry is the same or a close piece, ask the owner;
the usual answer is to swap the owned piece into that entry's outfits and delete the wishlist
entry.

## Curated sets so far

- **Zara straight-leg jeans** (rigid 100% cotton, mid-waist): owned black ripped, grey, acid-wash
  grey, white; wishlist light blue → raw indigo, and two ripped blues.
- **Zara regular-fit jeans** (slimmer straight leg): black, white, chocolate, blues; beige has no
  regular fit, so a straight-leg cotton-hemp pair stands in.
- **Zara tops** (natural fibres, regular fit, pair with every denim): white and sky-blue Oxford
  button-downs; white, navy, light beige and olive linen button-downs; navy, ecru and chocolate
  knit polos; ecru, navy and camel zip polos; navy and ecru crew-necks, grey marl V-neck, charcoal
  wool; a white waffle long-sleeve tee.
- **Zara resort / summer** (regular, straight or boxy fits): navy and taupe boxy linen polos, sand
  and black open-knit polos, a white open-collar knit polo, a sky-blue knit polo, a navy seersucker
  tee and a navy-stripe seersucker camp shirt; linen Bermudas (light beige, navy), linen trousers
  (light beige, navy), stone and sage drawstring trousers, light blue and ecru denim Bermudas, and
  navy seersucker swim trunks.
- **Zara party / date nights** (regular or straight fits only): black, chocolate and ecru
  long-sleeve wool knit polos, a black henley tee, a near-black camp-collar shirt; black and
  anthracite wool trousers, black and taupe-grey pleated chinos, dark brown straight-leg trousers.
  Zara's black shirts are relaxed fits right now, so none made the cut.
- **Uniqlo Supima Cotton Crew Neck tee** (`455365`) as the layering base: white 00, black 09,
  navy 69, grey 04, beige 31, grey-green 07.
- **Deployed** (formerly Aero Armour; deployed.store) armed-forces graphic tees: 32 owned. Nine
  are matched to their listings (Amazon, or the brand's own shop for Para Troopers Special Edition):
  Signature LuxeSoft cotton, 180 GSM, regular fit, with the front and back shots. The rest have no
  listing to be found and show the "No photo" placeholder. Unsure: Panther (only a navy photo),
  EME (only a polo), No More Withdrawals and 10 Para SF (only full sleeve), Balidan (two
  candidates on the brand shop) and NSG (a ₹999 Tencel tee on the brand shop).
