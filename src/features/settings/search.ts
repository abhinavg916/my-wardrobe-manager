import * as z from 'zod'

const SETTINGS_TABS = ['categories', 'occasions'] as const
export type SettingsTab = (typeof SETTINGS_TABS)[number]

export const settingsSearchSchema = z.object({
  tab: z.enum(SETTINGS_TABS).optional().catch(undefined),
})
