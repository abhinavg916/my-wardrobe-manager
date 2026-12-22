/**
 * The single source of truth for the data model. Used by the server (validating db.json and every
 * request body) and by the client (forms, URL search params, types).
 *
 * Conventions:
 * - `XInputSchema` is what the client sends; `XSchema` adds server-owned fields (id, timestamps).
 * - Objects are strict: unknown keys are errors, which catches typos when hand-editing db.json.
 * - Free-text lists (tags, materials) are trimmed, lowercased and de-duplicated, so "Linen" and
 *   "linen " can't become two different filter values.
 * - Optional text fields treat "" as absent, so empty form inputs don't get stored.
 */
import * as z from 'zod'

export const SCHEMA_VERSION = 22

// ---------------------------------------------------------------------------------------------
// Fixed option lists. Arrays are exported for UI iteration; order is display order.

export const CATEGORY_GROUPS = [
  'tops',
  'bottoms',
  'outerwear',
  'footwear',
  'innerwear',
  'accessories',
] as const
export const CategoryGroupSchema = z.enum(CATEGORY_GROUPS)
export type CategoryGroup = z.infer<typeof CategoryGroupSchema>

/** Coarse colour buckets used for filtering. The exact shade lives in `Color.name` / `Color.hex`. */
export const COLOR_FAMILIES = [
  'black',
  'grey',
  'white',
  'cream',
  'beige',
  'brown',
  'navy',
  'blue',
  'green',
  'olive',
  'red',
  'pink',
  'orange',
  'yellow',
  'purple',
  'multi',
] as const
export const ColorFamilySchema = z.enum(COLOR_FAMILIES)
export type ColorFamily = z.infer<typeof ColorFamilySchema>

export const FITS = ['slim', 'regular', 'straight', 'relaxed', 'oversized', 'boxy'] as const
export const FitSchema = z.enum(FITS)
export type Fit = z.infer<typeof FitSchema>

export const SLEEVES = ['sleeveless', 'half', 'full'] as const
export const SleeveSchema = z.enum(SLEEVES)
export type Sleeve = z.infer<typeof SleeveSchema>

export const PATTERNS = ['solid', 'striped', 'checked', 'printed', 'graphic', 'textured'] as const
export const PatternSchema = z.enum(PATTERNS)
export type Pattern = z.infer<typeof PatternSchema>

/** Quality tier, lowest to highest. */
export const TIERS = ['plain', 'comfort', 'premium'] as const
export const TierSchema = z.enum(TIERS)
export type Tier = z.infer<typeof TierSchema>

export const WEATHERS = ['hot', 'mild', 'cold', 'rainy'] as const
export const WeatherSchema = z.enum(WEATHERS)
export type Weather = z.infer<typeof WeatherSchema>

/** Indian seasons: spring Feb–Mar, summer Apr–Jun, monsoon Jul–Sep, autumn Oct–Nov, winter Dec–Jan. */
export const SEASONS = ['spring', 'summer', 'monsoon', 'autumn', 'winter'] as const
export const SeasonSchema = z.enum(SEASONS)
export type Season = z.infer<typeof SeasonSchema>

/**
 * - wishlist: not owned yet (can go in outfits for planning; can't be logged as worn)
 * - active / laundry / stored: owned
 * - retired: no longer worn; kept because outfits or wear logs reference it
 */
export const ITEM_STATUSES = ['wishlist', 'active', 'laundry', 'stored', 'retired'] as const
export const ItemStatusSchema = z.enum(ITEM_STATUSES)
export type ItemStatus = z.infer<typeof ItemStatusSchema>

// ---------------------------------------------------------------------------------------------
// Primitives

const uniq = <T>(values: T[]): T[] => [...new Set(values)]

/** Entity ids. Generated with crypto.randomUUID(), but any non-empty string is accepted. */
export const IdSchema = z.string().trim().min(1, 'Required')
const optionalId = z
  .string()
  .trim()
  .transform((v) => v || undefined)
  .optional()
const idList = z.array(IdSchema).max(200).transform(uniq)

/** Image ids become file names, so they must be real UUIDs (no path tricks). */
export const ImageIdSchema = z.uuid()

