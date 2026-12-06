import { randomUUID } from 'node:crypto'
import { Hono } from 'hono'
import * as z from 'zod'
import type { Item, ItemInput } from '#shared/model/schema.ts'
import { ItemInputSchema } from '#shared/model/schema.ts'
import type { Store } from '../db/store.ts'
import { ApiError, findOr404, indexOf, parseBody, plural, validate } from '../http.ts'
import { deleteUnreferencedImages } from '../images.ts'

const PatchSchema = z.record(z.string(), z.unknown())

const BulkPatchSchema = z.object({
  changes: z.array(z.object({ id: z.string(), patch: PatchSchema })).min(1),
})

/** The client-editable fields of a stored item. */
function inputOf(item: Item): ItemInput {
  const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...input } = item
  return input
}

export function itemRoutes(store: Store) {
  /** Replaces the editable fields of item `id`, then removes image files it no longer uses. */
  async function replace(id: string, input: z.output<typeof ItemInputSchema>): Promise<Item> {
    const { item, previous } = await store.update((db) => {
      const index = indexOf(db.items, id, 'item')
      const previous = db.items[index]!
      const item: Item = {
        ...input,
        id,
        createdAt: previous.createdAt,
        updatedAt: new Date().toISOString(),
      }
      db.items[index] = item
      return { item, previous }
    })
    const removed = previous.imageIds.filter((imageId) => !item.imageIds.includes(imageId))
    await deleteUnreferencedImages(store.imagesDir, removed, store.data)
    return item
  }

  return (
    new Hono()
      .get('/', (c) => c.json(store.data.items))

      .get('/:id', (c) => c.json(findOr404(store.data.items, c.req.param('id'), 'item')))

      .post('/', async (c) => {
        const input = await parseBody(c, ItemInputSchema)
        const now = new Date().toISOString()
        const item: Item = { ...input, id: randomUUID(), createdAt: now, updatedAt: now }
        await store.update((db) => db.items.push(item))
        return c.json(item, 201)
      })

      /** Full replace: fields left out are cleared (or reset to their defaults). */
      .put('/:id', async (c) => {
        const input = await parseBody(c, ItemInputSchema)
        return c.json(await replace(c.req.param('id'), input))
      })

      /** Partial update, e.g. `{ "status": "laundry" }`. The merged result is fully validated. */
      .patch('/:id', async (c) => {
        const id = c.req.param('id')
        const patch = await parseBody(c, PatchSchema)
        const merged = { ...inputOf(findOr404(store.data.items, id, 'item')), ...patch }
        return c.json(await replace(id, validate(ItemInputSchema, merged)))
      })

      /**
       * Several partial updates in one write (bulk actions in the closet: wear, laundry, store,
       * buy, seasons). Each merged item is fully validated; if any fails, nothing is saved.
       */
      .patch('/', async (c) => {
        const { changes } = await parseBody(c, BulkPatchSchema)
        const merged = changes.map(({ id, patch }) => ({
          id,
          input: validate(ItemInputSchema, {
            ...inputOf(findOr404(store.data.items, id, 'item')),
            ...patch,
          }),
        }))
        const { items, removed } = await store.update((db) => {
          const now = new Date().toISOString()
          const removed: string[] = []
          const items = merged.map(({ id, input }) => {
            const index = indexOf(db.items, id, 'item')
            const previous = db.items[index]!
            const item: Item = { ...input, id, createdAt: previous.createdAt, updatedAt: now }
            removed.push(...previous.imageIds.filter((imageId) => !item.imageIds.includes(imageId)))
            db.items[index] = item
            return item
          })
          return { items, removed }
        })
        await deleteUnreferencedImages(store.imagesDir, removed, store.data)
        return c.json(items)
      })

      /**
       * Hard delete, only for items nothing refers to. Anything in an outfit or a wear log has to
       * be retired instead (PATCH status "retired"), so history stays intact. Feedback on looks
       * doesn't block a delete: looks with the piece in them are dropped from it, since there's
       * nothing left to learn from a piece that's gone.
       */
      .delete('/:id', async (c) => {
        const id = c.req.param('id')
        const deleted = await store.update((db) => {
          const index = indexOf(db.items, id, 'item')
          const outfits = db.outfits.filter((o) => o.itemIds.includes(id)).length
          const logs = db.wearLogs.filter((l) => l.itemIds.includes(id)).length
          if (outfits + logs > 0) {
            const uses = [outfits && plural(outfits, 'outfit'), logs && plural(logs, 'wear log')]
            throw new ApiError(
              409,
              `This item is in ${uses.filter(Boolean).join(' and ')}, so it can only be retired.`,
              { code: 'item_in_use' },
            )
          }
          db.feedback = db.feedback.filter((entry) => !entry.itemIds.includes(id))
          return db.items.splice(index, 1)[0]!
        })
        await deleteUnreferencedImages(store.imagesDir, deleted.imageIds, store.data)
        return c.body(null, 204)
      })
  )
}
