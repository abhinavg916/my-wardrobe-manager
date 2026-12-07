import type * as z from 'zod'
import type { ProfileSchema } from '#shared/model/schema.ts'

export type ProfileValues = z.input<typeof ProfileSchema>

export type ProfileOutput = z.output<typeof ProfileSchema>

export const filled = <T extends object>(stored: T, worked: T): T => ({
  ...worked,
  ...Object.fromEntries(Object.entries(stored).filter(([, value]) => value !== undefined)),
})
