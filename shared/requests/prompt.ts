/**
 * Turns an item request (the owner's sentence plus tags) into the research brief Claude gets.
 * Shared so the request form can preview exactly what will be sent, and the server builds the
 * same text when it queues the request.
 *
 * The brief is split into tagged sections, which Claude follows reliably: the task, the request
 * and its tags in words, who it's for (sizes, the fits they buy, the styling aims every look is
 * scored on), the owner's physique and goal, what's already in the closet and wishlist so nothing
 * is suggested twice, the sourcing rules from .claude/docs/catalog-curation.md and the answer's
 * shape.
 *
 * The physique section comes from the owner's profile (My profile): body stats, shape, the sizes
 * worn now and aimed for, goals and the goal physique. The owner chose to keep it in the
 * repository (decision 36), so the stored prompt carries it as sent.
 */
import { BRAND_RANK_NOTES } from '../brands/tiers.ts'
import { TEXTILE_TRAITS, TEXTILES } from '../fabrics/taxonomy.ts'
import type {
  BodyStats,
  Brand,
  Category,
  GarmentFit,
  Item,
  ItemRequestInput,
  Occasion,
  Profile,
  RequestRetailer,
  Season,
  Tier,
} from '../model/schema.ts'
import { BRAND_RANKS, COLOR_FAMILIES, ItemRequestInputSchema, SEASONS } from '../model/schema.ts'
import { proportions } from '../profile/proportions.ts'
import { bodyShape, shapeLabels } from '../profile/shape.ts'
import { feetAndInches, shoeLabel, sizeFor, waistLabel } from '../profile/sizes.ts'
import { STYLE_BRIEF } from '../wardrobe/style-brief.ts'

export type PromptContext = {
  categories: readonly Category[]
  occasions: readonly Occasion[]
  brands: readonly Brand[]
  /** Closet and wishlist, to name the pieces it should go with and avoid duplicates. */
  items: readonly Item[]
  /** Earlier suggestions for this request, so a retry looks further. */
  alreadySuggested?: readonly string[]
  profile?: Profile
}

const SEASON_MONTHS: Record<Season, string> = {
  spring: 'spring (Feb–Mar)',
  summer: 'summer (Apr–Jun)',
  monsoon: 'monsoon (Jul–Sep)',
  autumn: 'autumn (Oct–Nov)',
  winter: 'winter (Dec–Jan)',
}

const TIER_WORDS: Record<Tier, string> = {
  plain: 'plain everyday basics',
  comfort: 'comfort-focused pieces',
  premium: 'premium quality',
}

const RETAILER_WORDS: Record<RequestRetailer, string> = {
  brand: "the brand's own India site",
  myntra: 'Myntra',
  amazon: 'Amazon.in',
  flipkart: 'Flipkart',
  ajio: 'AJIO',
}

const rupees = (value: number) => `₹${Math.round(value).toLocaleString('en-IN')}`
const list = (values: readonly string[]) => values.join(', ')
const section = (tag: string, lines: readonly string[]) => [`<${tag}>`, ...lines, `</${tag}>`]

const MEASURES: readonly [keyof BodyStats, string, string][] = [
  ['heightCm', 'height', 'cm'],
  ['weightKg', 'weight', 'kg'],
  ['bodyFatPct', 'body fat', '%'],
  ['shoulderIn', 'shoulder width (across the back)', 'in'],
  ['shouldersAroundIn', 'shoulders around', 'in'],
  ['chestIn', 'chest', 'in'],
  ['waistIn', 'waist at the navel', 'in'],
  ['lowWaistIn', 'waist at the pelvis', 'in'],
  ['hipsIn', 'hips', 'in'],
  ['neckIn', 'neck', 'in'],
  ['armIn', 'upper arm flexed', 'in'],
  ['armRelaxedIn', 'upper arm relaxed', 'in'],
  ['forearmIn', 'forearm flexed', 'in'],
  ['thighIn', 'thigh', 'in'],
  ['calfIn', 'calf', 'in'],
  ['inseamIn', 'inseam', 'in'],
]

const describeBody = (body: BodyStats) =>
  MEASURES.flatMap(([key, label, unit]) => {
    const value = body[key]
    if (value === undefined) return []
    if (key === 'heightCm') return [`height ${value} cm (${feetAndInches(value)})`]
    return [`${label} ${value}${unit === '%' ? '%' : ` ${unit}`}`]
  }).join(', ')