/** Calendar date, YYYY-MM-DD. */
export const IsoDateSchema = z.iso.date()
/** Calendar month, YYYY-MM. */
export const IsoMonthSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use YYYY-MM, e.g. 2026-11')
/** Timestamp, as produced by Date#toISOString(). */
export const IsoDateTimeSchema = z.iso.datetime({ offset: true })

const name = (max: number) => z.string().trim().min(1, 'Required').max(max)
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || undefined)
    .optional()
const optionalUrl = z
  .string()
  .trim()
  .max(2000)
  .transform((v) => v || undefined)
  .pipe(z.url({ protocol: /^https?$/, error: 'Must be an http(s) link' }).optional())
  .optional()
const tagList = z.array(z.string().trim().toLowerCase().min(1).max(50)).max(50).transform(uniq)

// ---------------------------------------------------------------------------------------------
// Category: the garment type (T-shirts, Chinos, Chelsea boots…). Body part comes from `group`.

export const CategoryInputSchema = z.strictObject({
  name: name(60),
  group: CategoryGroupSchema,
  sortOrder: z.int().min(0).default(0),
})
export const CategorySchema = CategoryInputSchema.extend({ id: IdSchema })
export type CategoryInput = z.input<typeof CategoryInputSchema>
export type Category = z.output<typeof CategorySchema>

// ---------------------------------------------------------------------------------------------
// Occasion: where/when an item is worn. One level of nesting (Fitness › Running).

export const OccasionInputSchema = z.strictObject({
  name: name(60),
  parentId: optionalId,
  sortOrder: z.int().min(0).default(0),
})
export const OccasionSchema = OccasionInputSchema.extend({ id: IdSchema })
export type OccasionInput = z.input<typeof OccasionInputSchema>
export type Occasion = z.output<typeof OccasionSchema>

// ---------------------------------------------------------------------------------------------
// Brand, with what it's known for (doubles as a shopping guide).

export const BrandStrengthSchema = z.strictObject({
  segment: name(60), // e.g. "Partywear", "Footwear"
  specialty: optionalText(100), // e.g. "Night", "Running"
})
export type BrandStrength = z.output<typeof BrandStrengthSchema>

/**
 * The owner's own ranking of a brand, best first (a tier list). A+ and B+ sit between S and A
 * and between A and B, the two tiers that had grown crowded.
 */
export const BRAND_RANKS = ['S', 'A+', 'A', 'B+', 'B', 'C', 'D', 'E'] as const
export type BrandRank = (typeof BRAND_RANKS)[number]

/**
 * Where a brand's core men's range sits on price, at full price in India. Tops: value is a tee
 * under ₹700 or a shirt under ₹1,500; mid up to ₹1,500 / ₹3,000; premium up to ₹4,000 / ₹7,000;
 * luxury above. Footwear and ethnic wear have their own steps (see catalog-curation.md).
 */
/** What a brand is at heart, in a word or two (Manyavar: ethnic). */
export const BRAND_CORES = [
  'formal',
  'ethnic',
  'footwear',
  'casual',
  'street',
  'active',
  'smart',
  'basics',
  'accessories',
] as const
export type BrandCore = (typeof BRAND_CORES)[number]

export const PRICE_BANDS = ['value', 'mid', 'premium', 'luxury'] as const
export type PriceBand = (typeof PRICE_BANDS)[number]

export const BrandInputSchema = z.strictObject({
  name: name(80),
  rank: z.enum(BRAND_RANKS).optional(),
  priceBand: z.enum(PRICE_BANDS).optional(),
  core: z.enum(BRAND_CORES).optional(),
  knownFor: z.array(BrandStrengthSchema).max(30).default([]),
  website: optionalUrl,
  notes: optionalText(2000),
  /** A square logo, stored like item photos (an image id in DATA_DIR/images). */
  logoId: ImageIdSchema.optional(),
})
export const BrandSchema = BrandInputSchema.extend({ id: IdSchema })
export type BrandInput = z.input<typeof BrandInputSchema>
export type BrandInputData = z.output<typeof BrandInputSchema>
export type Brand = z.output<typeof BrandSchema>

// ---------------------------------------------------------------------------------------------
// Item

