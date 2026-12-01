import { randomUUID } from 'node:crypto'
import { Hono } from 'hono'
import type { WearLog } from '#shared/model/schema.ts'
import { WearLogInputSchema } from '#shared/model/schema.ts'
import type { Store } from '../db/store.ts'
import { indexOf, parseBody } from '../http.ts'

// Wishlist items can't be logged; that rule lives in db/integrity.ts so it also covers hand edits.
export function wearLogRoutes(store: Store) {
  return new Hono()
    .get('/', (c) => c.json(store.data.wearLogs))

    .post('/', async (c) => {
      const log: WearLog = { id: randomUUID(), ...(await parseBody(c, WearLogInputSchema)) }
      await store.update((db) => db.wearLogs.push(log))
      return c.json(log, 201)
    })

    .put('/:id', async (c) => {
      const id = c.req.param('id')
      const log: WearLog = { id, ...(await parseBody(c, WearLogInputSchema)) }
      await store.update((db) => {
        db.wearLogs[indexOf(db.wearLogs, id, 'wear log')] = log
      })
      return c.json(log)
    })

    .delete('/:id', async (c) => {
      const id = c.req.param('id')
      await store.update((db) => {
        db.wearLogs.splice(indexOf(db.wearLogs, id, 'wear log'), 1)
      })
      return c.body(null, 204)
    })
}
