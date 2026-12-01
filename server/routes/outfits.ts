import { randomUUID } from 'node:crypto'
import { Hono } from 'hono'
import type { Outfit } from '#shared/model/schema.ts'
import { OutfitInputSchema } from '#shared/model/schema.ts'
import type { Store } from '../db/store.ts'
import { findOr404, indexOf, parseBody } from '../http.ts'

export function outfitRoutes(store: Store) {
  return (
    new Hono()
      .get('/', (c) => c.json(store.data.outfits))

      .get('/:id', (c) => c.json(findOr404(store.data.outfits, c.req.param('id'), 'outfit')))

      .post('/', async (c) => {
        const input = await parseBody(c, OutfitInputSchema)
        const outfit: Outfit = { ...input, id: randomUUID(), createdAt: new Date().toISOString() }
        await store.update((db) => db.outfits.push(outfit))
        return c.json(outfit, 201)
      })

      .put('/:id', async (c) => {
        const id = c.req.param('id')
        const input = await parseBody(c, OutfitInputSchema)
        const outfit = await store.update((db) => {
          const index = indexOf(db.outfits, id, 'outfit')
          return (db.outfits[index] = { ...input, id, createdAt: db.outfits[index]!.createdAt })
        })
        return c.json(outfit)
      })

      /**
       * Wear logs keep their own item list, so deleting an outfit keeps history intact: logs that
       * pointed at it just lose the link. Trip looks keep their slot without an outfit, and
       * feedback keeps its pieces and verdict.
       */
      .delete('/:id', async (c) => {
        const id = c.req.param('id')
        await store.update((db) => {
          db.outfits.splice(indexOf(db.outfits, id, 'outfit'), 1)
          for (const log of db.wearLogs) {
            if (log.outfitId === id) delete log.outfitId
          }
          for (const look of db.trips.flatMap((trip) => trip.days.flatMap((day) => day.looks))) {
            if (look.outfitId === id) delete look.outfitId
          }
          for (const entry of db.feedback) {
            if (entry.outfitId === id) delete entry.outfitId
          }
        })
        return c.body(null, 204)
      })
  )
}