export const ColorSchema = z.strictObject({
  family: ColorFamilySchema,
  name: optionalText(60), // your own label: "Heather grey", "Dark indigo"
  hex: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Must look like #1F2A44')
    .transform((v) => v.toLowerCase())
    .optional(),
})
export type ColorInput = z.input<typeof ColorSchema>
export type Color = z.output<typeof ColorSchema>

export const ItemInputSchema = z.strictObject({
  name: name(120),
  categoryId: IdSchema,
  brandId: optionalId,
  productName: optionalText(200), // the maker's name for it: "RS Surge", "Supima Crew Neck"
  articleNo: optionalText(100),
  link: optionalUrl,

  /** First entry is the main colour; the rest are accents. */
  colors: z.array(ColorSchema).max(10).default([]),
  pattern: PatternSchema.optional(),
  materials: tagList.default([]),
  fit: FitSchema.optional(),
  sleeve: SleeveSchema.optional(),
  size: optionalText(50),
  tier: TierSchema.optional(),

  occasionIds: idList.default([]),
  weather: z.array(WeatherSchema).transform(uniq).default([]),
  /** Seasons the piece suits, from its fabric and type (several are fine). */
  seasons: z.array(SeasonSchema).transform(uniq).default([]),
  tags: tagList.default([]),

  /** Price per piece, in ₹. */
  price: z.number().nonnegative().max(100_000_000).optional(),
  quantity: z.int().min(1).max(99).default(1),
  /** Month and year only, YYYY-MM. */
  purchasedAt: IsoMonthSchema.optional(),
  status: ItemStatusSchema.default('active'),

  pairsWith: optionalText(1000),
  notes: optionalText(5000),
  /** Anything that doesn't have its own field yet: { "Fabric": "220 GSM" }. */
  attributes: z.record(z.string().trim().min(1).max(50), z.string().trim().max(500)).default({}),

  /** First entry is the cover photo. Files live in DATA_DIR/images, never in the JSON. */
  imageIds: z.array(ImageIdSchema).max(20).transform(uniq).default([]),
})
export const ItemSchema = ItemInputSchema.extend({
  id: IdSchema,
  createdAt: IsoDateTimeSchema,
  updatedAt: IsoDateTimeSchema,
})
export type ItemInput = z.input<typeof ItemInputSchema>
export type ItemInputData = z.output<typeof ItemInputSchema>
export type Item = z.output<typeof ItemSchema>

// ---------------------------------------------------------------------------------------------
// Outfit

export const OutfitInputSchema = z.strictObject({
  name: optionalText(100),
  itemIds: idList.pipe(z.array(IdSchema).min(1, 'Pick at least one item')),
  occasionIds: idList.default([]),
  tags: tagList.default([]),
  rating: z.int().min(1).max(5).optional(),
  notes: optionalText(2000),
})
export const OutfitSchema = OutfitInputSchema.extend({
  id: IdSchema,
  createdAt: IsoDateTimeSchema,
})
export type OutfitInput = z.input<typeof OutfitInputSchema>
export type OutfitInputData = z.output<typeof OutfitInputSchema>
export type Outfit = z.output<typeof OutfitSchema>

// ---------------------------------------------------------------------------------------------
// Wear log: what was worn on a day. Wear counts are derived from these (see stats/wear-stats.ts).

export const WearLogInputSchema = z.strictObject({
  date: IsoDateSchema,
  itemIds: idList.pipe(z.array(IdSchema).min(1, 'Pick at least one item')),
  outfitId: optionalId,
})
export const WearLogSchema = WearLogInputSchema.extend({ id: IdSchema })
export type WearLogInput = z.input<typeof WearLogInputSchema>
export type WearLogInputData = z.output<typeof WearLogInputSchema>
export type WearLog = z.output<typeof WearLogSchema>

// ---------------------------------------------------------------------------------------------
// Trip: a day-by-day plan of looks. Each look points at a saved outfit.

/**
 * One piece of a stylist's ideal look for a trip: not in the closet, so it's described rather
 * than linked. The category is matched by name when the look is scored, so it never blocks
 * changes to the categories.
 */
