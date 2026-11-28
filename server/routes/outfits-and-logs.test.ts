import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { ApiErrorBody } from '#shared/api.ts'
import type { Item, Outfit, WearLog } from '#shared/schema.ts'
import type { TestApp } from '../test-utils.ts'
import { createTestApp, readDbFile } from '../test-utils.ts'

let t: TestApp
let shirt: Item
let jeans: Item
beforeEach(async () => {
  t = await createTestApp()
  shirt = (await t.api.post<Item>('/api/items', t.itemBody({ name: 'Linen shirt' }))).body
  jeans = (
    await t.api.post<Item>(
      '/api/items',
      t.itemBody({ name: 'Selvedge jeans', categoryId: t.category('bottoms').id }),
    )
  ).body
})
afterEach(() => t.cleanup())

describe('/api/outfits', () => {
  it('creates, reads, updates and lists outfits', async () => {
    const date = t.store.data.occasions.find((o) => o.name === 'Date')!
    const created = await t.api.post<Outfit>('/api/outfits', {
      name: 'Beach evening',
      itemIds: [shirt.id, jeans.id, shirt.id],
      occasionIds: [date.id],
      tags: ['Summer'],
      rating: 4,
    })
    expect(created.status).toBe(201)
    expect(created.body).toMatchObject({
      itemIds: [shirt.id, jeans.id],
      tags: ['summer'],
      rating: 4,
    })

    const updated = await t.api.put<Outfit>(`/api/outfits/${created.body.id}`, {
      itemIds: [jeans.id],
      rating: 5,
    })
    expect(updated.body).toMatchObject({ id: created.body.id, itemIds: [jeans.id], rating: 5 })
    expect(updated.body.createdAt).toBe(created.body.createdAt)
    expect(updated.body).not.toHaveProperty('name')

    expect((await t.api.get<Outfit>(`/api/outfits/${created.body.id}`)).body).toEqual(updated.body)
    expect((await t.api.get<Outfit[]>('/api/outfits')).body).toEqual([updated.body])
  })

  it('needs at least one existing item and a valid rating', async () => {
    expect((await t.api.post('/api/outfits', { itemIds: [] })).status).toBe(400)
    expect((await t.api.post('/api/outfits', { itemIds: ['ghost'] })).status).toBe(400)
    expect((await t.api.post('/api/outfits', { itemIds: [shirt.id], rating: 6 })).status).toBe(400)
  })

  it('may include wishlist items (planning a purchase)', async () => {
    const wish = (
      await t.api.post<Item>('/api/items', t.itemBody({ name: 'Wish', status: 'wishlist' }))
    ).body
    expect((await t.api.post('/api/outfits', { itemIds: [shirt.id, wish.id] })).status).toBe(201)
  })

  it('deleting an outfit keeps wear history and just unlinks it', async () => {
    const outfit = (await t.api.post<Outfit>('/api/outfits', { itemIds: [shirt.id, jeans.id] }))
      .body
    const log = (
      await t.api.post<WearLog>('/api/wear-logs', {
        date: '2026-11-20',
        itemIds: outfit.itemIds,
        outfitId: outfit.id,
      })
    ).body

    expect((await t.api.delete(`/api/outfits/${outfit.id}`)).status).toBe(204)
    const db = await readDbFile(t.dataDir)
    expect(db.outfits).toEqual([])
    expect(db.wearLogs).toEqual([{ id: log.id, date: '2026-11-20', itemIds: [shirt.id, jeans.id] }])
  })
})

describe('/api/wear-logs', () => {
  it('creates, updates, lists and deletes logs', async () => {
    const created = await t.api.post<WearLog>('/api/wear-logs', {
      date: '2026-11-28',
      itemIds: [shirt.id],
    })
    expect(created.status).toBe(201)

    const updated = await t.api.put<WearLog>(`/api/wear-logs/${created.body.id}`, {
      date: '2026-11-27',
      itemIds: [shirt.id, jeans.id],
    })
    expect(updated.body).toEqual({
      id: created.body.id,
      date: '2026-11-27',
      itemIds: [shirt.id, jeans.id],
    })
    expect((await t.api.get<WearLog[]>('/api/wear-logs')).body).toEqual([updated.body])

    expect((await t.api.delete(`/api/wear-logs/${created.body.id}`)).status).toBe(204)
    expect((await readDbFile(t.dataDir)).wearLogs).toEqual([])
  })

  it('validates the date and references', async () => {
    const post = (body: unknown) => t.api.post('/api/wear-logs', body)
    expect((await post({ date: '28/11/2026', itemIds: [shirt.id] })).status).toBe(400)
    expect((await post({ date: '2026-02-30', itemIds: [shirt.id] })).status).toBe(400)
    expect((await post({ date: '2026-11-28', itemIds: [] })).status).toBe(400)
    expect((await post({ date: '2026-11-28', itemIds: ['ghost'] })).status).toBe(400)
    expect(
      (await post({ date: '2026-11-28', itemIds: [shirt.id], outfitId: 'ghost' })).status,
    ).toBe(400)
  })

  it('refuses wishlist items, and items that were logged cannot move back to the wishlist', async () => {
    const wish = (
      await t.api.post<Item>('/api/items', t.itemBody({ name: 'Wish', status: 'wishlist' }))
    ).body
    const logWish = await t.api.post<ApiErrorBody>('/api/wear-logs', {
      date: '2026-11-28',
      itemIds: [wish.id],
    })
    expect(logWish.status).toBe(400)
    expect(logWish.body.error).toMatch(/"Wish" is on the wishlist/)

    await t.api.post('/api/wear-logs', { date: '2026-11-28', itemIds: [shirt.id] })
    expect((await t.api.patch(`/api/items/${shirt.id}`, { status: 'wishlist' })).status).toBe(400)
  })

  it('404s for an unknown id', async () => {
    expect(
      (await t.api.put('/api/wear-logs/nope', { date: '2026-11-28', itemIds: [shirt.id] })).status,
    ).toBe(404)
    expect((await t.api.delete('/api/wear-logs/nope')).status).toBe(404)
  })
})

describe('unknown routes', () => {
  it('returns a JSON 404', async () => {
    const { status, body } = await t.api.get<ApiErrorBody>('/api/nothing-here')
    expect(status).toBe(404)
    expect(body.code).toBe('not_found')
  })
})
