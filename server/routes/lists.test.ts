/** Categories, occasions and brands: the lists managed in Settings. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { ApiErrorBody } from '#shared/api.ts'
import type { Brand, Category, Item, Occasion } from '#shared/schema.ts'
import type { TestApp } from '../test-utils.ts'
import { createTestApp, readDbFile } from '../test-utils.ts'

let t: TestApp
beforeEach(async () => {
  t = await createTestApp()
})
afterEach(() => t.cleanup())

describe('/api/categories', () => {
  it('lists the seeded categories', async () => {
    const { body } = await t.api.get<Category[]>('/api/categories')
    expect(body.length).toBeGreaterThan(10)
    expect(body.map((c) => c.name)).toContain('T-shirts')
  })

  it('creates, updates and deletes', async () => {
    const created = await t.api.post<Category>('/api/categories', {
      name: 'Kurta sets',
      group: 'tops',
    })
    expect(created.status).toBe(201)
    expect(created.body).toMatchObject({ name: 'Kurta sets', group: 'tops', sortOrder: 0 })

    const updated = await t.api.put<Category>(`/api/categories/${created.body.id}`, {
      name: 'Ethnic sets',
      group: 'tops',
      sortOrder: 9,
    })
    expect(updated.body).toEqual({
      id: created.body.id,
      name: 'Ethnic sets',
      group: 'tops',
      sortOrder: 9,
    })

    expect((await t.api.delete(`/api/categories/${created.body.id}`)).status).toBe(204)
    expect(
      (await readDbFile(t.dataDir)).categories.find((c) => c.id === created.body.id),
    ).toBeUndefined()
  })

  it('rejects a duplicate name, ignoring case', async () => {
    const { status, body } = await t.api.post<ApiErrorBody>('/api/categories', {
      name: 't-shirts',
      group: 'tops',
    })
    expect(status).toBe(400)
    expect(body.error).toMatch(/"t-shirts" already exists/)
  })

  it('rejects an unknown group', async () => {
    expect((await t.api.post('/api/categories', { name: 'Capes', group: 'cloaks' })).status).toBe(
      400,
    )
  })

  it('refuses to delete a category that items use', async () => {
    const item = (await t.api.post<Item>('/api/items', t.itemBody())).body
    const { status, body } = await t.api.delete(`/api/categories/${item.categoryId}`)
    expect(status).toBe(409)
    expect(body).toMatchObject({
      code: 'in_use',
      error: expect.stringMatching(/^1 item use/) as string,
    })
  })

  it('404s for an unknown id', async () => {
    expect((await t.api.put('/api/categories/nope', { name: 'X', group: 'tops' })).status).toBe(404)
    expect((await t.api.delete('/api/categories/nope')).status).toBe(404)
  })
})

describe('/api/occasions', () => {
  it('supports one level of nesting', async () => {
    const parent = (await t.api.post<Occasion>('/api/occasions', { name: 'Wedding' })).body
    const child = await t.api.post<Occasion>('/api/occasions', {
      name: 'Sangeet',
      parentId: parent.id,
    })
    expect(child.status).toBe(201)
    expect(child.body.parentId).toBe(parent.id)

    const grandchild = await t.api.post<ApiErrorBody>('/api/occasions', {
      name: 'After-party',
      parentId: child.body.id,
    })
    expect(grandchild.status).toBe(400)
    expect(grandchild.body.error).toMatch(/only go one level deep/)
  })

  it('rejects an unknown parent', async () => {
    expect((await t.api.post('/api/occasions', { name: 'X', parentId: 'nope' })).status).toBe(400)
  })

  it('refuses to delete an occasion that has children or is in use', async () => {
    const fitness = t.store.data.occasions.find((o) => o.name === 'Fitness')!
    const blocked = await t.api.delete(`/api/occasions/${fitness.id}`)
    expect(blocked.status).toBe(409)
    expect(blocked.body.error).toMatch(/6 sub-occasions/)

    const office = t.store.data.occasions.find((o) => o.name === 'Office')!
    await t.api.post('/api/items', t.itemBody({ occasionIds: [office.id] }))
    expect((await t.api.delete(`/api/occasions/${office.id}`)).body.error).toMatch(/1 item/)

    const beach = t.store.data.occasions.find((o) => o.name === 'Beach')!
    expect((await t.api.delete(`/api/occasions/${beach.id}`)).status).toBe(204)
  })
})

describe('/api/brands', () => {
  it('stores what a brand is known for', async () => {
    const { status, body } = await t.api.post<Brand>('/api/brands', {
      name: 'Snitch',
      knownFor: [
        { segment: 'Partywear', specialty: 'Night' },
        { segment: 'Travel', specialty: '' },
      ],
      website: 'https://www.snitch.co.in',
    })
    expect(status).toBe(201)
    expect(body).toMatchObject({
      name: 'Snitch',
      knownFor: [{ segment: 'Partywear', specialty: 'Night' }, { segment: 'Travel' }],
    })
  })

  it('updates and deletes an unused brand', async () => {
    const brand = (await t.api.post<Brand>('/api/brands', { name: 'Decathalon' })).body
    const fixed = await t.api.put<Brand>(`/api/brands/${brand.id}`, { name: 'Decathlon' })
    expect(fixed.body.name).toBe('Decathlon')
    expect((await t.api.delete(`/api/brands/${brand.id}`)).status).toBe(204)
  })

  it('refuses to delete a brand items use', async () => {
    const brand = (await t.api.post<Brand>('/api/brands', { name: 'Zara' })).body
    await t.api.post('/api/items', t.itemBody({ brandId: brand.id }))
    const { status, body } = await t.api.delete(`/api/brands/${brand.id}`)
    expect(status).toBe(409)
    expect(body.code).toBe('in_use')
  })
})