export const IdealPieceSchema = z.strictObject({
  name: name(120),
  brand: name(80),
  category: name(60), // "Shirts", "Loafers"
  colors: z.array(ColorSchema).min(1).max(5),
  materials: tagList.default([]),
  fit: FitSchema.optional(),
  sleeve: SleeveSchema.optional(),
  pattern: PatternSchema.optional(),
})
/** What a top stylist would put the owner in for a trip look, with no budget. */
export const IdealLookSchema = z.strictObject({
  pieces: z.array(IdealPieceSchema).min(1).max(10),
  notes: optionalText(1000),
})
export const TripLookSchema = z.strictObject({
  label: name(60), // "Day", "Night", "Kayaking"
  outfitId: optionalId, // cleared when the outfit is deleted, so the plan keeps its slot
  notes: optionalText(1000),
  ideal: IdealLookSchema.optional(),
})
export const TripDaySchema = z.strictObject({
  date: IsoDateSchema,
  label: optionalText(40), // splits one date into parts, e.g. "Day" and "Night"
  places: optionalText(500),
  dressCode: optionalText(100),
  vibe: optionalText(500),
  looks: z.array(TripLookSchema).max(10).default([]),
})
export const TripInputSchema = z.strictObject({
  name: name(100),
  destination: optionalText(100),
  notes: optionalText(5000),
  // The weather to dress for; overrides the calendar season (Goa in December is hot).
  climate: WeatherSchema.optional(),
  days: z.array(TripDaySchema).max(60).default([]),
})
export const TripSchema = TripInputSchema.extend({
  id: IdSchema,
  createdAt: IsoDateTimeSchema,
})
export type TripInput = z.input<typeof TripInputSchema>
export type TripDay = z.output<typeof TripDaySchema>
export type TripLook = z.output<typeof TripLookSchema>
export type IdealLook = z.output<typeof IdealLookSchema>
export type IdealPiece = z.output<typeof IdealPieceSchema>
export type Trip = z.output<typeof TripSchema>

// ---------------------------------------------------------------------------------------------
// Feedback: what the owner did with a suggested look (saved it, skipped it or wore it). It's the
// raw material for learning their taste (see product/learning-suggestions.md), so each entry also
// keeps the generator's tags and the stylist's per-parameter scores at the time.

export const FEEDBACK_VERDICTS = ['saved', 'skipped', 'worn'] as const
export const FeedbackVerdictSchema = z.enum(FEEDBACK_VERDICTS)
export type FeedbackVerdict = z.infer<typeof FeedbackVerdictSchema>

export const FeedbackInputSchema = z.strictObject({
  verdict: FeedbackVerdictSchema,
  itemIds: idList.pipe(z.array(IdSchema).min(1, 'Pick at least one item')),
  tags: tagList.default([]), // e.g. "occasion:date", "fabric:linen"
  scores: z.record(z.string().trim().min(1).max(40), z.number()).default({}),
  outfitId: optionalId, // the outfit a saved look became; cleared when that outfit is deleted
})
export const FeedbackSchema = FeedbackInputSchema.extend({
  id: IdSchema,
  createdAt: IsoDateTimeSchema,
})
export type FeedbackInput = z.input<typeof FeedbackInputSchema>
export type Feedback = z.output<typeof FeedbackSchema>

// ---------------------------------------------------------------------------------------------
// Item requests: the owner describes a piece in their own words plus tags ("a navy linen shirt
// for Goa evenings"); the server turns it into a prompt, Claude Code researches it headless
// (server/research/) and the suggestions wait for review. Approved ones become wishlist items.
// Ids inside a request (categories, brands, occasions, items) are history, not references: the
// app tolerates ones that no longer exist, so deleting those is never blocked by a request.

export const REQUEST_STATUSES = ['queued', 'researching', 'ready', 'failed'] as const
export const RequestStatusSchema = z.enum(REQUEST_STATUSES)
export type RequestStatus = z.infer<typeof RequestStatusSchema>

export const REQUEST_RETAILERS = ['brand', 'myntra', 'amazon', 'flipkart', 'ajio'] as const
export const RequestRetailerSchema = z.enum(REQUEST_RETAILERS)
export type RequestRetailer = z.infer<typeof RequestRetailerSchema>

