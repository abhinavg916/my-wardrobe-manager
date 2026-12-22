import { randomUUID } from 'node:crypto'
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import * as z from 'zod'
import { toLocalIsoMonth } from '#shared/calendar/dates.ts'
import type { Bill, Brand, Item } from '#shared/model/schema.ts'
import { IdSchema, ItemInputSchema } from '#shared/model/schema.ts'
import { sizeFor } from '#shared/profile/sizes.ts'
import {
  BillFileError,
  hasBillUpload,
  MAX_BILL_FILES,
  removeBillFiles,
  saveBillUpload,
} from '../bills/pages.ts'
import type { Store } from '../db/store.ts'
import { ApiError, findOr404, indexOf, parseBody, validate } from '../http.ts'
import { deleteUnreferencedImages } from '../images.ts'
import type { ResearchRunner } from '../research/runner.ts'

/** A photographed bill can run to several large photos, so this is above a single image's limit. */
const MAX_BILL_BYTES = 80 * 1024 * 1024

const VerdictBodySchema = z.strictObject({ verdict: z.enum(['skipped']).nullable() })

const AddBodySchema = z.strictObject({
  /** The category to file it under, when Claude couldn't name one. */
  categoryId: IdSchema.optional(),
  /** A wishlist piece this line is, to mark as bought instead of adding a new piece. */
  wishlistItemId: IdSchema.optional(),
})

