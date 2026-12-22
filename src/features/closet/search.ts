import * as z from 'zod'
import { TEXTILES } from '#shared/fabrics/textiles.ts'
import {
  CategoryGroupSchema,
  ColorFamilySchema,
  FitSchema,
  ItemStatusSchema,
  PatternSchema,
  SeasonSchema,
  TierSchema,
  WeatherSchema,
} from '#shared/model/schema.ts'
import { ITEM_SORTS } from '#shared/stats/wear-stats.ts'
import { DensityParamSchema } from '@/common/density'

const list = <T extends z.ZodType>(schema: T) => z.array(schema).optional().catch(undefined)

export const TextileSchema = z.enum(TEXTILES)

export const CLOSET_SORTS = [...ITEM_SORTS, 'photos', 'unlocks'] as const
export type ClosetSort = (typeof CLOSET_SORTS)[number]

export const closetSearchSchema = z.object({
  q: z.string().optional().catch(undefined),
  status: ItemStatusSchema.optional().catch(undefined),
  group: CategoryGroupSchema.optional().catch(undefined),
  category: list(z.string()),
  brand: list(z.string()),
  color: list(ColorFamilySchema),
  occasion: list(z.string()),
  weather: list(WeatherSchema),
  season: list(SeasonSchema),
  fit: list(FitSchema),
  pattern: list(PatternSchema),
  tier: list(TierSchema),
  fabric: list(TextileSchema),
  material: list(z.string()),
  tag: list(z.string()),
  withPhoto: z.boolean().optional().catch(undefined),
  idle: z.boolean().optional().catch(undefined),
  noPhoto: z.boolean().optional().catch(undefined),
  noBrand: z.boolean().optional().catch(undefined),
  sort: z.enum(CLOSET_SORTS).optional().catch(undefined),
  density: DensityParamSchema,
  layout: z.enum(['list']).optional().catch(undefined),
  open: z.enum(['add', 'request', 'bill']).optional().catch(undefined),
})

export type ClosetSearch = z.infer<typeof closetSearchSchema>

export type ClosetStatus = ClosetSearch['status']
