import { randomUUID } from 'node:crypto'
import { Hono } from 'hono'
import type { Brand } from '#shared/model/schema.ts'
import { BrandInputSchema } from '#shared/model/schema.ts'
import type { Store } from '../db/store.ts'
import { ApiError, indexOf, parseBody, plural } from '../http.ts'
import { deleteUnreferencedImages } from '../images.ts'

export function brandRoutes(store: Store) {
  return new Hono()
    .get('/', (c) => c.json(store.data.brands))

    .post('/', async (c) => {
      const brand: Brand = { id: randomUUID(), ...(await parseBody(c, BrandInputSchema)) }
      await store.update((db) => db.brands.push(brand))
      return c.json(brand, 201)
    })

    .put('/:id', async (c) => {
      const id = c.req.param('id')
      const brand: Brand = { id, ...(await parseBody(c, BrandInputSchema)) }
      const previous = await store.update((db) => {
        const index = indexOf(db.brands, id, 'brand')
        const old = db.brands[index]!
        db.brands[index] = brand
        return old
      })
      // A replaced or removed logo's files go, unless something else still points at them.
      if (previous.logoId && previous.logoId !== brand.logoId) {
        await deleteUnreferencedImages(store.imagesDir, [previous.logoId], store.data)
      }
      return c.json(brand)
    })

    .delete('/:id', async (c) => {
      const id = c.req.param('id')
      const deleted = await store.update((db) => {
        const index = indexOf(db.brands, id, 'brand')
        const used = db.items.filter((item) => item.brandId === id).length
        if (used > 0) {
          throw new ApiError(409, `${plural(used, 'item')} use this brand.`, { code: 'in_use' })
        }
        return db.brands.splice(index, 1)[0]!
      })
      if (deleted.logoId) {
        await deleteUnreferencedImages(store.imagesDir, [deleted.logoId], store.data)
      }
      return c.body(null, 204)
    })
}
