/**
 * What Claude returns for an item request. RESEARCH_JSON_SCHEMA goes to the CLI
 * (`--json-schema`), which makes the model answer in that shape; ResearchResultSchema then reads
 * it leniently: a value outside a list (a colour family, a fit) is dropped rather than failing
 * the whole research.
 */
import * as z from 'zod'
import {
  COLOR_FAMILIES,
  ColorFamilySchema,
  FITS,
  FitSchema,
  PATTERNS,
  PatternSchema,
  SEASONS,
  SeasonSchema,
  SLEEVES,
  SleeveSchema,
  TIERS,
  TierSchema,
} from '../model/schema.ts'

const nullable = (schema: Record<string, unknown>) => ({ anyOf: [schema, { type: 'null' }] })
const text = { type: 'string' }
const textList = { type: 'array', items: text }

export const RESEARCH_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['summary', 'suggestions'],
  properties: {
    summary: text,
    suggestions: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [
          'name',
          'productName',
          'brand',
          'retailer',
          'link',
          'price',
          'category',
          'colorFamily',
          'colorName',
          'materials',
          'why',
          'imageUrls',
        ],
        properties: {
          name: text,
          productName: text,
          brand: text,
          retailer: text,
          link: text,
          articleNo: nullable(text),
          price: nullable({ type: 'number' }),
          category: text,
          colorFamily: { type: 'string', enum: [...COLOR_FAMILIES] },
          colorName: text,
          colorHex: nullable(text),
          materials: textList,
          fit: nullable({ type: 'string', enum: [...FITS] }),
          sleeve: nullable({ type: 'string', enum: [...SLEEVES] }),
          pattern: nullable({ type: 'string', enum: [...PATTERNS] }),
          tier: nullable({ type: 'string', enum: [...TIERS] }),
          seasons: { type: 'array', items: { type: 'string', enum: [...SEASONS] } },
          why: text,
          imageUrls: textList,
        },
      },
    },
  },
} as const

const loose = <T extends z.ZodType>(schema: T) => schema.optional().catch(undefined)

export const ResearchSuggestionSchema = z.object({
  name: z.string().trim().min(1).max(120),
  productName: loose(z.string().trim().max(200)),
  brand: loose(z.string().trim().max(80)),
  retailer: loose(z.string().trim().max(80)),
  link: loose(z.string().trim().max(2000)),
  articleNo: loose(z.string().trim().max(100)),
  price: loose(z.number().nonnegative()),
  category: loose(z.string().trim().max(80)),
  colorFamily: loose(ColorFamilySchema),
  colorName: loose(z.string().trim().max(60)),
  colorHex: loose(z.string().regex(/^#[0-9a-fA-F]{6}$/)),
  materials: z.array(z.string()).catch([]),
  fit: loose(FitSchema),
  sleeve: loose(SleeveSchema),
  pattern: loose(PatternSchema),
  tier: loose(TierSchema),
  seasons: z.array(z.string()).catch([]),
  why: loose(z.string().trim().max(1000)),
  imageUrls: z.array(z.string()).catch([]),
})
export type ResearchSuggestion = z.output<typeof ResearchSuggestionSchema>

export const ResearchResultSchema = z.object({
  summary: z.string().catch(''),
  suggestions: z.array(z.unknown()).catch([]),
})

/** Reads the model's answer; suggestions that don't make sense on their own are dropped. */
export function readResearch(output: unknown) {
  const result = ResearchResultSchema.parse(output ?? {})
  const suggestions = result.suggestions.flatMap((entry) => {
    const parsed = ResearchSuggestionSchema.safeParse(entry)
    if (!parsed.success) return []
    const seasons = parsed.data.seasons.flatMap((season) => {
      const known = SeasonSchema.safeParse(season.toLowerCase())
      return known.success ? [known.data] : []
    })
    return [{ ...parsed.data, seasons }]
  })
  return { summary: result.summary.trim(), suggestions }
}

const TRACKING =
  /^(utm_|ref|ref_|tag|psc|qid|sr|keywords|crid|sprefix|th|linkcode|camp|creative|ascsubtag|gclid|fbclid|_encoding|pd_rd_|pf_rd_|content-id)/i

/**
 * A product link without tracking: Amazon becomes /dp/<ASIN>, and query parameters that only
 * track (utm_*, ref, tag…) are dropped; ones that pick the product (a colour code) stay.
 */
export function cleanProductLink(link: string | undefined): string | undefined {
  if (!link) return undefined
  let url: URL
  try {
    url = new URL(link)
  } catch {
    return undefined
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return undefined
  if (/(^|\.)amazon\.in$/.test(url.hostname)) {
    const asin = /\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i.exec(url.pathname)?.[1]
    if (asin) return `https://www.amazon.in/dp/${asin.toUpperCase()}`
  }
  for (const key of [...url.searchParams.keys()]) {
    if (TRACKING.test(key)) url.searchParams.delete(key)
  }
  url.hash = ''
  return url.toString()
}