export const RequestFiltersSchema = z.strictObject({
  categoryId: optionalId,
  occasionIds: idList.default([]),
  seasons: z.array(SeasonSchema).transform(uniq).default([]),
  colors: z.array(ColorFamilySchema).transform(uniq).default([]),
  /** Textile ids from shared/fabrics/taxonomy.ts ("linen", "oxford"). */
  textiles: z.array(z.string().trim().min(1).max(40)).max(30).transform(uniq).default([]),
  fits: z.array(FitSchema).transform(uniq).default([]),
  patterns: z.array(PatternSchema).transform(uniq).default([]),
  sleeve: SleeveSchema.optional(),
  tiers: z.array(TierSchema).transform(uniq).default([]),
  brandIds: idList.default([]),
  /** Most the owner wants to pay per piece, in ₹. */
  budget: z.number().nonnegative().max(100_000_000).optional(),
  /** Owned or wishlist pieces the new one should go with. */
  pairsWith: idList.default([]),
  retailers: z.array(RequestRetailerSchema).transform(uniq).default([]),
  /** How many options to come back with. */
  count: z.int().min(1).max(8).default(4),
})
export type RequestFiltersInput = z.input<typeof RequestFiltersSchema>
export type RequestFilters = z.output<typeof RequestFiltersSchema>

export const ItemRequestInputSchema = z.strictObject({
  text: z.string().trim().min(3, 'Say what you are looking for').max(600),
  filters: RequestFiltersSchema.prefault({}),
})
export type ItemRequestInput = z.input<typeof ItemRequestInputSchema>

export const SUGGESTION_VERDICTS = ['added', 'skipped'] as const
export const SuggestionVerdictSchema = z.enum(SUGGESTION_VERDICTS)
export type SuggestionVerdict = z.infer<typeof SuggestionVerdictSchema>

export const RequestSuggestionSchema = z.strictObject({
  id: IdSchema,
  name: name(120),
  productName: optionalText(200),
  /** The brand as the retailer names it; matched to (or added as) a Brand on approval. */
  brand: optionalText(80),
  retailer: optionalText(80),
  link: optionalUrl,
  articleNo: optionalText(100),
  /** Listed price in ₹. */
  price: z.number().nonnegative().max(100_000_000).optional(),
  categoryId: optionalId,
  colors: z.array(ColorSchema).max(10).default([]),
  materials: tagList.default([]),
  fit: FitSchema.optional(),
  sleeve: SleeveSchema.optional(),
  pattern: PatternSchema.optional(),
  tier: TierSchema.optional(),
  seasons: z.array(SeasonSchema).transform(uniq).default([]),
  /** Why it answers the request, in a sentence or two. */
  why: optionalText(1000),
  imageIds: z.array(ImageIdSchema).max(10).transform(uniq).default([]),
  verdict: SuggestionVerdictSchema.optional(),
  /** The wishlist item it became. */
  itemId: optionalId,
})
export type RequestSuggestion = z.output<typeof RequestSuggestionSchema>

export const ItemRequestSchema = ItemRequestInputSchema.extend({
  id: IdSchema,
  createdAt: IsoDateTimeSchema,
  /** Exactly what was sent to Claude. */
  prompt: z.string().max(40_000),
  status: RequestStatusSchema,
  startedAt: IsoDateTimeSchema.optional(),
  finishedAt: IsoDateTimeSchema.optional(),
  error: optionalText(2000),
  /** Claude's own summary of what it found. */
  summary: optionalText(2000),
  costUsd: z.number().nonnegative().optional(),
  suggestions: z.array(RequestSuggestionSchema).max(30).default([]),
})
export type ItemRequest = z.output<typeof ItemRequestSchema>

// ---------------------------------------------------------------------------------------------
// Bills: a shop's bill (a PDF or photos) uploaded to add what was bought in store. Claude Code
// reads the pages and finds each piece online by its code (server/research/), and each line
// waits for review: added to the closet as owned, or marking a wishlist piece as bought.
// The bill itself is never stored: its pages live in a temporary folder outside DATA_DIR until
// they've been read, and only the pieces come back (no customer, payment or invoice details),
// because db.json is public. Ids inside a bill are history, like a request's.

