import * as z from 'zod'
import { BRAND_CORES, PRICE_BANDS } from '#shared/model/schema.ts'
import { DensityParamSchema } from '@/common/density'

export const brandsSearchSchema = z.object({
  view: z.enum(['mine']).optional().catch(undefined),
  layout: z.enum(['table']).optional().catch(undefined),
  core: z.array(z.enum(BRAND_CORES)).optional().catch(undefined),
  segment: z.array(z.string()).optional().catch(undefined),
  band: z.array(z.enum(PRICE_BANDS)).optional().catch(undefined),
})

export type BrandsSearch = z.infer<typeof brandsSearchSchema>

export const brandSearchSchema = z.object({
  density: DensityParamSchema,
  line: z.string().optional().catch(undefined),
})