const describeFit = (fit: GarmentFit) =>
  [
    fit.chestIn && `chest ${fit.chestIn} in`,
    fit.shoulderIn && `shoulder ${fit.shoulderIn} in`,
    fit.lengthIn && `length ${fit.lengthIn} in`,
    fit.sleeveIn && `sleeve ${fit.sleeveIn} in`,
    fit.waistIn &&
      `waist ${fit.waistIn}${fit.waistMaxIn && fit.waistMaxIn !== fit.waistIn ? `–${fit.waistMaxIn}` : ''} in`,
    fit.hipIn && `hip ${fit.hipIn} in`,
  ]
    .filter(Boolean)
    .join(', ')

const describeSizes = (sizes: Profile['sizes']) =>
  [
    sizes.top && `tops ${sizes.top}`,
    sizes.waistIn && `trousers ${waistLabel(sizes.waistIn)}`,
    sizes.inseamIn && `inseam ${sizes.inseamIn} in`,
    shoeLabel(sizes) && `shoes ${shoeLabel(sizes)}`,
  ]
    .filter(Boolean)
    .join(', ')

const describeComposition = (composition: Profile['composition']) =>
  [
    composition.ageYears && `age ${composition.ageYears}`,
    composition.leanMassKg && `lean mass ${composition.leanMassKg} kg`,
    composition.muscleMassKg && `muscle mass ${composition.muscleMassKg} kg`,
    composition.skeletalMusclePct && `skeletal muscle ${composition.skeletalMusclePct}%`,
    composition.subcutaneousFatPct && `subcutaneous fat ${composition.subcutaneousFatPct}%`,
    composition.visceralFat && `visceral fat ${composition.visceralFat}`,
  ]
    .filter(Boolean)
    .join(', ')

/** The physique section: who he is now, the shape and sizes, and where he wants to get to. */
function physiqueLines(profile: Profile | undefined): string[] {
  if (!profile) return ['Not given. Fall back on the styling aims above.']
  const now = describeBody(profile.body)
  const goal = describeBody(profile.goalBody)
  const ratios = proportions(profile.body)
  const shapeNow = bodyShape(profile.body)
  const shapeTarget = bodyShape({ ...profile.body, ...profile.goalBody })
  const lines = [
    now && `- Now${profile.measuredAt ? ` (measured ${profile.measuredAt})` : ''}: ${now}.`,
    describeComposition(profile.composition) &&
      `- Body composition (smart scale): ${describeComposition(profile.composition)}.`,
    describeComposition(profile.goalComposition) &&
      `- Composition he is aiming for: ${describeComposition(profile.goalComposition)}.`,
    describeFit(profile.garmentFit) &&
      `- Clothes that fit him well measure: ${describeFit(profile.garmentFit)}. Compare against size charts where the page has one.`,
    describeFit(profile.targetGarmentFit) &&
      `- At his target body those clothes will measure: ${describeFit(profile.targetGarmentFit)}.`,
    shapeNow &&
      `- Body shape: ${shapeLabels[shapeNow].toLowerCase()} now${shapeTarget && shapeTarget !== shapeNow ? `, ${shapeLabels[shapeTarget].toLowerCase()} at the target` : ''}.`,
    ratios.length > 0 &&
      `- Proportions now: ${list(ratios.map((ratio) => `${ratio.label.toLowerCase()} ${ratio.value} (balanced: ${ratio.ideal})`))}.`,
    describeSizes(profile.sizes) && `- Wears now: ${describeSizes(profile.sizes)}.`,
    describeSizes(profile.targetSizes) &&
      `- Sizes he is working towards: ${describeSizes(profile.targetSizes)}. Suggest what fits now unless the request says otherwise, and say when a cut will still work at the target size.`,

    goal && `- Goal physique: ${goal}.`,
    profile.goalNotes &&
      `- His goal, in his words: ${profile.goalNotes} Choose cuts, cloths and colours that create that look now.`,
  ].filter((line): line is string => Boolean(line))
  return lines.length > 0 ? lines : ['Not given. Fall back on the styling aims above.']
}

/**
 * The owner's brand tier list (S best), each brand with its price band and what it's known for,
 * so research leans on the brands he rates. Empty when nothing is ranked.
 */
