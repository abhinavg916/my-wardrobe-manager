import * as z from 'zod'
import { IsoDateSchema, WeatherSchema } from '#shared/model/schema.ts'

export const stylistSearchSchema = z.object({
  week: IsoDateSchema.optional().catch(undefined),
  day: IsoDateSchema.optional().catch(undefined),
  wishlist: z.boolean().optional().catch(undefined),
  weather: WeatherSchema.optional().catch(undefined),
  seed: z.int().min(1).optional().catch(undefined),
})

export type StylistSearch = z.infer<typeof stylistSearchSchema>
