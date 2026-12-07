import * as z from 'zod'

export const tripsSearchSchema = z.object({
  open: z.enum(['new']).optional().catch(undefined),
})
