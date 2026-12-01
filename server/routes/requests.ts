import { randomUUID } from 'node:crypto'
import { Hono } from 'hono'
import * as z from 'zod'
import type { Brand, Item, ItemRequest } from '#shared/model/schema.ts'
import { ItemInputSchema, ItemRequestInputSchema } from '#shared/model/schema.ts'
import { sizeFor } from '#shared/profile/sizes.ts'
import { buildRequestPrompt } from '#shared/requests/prompt.ts'
import type { Store } from '../db/store.ts'
import { ApiError, findOr404, indexOf, parseBody, validate } from '../http.ts'
import { deleteUnreferencedImages } from '../images.ts'
import type { ResearchRunner } from '../research/runner.ts'

const VerdictBodySchema = z.strictObject({ verdict: z.enum(['skipped']).nullable() })

/** What a retry should look past: the earlier suggestions, by name and link. */
const earlier = (request: ItemRequest) =>
  request.suggestions.map((suggestion) =>
    [suggestion.name, suggestion.brand, suggestion.link].filter(Boolean).join(' · '),
  )

// Item requests: created here (the prompt is built from the closet at that moment), researched
// by the runner (server/research/runner.ts), then reviewed suggestion by suggestion. Adding a
// suggestion creates the wishlist item (and its brand, when it's new) in the same write.
export function requestRoutes(store: Store, runner: ResearchRunner) {
  return new Hono()
    .get('/', (c) => c.json(store.data.requests))

    .get('/:id', (c) => c.json(findOr404(store.data.requests, c.req.param('id'), 'request')))

    .post('/', async (c) => {
      const input = await parseBody(c, ItemRequestInputSchema)
      const request: ItemRequest = {
        ...input,
        id: randomUUID(),
        createdAt: new Date().toISOString(),
        prompt: buildRequestPrompt(input, store.data),
        status: 'queued',
        suggestions: [],
      }
      await store.update((db) => db.requests.push(request))
      runner.kick()
      return c.json(request, 201)
    })

    .post('/:id/retry', async (c) => {
      const id = c.req.param('id')
      const request = await store.update((db) => {
        const entry = db.requests[indexOf(db.requests, id, 'request')]!
        if (entry.status === 'queued' || entry.status === 'researching') return entry
        entry.prompt = buildRequestPrompt(
          { text: entry.text, filters: entry.filters },
          { ...db, alreadySuggested: earlier(entry) },
        )
        entry.status = 'queued'
        entry.error = undefined
        return entry
      })
      runner.kick()
      return c.json(request)
    })

    .patch('/:id/suggestions/:suggestionId', async (c) => {
      const { id, suggestionId } = c.req.param()
      const { verdict } = await parseBody(c, VerdictBodySchema)
      const request = await store.update((db) => {
        const entry = db.requests[indexOf(db.requests, id, 'request')]!
        const suggestion = findOr404(entry.suggestions, suggestionId, 'suggestion')
        if (suggestion.verdict === 'added') {
          throw new ApiError(409, 'This suggestion is already on the wishlist.')
        }
        suggestion.verdict = verdict ?? undefined
        return entry
      })
      return c.json(request)
    })

    .post('/:id/suggestions/:suggestionId/add', async (c) => {
      const { id, suggestionId } = c.req.param()
      const result = await store.update((db) => {
        const entry = db.requests[indexOf(db.requests, id, 'request')]!
        const suggestion = findOr404(entry.suggestions, suggestionId, 'suggestion')
        if (suggestion.verdict === 'added') {
          throw new ApiError(409, 'This suggestion is already on the wishlist.')
        }
        const category = db.categories.find(
          (candidate) => candidate.id === (suggestion.categoryId ?? entry.filters.categoryId),
        )
        if (!category) {
          throw new ApiError(422, 'Pick a category for this request before adding it.', {
            code: 'validation',
          })
        }

        let brand: Brand | undefined
        if (suggestion.brand) {
          const wanted = suggestion.brand.toLowerCase()
          brand = db.brands.find((candidate) => candidate.name.toLowerCase() === wanted)
          if (!brand) {
            brand = { id: randomUUID(), name: suggestion.brand, knownFor: [] }
            db.brands.push(brand)
          }
        }

        const now = new Date().toISOString()
        const input = validate(ItemInputSchema, {
          name: suggestion.name,
          categoryId: category.id,
          brandId: brand?.id,
          productName: suggestion.productName,
          articleNo: suggestion.articleNo,
          link: suggestion.link,
          colors: suggestion.colors,
          pattern: suggestion.pattern,
          materials: suggestion.materials,
          fit: suggestion.fit,
          sleeve: suggestion.sleeve,
          size: sizeFor(category.group, db.profile.sizes),
          tier: suggestion.tier,
          occasionIds: entry.filters.occasionIds.filter((occasionId) =>
            db.occasions.some((occasion) => occasion.id === occasionId),
          ),
          seasons: suggestion.seasons,
          price: suggestion.price,
          status: 'wishlist',
          notes: suggestion.why,
          imageIds: suggestion.imageIds,
        })
        const item: Item = { ...input, id: randomUUID(), createdAt: now, updatedAt: now }
        db.items.push(item)
        suggestion.verdict = 'added'
        suggestion.itemId = item.id
        return { request: entry, item, brand }
      })
      return c.json(result, 201)
    })

    .delete('/:id', async (c) => {
      const id = c.req.param('id')
      const deleted = await store.update((db) => {
        return db.requests.splice(indexOf(db.requests, id, 'request'), 1)[0]!
      })
      await deleteUnreferencedImages(
        store.imagesDir,
        deleted.suggestions.flatMap((suggestion) => suggestion.imageIds),
        store.data,
      )
      return c.body(null, 204)
    })
}
