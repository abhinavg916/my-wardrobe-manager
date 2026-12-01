/**
 * The only module that touches db.json. lowdb's JSONFile writes through steno, which writes to a
 * temp file (`.db.json.tmp`) and renames it over db.json, so a crash mid-write can't leave a
 * half-written file. Overlapping writes are queued and coalesced (last write wins).
 */
import { copyFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { Low } from 'lowdb'
import { JSONFile } from 'lowdb/node'
import type { Db } from '#shared/model/schema.ts'
import { DbSchema } from '#shared/model/schema.ts'
import { findIntegrityIssues, IntegrityError } from './integrity.ts'
import { formatIssues } from './issues.ts'
import { migrate, MigrationError } from './migrate.ts'
import { createSeedDb } from './seed.ts'

/** db.json can't be loaded. The message is meant to be printed as-is. */
export class DbFileError extends Error {
  override name = 'DbFileError'
}

export type Store = {
  /** Current data. Treat as read-only; change it through `update`. */
  readonly data: Db
  /**
   * Applies `mutate` (synchronously) to a copy of the data, checks cross-references, then saves.
   * If the check fails nothing is saved and an IntegrityError is thrown.
   */
  update<T>(mutate: (draft: Db) => T): Promise<T>
  readonly dataDir: string
  readonly dbFile: string
  readonly imagesDir: string
}

export type OpenResult = {
  store: Store
  /** db.json didn't exist and was seeded. */
  created: boolean
  /** Set when the file was upgraded from an older schemaVersion (a backup was written first). */
  migratedFrom?: number
}

export async function openStore(dataDir: string): Promise<OpenResult> {
  const dbFile = join(dataDir, 'db.json')
  const imagesDir = join(dataDir, 'images')
  await mkdir(imagesDir, { recursive: true })

  const adapter = new JSONFile<Db>(dbFile)
  const fail = (problem: string) =>
    new DbFileError(`Can't load ${dbFile}\n${problem}\nFix the file, then start the server again.`)

  let raw: unknown
  try {
    raw = await adapter.read()
  } catch (error) {
    if (error instanceof SyntaxError) throw fail(`  • It isn't valid JSON: ${error.message}`)
    throw error
  }

  let data: Db
  let migratedFrom: number | undefined
  if (raw === null) {
    data = createSeedDb()
  } else {
    let migrated
    try {
      migrated = migrate(raw)
    } catch (error) {
      if (error instanceof MigrationError) throw fail(`  • ${error.message}`)
      throw error
    }
    const parsed = DbSchema.safeParse(migrated.data)
    if (!parsed.success) {
      throw fail(formatIssues(parsed.error.issues, migrated.data))
    }
    data = parsed.data
    if (migrated.from !== migrated.to) migratedFrom = migrated.from
  }

  const issues = findIntegrityIssues(data)
  if (issues.length > 0) throw fail(formatIssues(issues, data))

  const db = new Low<Db>(adapter, data)
  if (migratedFrom !== undefined) {
    // The pre-migration file is kept (and committed) in data/archive/ for history; nothing reads it.
    const archiveDir = join(dataDir, 'archive')
    await mkdir(archiveDir, { recursive: true })
    await copyFile(dbFile, join(archiveDir, `db.backup-v${migratedFrom}.json`))
  }
  if (raw === null || migratedFrom !== undefined) await db.write()

  const store: Store = {
    get data() {
      return db.data
    },
    async update(mutate) {
      const draft = structuredClone(db.data)
      const result = mutate(draft)
      const problems = findIntegrityIssues(draft)
      if (problems.length > 0) throw new IntegrityError(problems)
      db.data = draft
      await db.write()
      return result
    },
    dataDir,
    dbFile,
    imagesDir,
  }

  return { store, created: raw === null, migratedFrom }
}