// Bills: uploaded here (the files go to a temporary folder outside DATA_DIR, see
// server/bills/pages.ts), read by the runner (server/research/runner.ts), then reviewed line by
// line. Adding a line creates the owned item (and its brand, when it's new) in the same write,
// or marks the wishlist piece it matches as bought.
export function billRoutes(store: Store, runner: ResearchRunner) {
  return new Hono()
    .get('/', (c) => c.json(store.data.bills))

    .get('/:id', (c) => c.json(findOr404(store.data.bills, c.req.param('id'), 'bill')))

    .post(
      '/',
      bodyLimit({
        maxSize: MAX_BILL_BYTES,
        onError: () => {
          throw new ApiError(413, `A bill must be under ${MAX_BILL_BYTES / 1024 / 1024} MB`)
        },
      }),
      async (c) => {
        const body = await c.req.parseBody({ all: true })
        const field = body['file']
        const files = (Array.isArray(field) ? field : [field]).filter(
          (value): value is File => value instanceof File,
        )
        if (files.length === 0) {
          throw new ApiError(400, 'Send the bill as one or more multipart "file" fields', {
            code: 'validation',
          })
        }
        if (files.length > MAX_BILL_FILES) {
          throw new ApiError(422, `A bill can have at most ${MAX_BILL_FILES} files`)
        }
        const id = randomUUID()
        try {
          await saveBillUpload(
            id,
            await Promise.all(files.map(async (file) => Buffer.from(await file.arrayBuffer()))),
          )
        } catch (error) {
          await removeBillFiles(id)
          if (error instanceof BillFileError) throw new ApiError(415, error.message)
          throw error
        }
        const bill: Bill = {
          id,
          createdAt: new Date().toISOString(),
          prompt: '',
          status: 'queued',
          lines: [],
        }
        await store.update((db) => db.bills.push(bill))
        runner.kick()
        return c.json(bill, 201)
      },
    )

    .post('/:id/retry', async (c) => {
      const id = c.req.param('id')
      const current = findOr404(store.data.bills, id, 'bill')
      if (current.status !== 'failed') return c.json(current)
      if (!(await hasBillUpload(id))) {
        throw new ApiError(
          410,
          'The uploaded bill is gone (temporary files are cleared). Upload it again.',
        )
      }
      const bill = await store.update((db) => {
        const entry = db.bills[indexOf(db.bills, id, 'bill')]!
        entry.status = 'queued'
        entry.error = undefined
        return entry
      })
      runner.kick()
      return c.json(bill)
    })

    .patch('/:id/lines/:lineId', async (c) => {
      const { id, lineId } = c.req.param()
      const { verdict } = await parseBody(c, VerdictBodySchema)
      const bill = await store.update((db) => {
        const entry = db.bills[indexOf(db.bills, id, 'bill')]!
        const line = findOr404(entry.lines, lineId, 'line')
        if (line.verdict === 'added') throw new ApiError(409, 'This piece is already added.')
        line.verdict = verdict ?? undefined
        return entry
      })
      return c.json(bill)
    })

    .post('/:id/lines/:lineId/add', async (c) => {
      const { id, lineId } = c.req.param()
      const body = await parseBody(c, AddBodySchema)
      const result = await store.update((db) => {
        const entry = db.bills[indexOf(db.bills, id, 'bill')]!
        const line = findOr404(entry.lines, lineId, 'line')
        if (line.verdict === 'added') throw new ApiError(409, 'This piece is already added.')
        const purchasedAt = entry.purchasedAt ?? toLocalIsoMonth()
        const now = new Date().toISOString()

        if (body.wishlistItemId) {
          const index = indexOf(db.items, body.wishlistItemId, 'item')
          const wished = db.items[index]!
          if (wished.status !== 'wishlist') {
            throw new ApiError(409, 'That piece is no longer on the wishlist.')
          }
          const { id: itemId, createdAt, updatedAt: _updatedAt, ...fields } = wished
          const input = validate(ItemInputSchema, {
            ...fields,
            status: 'active',
            purchasedAt,
            size: line.size ?? fields.size,
            articleNo: fields.articleNo ?? line.articleNo,
            productName: fields.productName ?? line.productName,
            link: fields.link ?? line.link,
            imageIds: fields.imageIds.length > 0 ? fields.imageIds : line.imageIds,
          })
          const item: Item = { ...input, id: itemId, createdAt, updatedAt: now }
          db.items[index] = item
          line.verdict = 'added'
          line.itemId = item.id
          return { bill: entry, item, brand: undefined }
        }

        const category = db.categories.find(
          (candidate) => candidate.id === (body.categoryId ?? line.categoryId),
        )
        if (!category) {
          throw new ApiError(422, 'Pick a category for this piece before adding it.', {
            code: 'validation',
          })
        }

        let brand: Brand | undefined
        let created = false
        const brandName = line.brand ?? entry.store
        if (brandName) {
          const wanted = brandName.toLowerCase()
          brand = db.brands.find((candidate) => candidate.name.toLowerCase() === wanted)
          if (!brand) {
            brand = { id: randomUUID(), name: brandName, knownFor: [] }
            db.brands.push(brand)
            created = true
          }
        }

        const input = validate(ItemInputSchema, {
          name: line.name,
          categoryId: category.id,
          brandId: brand?.id,
          productName: line.productName,
          articleNo: line.articleNo,
          link: line.link,
          colors: line.colors,
          pattern: line.pattern,
          materials: line.materials,
          fit: line.fit,
          sleeve: line.sleeve,
          size: line.size ?? sizeFor(category.group, db.profile.sizes),
          tier: line.tier,
          seasons: line.seasons,
          price: line.price,
          quantity: line.quantity,
          purchasedAt,
          status: 'active',
          imageIds: line.imageIds,
        })
        const item: Item = { ...input, id: randomUUID(), createdAt: now, updatedAt: now }
        db.items.push(item)
        line.categoryId = category.id
        line.verdict = 'added'
        line.itemId = item.id
        return { bill: entry, item, brand: created ? brand : undefined }
      })
      return c.json(result, 201)
    })

    .delete('/:id', async (c) => {
      const id = c.req.param('id')
      const deleted = await store.update((db) => {
        return db.bills.splice(indexOf(db.bills, id, 'bill'), 1)[0]!
      })
      await removeBillFiles(id)
      await deleteUnreferencedImages(
        store.imagesDir,
        deleted.lines.flatMap((line) => line.imageIds),
        store.data,
      )
      return c.body(null, 204)
    })
}
