import { randomUUID } from 'node:crypto'
import { Hono } from 'hono'
import type { Occasion } from '#shared/model/schema.ts'
import { OccasionInputSchema } from '#shared/model/schema.ts'
import type { Store } from '../db/store.ts'
import { ApiError, indexOf, parseBody, plural } from '../http.ts'

export function occasionRoutes(store: Store) {
  return new Hono()
    .get('/', (c) => c.json(store.data.occasions))

    .post('/', async (c) => {
      const occasion: Occasion = { id: randomUUID(), ...(await parseBody(c, OccasionInputSchema)) }
      await store.update((db) => db.occasions.push(occasion))
      return c.json(occasion, 201)
    })

    .put('/:id', async (c) => {
      const id = c.req.param('id')
      const occasion: Occasion = { id, ...(await parseBody(c, OccasionInputSchema)) }
      await store.update((db) => {
        db.occasions[indexOf(db.occasions, id, 'occasion')] = occasion
      })
      return c.json(occasion)
    })

    .delete('/:id', async (c) => {
      const id = c.req.param('id')
      await store.update((db) => {
        const index = indexOf(db.occasions, id, 'occasion')
        const children = db.occasions.filter((o) => o.parentId === id).length
        const items = db.items.filter((item) => item.occasionIds.includes(id)).length
        const outfits = db.outfits.filter((outfit) => outfit.occasionIds.includes(id)).length
        const uses = [
          children && plural(children, 'sub-occasion'),
          items && plural(items, 'item'),
          outfits && plural(outfits, 'outfit'),
        ].filter(Boolean)
        if (uses.length > 0) {
          throw new ApiError(409, `This occasion is still used by ${uses.join(', ')}.`, {
            code: 'in_use',
          })
        }
        db.occasions.splice(index, 1)
      })
      return c.body(null, 204)
    })
}
