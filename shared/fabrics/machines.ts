/** Washing machines the laundry guide has settings for; on its own so the Laundry tab's URL schema
 * doesn't load the whole care guide at startup. */
export const MACHINES = ['front', 'top'] as const
export type Machine = (typeof MACHINES)[number]