export const BillLineSchema = z.strictObject({
  id: IdSchema,
  /** Short: colour + garment ("White linen box-fit shirt"). */
  name: name(120),
  /** As the bill or the brand's site names it. */
  productName: optionalText(200),
  /** The line's brand; matched to (or added as) a Brand on approval. */
  brand: optionalText(80),
  /** The style and colour code, without the size ("4SHS047-03"). */
  articleNo: optionalText(100),
  size: optionalText(40),
  quantity: z.int().min(1).max(99).default(1),
  /** Listed price in ₹ (the rate before discounts). */
  price: z.number().nonnegative().max(100_000_000).optional(),
  link: optionalUrl,
  categoryId: optionalId,
  colors: z.array(ColorSchema).max(10).default([]),
  materials: tagList.default([]),
  fit: FitSchema.optional(),
  sleeve: SleeveSchema.optional(),
  pattern: PatternSchema.optional(),
  tier: TierSchema.optional(),
  seasons: z.array(SeasonSchema).transform(uniq).default([]),
  /** What Claude couldn't confirm ("Not found online"), in a sentence. */
  note: optionalText(500),
  imageIds: z.array(ImageIdSchema).max(10).transform(uniq).default([]),
  verdict: SuggestionVerdictSchema.optional(),
  /** The closet item it became (or the wishlist piece it marked as bought). */
  itemId: optionalId,
})
export type BillLine = z.output<typeof BillLineSchema>

export const BillSchema = z.strictObject({
  id: IdSchema,
  createdAt: IsoDateTimeSchema,
  /** Exactly what was sent to Claude with the pages. */
  prompt: z.string().max(40_000),
  status: RequestStatusSchema,
  startedAt: IsoDateTimeSchema.optional(),
  finishedAt: IsoDateTimeSchema.optional(),
  error: optionalText(2000),
  /** The shop as the bill names it ("Snitch"). */
  store: optionalText(80),
  /** The month on the bill, which becomes each piece's purchasedAt. */
  purchasedAt: IsoMonthSchema.optional(),
  /** Claude's own summary of what it read and found. */
  summary: optionalText(2000),
  costUsd: z.number().nonnegative().optional(),
  lines: z.array(BillLineSchema).max(60).default([]),
})
export type Bill = z.output<typeof BillSchema>

// ---------------------------------------------------------------------------------------------
// Profile: the owner's body stats, body shape, clothing sizes now and to aim for, goals and the
// physique they're working towards (the My profile tab). One per file. The owner chose to keep
// it in the repository with the rest of the data (decision 36), so it is public too.

export const BODY_SHAPES = [
  'rectangle',
  'inverted-triangle',
  'triangle',
  'oval',
  'trapezoid',
] as const
export const BodyShapeSchema = z.enum(BODY_SHAPES)
export type BodyShape = z.infer<typeof BodyShapeSchema>

export const TOP_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'] as const
export const TopSizeSchema = z.enum(TOP_SIZES)
export type TopSize = z.infer<typeof TopSizeSchema>

const measure = (max: number) => z.number().positive().max(max).optional()

/**
 * Body measurements as the owner takes them: height in cm, girths and lengths in inches (girths
 * all the way round; shoulders across the back).
 */
export const BodyStatsSchema = z.strictObject({
  heightCm: measure(260),
  weightKg: measure(350),
  bodyFatPct: z.number().min(2).max(70).optional(),
  /** Shoulder width across the back, seam to seam. */
  shoulderIn: measure(36),
  /** Around the shoulders at the widest point of the deltoids (the classic V-taper girth). */
  shouldersAroundIn: measure(90),
  chestIn: measure(80),
  /** Waist at the navel (the proportions waist). */
  waistIn: measure(80),
  /** Waist at the pelvis, where trousers sit. */
  lowWaistIn: measure(80),
  hipsIn: measure(80),
  neckIn: measure(28),
  /** Upper arm at its widest, flexed (the arm = calf = neck rule). */
  armIn: measure(30),
  armRelaxedIn: measure(30),
  /** Forearm at its widest, flexed. */
  forearmIn: measure(25),
  forearmRelaxedIn: measure(25),
  thighIn: measure(40),
  calfIn: measure(30),
  inseamIn: measure(48),
})
export type BodyStats = z.output<typeof BodyStatsSchema>

