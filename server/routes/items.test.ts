import { access } from 'node:fs/promises'
import sharp from 'sharp'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { ApiErrorBody } from '#shared/api.ts'
import type { Item } from '#shared/schema.ts'
import { imageFiles, saveImage } from '../images.ts'
import type { TestApp } from '../test-utils.ts'
import { createTestApp, readDbFile } from '../test-utils.ts'

let t: TestApp
beforeEach(async () => {
  t = await createTestApp()
})
afterEach(() => t.cleanup())

const exists = (file: string) =>
  access(file).then(
    () => true,
    () => false,
  )

async function makeImage(): Promise<string> {
  const png = await sharp({
    create: { width: 10, height: 10, channels: 3, background: '#000' },
  })
    .png()
    .toBuffer()
  return saveImage(png, t.store.imagesDir)
}

describe('POST /api/items', () => {
  it('creates an item with server fields and defaults, and persists it', async () => {
    const { status, body } = await t.api.post<Item>(
      '/api/items',
      t.itemBody({ tags: ['Premium', ' premium', 'Plain'], brandId: '', notes: '  ' }),
    )
    expect(status).toBe(201)
    expect(body).toMatchObject({
      name: 'Black tee',
      status: 'active',
      quantity: 1,
      tags: ['premium', 'plain'],
      colors: [],
      imageIds: [],
    })
    expect(body).not.toHaveProperty('brandId')
    expect(body).not.toHaveProperty('notes')
    expect(body.id).toMatch(/^[0-9a-f-]{36}$/)
    expect(body.createdAt).toBe(body.updatedAt)
    expect((await readDbFile(t.dataDir)).items).toEqual([body])
  })

  it('stores every descriptive field', async () => {
    const brand = await t.api.post<{ id: string }>('/api/brands', { name: 'Zara' })
    const occasion = t.store.data.occasions[0]!
    const full = t.itemBody({
      brandId: brand.body.id,
      productName: '100% Linen Relaxed Fit Shirt',
      articleNo: '5070/904',
      link: 'https://www.zara.com/in/en/x.html',
      colors: [
        { family: 'brown', name: 'Taupe', hex: '#8A7360' },
        { family: 'white', name: 'Off-white' },
      ],
      pattern: 'solid',
      materials: ['Linen'],
      fit: 'relaxed',
      sleeve: 'half',
      size: 'L (XL if broad)',
      tier: 'premium',
      occasionIds: [occasion.id],
      weather: ['hot', 'mild'],
      price: 3950,
      quantity: 2,
      purchasedAt: '2026-11-01',
      status: 'wishlist',
      pairsWith: 'All bottoms',
      attributes: { Collar: 'Camp' },
    })
    const { status, body } = await t.api.post<Item>('/api/items', full)
    expect(status).toBe(201)
    expect(body).toMatchObject({
      ...full,
      materials: ['linen'],
      colors: [
        { family: 'brown', name: 'Taupe', hex: '#8a7360' },
        { family: 'white', name: 'Off-white' },
      ],
    })
  })

  it('rejects invalid fields with a path for each problem', async () => {
    const { status, body } = await t.api.post<ApiErrorBody>(
      '/api/items',
      t.itemBody({
        name: ' ',
        colors: [{ family: 'teal' as 'blue', hex: 'red' }],
        price: -1,
        link: 'not a url',
      }),
    )
    expect(status).toBe(400)
    expect(body.code).toBe('validation')
    expect(body.issues?.map((i) => i.path).sort()).toEqual([
      'colors[0].family',
      'colors[0].hex',
      'link',
      'name',
      'price',
    ])
  })

  it('rejects unknown fields (catches typos)', async () => {
    const { status, body } = await t.api.post<ApiErrorBody>('/api/items', {
      ...t.itemBody(),
      colour: 'black',
    })
    expect(status).toBe(400)
    expect(body.issues?.[0]?.message).toMatch(/Unrecognized key: "colour"/)
  })

  it('rejects references to things that do not exist', async () => {
    const { status, body } = await t.api.post<ApiErrorBody>(
      '/api/items',
      t.itemBody({ categoryId: 'nope', occasionIds: ['also-nope'] }),
    )
    expect(status).toBe(400)
    expect(body.code).toBe('reference')
    expect(body.issues?.map((i) => i.message)).toEqual([
      'No category with id "nope"',
      'No occasion with id "also-nope"',
    ])
  })

  it('rejects image ids that are not UUIDs (they become file names)', async () => {
    const { status } = await t.api.post('/api/items', t.itemBody({ imageIds: ['../db'] }))
    expect(status).toBe(400)
  })

  it('rejects malformed JSON', async () => {
    const res = await t.app.request('/api/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{ nope',
    })
    expect(res.status).toBe(400)
  })
})

