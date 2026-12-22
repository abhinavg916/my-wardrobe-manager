/**
 * What Claude returns for a bill. BILL_JSON_SCHEMA goes to the CLI (`--json-schema`), which makes
 * the model answer in that shape; readBillAnswer then reads it leniently, like readResearch: a
 * value outside a list (a colour family, a fit) is dropped rather than failing the whole bill.
 *
 * There is deliberately no field for anything personal on the bill (the customer, staff, invoice
 * number, payment, the store's address): what isn't asked for can't end up in db.json.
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

export const BILL_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['store', 'date', 'summary', 'lines'],
  properties: {
    store: nullable(text),
    date: nullable(text),
    summary: text,
    lines: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [
          'name',
          'productName',
          'brand',
          'articleNo',
          'size',
          'quantity',
          'price',
          'link',
          'category',
          'colorFamily',
          'colorName',
          'materials',
          'seasons',
          'imageUrls',
          'note',
        ],
        properties: {
          name: text,
          productName: nullable(text),
          brand: nullable(text),
          articleNo: nullable(text),
          size: nullable(text),
          quantity: { type: 'integer' },
          price: nullable({ type: 'number' }),
          link: nullable(text),
          category: nullable(text),
          colorFamily: nullable({ type: 'string', enum: [...COLOR_FAMILIES] }),
          colorName: nullable(text),
          colorHex: nullable(text),
          materials: textList,
          fit: nullable({ type: 'string', enum: [...FITS] }),
          sleeve: nullable({ type: 'string', enum: [...SLEEVES] }),
          pattern: nullable({ type: 'string', enum: [...PATTERNS] }),
          tier: nullable({ type: 'string', enum: [...TIERS] }),
          seasons: { type: 'array', items: { type: 'string', enum: [...SEASONS] } },
          imageUrls: textList,
          note: nullable(text),
        },
      },
    },
  },
} as const

const loose = <T extends z.ZodType>(schema: T) => schema.optional().catch(undefined)

export const BillAnswerLineSchema = z.object({
  name: z.string().trim().min(1).max(120),
  productName: loose(z.string().trim().max(200)),
  brand: loose(z.string().trim().max(80)),
  articleNo: loose(z.string().trim().max(100)),
  size: loose(z.string().trim().max(40)),
  quantity: z.int().min(1).max(99).catch(1),
  price: loose(z.number().nonnegative()),
  link: loose(z.string().trim().max(2000)),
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
  imageUrls: z.array(z.string()).catch([]),
  note: loose(z.string().trim().max(500)),
})
export type BillAnswerLine = z.output<typeof BillAnswerLineSchema>

const BillAnswerSchema = z.object({
  store: z.string().trim().max(80).nullish().catch(undefined),
  date: z.string().trim().nullish().catch(undefined),
  summary: z.string().catch(''),
  lines: z.array(z.unknown()).catch([]),
})

/** The bill's month (YYYY-MM) from the date Claude read, when it's a real date. */
function monthOf(date: string | null | undefined): string | undefined {
  const match = date ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(date) : null
  if (!match) return undefined
  const month = Number(match[2])
  return month >= 1 && month <= 12 ? `${match[1]}-${match[2]}` : undefined
}

/** Reads the model's answer; lines that don't make sense on their own are dropped. */
export function readBillAnswer(output: unknown) {
  const answer = BillAnswerSchema.parse(output ?? {})
  const lines = answer.lines.flatMap((entry) => {
    const parsed = BillAnswerLineSchema.safeParse(entry)
    if (!parsed.success) return []
    const seasons = parsed.data.seasons.flatMap((season) => {
      const known = SeasonSchema.safeParse(season.toLowerCase())
      return known.success ? [known.data] : []
    })
    return [{ ...parsed.data, seasons }]
  })
  return {
    store: answer.store || undefined,
    purchasedAt: monthOf(answer.date),
    summary: answer.summary.trim(),
    lines,
  }
}
