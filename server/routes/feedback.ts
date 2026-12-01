import { randomUUID } from 'node:crypto'
import { Hono } from 'hono'
import type { Feedback } from '#shared/model/schema.ts'
import { FeedbackInputSchema } from '#shared/model/schema.ts'
import type { Store } from '../db/store.ts'
import { indexOf, parseBody } from '../http.ts'

// What the owner did with suggested looks. Item and outfit references are checked in
// db/integrity.ts; deleting an item drops its feedback (see routes/items.ts).
export function feedbackRoutes(store: Store) {
  return new Hono()
    .get('/', (c) => c.json(store.data.feedback))

    .post('/', async (c) => {
      const input = await parseBody(c, FeedbackInputSchema)
      const entry: Feedback = { ...input, id: randomUUID(), createdAt: new Date().toISOString() }
      await store.update((db) => db.feedback.push(entry))
      return c.json(entry, 201)
    })

    .put('/:id', async (c) => {
      const id = c.req.param('id')
      const input = await parseBody(c, FeedbackInputSchema)
      const entry = await store.update((db) => {
        const index = indexOf(db.feedback, id, 'feedback')
        return (db.feedback[index] = { ...input, id, createdAt: db.feedback[index]!.createdAt })
      })
      return c.json(entry)
    })

    .delete('/:id', async (c) => {
      const id = c.req.param('id')
      await store.update((db) => {
        db.feedback.splice(indexOf(db.feedback, id, 'feedback'), 1)
      })
      return c.body(null, 204)
    })
}