describe('GET /api/items', () => {
  it('lists items and fetches one by id', async () => {
    const created = (await t.api.post<Item>('/api/items', t.itemBody())).body
    expect((await t.api.get<Item[]>('/api/items')).body).toEqual([created])
    expect((await t.api.get<Item>(`/api/items/${created.id}`)).body).toEqual(created)
  })

  it('404s for an unknown id', async () => {
    const { status, body } = await t.api.get<ApiErrorBody>('/api/items/nope')
    expect(status).toBe(404)
    expect(body.code).toBe('not_found')
  })
})

describe('PUT /api/items/:id', () => {
  it('replaces editable fields, keeps createdAt, bumps updatedAt', async () => {
    const created = (await t.api.post<Item>('/api/items', t.itemBody({ size: 'L', notes: 'x' })))
      .body
    await new Promise((r) => setTimeout(r, 5))
    const { status, body } = await t.api.put<Item>(
      `/api/items/${created.id}`,
      t.itemBody({ name: 'Navy tee' }),
    )
    expect(status).toBe(200)
    expect(body).toMatchObject({ id: created.id, name: 'Navy tee', createdAt: created.createdAt })
    expect(body).not.toHaveProperty('size')
    expect(body).not.toHaveProperty('notes')
    expect(body.updatedAt > created.updatedAt).toBe(true)
  })

  it('deletes image files the item no longer uses', async () => {
    const [keep, drop] = [await makeImage(), await makeImage()]
    const created = (await t.api.post<Item>('/api/items', t.itemBody({ imageIds: [keep, drop] })))
      .body
    await t.api.put(`/api/items/${created.id}`, t.itemBody({ imageIds: [keep] }))

    for (const file of imageFiles(t.store.imagesDir, keep)) expect(await exists(file)).toBe(true)
    for (const file of imageFiles(t.store.imagesDir, drop)) expect(await exists(file)).toBe(false)
  })

  it('404s for an unknown id', async () => {
    expect((await t.api.put('/api/items/nope', t.itemBody())).status).toBe(404)
  })
})

describe('PATCH /api/items/:id', () => {
  it('changes only the given fields', async () => {
    const created = (await t.api.post<Item>('/api/items', t.itemBody({ size: 'M' }))).body
    const { status, body } = await t.api.patch<Item>(`/api/items/${created.id}`, {
      status: 'laundry',
    })
    expect(status).toBe(200)
    expect(body).toMatchObject({ status: 'laundry', size: 'M', name: 'Black tee' })
  })

  it('validates the merged result', async () => {
    const created = (await t.api.post<Item>('/api/items', t.itemBody())).body
    expect((await t.api.patch(`/api/items/${created.id}`, { status: 'washing' })).status).toBe(400)
    expect((await t.api.patch(`/api/items/${created.id}`, { createdAt: 'x' })).status).toBe(400)
    expect((await t.api.patch(`/api/items/${created.id}`, ['status'])).status).toBe(400)
  })
})

describe('DELETE /api/items/:id', () => {
  it('hard-deletes an unreferenced item along with its image files', async () => {
    const imageId = await makeImage()
    const created = (await t.api.post<Item>('/api/items', t.itemBody({ imageIds: [imageId] }))).body

    expect((await t.api.delete(`/api/items/${created.id}`)).status).toBe(204)
    expect((await readDbFile(t.dataDir)).items).toEqual([])
    for (const file of imageFiles(t.store.imagesDir, imageId))
      expect(await exists(file)).toBe(false)
  })

  it('refuses to delete an item used by an outfit or wear log; retiring works instead', async () => {
    const shirt = (await t.api.post<Item>('/api/items', t.itemBody())).body
    await t.api.post('/api/outfits', { itemIds: [shirt.id] })
    await t.api.post('/api/wear-logs', { date: '2026-11-28', itemIds: [shirt.id] })

    const { status, body } = await t.api.delete(`/api/items/${shirt.id}`)
    expect(status).toBe(409)
    expect(body).toMatchObject({
      code: 'item_in_use',
      error: 'This item is in 1 outfit and 1 wear log, so it can only be retired.',
    })
    expect(t.store.data.items).toHaveLength(1)

    const retired = await t.api.patch<Item>(`/api/items/${shirt.id}`, { status: 'retired' })
    expect(retired.body.status).toBe('retired')
  })

  it('keeps image files another item still uses', async () => {
    const imageId = await makeImage()
    const a = (await t.api.post<Item>('/api/items', t.itemBody({ imageIds: [imageId] }))).body
    await t.api.post('/api/items', t.itemBody({ name: 'Copy', imageIds: [imageId] }))
    await t.api.delete(`/api/items/${a.id}`)
    for (const file of imageFiles(t.store.imagesDir, imageId)) expect(await exists(file)).toBe(true)
  })

  it('404s for an unknown id', async () => {
    expect((await t.api.delete('/api/items/nope')).status).toBe(404)
  })
})
