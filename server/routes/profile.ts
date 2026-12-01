import { Hono } from 'hono'
import type { Profile } from '#shared/model/schema.ts'
import { ProfileSchema } from '#shared/model/schema.ts'
import type { Store } from '../db/store.ts'
import { parseBody } from '../http.ts'

// The owner's profile (body stats, shape, sizes, goals, goal physique): one record, replaced whole.
export function profileRoutes(store: Store) {
  return new Hono()
    .get('/', (c) => c.json(store.data.profile))
    .put('/', async (c) => {
      const input = await parseBody(c, ProfileSchema)
      const profile: Profile = { ...input, updatedAt: new Date().toISOString() }
      await store.update((db) => {
        db.profile = profile
      })
      return c.json(profile)
    })
}
