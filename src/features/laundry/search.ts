import * as z from 'zod'
import { MACHINES } from '#shared/fabrics/care.ts'

export const LAUNDRY_VIEWS = ['fabrics', 'shelf', 'basics'] as const

export type LaundryView = (typeof LAUNDRY_VIEWS)[number]

export const laundrySearchSchema = z.object({
  view: z.enum(LAUNDRY_VIEWS).optional().catch(undefined),
  machine: z.enum(MACHINES).optional().catch(undefined),
})

export type LaundrySearch = z.infer<typeof laundrySearchSchema>
