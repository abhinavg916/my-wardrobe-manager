import { describe, expect, it } from 'vitest'
import { SCHEMA_VERSION } from '#shared/schema.ts'
import type { Migration } from './migrate.ts'
import { migrate, MigrationError, MIGRATIONS } from './migrate.ts'

describe('migrate', () => {
  it('passes a current-version file through unchanged', () => {
    const raw = { schemaVersion: SCHEMA_VERSION, items: [{ name: 'Tee' }] }
    const result = migrate(raw)
    expect(result).toEqual({ data: raw, from: SCHEMA_VERSION, to: SCHEMA_VERSION })
    expect(result.data).not.toBe(raw)
  })

  it('runs each step in order and stamps the new version', () => {
    const calls: number[] = []
    const migrations: Record<number, Migration> = {
      1: (db) => {
        calls.push(1)
        // v1 → v2: rename "clothes" to "items"
        const { clothes, ...rest } = db
        return { ...rest, items: clothes }
      },
      2: (db) => {
        calls.push(2)
        // v2 → v3: add wear logs
        return { ...db, wearLogs: [] }
      },
    }
    const raw = { schemaVersion: 1, clothes: [{ name: 'Tee' }] }
    const result = migrate(raw, migrations, 3)

    expect(calls).toEqual([1, 2])
    expect(result).toEqual({
      data: { schemaVersion: 3, items: [{ name: 'Tee' }], wearLogs: [] },
      from: 1,
      to: 3,
    })
  })

  it('starts from the file version, skipping older steps', () => {
    const migrations: Record<number, Migration> = {
      1: () => {
        throw new Error('should not run')
      },
      2: (db) => ({ ...db, upgraded: true }),
    }
    expect(migrate({ schemaVersion: 2 }, migrations, 3).data).toEqual({
      schemaVersion: 3,
      upgraded: true,
    })
  })

  it('never mutates the input, even if a migration does', () => {
    const raw = { schemaVersion: 1, items: [{ name: 'Tee' }] }
    const snapshot = structuredClone(raw)
    const mutating: Migration = (db) => {
      ;(db.items as { name: string }[])[0]!.name = 'Changed'
      return db
    }
    migrate(raw, { 1: mutating }, 2)
    expect(raw).toEqual(snapshot)
  })

  it('fails clearly when a step is missing', () => {
    expect(() => migrate({ schemaVersion: 1 }, {}, 2)).toThrow(
      new MigrationError('No migration from schemaVersion 1 to 2.'),
    )
  })

  it('rejects files from a newer app', () => {
    expect(() => migrate({ schemaVersion: SCHEMA_VERSION + 1 })).toThrow(/only understands up to/)
  })

  it.each([
    ['a missing schemaVersion', {}],
    ['a string schemaVersion', { schemaVersion: '1' }],
    ['a fractional schemaVersion', { schemaVersion: 1.5 }],
    ['zero', { schemaVersion: 0 }],
  ])('rejects %s', (_, raw) => {
    expect(() => migrate(raw)).toThrow(/"schemaVersion" must be a whole number/)
  })

  it.each([null, [], 'text', 42])('rejects a non-object file: %j', (raw) => {
    expect(() => migrate(raw)).toThrow(/must contain a JSON object/)
  })

  it('has a registered migration for every version below the current one', () => {
    for (let version = 1; version < SCHEMA_VERSION; version++) {
      expect(MIGRATIONS[version], `MIGRATIONS[${version}]`).toBeTypeOf('function')
    }
  })
})
