import { randomUUID } from 'node:crypto'
import { readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CATEGORY_GROUPS, DbSchema, SCHEMA_VERSION } from '#shared/schema.ts'
import { readDbFile, tempDir } from '../test-utils.ts'
import { IntegrityError } from './integrity.ts'
import { DbFileError, openStore } from './store.ts'

let dataDir: string
beforeEach(async () => {
  dataDir = await tempDir()
})
afterEach(() => rm(dataDir, { recursive: true, force: true }))

const writeDb = (db: unknown) => writeFile(join(dataDir, 'db.json'), JSON.stringify(db, null, 2))

const now = new Date().toISOString()
const validDb = () => ({
  schemaVersion: SCHEMA_VERSION,
  categories: [{ id: 'cat-1', name: 'T-shirts', group: 'tops', sortOrder: 0 }],
  occasions: [],
  brands: [],
  items: [
    {
      id: 'item-1',
      name: 'Black - Built Different',
      categoryId: 'cat-1',
      colors: [],
      materials: [],
      occasionIds: [],
      weather: [],
      tags: [],
      quantity: 1,
      status: 'active',
      attributes: {},
      imageIds: [],
      createdAt: now,
      updatedAt: now,
    },
  ],
  outfits: [],
  wearLogs: [],
})

/** Opens the store and returns the DbFileError message (fails the test if it opens fine). */
async function openError(): Promise<string> {
  const error = await openStore(dataDir).then(
    () => undefined,
    (e: unknown) => e,
  )
  expect(error).toBeInstanceOf(DbFileError)
  return (error as DbFileError).message
}

describe('opening the store', () => {
  it('creates a seeded db.json and images folder when none exists', async () => {
    const { store, created } = await openStore(dataDir)
    expect(created).toBe(true)

    const onDisk = await readDbFile(dataDir)
    expect(DbSchema.parse(onDisk)).toEqual(store.data)
    expect(onDisk.schemaVersion).toBe(SCHEMA_VERSION)
    expect(onDisk.items).toEqual([])
    expect(new Set(onDisk.categories.map((c) => c.group))).toEqual(new Set(CATEGORY_GROUPS))
    expect(onDisk.occasions.some((o) => o.parentId)).toBe(true)
    expect(await readdir(join(dataDir, 'images'))).toEqual([])
  })

  it('loads an existing file without rewriting it', async () => {
    await writeDb(validDb())
    const before = await readFile(join(dataDir, 'db.json'), 'utf8')
    const { store, created, migratedFrom } = await openStore(dataDir)
    expect(created).toBe(false)
    expect(migratedFrom).toBeUndefined()
    expect(store.data.items[0]?.name).toBe('Black - Built Different')
    expect(await readFile(join(dataDir, 'db.json'), 'utf8')).toBe(before)
  })

  it('fills in defaults for fields left out of a hand-edited file', async () => {
    await writeDb({
      schemaVersion: SCHEMA_VERSION,
      categories: [{ id: 'cat-1', name: 'T-shirts', group: 'tops' }],
      items: [{ id: 'i', name: 'Tee', categoryId: 'cat-1', createdAt: now, updatedAt: now }],
    })
    const { store } = await openStore(dataDir)
    expect(store.data.items[0]).toMatchObject({
      status: 'active',
      quantity: 1,
      tags: [],
      colors: [],
    })
    expect(store.data.categories[0]?.sortOrder).toBe(0)
    expect(store.data.wearLogs).toEqual([])
  })

  it('refuses to start on invalid data, naming the exact field and entry', async () => {
    const db = validDb()
    db.items[0]!.status = 'washing'
    Object.assign(db.items[0]!, { colours: ['black'] })
    await writeDb(db)

    const message = await openError()
    expect(message).toContain(join(dataDir, 'db.json'))
    expect(message).toContain('items[0].status (item "Black - Built Different"): Invalid option')
    expect(message).toContain(
      'items[0] (item "Black - Built Different"): Unrecognized key: "colours"',
    )
  })

  it('reports nested paths', async () => {
    const db = validDb()
    Object.assign(db.items[0]!, { colors: [{ family: 'black' }, { family: 'navy', hex: 'blue' }] })
    await writeDb(db)
    expect(await openError()).toContain('items[0].colors[1].hex (item "Black - Built Different")')
  })

  it('refuses to start on broken JSON', async () => {
    await writeFile(join(dataDir, 'db.json'), '{ "schemaVersion": 1, }')
    expect(await openError()).toMatch(/isn't valid JSON/)
  })

  it('refuses to start on broken references', async () => {
    const db = validDb()
    db.items[0]!.categoryId = 'no-such-category'
    await writeDb(db)
    expect(await openError()).toContain(
      'items[0].categoryId (item "Black - Built Different"): No category with id "no-such-category"',
    )
  })

  it('refuses to start on a file from a newer version', async () => {
    await writeDb({ ...validDb(), schemaVersion: SCHEMA_VERSION + 1 })
    expect(await openError()).toMatch(/only understands up to/)
  })
})

describe('store.update', () => {
  it('saves atomically: the file matches memory and no temp file is left behind', async () => {
    const { store } = await openStore(dataDir)
    await store.update((db) => {
      db.brands.push({ id: randomUUID(), name: 'Snitch', knownFor: [] })
    })
    expect(await readDbFile(dataDir)).toEqual(store.data)
    expect((await readdir(dataDir)).sort()).toEqual(['db.json', 'images'])
  })

  it('keeps every concurrent write (last write wins per entity, nothing lost)', async () => {
    const { store } = await openStore(dataDir)
    await Promise.all(
      ['A', 'B', 'C', 'D'].map((name) =>
        store.update((db) => db.brands.push({ id: randomUUID(), name, knownFor: [] })),
      ),
    )
    expect((await readDbFile(dataDir)).brands.map((b) => b.name)).toEqual(['A', 'B', 'C', 'D'])
  })

  it('rejects a change that breaks a reference, leaving memory and disk untouched', async () => {
    const { store } = await openStore(dataDir)
    const before = await readFile(join(dataDir, 'db.json'), 'utf8')

    await expect(
      store.update((db) => {
        db.wearLogs.push({ id: 'log', date: '2026-01-01', itemIds: ['missing'] })
      }),
    ).rejects.toBeInstanceOf(IntegrityError)

    expect(store.data.wearLogs).toEqual([])
    expect(await readFile(join(dataDir, 'db.json'), 'utf8')).toBe(before)
  })

  it('returns what the mutation returns', async () => {
    const { store } = await openStore(dataDir)
    expect(await store.update((db) => db.categories.length)).toBe(store.data.categories.length)
  })
})