function brandLines(brands: readonly Brand[]): string[] {
  const describe = (brand: Brand) => {
    const strengths = brand.knownFor.map((entry) => entry.specialty ?? entry.segment).join(', ')
    const details = [brand.priceBand, strengths].filter(Boolean).join('; ')
    return details ? `${brand.name} (${details})` : brand.name
  }
  const tiers = BRAND_RANKS.flatMap((rank) => {
    const ranked = brands
      .filter((brand) => brand.rank === rank)
      .sort((a, b) => a.name.localeCompare(b.name))
    return ranked.length > 0
      ? [
          `- ${rank}, ${BRAND_RANK_NOTES[rank].short.toLowerCase()}: ${ranked.map(describe).join('; ')}`,
        ]
      : []
  })
  if (tiers.length === 0) return []
  return [
    'His own tier list, S best and E worst (price band; what each brand is known for):',
    ...tiers,
    'Prefer S, A+ and A brands that make what is asked, at the right price band, then B+; use C brands only when nothing better fits, D almost never, and never E. Brands not listed are fine too.',
  ]
}

export function buildRequestPrompt(input: ItemRequestInput, ctx: PromptContext): string {
  const { text, filters } = ItemRequestInputSchema.parse(input)
  const categoryOf = new Map(ctx.categories.map((category) => [category.id, category]))
  const brandOf = new Map(ctx.brands.map((brand) => [brand.id, brand]))
  const occasionOf = new Map(ctx.occasions.map((occasion) => [occasion.id, occasion]))
  const itemOf = new Map(ctx.items.map((item) => [item.id, item]))
  const category = filters.categoryId ? categoryOf.get(filters.categoryId) : undefined
  const names = <T>(ids: readonly string[], map: Map<string, T>, label: (value: T) => string) =>
    ids.flatMap((id) => {
      const value = map.get(id)
      return value ? [label(value)] : []
    })

  const describeItem = (item: Item) => {
    const brand = item.brandId ? brandOf.get(item.brandId)?.name : undefined
    const colour = item.colors[0]?.name ?? item.colors[0]?.family
    const details = [brand, colour, item.materials.join('/') || undefined].filter(Boolean)
    return details.length > 0 ? `${item.name} (${details.join(', ')})` : item.name
  }

  const tags = [
    category && `Piece: ${category.name}`,
    filters.occasionIds.length > 0 &&
      `Occasions: ${list(names(filters.occasionIds, occasionOf, (o) => o.name))}`,
    filters.seasons.length > 0 &&
      `Seasons: ${list(filters.seasons.map((season) => SEASON_MONTHS[season]))}`,
    filters.colors.length > 0 && `Colours: ${list(filters.colors)}`,
    filters.textiles.length > 0 &&
      `Fabric: ${list(
        filters.textiles.flatMap((id) =>
          (TEXTILES as readonly string[]).includes(id)
            ? [TEXTILE_TRAITS[id as (typeof TEXTILES)[number]].label.toLowerCase()]
            : [],
        ),
      )}`,
    filters.fits.length > 0 && `Fit: ${list(filters.fits)}`,
    filters.patterns.length > 0 && `Pattern: ${list(filters.patterns)}`,
    filters.sleeve && `Sleeve: ${filters.sleeve}`,
    filters.tiers.length > 0 && `Quality: ${list(filters.tiers.map((tier) => TIER_WORDS[tier]))}`,
    filters.brandIds.length > 0 &&
      `Brands to try first: ${list(names(filters.brandIds, brandOf, (b) => b.name))}`,
    filters.budget !== undefined && `Budget: up to ${rupees(filters.budget)} per piece`,
    filters.retailers.length > 0 &&
      `Shop at: ${list(filters.retailers.map((retailer) => RETAILER_WORDS[retailer]))}`,
    filters.pairsWith.length > 0 &&
      `It has to go with: ${list(names(filters.pairsWith, itemOf, describeItem))}`,
  ].filter((line): line is string => Boolean(line))

  const worn = ctx.profile?.sizes ?? {}
  const sizes = category
    ? `Size: ${sizeFor(category.group, worn) ?? 'not given'}`
    : `Sizes: ${
        list(
          (['tops', 'bottoms', 'footwear'] as const).flatMap((group) => {
            const size = sizeFor(group, worn)
            return size ? [`${group === 'footwear' ? 'shoes' : group} ${size}`] : []
          }),
        ) || 'not given'
      }`

  const similar = ctx.items
    .filter((item) => item.status !== 'retired' && (!category || item.categoryId === category.id))
    .slice(0, 60)
    .map(describeItem)
  const rated = brandLines(ctx.brands)

  return [
    `You are a personal stylist and shopper for one man in India. Research real products on sale in India now and come back with the best ${filters.count} options for the request below, best first. Judge every option against his physique and goal as a stylist would: what the cut, cloth and colour do for his build matters as much as the request itself.`,
    '',
    ...section('request', [
      `"${text}"`,
      ...(tags.length > 0 ? ['', ...tags.map((line) => `- ${line}`)] : []),
    ]),
    '',
    ...section('wearer', [
      `- ${sizes}. Only suggest pieces that come in this size when the page lists sizes.`,
      '- Fits he buys: regular, straight or boxy; no skinny or slim cuts, oversized only if asked.',
      '- Style: core essentials in natural fibres (Zara, Uniqlo and the like), relaxed and resort-leaning rather than office-formal, mostly neutral colours.',
      '- Climate: India, hot and humid for most of the year, so breathable cloth matters.',
      '- Styling aims every look is scored on:',
      ...STYLE_BRIEF.map(
        (area) =>
          `  - ${area.area}: ${area.aim.toLowerCase()}. Wear: ${list(area.wear)}. Skip: ${list(area.skip)}.`,
      ),
    ]),
    ...(rated.length > 0 ? ['', ...section('brands', rated)] : []),
    '',
    ...section('physique', physiqueLines(ctx.profile)),
    ...(similar.length > 0
      ? [
          '',
          ...section('already_owned', [
            'In the closet or on the wishlist already; do not suggest the same piece again:',
            ...similar.map((line) => `- ${line}`),
          ]),
        ]
      : []),
    ...(ctx.alreadySuggested && ctx.alreadySuggested.length > 0
      ? [
          '',
          ...section('already_suggested', [
            'Suggested before for this request; look for different options:',
            ...ctx.alreadySuggested.map((line) => `- ${line}`),
          ]),
        ]
      : []),
    '',
    ...section('rules', [
      "1. Start with the brand's official India site, then Amazon.in, Flipkart, Myntra and AJIO. Open product pages, not just search results.",
      "2. Many retail sites refuse automated visits. Amazon.in and brands' own Shopify shops usually open; Myntra, AJIO, H&M and Zara often refuse or time out. Try a site at most twice, then move on.",
      '3. When a product page will not open, you may still suggest the product from what search results show (its name, brand, price and link). Start its why with "Unverified:" and leave imageUrls empty unless you have real product image URLs.',
      '4. Only suggest products sold in India now, at their listed price in ₹ (not a coupon price).',
      '5. Links: the product page only, without tracking, ref, tag or utm parameters (Amazon: https://www.amazon.in/dp/<ASIN>).',
      "6. Photos: direct image URLs from the retailer's own image CDN, the plain product shot first (the garment on its own), then up to three model or detail shots. Never another product's photo.",
      '7. Check the colour in the photos, not just the colour name. Read the composition; prefer natural fibres.',
      '8. Skip unbranded marketplace items and anything rated under 3.8 stars.',
      '9. Vary the options across brands or retailers where you can, and return your best options even when some are unverified; an empty list is only right when nothing at all matches.',
    ]),
    '',
    ...section('output', [
      'Answer with the structured result only.',
      '- summary: one or two sentences on what you found and any trade-offs.',
      '- suggestions, each with: name (short: colour + garment, e.g. "Navy linen camp-collar shirt"), productName (as the retailer names it), brand, retailer, link, articleNo (if the page shows one), price (₹ number, or null), category, colorFamily, colorName, colorHex (#rrggbb picked from the photo, or null), materials (lower-case fibres, e.g. ["linen", "cotton"]), fit, sleeve, pattern, tier, seasons, why and imageUrls.',
      '- why: one or two sentences on why it suits the request and what it does for his physique and goal.',
      `- category: exactly one of ${list(ctx.categories.map((entry) => entry.name))}.`,
      `- colorFamily: one of ${list(COLOR_FAMILIES)}.`,
      `- seasons: every season the fabric suits, from ${list(SEASONS)}.`,
    ]),
  ].join('\n')
}
