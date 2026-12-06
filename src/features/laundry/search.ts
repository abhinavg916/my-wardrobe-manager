import * as z from 'zod'
import { MACHINES } from '#shared/fabrics/care.ts'

export const laundrySearchSchema = z.object({
  machine: z.enum(MACHINES).optional().catch(undefined),
})

export type LaundrySearch = z.infer<typeof laundrySearchSchema>
