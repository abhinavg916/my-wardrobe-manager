import * as z from 'zod'

export const PROFILE_VIEWS = ['body', 'clothes', 'physique'] as const
export type ProfileView = (typeof PROFILE_VIEWS)[number]

export const profileSearchSchema = z.object({
  view: z.enum(PROFILE_VIEWS).optional().catch(undefined),
})