/** Measurements of clothes that fit well now, in inches (chest and hip across both sides). */
export const GarmentFitSchema = z.strictObject({
  chestIn: measure(80),
  shoulderIn: measure(36),
  lengthIn: measure(60),
  sleeveIn: measure(45),
  waistIn: measure(80),
  /** The upper end when two trouser waists fit ("32/34"). */
  waistMaxIn: measure(80),
  hipIn: measure(80),
})
export type GarmentFit = z.output<typeof GarmentFitSchema>

export const ClothingSizesSchema = z.strictObject({
  top: TopSizeSchema.optional(),
  /** Trouser waist in inches (UK); EU is 10 more. */
  waistIn: z.int().min(20).max(60).optional(),
  inseamIn: z.int().min(20).max(45).optional(),
  shoeUk: z.number().min(3).max(16).optional(),
  /** Foot length in cm, for brands that size shoes by it. */
  footCm: z.number().min(15).max(40).optional(),
})
export type ClothingSizes = z.output<typeof ClothingSizesSchema>

const share = z.number().min(0).max(100).optional()

/** A body composition report, as a smart scale prints it. */
export const CompositionSchema = z.strictObject({
  ageYears: z.int().min(10).max(120).optional(),
  bmrKcal: z.number().positive().max(10_000).optional(),
  muscleMassKg: z.number().positive().max(300).optional(),
  muscleMassPct: share,
  skeletalMusclePct: share,
  proteinPct: share,
  boneMassPct: share,
  hydrationPct: share,
  subcutaneousFatPct: share,
  /** The scale's visceral fat rating (1–59). */
  visceralFat: z.number().min(0).max(60).optional(),
  metabolicAgeYears: z.int().min(10).max(120).optional(),
  leanMassKg: z.number().positive().max(300).optional(),
  obesityDegreePct: z.number().min(-100).max(300).optional(),
  mineralKg: z.number().positive().max(20).optional(),
  bestVisualWeightKg: z.number().positive().max(350).optional(),
  standardWeightKg: z.number().positive().max(350).optional(),
  /** The scale's advice, in kg to gain (positive) or lose (negative). */
  weightControlKg: z.number().min(-200).max(200).optional(),
  fatControlKg: z.number().min(-200).max(200).optional(),
  muscleControlKg: z.number().min(-200).max(200).optional(),
})
export type Composition = z.output<typeof CompositionSchema>

export const ProfileSchema = z.strictObject({
  body: BodyStatsSchema.prefault({}),
  /** When the body was last measured, YYYY-MM. */
  measuredAt: IsoMonthSchema.optional(),
  composition: CompositionSchema.prefault({}),
  /** The composition to reach at the target body. */
  goalComposition: CompositionSchema.prefault({}),
  garmentFit: GarmentFitSchema.prefault({}),
  /** What clothes that fit will measure once the target body is reached. */
  targetGarmentFit: GarmentFitSchema.prefault({}),
  sizes: ClothingSizesSchema.prefault({}),
  targetSizes: ClothingSizesSchema.prefault({}),
  /** The goal in the owner's words: a reminder of the target. */
  goalNotes: optionalText(2000),
  /** The physique being worked towards, set with the sliders on My profile. */
  goalBody: BodyStatsSchema.prefault({}),
  updatedAt: IsoDateTimeSchema.optional(),
})
export type ProfileInput = z.input<typeof ProfileSchema>
export type Profile = z.output<typeof ProfileSchema>

// ---------------------------------------------------------------------------------------------
// The whole db.json file

export const DbSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  categories: z.array(CategorySchema).default([]),
  occasions: z.array(OccasionSchema).default([]),
  brands: z.array(BrandSchema).default([]),
  items: z.array(ItemSchema).default([]),
  outfits: z.array(OutfitSchema).default([]),
  wearLogs: z.array(WearLogSchema).default([]),
  trips: z.array(TripSchema).default([]),
  feedback: z.array(FeedbackSchema).default([]),
  requests: z.array(ItemRequestSchema).default([]),
  bills: z.array(BillSchema).default([]),
  profile: ProfileSchema.prefault({}),
})
export type Db = z.output<typeof DbSchema>
export type CollectionName = Exclude<keyof Db, 'schemaVersion'>
