import * as z from 'zod'

export const TODAY_WEATHER = ['hot', 'cold', 'rainy'] as const

export const todaySearchSchema = z.object({
  weather: z.enum(TODAY_WEATHER).optional().catch(undefined),
  look: z.number().int().min(1).optional().catch(undefined),
  status: z.string().optional().catch(undefined),
  open: z.string().optional().catch(undefined),
})

export type TodaySearch = z.infer<typeof todaySearchSchema>
