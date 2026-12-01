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

export const SCHEMA_VERSION = 6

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

export const BrandInputSchema = z.strictObject({
  name: name(80),
  knownFor: z.array(BrandStrengthSchema).max(30).default([]),
  website: optionalUrl,
  notes: optionalText(2000),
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

export const TripLookSchema = z.strictObject({
  label: name(60), // "Day", "Night", "Kayaking"
  outfitId: optionalId, // cleared when the outfit is deleted, so the plan keeps its slot
  notes: optionalText(1000),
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
})
export type Db = z.output<typeof DbSchema>
export type CollectionName = Exclude<keyof Db, 'schemaVersion'>
