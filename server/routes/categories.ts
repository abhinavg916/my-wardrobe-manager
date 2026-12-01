import { randomUUID } from 'node:crypto'
import { Hono } from 'hono'
import type { Category } from '#shared/model/schema.ts'
import { CategoryInputSchema } from '#shared/model/schema.ts'
import type { Store } from '../db/store.ts'
import { ApiError, indexOf, parseBody, plural } from '../http.ts'

export function categoryRoutes(store: Store) {
  return new Hono()
    .get('/', (c) => c.json(store.data.categories))

    .post('/', async (c) => {
      const category: Category = { id: randomUUID(), ...(await parseBody(c, CategoryInputSchema)) }
      await store.update((db) => db.categories.push(category))
      return c.json(category, 201)
    })

    .put('/:id', async (c) => {
      const id = c.req.param('id')
      const category: Category = { id, ...(await parseBody(c, CategoryInputSchema)) }
      await store.update((db) => {
        db.categories[indexOf(db.categories, id, 'category')] = category
      })
      return c.json(category)
    })

    .delete('/:id', async (c) => {
      const id = c.req.param('id')
      await store.update((db) => {
        const index = indexOf(db.categories, id, 'category')
        const used = db.items.filter((item) => item.categoryId === id).length
        if (used > 0) {
          throw new ApiError(
            409,
            `${plural(used, 'item')} use this category. Move them to another category first.`,
            { code: 'in_use' },
          )
        }
        db.categories.splice(index, 1)
      })
      return c.body(null, 204)
    })
}
