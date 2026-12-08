import * as z from 'zod'

export const outfitIdeasSearchSchema = z.object({
  tags: z
    .array(z.string().regex(/^[a-z]+:[a-z0-9-]+$/))
    .optional()
    .catch(undefined),
  view: z.enum(['looks', 'saved', 'colours', 'gaps', 'build']).optional().catch(undefined),
  go: z.boolean().optional().catch(undefined),
  seed: z.int().min(1).optional().catch(undefined),
  wishlist: z.boolean().optional().catch(undefined),
  closet: z.boolean().optional().catch(undefined),
})

export type OutfitIdeasSearch = z.infer<typeof outfitIdeasSearchSchema>

export type StylistView = NonNullable<OutfitIdeasSearch['view']>
