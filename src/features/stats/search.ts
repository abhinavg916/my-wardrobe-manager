import * as z from 'zod'

export const statsSearchSchema = z.object({
  wishlist: z.boolean().optional().catch(undefined),
})
