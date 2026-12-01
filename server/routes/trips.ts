import { randomUUID } from 'node:crypto'
import { Hono } from 'hono'
import type { Trip } from '#shared/model/schema.ts'
import { TripInputSchema } from '#shared/model/schema.ts'
import type { Store } from '../db/store.ts'
import { findOr404, indexOf, parseBody } from '../http.ts'

// Outfit references are checked in db/integrity.ts, so they also cover hand edits.
export function tripRoutes(store: Store) {
  return new Hono()
    .get('/', (c) => c.json(store.data.trips))

    .get('/:id', (c) => c.json(findOr404(store.data.trips, c.req.param('id'), 'trip')))

    .post('/', async (c) => {
      const input = await parseBody(c, TripInputSchema)
      const trip: Trip = { ...input, id: randomUUID(), createdAt: new Date().toISOString() }
      await store.update((db) => db.trips.push(trip))
      return c.json(trip, 201)
    })

    .put('/:id', async (c) => {
      const id = c.req.param('id')
      const input = await parseBody(c, TripInputSchema)
      const trip = await store.update((db) => {
        const index = indexOf(db.trips, id, 'trip')
        return (db.trips[index] = { ...input, id, createdAt: db.trips[index]!.createdAt })
      })
      return c.json(trip)
    })

    .delete('/:id', async (c) => {
      const id = c.req.param('id')
      await store.update((db) => {
        db.trips.splice(indexOf(db.trips, id, 'trip'), 1)
      })
      return c.body(null, 204)
    })
}
