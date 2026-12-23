/**
 * The researched label guides (see labels.ts for the shapes). Researched on 13 Dec 2026 by one
 * Claude research agent per brand, from the brands' own pages first; the readable field guides,
 * with every source, are in product/brand-labels/. Add a brand by researching it the same way.
 * H&M's lines carry the owner's own quality grades (24 Dec 2026): each `means` opens with the
 * grade and `worthIt` follows it, even where the research reads a line differently.
 */
import type { BrandGuide } from './labels.ts'

export const LABEL_GUIDES: readonly BrandGuide[] = [
  {
    brand: 'Zara',
    system: 'partial',
    summary:
      "No documented quality tiers, but named collections show on each product page. For better essentials look for the 'Origins special collection' tag (selvedge or Italian denim, cashmere, Supima, Manteco); Studio and collabs are design-led.",
    lines: [
      {
        name: 'Zara Origins',
        kind: 'quality',
        spot: "'Origins special collection' under the name on the product page; some names say ORIGINS",
        means:
          "Zara's elevated essentials line since 2021: selvedge and Italian denim, cashmere, Manteco wool, Supima, cotton-hemp, from traceable suppliers. Priced above the main line.",
        worthIt: 'yes',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: 'Zara India: Origins collection',
            url: 'https://www.zara.com/in/en/origins-collection-l4661.html',
            checked: '2026-12-13',
          },
          {
            label: 'Zara India: Straight-Leg Jeans 3991/345 (Origins)',
            url: 'https://www.zara.com/in/en/straight-leg-jeans-p03991345.html',
            checked: '2026-12-13',
          },
          {
            label: 'FashionUnited: Zara launches Origins and Athleticz (2021)',
            url: 'https://fashionunited.de/nachrichten/mode/zara-lanciert-zwei-neue-linien/2021092842941',
            checked: '2026-12-13',
          },
        ],
        match: /\borigins\b/i,
      },
      {
        name: 'Supima',
        kind: 'fabric',
        spot: "'SUPIMA®' in the product name",
        means:
          'Licensed American-grown long-staple Pima cotton. On zara.com/in it shows on Origins tees (₹3,950).',
        worthIt: 'yes',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: 'Zara India: Origins collection',
            url: 'https://www.zara.com/in/en/origins-collection-l4661.html',
            checked: '2026-12-13',
          },
          {
            label: 'Wikipedia: Supima',
            url: 'https://en.wikipedia.org/wiki/Supima',
            checked: '2026-12-13',
          },
        ],
        match: /\bsupima\b/i,
      },
      {
        name: 'Daily A+',
        kind: 'category',
        spot: "'A+' badge on listing cards; 'Special Daily A+ collection' on the product page",
        means:
          "A men's special edition of everyday staples. Zara makes no quality claim, but one A+ jean is made in Italy at ₹6,550, over twice the main-line pair.",
        worthIt: 'sometimes',
        inIndia: true,
        confidence: 'interpretation',
        sources: [
          {
            label: 'Zara India: Daily A+',
            url: 'https://www.zara.com/in/en/man-special-collection-l16433.html',
            checked: '2026-12-13',
          },
          {
            label: 'Zara UK: Regular Fit Jeans 5155/300 (Daily A+, made in Italy)',
            url: 'https://www.zara.com/uk/en/straight-leg-jeans-p05155300.html',
            checked: '2026-12-13',
          },
        ],
      },
      {
        name: 'Zara Studio',
        kind: 'quality',
        spot: 'In the Studio collection menu; seasonal pieces with pleats, embroidery, crochet or oversized cuts',
        means:
          "Zara calls Studio its 'most elevated collections', made with stylist Karl Templer: texture and construction over basics. Cuts are often wide or oversized.",
        worthIt: 'sometimes',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: 'Zara press: Spring/Summer 2026 Studio collection',
            url: 'https://fashionunited.com/press/fashion/zara-spring-summer-2026-studio-collection/2026032071297',
            checked: '2026-12-13',
          },
          {
            label: 'Zara India: Zara Studio',
            url: 'https://www.zara.com/in/en/man-studio-collection-l5163.html',
            checked: '2026-12-13',
          },
        ],
      },
      {
        name: 'Manteco',
        kind: 'fabric',
        spot: "'MANTECO®' in the product name",
        means:
          'Wool cloth from Manteco, an Italian mill (since 1943). The wool share varies (90% wool and cashmere on one jacket, 36% on a fleece), so read the label.',
        worthIt: 'sometimes',
        inIndia: true,
        confidence: 'verified',
        sources: [
          { label: 'Manteco', url: 'https://manteco.com/', checked: '2026-12-13' },
          {
            label: 'Zara India: Origins collection (Manteco anorak)',
            url: 'https://www.zara.com/in/en/origins-collection-l4661.html',
            checked: '2026-12-13',
          },
          {
            label: 'Zara Mexico: Manteco wool fleece jacket',
            url: 'https://www.zara.com/mx/en/manteco--wool-fleece-jacket-p04231314.html',
            checked: '2026-12-13',
          },
        ],
        match: /\bmanteco\b/i,
      },
      {
        name: 'Designer collaborations',
        kind: 'collaboration',
        spot: "'Designer x Zara' or 'for Zara' in the product name; a 'Special collection' tag",
        means:
          'Limited capsules with outside designers (Aaron Levine, Harry Lambert, Ludovic de Saint Sernin, Studio Nicholson). Priced above the main line; make not documented.',
        worthIt: 'sometimes',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: 'Zara India: Aaron Levine x Zara',
            url: 'https://www.zara.com/in/en/man-aaron-levine-collection-l17772.html',
            checked: '2026-12-13',
          },
          {
            label: 'FashionUnited: Zara and Ludovic de Saint Sernin',
            url: 'https://fashionunited.com/news/fashion/zara-confirms-fashion-house-strategy-through-collaboration-with-ludovic-de-saint-sernin/2025111269126',
            checked: '2026-12-13',
          },
          {
            label: 'FashionUnited India: Zara and Studio Nicholson',
            url: 'https://fashionunited.in/news/fashion/zara-collaborates-with-studio-nicholson/2022091236241',
            checked: '2026-12-13',
          },
        ],
        match: /\b(?:x|for)\s+zara\b/i,
      },
      {
        name: 'Limited edition',
        kind: 'marketing',
        spot: "'LIMITED EDITION' in the product name",
        means:
          "A small run with no documented make standard. The same model and quality is 'Limited Edition' in the US and Daily A+ in the UK, so it's a label, not a tier.",
        worthIt: 'sometimes',
        inIndia: true,
        confidence: 'interpretation',
        sources: [
          {
            label: 'Zara India: Limited edition denim set',
            url: 'https://www.zara.com/in/en/limited-edition-denim-set-pT9129304862.html',
            checked: '2026-12-13',
          },
          {
            label: 'Zara US: Straight Ankle Fit Limited Edition Jeans 5155/300',
            url: 'https://www.zara.com/us/en/straight-ankle-fit-limited-edition-jeans-p05155300.html',
            checked: '2026-12-13',
          },
        ],
        match: /\blimited edition\b/i,
      },
      {
        name: 'Basics',
        kind: 'category',
        spot: 'The Basics section in each category menu (tees, jeans, knitwear)',
        means:
          "Zara's plainest, cheapest pieces: a basic tee from ₹950, basic straight-leg jeans ₹2,550–2,950. A floor, not a step up.",
        worthIt: 'no',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: 'Zara India: Basics',
            url: 'https://www.zara.com/in/en/man-basics-l587.html',
            checked: '2026-12-13',
          },
          {
            label: 'Zara India: Basics T-shirts',
            url: 'https://www.zara.com/in/en/man-tshirts-basics-l856.html',
            checked: '2026-12-13',
          },
        ],
      },
      {
        name: 'Zara Athleticz',
        kind: 'category',
        spot: "The Athleticz menu; 'technical' in the product name",
        means:
          'Zara Man sportswear since 2021 (running, training, outdoor) in technical synthetics. Fine for the gym, not for everyday wear.',
        worthIt: 'no',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: 'Zara India: Zara Athleticz',
            url: 'https://www.zara.com/in/en/zara-athleticz-l4651.html',
            checked: '2026-12-13',
          },
          {
            label: 'FashionUnited: Zara launches Origins and Athleticz (2021)',
            url: 'https://fashionunited.de/nachrichten/mode/zara-lanciert-zwei-neue-linien/2021092842941',
            checked: '2026-12-13',
          },
        ],
      },
      {
        name: 'Join Life',
        kind: 'marketing',
        spot: 'A green Join Life tag or note, on pre-2023 stock only',
        means:
          "Inditex's lower-impact materials label (2015). Dropped from garments in 2023 and kept as an internal standard; it never described the make.",
        worthIt: 'no',
        inIndia: false,
        confidence: 'interpretation',
        sources: [
          {
            label: 'TheIndustry.fashion: Inditex discontinues Join Life',
            url: 'https://www.theindustry.fashion/inditex-discontinues-join-life-sustainability-indicator-as-it-is-deemed-no-longer-necessary/',
            checked: '2026-12-13',
          },
        ],
      },
    ],
    checks: [
      'Look under the name for a collection tag: Origins, Daily A+ or a designer special collection.',
      'Read the composition: 100% linen, cotton or wool; skip polyester blends for the heat.',
      'When two pieces share a name but not a price, compare labels: the dearer has other cloth or make.',
      'Search the model and quality digits on zara.com/in to see every colour of one piece.',
      'Ignore neck-label colours and tag symbols: Zara documents no meaning for them.',
    ],
    hidden: [
      {
        what: 'Article number (model/quality/colour)',
        means:
          "Inditex's own product unit, e.g. 0774/360/802. The last part is the colour: every colourway of a piece shares the first seven digits.",
        confidence: 'verified',
        sources: [
          {
            label: 'Inditex: Physical Testing Requirements 2023',
            url: 'https://www.inditex.com/itxcomweb/api/media/b34285d7-f154-4314-be8e-3cc4ea855b04/inditex_physical_testing_requirements.pdf',
            checked: '2026-12-13',
          },
          {
            label: 'Zara India: Straight-Leg Jeans 3991/345',
            url: 'https://www.zara.com/in/en/straight-leg-jeans-p03991345.html',
            checked: '2026-12-13',
          },
        ],
      },
      {
        what: 'Article number, middle part (quality)',
        means:
          'Marks the cloth or finish version of a model, not a fibre code: 1063/320 is a 100% linen shirt, 1063/439 linen-cotton; 4470/350 jeans cost ₹2,950, 4470/352 ₹5,550.',
        confidence: 'interpretation',
        sources: [
          {
            label: 'Zara US: Regular Fit 100% Linen Shirt 1063/320',
            url: 'https://www.zara.com/us/en/regular-fit-100-linen-shirt-p01063320.html',
            checked: '2026-12-13',
          },
          {
            label: 'Zara Ireland: Regular Fit Linen-Cotton Shirt 1063/439',
            url: 'https://www.zara.com/ie/en/regular-fit-linen-cotton-shirt-p01063439.html',
            checked: '2026-12-13',
          },
          {
            label: 'Zara India: Regular Fit Jeans 4470/352',
            url: 'https://www.zara.com/in/en/regular-fit-jeans-p04470352.html',
            checked: '2026-12-13',
          },
        ],
      },
      {
        what: 'Product page id',
        means:
          'zara.com URLs carry p0 + model + quality (p03991345 is 3991/345), with every colour of that piece on the one page.',
        confidence: 'verified',
        sources: [
          {
            label: 'Zara India: Straight-Leg Jeans 3991/345',
            url: 'https://www.zara.com/in/en/straight-leg-jeans-p03991345.html',
            checked: '2026-12-13',
          },
        ],
      },
      {
        what: 'Collection tag on the product page',
        means:
          "'Origins special collection' or 'Special Daily A+ collection' sits under the name even when the name is plain, as on Straight-Leg Jeans 3991/345.",
        confidence: 'verified',
        sources: [
          {
            label: 'Zara India: Straight-Leg Jeans 3991/345 (Origins)',
            url: 'https://www.zara.com/in/en/straight-leg-jeans-p03991345.html',
            checked: '2026-12-13',
          },
          {
            label: 'Zara UK: Regular Fit Jeans 5155/300 (Daily A+)',
            url: 'https://www.zara.com/uk/en/straight-leg-jeans-p05155300.html',
            checked: '2026-12-13',
          },
        ],
      },
      {
        what: 'Shared model numbers',
        means:
          'Origins jeans cluster in models 3991 and 5585, but 3991/324 and 5585/311 carry no Origins tag: a hint to check the page, never proof.',
        confidence: 'interpretation',
        sources: [
          {
            label: 'Zara US: Straight Fit Jeans 3991/377 (Origins)',
            url: 'https://www.zara.com/us/en/straight-fit-jeans-p03991377.html',
            checked: '2026-12-13',
          },
          {
            label: 'Zara US: Straight Fit Jeans 3991/324 (no tag)',
            url: 'https://www.zara.com/us/en/straight-fit-jeans-p03991324.html',
            checked: '2026-12-13',
          },
        ],
      },
      {
        what: 'Neck-label colour and tag symbols',
        means:
          "No documented meaning. Zara hasn't confirmed the viral colour-means-quality theory, and a Zara representative said the shapes mark store sections.",
        confidence: 'interpretation',
        sources: [
          {
            label: "¡HOLA!: Zara's label colour code",
            url: 'https://www.hola.com/fashion/20250702841600/zara-codigo-secreto-etiquetas-color-calidad/',
            checked: '2026-12-13',
          },
          {
            label: "Fashionide: Zara's label lore",
            url: 'https://fashionide.com/business-marketing/zaras-label-lore-how-a-few-tiny-symbols-spawned-a-global-quality-myth/',
            checked: '2026-12-13',
          },
        ],
      },
    ],
  },
  {
    brand: 'Uniqlo',
    system: 'documented',
    summary:
      'Uniqlo names its fabric programmes in the product name (Supima Cotton, Premium Linen, Merino, AIRism, HEATTECH). The better pieces are the natural-fibre programmes and selvedge denim; Uniqlo U and the collaborations change design more than make.',
    lines: [
      {
        name: 'Supima Cotton',
        kind: 'fabric',
        spot: "'Supima Cotton' opens the product name; fabric details read 100% cotton; ₹1,490 for the crew neck tee",
        means:
          'Long-staple cotton Uniqlo calls the finest 1%: smoother, with more sheen and richer colour than its standard cotton tees. The crew neck tee is a regular fit.',
        worthIt: 'yes',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: 'Uniqlo India: Supima Cotton Crew Neck Short Sleeve T-Shirt',
            url: 'https://www.uniqlo.com/in/en/products/E455365-000/00',
            checked: '2026-12-13',
          },
          {
            label: 'Uniqlo India Masterpiece: Supima Cotton Crew Neck T-Shirt',
            url: 'https://www.uniqlo.com/in/en/contents/feature/masterpiece/product/supima-cotton-crew-neck-t-shirt/',
            checked: '2026-12-13',
          },
        ],
        match: /\bsupima\b/i,
      },
      {
        name: 'Premium Linen',
        kind: 'fabric',
        spot: "'Premium Linen' in the name and 100% linen in the fabric details, unlike Linen Blend or Cotton Linen",
        means:
          'All linen, with uneven fibres removed by hand for a smoother surface; regular fit, ₹3,490 in India. Linen Blend and Cotton Linen pieces are the cheaper mixed versions.',
        worthIt: 'yes',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: 'Uniqlo India: Premium Linen Shirt Long Sleeve',
            url: 'https://www.uniqlo.com/in/en/products/E485689-000/00',
            checked: '2026-12-13',
          },
        ],
        match: /\bpremium\s+linen\b/i,
      },
      {
        name: 'Selvedge',
        kind: 'quality',
        spot: "'(Selvedge)' in the jeans' name; a red-stitched edge shows when the hem is turned up",
        means:
          "Denim woven on old shuttle looms, denser and more durable than standard; Uniqlo makes its selvedge with Kaihara of Japan. India's pair: 100% cotton, regular straight, ₹3,490.",
        worthIt: 'yes',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: 'Uniqlo UK: What is selvedge denim?',
            url: 'https://www.uniqlo.com/uk/en/news/topics/2023031602/',
            checked: '2026-12-13',
          },
          {
            label: 'Uniqlo India: Straight Jeans (Selvedge)',
            url: 'https://www.uniqlo.com/in/en/products/E488684-000/00',
            checked: '2026-12-13',
          },
        ],
        match: /\bselvedge\b/i,
      },
      {
        name: 'Uniqlo U',
        kind: 'quality',
        spot: 'Under Special Collaborations › Uniqlo U; Indian product names leave the label out',
        means:
          'Design line from the Paris R&D Center, led to FW26 by Lemaire and Tran: contemporary cuts, chosen colours, heavier cloth. Its tee is heavyweight cotton with a bound collar, ₹990.',
        worthIt: 'sometimes',
        inIndia: true,
        confidence: 'interpretation',
        sources: [
          {
            label: 'Uniqlo India: About Uniqlo U',
            url: 'https://www.uniqlo.com/in/en/contents/collaboration/uniqlo-u/24fw/about/',
            checked: '2026-12-13',
          },
          {
            label: 'Uniqlo India: Crew Neck Short Sleeve T-Shirt (Uniqlo U)',
            url: 'https://www.uniqlo.com/in/en/products/E422992-000/01',
            checked: '2026-12-13',
          },
          {
            label: 'FashionUnited: Lemaire and Tran to leave Uniqlo',
            url: 'https://fashionunited.com/news/people/christophe-lemaire-and-sarah-linh-tran-to-leave-uniqlo/2026082674271',
            checked: '2026-12-13',
          },
        ],
        match: /\buniqlo\s+u\b/i,
      },
      {
        name: 'Extra Fine Merino',
        kind: 'fabric',
        spot: "'Merino' or 'Extra Fine Merino' in the name; 100% wool in the fabric details",
        means:
          'Very fine merino, dyed before spinning and treated against shrinking and pilling so it machine-washes. ₹2,990 crew neck in India. Right for winter evenings and travel, too warm otherwise.',
        worthIt: 'sometimes',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: 'Uniqlo India Masterpiece: Merino Crew Neck Sweater',
            url: 'https://www.uniqlo.com/in/en/contents/feature/masterpiece/product/merino-crew-neck-sweater/',
            checked: '2026-12-13',
          },
        ],
        match: /\bmerino\b/i,
      },
      {
        name: 'AIRism',
        kind: 'fabric',
        spot: "'AIRism' in the name; AIRism Cotton looks like cotton but the label lists polyester",
        means:
          'Cooling, quick-drying synthetic knit, best as innerwear in heat. AIRism Cotton tees are about half cotton (53% cotton, 30% polyester, 17% elastomultiester), so not a natural-fibre tee.',
        worthIt: 'sometimes',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: 'Uniqlo India: AIRism Cotton Crew Neck T-Shirt Long Sleeve',
            url: 'https://www.uniqlo.com/in/en/products/E465193-000/01',
            checked: '2026-12-13',
          },
          {
            label: 'Uniqlo India Masterpiece: AIRism Ultra Seamless Boxer Briefs',
            url: 'https://www.uniqlo.com/in/en/contents/feature/masterpiece/product/airism-seamless-boxer-briefs/',
            checked: '2026-12-13',
          },
        ],
        match: /\bairism\b/i,
      },
      {
        name: 'UV Protection',
        kind: 'fabric',
        spot: "'UV Protection' in the name; details give UPF50+ to JIS L 1925",
        means:
          'Fabric rated to block UV, often with quick-drying DRY. The India UV Protection Cap is UPF50+, 65% cotton and 35% polyester, ₹1,990. Useful in strong sun.',
        worthIt: 'sometimes',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: 'Uniqlo India: UV Protection Cap',
            url: 'https://www.uniqlo.com/in/en/products/E478307-000/00',
            checked: '2026-12-13',
          },
        ],
        match: /\buv\s+protection\b/i,
      },
      {
        name: 'Uniqlo and JW Anderson',
        kind: 'collaboration',
        spot: 'Under Special Collaborations; JW ANDERSON logo buttons or pocket logo, not in the product name',
        means:
          'Seasonal designer collaboration sold in India. Its Straight Jeans (Selvedge) costs the same as main-line jeans, so you pay for the design and the logos, not a step up in make.',
        worthIt: 'sometimes',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: 'Uniqlo India: Straight Jeans (Selvedge)',
            url: 'https://www.uniqlo.com/in/en/products/E488684-000/00',
            checked: '2026-12-13',
          },
          {
            label: 'Uniqlo India: Supima Cotton Crew Neck Short Sleeve T-Shirt',
            url: 'https://www.uniqlo.com/in/en/products/E455365-000/00',
            checked: '2026-12-13',
          },
        ],
      },
      {
        name: 'Uniqlo : C',
        kind: 'collaboration',
        spot: 'Under Special Collaborations › UNIQLO : C; product names leave the label out',
        means:
          "Clare Waight Keller's line, with menswear since FW24: oversized broadcloth shirts, lambswool and felted coats, HEATTECH cashmere. Sold online and at Ambience Vasant Kunj, Delhi.",
        worthIt: 'sometimes',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: 'Hypebeast: Clare Waight Keller reveals first menswear for UNIQLO',
            url: 'https://hypebeast.com/2024/8/uniqlo-clare-waight-keller-c-menswear-debut-collection-release-info',
            checked: '2026-12-13',
          },
          {
            label: 'Fashion Value Chain: UNIQLO : C Spring/Summer 2026 launches in India',
            url: 'https://fashionvaluechain.com/uniqlo-c-spring-summer-2026-collection-launches-in-india',
            checked: '2026-12-13',
          },
          {
            label: 'Uniqlo India Masterpiece: HEATTECH Inner',
            url: 'https://www.uniqlo.com/in/en/contents/feature/masterpiece/product/heattech-inner/',
            checked: '2026-12-13',
          },
        ],
      },
      {
        name: 'HEATTECH',
        kind: 'fabric',
        spot: "'HEATTECH' in the name; Extra Warm (about 1.5x) and Ultra Warm (about 2.25x) are the warmer tiers",
        means:
          'Synthetic thermal knit (rayon, acrylic, polyester, polyurethane) that turns body moisture into heat; Extra Warm is about half cotton. Only for cold travel in your climate.',
        worthIt: 'no',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: 'Uniqlo India Masterpiece: HEATTECH Inner',
            url: 'https://www.uniqlo.com/in/en/contents/feature/masterpiece/product/heattech-inner/',
            checked: '2026-12-13',
          },
          {
            label: 'Uniqlo US: HEATTECH Cotton T-Shirt, Extra Warm',
            url: 'https://www.uniqlo.com/us/en/products/E450529-000/00',
            checked: '2026-12-13',
          },
        ],
        match: /\bheattech\b/i,
      },
    ],
    checks: [
      'Read Fabric details: pick 100% cotton, linen or wool over AIRism, DRY or HEATTECH blends',
      'Check Function details for Fit: Regular suits you; Oversized and Relaxed run big',
      'Look for a UNIQLO Masterpiece story on the piece: the basics Uniqlo has developed furthest',
      'For jeans, prefer (Selvedge) or rigid 100% cotton; collab pairs may carry logo buttons',
      'Check Production for the country; India-made pieces name the factory',
    ],
    hidden: [
      {
        what: 'Base product code (URL, SKU)',
        means:
          'The six digits in the URL and SKU (455365 in E455365-000, SKU 455365-00-004 for white M) stay with a product across seasons; colour and size codes follow.',
        confidence: 'verified',
        sources: [
          {
            label: 'Uniqlo India: Supima Cotton Crew Neck Short Sleeve T-Shirt',
            url: 'https://www.uniqlo.com/in/en/products/E455365-000/00',
            checked: '2026-12-13',
          },
        ],
      },
      {
        what: 'Product ID on the page',
        means:
          'Changes by season: the Supima tee lists 489931, 482297, 475357 and 465494. Uniqlo says a different ID can be the same item, so match on the base code.',
        confidence: 'verified',
        sources: [
          {
            label: 'Uniqlo India: Supima Cotton Crew Neck Short Sleeve T-Shirt',
            url: 'https://www.uniqlo.com/in/en/products/E455365-000/00',
            checked: '2026-12-13',
          },
        ],
      },
      {
        what: 'Colour code',
        means:
          'Two digits after the product code (00 white, 09 black, 31 beige). In the pages checked they group by hue: 0x neutrals, 3x beige, 5x green, 6x blue. Uniqlo publishes no key.',
        confidence: 'interpretation',
        sources: [
          {
            label: 'Uniqlo India: Supima Cotton Crew Neck Short Sleeve T-Shirt',
            url: 'https://www.uniqlo.com/in/en/products/E455365-000/00',
            checked: '2026-12-13',
          },
          {
            label: 'Uniqlo India: Straight Jeans (Selvedge)',
            url: 'https://www.uniqlo.com/in/en/products/E488684-000/00',
            checked: '2026-12-13',
          },
          {
            label: 'Uniqlo US: HEATTECH Cotton T-Shirt, Extra Warm',
            url: 'https://www.uniqlo.com/us/en/products/E450529-000/00',
            checked: '2026-12-13',
          },
        ],
      },
      {
        what: 'Production section',
        means:
          'Lists the countries a product is made in; India-made pieces name the factory (Shahi Exports for the Supima tee). The tag on the piece delivered gives its exact origin.',
        confidence: 'verified',
        sources: [
          {
            label: 'Uniqlo India: Supima Cotton Crew Neck Short Sleeve T-Shirt',
            url: 'https://www.uniqlo.com/in/en/products/E455365-000/00',
            checked: '2026-12-13',
          },
          {
            label: 'Uniqlo India: AIRism Cotton Crew Neck T-Shirt Long Sleeve',
            url: 'https://www.uniqlo.com/in/en/products/E465193-000/01',
            checked: '2026-12-13',
          },
        ],
      },
      {
        what: 'Selvedge hem',
        means:
          'Turn up the hem: a red-stitched, self-finished edge marks shuttle-loom selvedge denim.',
        confidence: 'verified',
        sources: [
          {
            label: 'Uniqlo UK: What is selvedge denim?',
            url: 'https://www.uniqlo.com/uk/en/news/topics/2023031602/',
            checked: '2026-12-13',
          },
        ],
      },
      {
        what: 'Made with Recycled Materials badge',
        means:
          'The recycled share varies by item; Uniqlo says the Materials line on the price tag or care label gives it.',
        confidence: 'verified',
        sources: [
          {
            label: 'Uniqlo India: AIRism Cotton Crew Neck T-Shirt Long Sleeve',
            url: 'https://www.uniqlo.com/in/en/products/E465193-000/01',
            checked: '2026-12-13',
          },
        ],
      },
    ],
  },
  {
    brand: "Levi's",
    system: 'documented',
    summary:
      'Tabs and line names mark the range; fit numbers mark only the cut. The better pieces are Blue Tab (Japanese denim) and the shuttle-loom Selvedge 501s. On levi.in, read the composition: many India-made jeans are cotton-polyester blends.',
    lines: [
      {
        name: 'Blue Tab',
        kind: 'quality',
        spot: '"Blue Tab™" in the product name',
        means:
          "Levi's most premium line since 2025: premium Japanese denim and fabric, some Kaihara selvedge, relaxed and pleated cuts. The India pieces were sewn in Cambodia, China and Vietnam.",
        worthIt: 'yes',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: "Levi Strauss & Co.: Meet Levi's Blue Tab",
            url: 'https://www.levistrauss.com/2025/02/18/meet-levis-blue-tab/',
            checked: '2026-12-13',
          },
          {
            label: "Levi's: The legacy of Blue Tab",
            url: 'https://www.levi.com/GB/en_GB/blog/article/legacy-of-blue-tab',
            checked: '2026-12-13',
          },
          {
            label: "Levi's India: Blue Tab Anchor Relaxed Jeans",
            url: 'https://levi.in/products/levis-blue-tab-mens-anchor-relaxed-jeans-0033v0005',
            checked: '2026-12-13',
          },
          {
            label: "Levi's India: Blue Tab Cropped Polo",
            url: 'https://levi.in/products/levis-blue-tab-mens-cropped-polo-004tk0001',
            checked: '2026-12-13',
          },
        ],
        match: /\bBlue Tab\b/i,
      },
      {
        name: 'Selvedge',
        kind: 'fabric',
        spot: '"Selvedge" in the name and "woven on a traditional shuttle loom" in the description',
        means:
          'Shuttle-loom denim, tighter weave, self-finished edge; the two Levi\'s 501 Selvedge pairs are 100% cotton. India-made "Selvedge" listings make no such claim and are often blends.',
        worthIt: 'yes',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: "Levi's: Denim dictionary",
            url: 'https://www.levi.com/GB/en_GB/features/denim-dictionary',
            checked: '2026-12-13',
          },
          {
            label: "Levi's India: 501 Original Selvedge Jeans",
            url: 'https://levi.in/products/levis-mens-501-original-selvedge-jeans-005013659',
            checked: '2026-12-13',
          },
          {
            label: "Levi's India: 555 Selvedge Jeans (blend)",
            url: 'https://levi.in/products/mens-555-blue-relaxed-straight-fit-mid-rise-selvedge-jeans-002ij0139',
            checked: '2026-12-13',
          },
          {
            label: "Levi's India: 511 Selvedge Jeans (blend)",
            url: 'https://levi.in/products/mens-511-blue-slim-fit-mid-rise-selvedge-jeans-182981896',
            checked: '2026-12-13',
          },
        ],
        match: /\bselv[ae]dge\b/i,
      },
      {
        name: 'Redloop',
        kind: 'quality',
        spot: '"Redloop" in the name; a red bartack on the cuff (long sleeves) or side seam (half sleeves)',
        means:
          "Levi's India's premium casual range, made in India and mostly slim: 100% linen, compact cotton and lambswool sit beside modal and polyester blends, so read the composition.",
        worthIt: 'sometimes',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: "Levi's India: Levi's Redloop",
            url: 'https://levi.in/blogs/levis-blog/redloop-new-standard-for-premium-casual-fashion',
            checked: '2026-12-13',
          },
          {
            label: "Levi's India: Redloop Peach Linen Shirt",
            url: 'https://levi.in/products/mens-redloop-solid-peach-slim-fit-linen-shirt-a78040087',
            checked: '2026-12-13',
          },
          {
            label: "Levi's India: Redloop Checkered Linen Shirt",
            url: 'https://levi.in/products/mens-checkered-slim-fit-redloop-linen-shirt-006dg0027',
            checked: '2026-12-13',
          },
          {
            label: "Levi's India: Redloop White Polo",
            url: 'https://levi.in/products/mens-redloop-self-white-slim-fit-polo-t-shirt-817910105',
            checked: '2026-12-13',
          },
        ],
        match: /\bredloop\b/i,
      },
      {
        name: 'Straight fits: 501, 505, 550, 555',
        kind: 'category',
        spot: 'The number leads the name: "501® Original", "505 Straight Fit", "555 Relaxed Straight"',
        means:
          'The cut only, nothing about the make. 501 is the original straight leg with a button fly, 505 straight, 550 and 555 relaxed: the cuts that suit a straight-leg wardrobe.',
        worthIt: 'sometimes',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: "Levi's India: 501 Original Jeans",
            url: 'https://levi.in/products/levis-mens-501-original-jeans-005013783',
            checked: '2026-12-13',
          },
          {
            label: "Levi's India: home and navigation",
            url: 'https://levi.in/',
            checked: '2026-12-13',
          },
        ],
        match: /\b(501|505|550|555)\b/i,
      },
      {
        name: 'Slim, tapered and baggy fits: 511, 512, 513, 541, 568, 578',
        kind: 'category',
        spot: 'The number in the product name',
        means:
          'The cut only: 511 slim, 512 slim tapered, 513 slim straight, 541 athletic tapered, 568 loose, 578 baggy.',
        worthIt: 'no',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: "Levi's India: home and navigation",
            url: 'https://levi.in/',
            checked: '2026-12-13',
          },
        ],
        match: /\b(511|512|513|541|568|578)\b/i,
      },
      {
        name: 'Shrink-to-Fit',
        kind: 'fabric',
        spot: '"Shrink-to-Fit™" in the description; rigid, non-stretch denim',
        means:
          'Raw, unsanforized denim that shrinks in the wash and moulds to the wearer; size up as the product page explains.',
        worthIt: 'sometimes',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: "Levi's: Denim dictionary",
            url: 'https://www.levi.com/GB/en_GB/features/denim-dictionary',
            checked: '2026-12-13',
          },
          {
            label: "Levi's India: 501 Original Jeans (Shrink-to-Fit)",
            url: 'https://levi.in/products/levis-mens-501-original-jeans-005013790',
            checked: '2026-12-13',
          },
        ],
      },
      {
        name: 'Commuter and Performance jeans',
        kind: 'category',
        spot: '"Commuter" or "Performance" in the name',
        means:
          "Levi's made Commuter for cyclists; the India pairs checked are cotton-polyester stretch denim.",
        worthIt: 'no',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: "Levi's India: About us",
            url: 'https://levi.in/pages/about-us',
            checked: '2026-12-13',
          },
          {
            label: "Levi's India: 505 Commuter Jeans",
            url: 'https://levi.in/products/mens-505-blue-straight-fit-mid-rise-commuter-jeans-0069k0000',
            checked: '2026-12-13',
          },
        ],
        match: /\b(commuter|performance) jeans\b/i,
      },
      {
        name: 'Made in Japan',
        kind: 'quality',
        spot: '"Made in Japan" in the name; a "Made in Japan" back patch and a small Japanese-flag tab',
        means:
          'Cut and sewn in Japan from Kaihara selvedge. Began as a Made & Crafted capsule; the press now places it within Blue Tab. The one levi.in listing gives China as its origin.',
        worthIt: 'yes',
        inIndia: false,
        confidence: 'verified',
        sources: [
          {
            label: "Levi's: Made & Crafted, Made in Japan",
            url: 'https://www.levi.com/US/en_US/blog/article/lmc-made-in-japan',
            checked: '2026-12-13',
          },
          {
            label: "Hypebeast: Levi's Made in Japan collection",
            url: 'https://hypebeast.com/2023/8/levis-made-in-japan-denim-jeans-collection',
            checked: '2026-12-13',
          },
          {
            label: "InsideHook: Levi's Blue Tab",
            url: 'https://insidehook.com/style/levis-blue-tab',
            checked: '2026-12-13',
          },
          {
            label: "Levi's India: Made in Japan Type III Trucker",
            url: 'https://levi.in/products/mens-solid-blue-spread-collar-jacket-a58830000',
            checked: '2026-12-13',
          },
        ],
        match: /\bmade in japan\b/i,
      },
      {
        name: 'Made & Crafted',
        kind: 'quality',
        spot: '"Made & Crafted®" in the name; a blue tab',
        means:
          '"The pinnacle expression of our brand": better fabric and finishing, such as single-needle chainstitching on the tee. Only two sold-out 2022 pieces remain on levi.in.',
        worthIt: 'yes',
        inIndia: false,
        confidence: 'verified',
        sources: [
          {
            label: "Levi Strauss & Co.: A tale of Levi's tabs",
            url: 'https://www.levistrauss.com/2017/03/01/levis-tabs/',
            checked: '2026-12-13',
          },
          {
            label: "Levi's: Denim dictionary",
            url: 'https://www.levi.com/GB/en_GB/features/denim-dictionary',
            checked: '2026-12-13',
          },
          {
            label: "Levi's India: Made & Crafted Classic Tee",
            url: 'https://levi.in/products/levis-r-made-crafted-r-mens-classic-tee-a21340008',
            checked: '2026-12-13',
          },
        ],
        match: /\bmade (&|and) crafted\b/i,
      },
      {
        name: 'Collaborations',
        kind: 'collaboration',
        spot: '"Levi\'s® x" in the product name',
        means:
          'Character and designer capsules (Toy Story, Gundam SEED, ADSB Andersson Bell) and Indian celebrity edits: graphics and styling, nothing said about a better make.',
        worthIt: 'no',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: "Levi's India: home and navigation",
            url: 'https://levi.in/',
            checked: '2026-12-13',
          },
        ],
        match: /\bLevi[’']?s®?\s+x\s/i,
      },
    ],
    checks: [
      'Read Composition and Care: jeans in 100% cotton or 99% cotton, 1% elastane; skip polyester blends',
      'Trust "Selvedge" only when the description says the denim is woven on a shuttle loom',
      'Pick the cut by number: 501 or 505 straight, 555 relaxed; 511, 512, 513 and 541 are slim or tapered',
      '"Linen" in a name can mean 6–22% linen; look for 100% linen or a linen-cotton mix',
      "For the best denim in India, check Blue Tab and the Levi's 501 Selvedge listings first",
    ],
    hidden: [
      {
        what: 'PC9 on the wash and care label',
        means:
          'A nine-character product code: the first five give the style (00501 is the 501), the last four the finish or wash.',
        confidence: 'verified',
        sources: [
          {
            label: "Levi's help: What is a PC9?",
            url: 'https://help.levi.com/hc/en-us/articles/360043530512-What-is-a-PC9-',
            checked: '2026-12-13',
          },
        ],
      },
      {
        what: 'End of a levi.in product address',
        means:
          'The PC9 without its dash: …-005013783 is 00501-3783, a 501 Original; 0057U is the 501 Loose and 0057V the 501 Relaxed.',
        confidence: 'interpretation',
        sources: [
          {
            label: "Levi's India: 501 Original Jeans",
            url: 'https://levi.in/products/levis-mens-501-original-jeans-005013783',
            checked: '2026-12-13',
          },
          {
            label: "Levi's India: home and navigation",
            url: 'https://levi.in/',
            checked: '2026-12-13',
          },
        ],
      },
      {
        what: 'Country of origin under Additional Details on levi.in',
        means:
          'Each page names the country and factory. The imported 501s checked came from Egypt, China, Vietnam and Cambodia; Redloop and most local styles from India.',
        confidence: 'interpretation',
        sources: [
          {
            label: "Levi's India: 501 Original Jeans",
            url: 'https://levi.in/products/levis-mens-501-original-jeans-005013783',
            checked: '2026-12-13',
          },
          {
            label: "Levi's India: 501 Original Selvedge Jeans",
            url: 'https://levi.in/products/levis-mens-501-original-selvedge-jeans-005013659',
            checked: '2026-12-13',
          },
          {
            label: "Levi's India: Redloop Peach Linen Shirt",
            url: 'https://levi.in/products/mens-redloop-solid-peach-slim-fit-linen-shirt-a78040087',
            checked: '2026-12-13',
          },
        ],
      },
      {
        what: '"Selvedge" in an India-made product name',
        means:
          'The 505, 511, 513, 555 and 517 "Selvedge" listings checked never mention a shuttle loom, and most are polyester or viscose blends; trust the description and composition.',
        confidence: 'interpretation',
        sources: [
          {
            label: "Levi's India: 555 Selvedge Jeans (blend)",
            url: 'https://levi.in/products/mens-555-blue-relaxed-straight-fit-mid-rise-selvedge-jeans-002ij0139',
            checked: '2026-12-13',
          },
          {
            label: "Levi's India: 511 Selvedge Jeans (blend)",
            url: 'https://levi.in/products/mens-511-blue-slim-fit-mid-rise-selvedge-jeans-182981896',
            checked: '2026-12-13',
          },
        ],
      },
      {
        what: 'A red tab with only ®',
        means:
          "Genuine: about 10% of red tabs carry only the ® to protect the tab trademark. LVC tabs always carry the Levi's name.",
        confidence: 'verified',
        sources: [
          {
            label: 'Levi Strauss & Co.: 85 years of the Red Tab',
            url: 'https://www.levistrauss.com/2021/09/01/85-years-of-the-levis-red-tab/',
            checked: '2026-12-13',
          },
        ],
      },
      {
        what: 'Big E or small e on the red tab',
        means:
          '"LEVI\'S" in capitals dates a tab to 1936–1970, title case to 1971 on. Big E returned in 2018 on premium products; new ones come with care labels, originals don\'t.',
        confidence: 'verified',
        sources: [
          {
            label: 'Levi Strauss & Co.: 85 years of the Red Tab',
            url: 'https://www.levistrauss.com/2021/09/01/85-years-of-the-levis-red-tab/',
            checked: '2026-12-13',
          },
        ],
      },
      {
        what: '"Redtab points" on levi.in product pages',
        means:
          "Points from the Red Tab Member Program, Levi's loyalty scheme; they say nothing about the piece.",
        confidence: 'verified',
        sources: [
          {
            label: "Levi's India: home and navigation",
            url: 'https://levi.in/',
            checked: '2026-12-13',
          },
        ],
      },
    ],
  },
  {
    brand: 'H&M',
    system: 'partial',
    summary:
      "Your grades for H&M's lines: Studio premium, Premium Selection high, Divided good, Trend and L.O.G.G. standard, Conscious sustainable fast fashion, Basics low. In India the better men's pieces carry 'H&M Premium Selection' under Nice to know; Atelier is the elevated men's line abroad.",
    lines: [
      {
        name: 'H&M Studio',
        kind: 'quality',
        spot: "'H&M Studio' above the product name ('Studio Collection' on older store tags); limited runway drops",
        means:
          "Premium quality: H&M's highest line, shown on the runway each season since 2013, in better materials (wool, suede, leather, mulberry silk) at H&M's top prices (to Rs 9,999 in India). The India pages seen are womenswear.",
        worthIt: 'yes',
        inIndia: true,
        confidence: 'interpretation',
        sources: [
          {
            label: "Elite Daily: what each of H&M's labels means (Jul 2015)",
            url: 'https://www.elitedaily.com/women/hm-labels-really-mean-decoded/1130985',
            checked: '2026-12-24',
          },
          {
            label: 'Refinery29: H&M Studio A/W24 (wool, chrome-free leather, mulberry silk)',
            url: 'https://www.refinery29.com/en-us/hm-studio-collection-autumn-winter-2024',
            checked: '2026-12-24',
          },
          {
            label: 'H&M Group: H&M Studio A/W24 at Paris Fashion Week',
            url: 'https://hmgroup.com/news/hm-studio-returns-to-paris-to-unveil-aw24-collection/',
            checked: '2026-12-13',
          },
          {
            label: 'H&M India: H&M Studio product page',
            url: 'https://www2.hm.com/en_in/productpage.1274394001.html',
            checked: '2026-12-13',
          },
        ],
        match: /\bH&M Studio\b/i,
      },
      {
        name: 'H&M Premium Selection',
        kind: 'quality',
        spot: "'Nice to know: H&M Premium Selection' in the product details on hm.com; 'Premium Quality' on older store tags",
        means:
          "High quality: pieces in better fibres within the main line, such as 100% linen shirts, Pima cotton tees and shirts, silk-blend polos, wool and cashmere. Costs more (linen shirt Rs 2,999); construction isn't documented.",
        worthIt: 'yes',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: 'H&M India: Regular Fit Linen shirt (Premium Selection, linen 100%)',
            url: 'https://www2.hm.com/en_in/productpage.1258318006.html',
            checked: '2026-12-13',
          },
          {
            label: 'H&M India: Slim Fit Silk-blend polo shirt (Premium Selection)',
            url: 'https://www2.hm.com/en_in/productpage.1203468001.html',
            checked: '2026-12-13',
          },
          {
            label: 'Who What Wear: H&M premium pieces',
            url: 'https://whowhatwear.com/hm-premium-quality',
            checked: '2026-12-13',
          },
          {
            label: "Elite Daily: what each of H&M's labels means (Jul 2015)",
            url: 'https://www.elitedaily.com/women/hm-labels-really-mean-decoded/1130985',
            checked: '2026-12-24',
          },
        ],
        match: /\bpremium (?:selection|quality)\b/i,
      },
      {
        name: 'Pima cotton',
        kind: 'fabric',
        spot: "'Pima cotton' in the product name, e.g. 'Slim Fit Pima cotton shirt'",
        means:
          "H&M calls Pima an extra-long staple cotton that makes a stronger yarn; pages list 100% cotton, some tagged Premium Selection. The men's pieces seen are slim cuts.",
        worthIt: 'sometimes',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: 'H&M India: Slim Fit Pima cotton shirt (cotton 100%)',
            url: 'https://www2.hm.com/en_in/productpage.1246940002.html',
            checked: '2026-12-13',
          },
          {
            label: 'H&M India: Pima cotton T-shirt (Premium Selection)',
            url: 'https://www2.hm.com/en_in/productpage.1285169008.html',
            checked: '2026-12-13',
          },
          {
            label: 'H&M Asia: Loose-fit pima cotton T-shirt (extra-long staple)',
            url: 'https://www2.hm.com/en_asia3/productpage.1256442003.html',
            checked: '2026-12-13',
          },
        ],
        match: /\bpima\b/i,
      },
      {
        name: 'Divided',
        kind: 'quality',
        spot: "'Divided' on the neck label or the store tag",
        means:
          "Good quality: H&M's young, trend-led line, priced below the main line, with a men's range (parkas, joggers, graphic tees). Elite Daily found mostly polyester, acrylic and polyurethane. Not found on H&M India.",
        worthIt: 'sometimes',
        inIndia: false,
        confidence: 'interpretation',
        sources: [
          {
            label: "Elite Daily: what each of H&M's labels means (Jul 2015)",
            url: 'https://www.elitedaily.com/women/hm-labels-really-mean-decoded/1130985',
            checked: '2026-12-24',
          },
          {
            label: 'H&M Group: Star Style with H&M Divided',
            url: 'https://hmgroup.com/news/star-style-with-hm-divided-for-autumn',
            checked: '2026-12-24',
          },
          {
            label: 'The Fashionisto: urban style essentials from Divided men (2015)',
            url: 'https://thefashionisto.com/hm-spotlights-urban-style-essentials-from-divided-men',
            checked: '2026-12-24',
          },
        ],
        match: /\bdivided\b/i,
      },
      {
        name: 'Fit names',
        kind: 'category',
        spot: "The fit leads the product name ('Regular Fit Linen shirt') and shows as a fit icon",
        means:
          "A cut, not a quality. H&M's pages: Regular 'a classic silhouette', Relaxed 'casual but not oversized', Loose 'generous but not oversized', Slim 'hugs the contours of your body'.",
        worthIt: 'sometimes',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: 'H&M India: Regular Fit Twill shirt',
            url: 'https://www2.hm.com/en_in/productpage.1231406002.html',
            checked: '2026-12-13',
          },
          {
            label: 'H&M India: Relaxed Fit Cotton shirt',
            url: 'https://www2.hm.com/en_in/productpage.1363021005.html',
            checked: '2026-12-13',
          },
          {
            label: 'H&M India: Loose Fit Short-sleeved shirt',
            url: 'https://www2.hm.com/en_in/productpage.1228016004.html',
            checked: '2026-12-13',
          },
        ],
      },
      {
        name: 'H&M Atelier',
        kind: 'quality',
        spot: "Shown as 'H&M ATELIER' on the product page; seasonal men's drops since October 2024",
        means:
          "H&M's elevated menswear line: outerwear, relaxed tailoring and core pieces in premium, textured fabrics. Not seen on the India site, so it means ordering abroad.",
        worthIt: 'sometimes',
        inIndia: false,
        confidence: 'verified',
        sources: [
          {
            label:
              "PR Newswire: Introducing Atelier, H&M's capsule celebrating menswear (Oct 2024)",
            url: 'https://prnewswire.com/news-releases/introducing-atelier-hms-new-capsule-collection-celebrating-the-art-of-menswear-302266781.html',
            checked: '2026-12-13',
          },
          {
            label: 'H&M Group: London Fashion Week show with Atelier (Sep 2026)',
            url: 'https://hmgroup.com/news/hm-with-nick-knight-and-showstudio-london-fashion-week-show-soundtracked-by-labrinth-and-starring-alex-consani-archie-renaux-and-attended-by-myhala-tems/',
            checked: '2026-12-13',
          },
        ],
        match: /\batelier\b/i,
      },
      {
        name: 'H&M Move',
        kind: 'fabric',
        spot: "'with DryMove' (or SoftMove, ShapeMove, StormMove) in the product name; H&M Move sportswear",
        means:
          "H&M's sportswear line (2022) and its performance fabrics: DryMove pulls sweat off the skin, StormMove keeps out wind and rain. For the gym and runs, not everyday wear.",
        worthIt: 'sometimes',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: 'H&M Group: H&M Move launch (Aug 2022)',
            url: 'https://hmgroup.com/?p=33377',
            checked: '2026-12-13',
          },
          {
            label: 'H&M India: Regular Fit Sports top with DryMove',
            url: 'https://www2.hm.com/en_in/productpage.1158136006.html',
            checked: '2026-12-13',
          },
        ],
        match: /\b(?:drymove|softmove|shapemove|stormmove)\b|\bH&M Move\b/i,
      },
      {
        name: 'Easy-care and Easy-iron',
        kind: 'category',
        spot: "'Easy-care' or 'Easy-iron' in the product name; an EASY CARE icon on the page",
        means:
          'A finish for fewer creases. The easy-iron shirt seen is 65% polyester; the easy-care linen-blend pieces also show stretch. Less pure fibre than a plain cotton or linen shirt.',
        worthIt: 'no',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: 'H&M India: Easy-care Regular Fit Linen-blend shirt',
            url: 'https://www2.hm.com/en_in/productpage.1332245003.html',
            checked: '2026-12-13',
          },
          {
            label: 'H&M Asia: Slim Fit Easy-iron shirt (polyester 65%)',
            url: 'https://www2.hm.com/en_asia3/productpage.1242812004.html',
            checked: '2026-12-13',
          },
        ],
        match: /\beasy-(?:care|iron)\b/i,
      },
      {
        name: 'Trend',
        kind: 'quality',
        spot: "'Trend' on the store tag",
        means:
          "Standard quality: H&M's take on the season's runway looks at the main line's prices. An older store tag; not found on H&M India.",
        worthIt: 'no',
        inIndia: false,
        confidence: 'community',
        sources: [
          {
            label: "Elite Daily: what each of H&M's labels means (Jul 2015)",
            url: 'https://www.elitedaily.com/women/hm-labels-really-mean-decoded/1130985',
            checked: '2026-12-24',
          },
        ],
      },
      {
        name: 'L.O.G.G.',
        kind: 'heritage',
        spot: "'L.O.G.G.' (Label of Graded Goods) on the neck label",
        means:
          'Standard quality, old-fashioned: casual staples with an Americana look (knit cardigans, button-downs, nautical prints, rain jackets) in cotton, rayon and modal. Not found on H&M India.',
        worthIt: 'no',
        inIndia: false,
        confidence: 'interpretation',
        sources: [
          {
            label: "Elite Daily: what each of H&M's labels means (Jul 2015)",
            url: 'https://www.elitedaily.com/women/hm-labels-really-mean-decoded/1130985',
            checked: '2026-12-24',
          },
          {
            label: 'The Fashionisto: H&M L.O.G.G. men',
            url: 'https://thefashionisto.com/hm-l-o-g-g-men-laid-back-favorites',
            checked: '2026-12-24',
          },
          {
            label: 'Justia: H&M trademarks (L.O.G.G., Label of Graded Goods)',
            url: 'https://trademark.justia.com/owners/h-m-hennes-mauritz-ab-2484950',
            checked: '2026-12-24',
          },
        ],
        match: /\bL\.?O\.?G\.?G\b/i,
      },
      {
        name: 'Designer collaborations',
        kind: 'collaboration',
        spot: "The designer's name with H&M, e.g. Glenn Martens (Oct 2025), Elie Saab (Oct 2026)",
        means:
          'Limited one-off collections with menswear, sold in selected stores and online; H&M India announced both. Statement pieces at higher prices; they say little about make.',
        worthIt: 'no',
        inIndia: true,
        confidence: 'interpretation',
        sources: [
          {
            label: 'Passionate in Marketing: Elie Saab H&M, India release (Sep 2026)',
            url: 'https://www.passionateinmarketing.com/?p=759460',
            checked: '2026-12-13',
          },
          {
            label: 'Passionate in Marketing: First look, H&M Glenn Martens collection (Oct 2025)',
            url: 'https://www.passionateinmarketing.com/first-look-the-hm-glenn-martens-collection/',
            checked: '2026-12-13',
          },
        ],
        match: /\b(?:glenn martens|elie saab)\b/i,
      },
      {
        name: 'Conscious (retired)',
        kind: 'marketing',
        spot: "'Conscious' or 'Conscious Choice' on older tags and listings",
        means:
          "Fast fashion made more sustainable (cotton, lyocell, ethical-factory claims): a sustainability label, not a quality mark. H&M removed the Conscious Choice indicator from its online shop worldwide by the end of October 2022 after a Dutch regulator's review.",
        worthIt: 'no',
        inIndia: false,
        confidence: 'interpretation',
        sources: [
          {
            label: 'FashionUnited: H&M and Decathlon to adapt sustainability claims (Sep 2022)',
            url: 'https://fashionunited.in/news/business/h-m-and-decathlon-to-adapt-sustainability-claims-following-report-by-dutch-watchdog/2022091336263',
            checked: '2026-12-13',
          },
          {
            label: "Elite Daily: what each of H&M's labels means (Jul 2015)",
            url: 'https://www.elitedaily.com/women/hm-labels-really-mean-decoded/1130985',
            checked: '2026-12-24',
          },
        ],
        match: /(?<![\w-])conscious(?: choice| exclusive)?\b/i,
      },
      {
        name: 'Basics',
        kind: 'quality',
        spot: "'Basics' on the store tag; plain knits in classic shapes",
        means:
          'Low quality: soft everyday knits that replace what wears out, not pieces built to last. Elite Daily found rayon, polyester and spandex. An older store tag; not found on H&M India.',
        worthIt: 'no',
        inIndia: false,
        confidence: 'community',
        sources: [
          {
            label: "Elite Daily: what each of H&M's labels means (Jul 2015)",
            url: 'https://www.elitedaily.com/women/hm-labels-really-mean-decoded/1130985',
            checked: '2026-12-24',
          },
        ],
      },
    ],
    checks: [
      'Check the line on the tag or above the product name: Studio and Premium Selection are the steps up, Basics the step down.',
      "Look for 'H&M Premium Selection' under Nice to know on the product page.",
      "Read the composition: 'Linen' alone was 100% linen; 'linen-blend' was about half cotton.",
      'Prefer Regular Fit or boxy cuts; Slim and Muscle Fit hug the body.',
      'Skip Easy-care and Easy-iron if you want pure fibre; check for polyester and elastane.',
      'Use the first seven digits of the article number to see every colour of the same piece.',
    ],
    hidden: [
      {
        what: 'Article number, first seven digits and last three',
        means:
          "The first seven digits name the product; the last three the variant, usually the colour. Endings aren't a colour code: black is 015 on one product and 001 on another.",
        confidence: 'interpretation',
        sources: [
          {
            label: 'H&M articles data (mirror): product_code and article_id',
            url: 'https://huggingface.co/datasets/microsoft/hnm-search-data/viewer/articles/train',
            checked: '2026-12-13',
          },
          {
            label: 'H&M Personalized Fashion EDA: article_id and product_code',
            url: 'https://obrunet.github.io/recommendation%20system/hm_personalized_fashion_eda',
            checked: '2026-12-13',
          },
        ],
      },
      {
        what: 'Nice to know (product page)',
        means:
          "The field that carries H&M Premium Selection, and notes such as Padded. It isn't in the product name, so open the page or the details panel to see it.",
        confidence: 'verified',
        sources: [
          {
            label: 'H&M India: Regular Fit Silk-blend polo shirt',
            url: 'https://www2.hm.com/en_in/productpage.1341630002.html',
            checked: '2026-12-13',
          },
          {
            label: 'H&M India: Oversized Fit Flannel overshirt',
            url: 'https://www2.hm.com/en_in/productpage.1264927001.html',
            checked: '2026-12-13',
          },
        ],
      },
      {
        what: 'Material word in the name',
        means:
          "'Regular Fit Linen shirt' listed linen 100%; 'linen-blend' shirts listed linen 52%, cotton 48%, some with at least 20% recycled cotton. Read the composition, not the photo.",
        confidence: 'verified',
        sources: [
          {
            label: 'H&M India: Regular Fit Linen shirt (linen 100%)',
            url: 'https://www2.hm.com/en_in/productpage.1258318006.html',
            checked: '2026-12-13',
          },
          {
            label: 'H&M India: Regular Fit Linen-blend shirt (linen 52%, cotton 48%)',
            url: 'https://www2.hm.com/en_in/productpage.1248677002.html',
            checked: '2026-12-13',
          },
          {
            label: 'H&M Hong Kong: Regular Fit Short-sleeved linen-blend shirt',
            url: 'https://www2.hm.com/en_hk/productpage.1256946008.html',
            checked: '2026-12-13',
          },
        ],
      },
      {
        what: 'Country of production and Manufactured by (India pages)',
        means:
          'India pages give the country of production, and for pieces made in India the factory (e.g. Shahi Exports, Faridabad); imports show N/A. Pages say details are based on a sample.',
        confidence: 'verified',
        sources: [
          {
            label: 'H&M India: Regular Fit Denim shirt (made in India)',
            url: 'https://www2.hm.com/en_in/productpage.1211705001.html',
            checked: '2026-12-13',
          },
          {
            label: 'H&M India: Regular Fit Corduroy shirt (Bangladesh, N/A)',
            url: 'https://www2.hm.com/en_in/productpage.1227956004.html',
            checked: '2026-12-13',
          },
        ],
      },
      {
        what: 'Supplier and factory transparency, price-tag scan',
        means:
          'Since April 2019 H&M lists production country, supplier and factory per garment in its online markets; in stores the H&M app scans the price tag for the same. Not checked for India.',
        confidence: 'verified',
        sources: [
          {
            label: 'H&M Group: product transparency at scale (Apr 2019)',
            url: 'https://hmgroup.com/news/hm-first-major-fashion-retailer-to-bring-product-transparency-to-scale/',
            checked: '2026-12-13',
          },
        ],
      },
    ],
  },
  {
    brand: 'Snitch',
    system: 'partial',
    summary:
      'Snitch names a few lines but documents no label system. Snitch Luxe, its premium line, has the only 100% linen shirts and trousers, but also acrylic and faux leather; on every piece, read the fibre and fit in the description.',
    lines: [
      {
        name: 'Snitch Luxe',
        kind: 'quality',
        spot: '"Luxe" in the product name; "Premium" badge in the site menu; SKU starts 4L',
        means:
          'The premium line, about ₹1,500–2,600 for shirts and trousers. Has 100% linen and 100% cotton pieces, but also acrylic sweaters, lyocell-blend chinos and faux leather. Check the fibre.',
        worthIt: 'sometimes',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: 'Snitch: Snitch Luxe collection',
            url: 'https://www.snitch.com/men-snitch-luxe/271542747298/buy',
            checked: '2026-12-13',
          },
          {
            label: 'Snitch: 100% Linen Relaxed Fit Luxe Shirt',
            url: 'https://www.snitch.com/men-shirts/linen-snitch-luxe-relaxed-fit-100-linen-shirt-4lshs003-01/9245319233698/buy',
            checked: '2026-12-13',
          },
          {
            label: 'Snitch: Regular Fit Knitted Luxe Sweater',
            url: 'https://www.snitch.com/men-sweaters/navy-regular-fit-sweater-4lsw0006-02/10322549997730/buy',
            checked: '2026-12-13',
          },
          {
            label: 'Apparel Resources: Snitch launches Luxe (2021)',
            url: 'https://apparelresources.com/business-news/retail/indian-fashion-brand-snitch-launches-new-luxe-collection-using-egyptian-giza-cotton/',
            checked: '2026-12-13',
          },
        ],
        match: /\bluxe\b/i,
      },
      {
        name: 'Core Lab',
        kind: 'category',
        spot: '"Core Lab" in the product name; "Basics, Core Lab" in the site menu; SKU starts 4MCR',
        means:
          'A basics range of Oxford and denim shirts, polos, tees and trousers, mostly 100% cotton, at or below main-line prices and often slim fit. Nothing says it is better made.',
        worthIt: 'sometimes',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: 'Snitch: Core Lab collection',
            url: 'https://www.snitch.com/men-core-lab/309676441762/buy',
            checked: '2026-12-13',
          },
          {
            label: 'Snitch: Slim Fit Core Lab Oxford Navy Shirt',
            url: 'https://www.snitch.com/men-shirts/slim-fit-core-lab-oxford-navy-shirt-mp-ss1087-01/10419627786402/buy',
            checked: '2026-12-13',
          },
        ],
        match: /\bcore lab\b/i,
      },
      {
        name: 'Linen Edit',
        kind: 'category',
        spot: 'A site menu entry gathering linen shirts, trousers and shorts',
        means:
          'Every linen piece together: 100% linen (only in Luxe), Cotton Linen (67% cotton, 33% linen) and Linen Blend (as little as 8% linen). Read the percentage.',
        worthIt: 'sometimes',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: 'Snitch: linen shirts',
            url: 'https://www.snitch.com/men-linen-shirts/buy',
            checked: '2026-12-13',
          },
          {
            label: 'Snitch: Linen Blend Regular Fit Shirt (8% linen)',
            url: 'https://www.snitch.com/men-shirts/linen-blend-regular-fit-shirt-4mss4643-04/8896659718306/buy',
            checked: '2026-12-13',
          },
          {
            label: 'Snitch: White Cotton Linen Shirt (33% linen)',
            url: 'https://www.snitch.com/men-shirts/linen-blend-regular-fit-shirt-4sfs013-01/8953083920546/buy',
            checked: '2026-12-13',
          },
        ],
        match: /\blinen\b/i,
      },
      {
        name: 'Snitch X Siraj',
        kind: 'collaboration',
        spot: '"SNITCH X SIRAJ" at the start of the product name',
        means:
          'A 44-piece streetwear drop with cricketer Mohammed Siraj (May 2026): oversized polos, box-fit printed shirts in 100% viscose, cargos and jeans. Design, not better make.',
        worthIt: 'no',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: 'Snitch: Snitch X Siraj collection',
            url: 'https://www.snitch.com/men-snitch-x-siraj/328968962210/buy',
            checked: '2026-12-13',
          },
          {
            label: 'Campaign India: Snitch x Siraj SEVEN:THREE',
            url: 'https://www.campaignindia.in/article/siraj-inspired-collection-drives-snitch-streetwear-collaboration/4tj2z8qy6em260pb4wd64k5pdm',
            checked: '2026-12-13',
          },
        ],
        match: /\bsiraj\b/i,
      },
      {
        name: 'Snitch x Bismil',
        kind: 'collaboration',
        spot: '"SNITCH x BISMIL" or "BISMIL 2.0 x SNITCH" in the product name',
        means:
          'Drops with Sufi artist Bismil (Nov 2025, then Bismil 2.0): printed resort and box-fit shirts, embroidered baggy jeans, bombers, linen-blend kurta shirts. Prints, not better fabric.',
        worthIt: 'no',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: 'Snitch: Snitch x Bismil collection',
            url: 'https://www.snitch.com/men-snitch-x-bismil/322138767522/buy',
            checked: '2026-12-13',
          },
          {
            label: 'Snitch: Bismil 2.0 collection',
            url: 'https://www.snitch.com/men-bismil-2-0/492115132578/buy',
            checked: '2026-12-13',
          },
          {
            label: 'Fashion Value Chain: Snitch x Bismil',
            url: 'https://fashionvaluechain.com/snitch-x-bismil-launch-keeping-it-alive-campaign/',
            checked: '2026-12-13',
          },
        ],
        match: /\bbismil\b/i,
      },
      {
        name: 'Snitch Plus',
        kind: 'category',
        spot: '"Plus Size" in the product name; "3XL - 6XL" badge in the site menu',
        means:
          "A size range, 3XL to 6XL, launched in July 2024 with shirts and tees; jeans have joined. Its shirts use the main line's cloths. A size range, not a step up.",
        worthIt: 'no',
        inIndia: true,
        confidence: 'verified',
        sources: [
          {
            label: 'Snitch: Snitch Plus collection',
            url: 'https://www.snitch.com/men-snitch-plus/281344016546/buy',
            checked: '2026-12-13',
          },
          {
            label: 'Apparel Resources: Snitch launches 3XL–6XL line (2024)',
            url: 'https://in.apparelresources.com/business-news/retail/snitch-launches-clothing-line-3xl-6xl-sizes',
            checked: '2026-12-13',
          },
        ],
        match: /\bplus size\b/i,
      },
    ],
    checks: [
      'Read the description for the fibre: Linen Blend can be 8% linen; Luxe linen is 100%.',
      'Check Size & Fit: many polos and shirts are Slim Fit; choose Regular or Relaxed.',
      'For linen and cotton shirts, look for Luxe in the name, then still check the fibre.',
      'Skip viscose, polyester and acrylic pieces, collaborations included.',
      'No GSM is published: feel tees and knits in a store before buying several.',
    ],
    hidden: [
      {
        what: 'SKU line on the product page',
        means:
          'Each page ends its Specification block with the code, e.g. SKU: 4PL104-01. Trust it over the address, which can differ (a Core Lab Oxford at …mp-ss1087-01 shows 4MCR1005-05).',
        confidence: 'verified',
        sources: [
          {
            label: 'Snitch: Slim Fit Core Lab Oxford Navy Shirt',
            url: 'https://www.snitch.com/men-shirts/slim-fit-core-lab-oxford-navy-shirt-mp-ss1087-01/10419627786402/buy',
            checked: '2026-12-13',
          },
        ],
      },
      {
        what: 'SKU, number after the hyphen',
        means:
          "The colourway: the same Luxe trousers are 4LTR0002-01 in cream, -02 in grey and -04 in brown. Snitch doesn't explain its codes.",
        confidence: 'interpretation',
        sources: [
          {
            label: 'Snitch: Snitch Luxe collection',
            url: 'https://www.snitch.com/men-snitch-luxe/271542747298/buy',
            checked: '2026-12-13',
          },
        ],
      },
      {
        what: 'SKU, first letters',
        means:
          'Every Luxe piece seen starts 4L (4LSHS, 4LTR, 4LPL…), and no other linen shirt does; Core Lab starts 4MCR; many Plus pieces start 4B or 4MBG. Not documented by Snitch.',
        confidence: 'interpretation',
        sources: [
          {
            label: 'Snitch: Snitch Luxe collection',
            url: 'https://www.snitch.com/men-snitch-luxe/271542747298/buy',
            checked: '2026-12-13',
          },
          {
            label: 'Snitch: linen shirts',
            url: 'https://www.snitch.com/men-linen-shirts/buy',
            checked: '2026-12-13',
          },
          {
            label: 'Snitch: Core Lab collection',
            url: 'https://www.snitch.com/men-core-lab/309676441762/buy',
            checked: '2026-12-13',
          },
        ],
      },
      {
        what: 'Fabric in the description only',
        means:
          'Composition is written in the description text, not a field, and no page checked gives a GSM; one main-line zip polo gives no fibre at all.',
        confidence: 'verified',
        sources: [
          {
            label: 'Snitch: White Zipper Knitted Polo T-Shirt',
            url: 'https://www.snitch.com/men-t-shirts/white-zipper-knitted-polo-t-shirt-4mst2440-02/8513748992162/buy',
            checked: '2026-12-13',
          },
        ],
      },
    ],
  },
]
