import { SCHEMA_VERSION } from '#shared/model/schema.ts'

type RawDb = Record<string, unknown>

/** Upgrades a file at version N to version N + 1. Must not set schemaVersion (migrate() does). */
export type Migration = (db: RawDb) => RawDb

/**
 * MIGRATIONS[n] upgrades a version-n file to version n + 1. To change the schema:
 * bump SCHEMA_VERSION in shared/model/schema.ts and add MIGRATIONS[old].
 */
export const MIGRATIONS: Readonly<Record<number, Migration>> = {
  // v2: items[].purchasedAt keeps only the month and year (YYYY-MM-DD → YYYY-MM).
  1: (db) => ({
    ...db,
    items: Array.isArray(db.items)
      ? db.items.map((item: unknown) =>
          isRecord(item) &&
          typeof item.purchasedAt === 'string' &&
          /^\d{4}-\d{2}-\d{2}$/.test(item.purchasedAt)
            ? { ...item, purchasedAt: item.purchasedAt.slice(0, 7) }
            : item,
        )
      : db.items,
  }),
  // v3: trips (day-by-day plans of looks) join the file.
  2: (db) => ({ ...db, trips: Array.isArray(db.trips) ? db.trips : [] }),
  // v4: items[].seasons (which seasons a piece suits) starts empty.
  3: (db) => ({
    ...db,
    items: Array.isArray(db.items)
      ? db.items.map((item: unknown) =>
          isRecord(item) && !Array.isArray(item.seasons) ? { ...item, seasons: [] } : item,
        )
      : db.items,
  }),
  // v5: feedback on suggested looks (saved, skipped, worn) joins the file.
  4: (db) => ({ ...db, feedback: Array.isArray(db.feedback) ? db.feedback : [] }),
  // v6: trips[].climate (hot, mild, cold or rainy) is optional, so existing trips stay as
  // they are; the bump only stops an older app from reading a file that uses it.
  5: (db) => db,
  // v7: item requests (researched by Claude Code, reviewed into the wishlist) join the file.
  6: (db) => ({ ...db, requests: Array.isArray(db.requests) ? db.requests : [] }),
  // v8: the owner's profile (body stats, shape, sizes, goals) joins the file, starting from the
  // sizes the catalog guide already used.
  7: (db) => ({
    ...db,
    profile: isRecord(db.profile) ? db.profile : { sizes: { top: 'L', waistIn: 32, shoeUk: 10 } },
  }),
  // v9: profile measurements are kept in inches, as the owner takes them (cm → in, to ½ in).
  8: (db) => {
    if (!isRecord(db.profile)) return db
    const toInches = (body: unknown) => {
      if (!isRecord(body)) return body
      const converted: Record<string, unknown> = {}
      for (const [key, value] of Object.entries(body)) {
        if (key.endsWith('Cm') && typeof value === 'number') {
          converted[`${key.slice(0, -2)}In`] = Math.round((value / 2.54) * 2) / 2
        } else {
          converted[key] = value
        }
      }
      return converted
    }
    return {
      ...db,
      profile: {
        ...db.profile,
        body: toInches(db.profile.body),
        goalBody: toInches(db.profile.goalBody),
      },
    }
  },
  // v10: height goes back to cm (the owner thinks of height in cm, girths in inches).
  9: (db) => {
    if (!isRecord(db.profile)) return db
    const heightToCm = (body: unknown) => {
      if (!isRecord(body) || typeof body.heightIn !== 'number') return body
      const { heightIn, ...rest } = body
      return { ...rest, heightCm: Math.round(heightIn * 2.54 * 2) / 2 }
    }
    return {
      ...db,
      profile: {
        ...db.profile,
        body: heightToCm(db.profile.body),
        goalBody: heightToCm(db.profile.goalBody),
      },
    }
  },
  // v11: optional shoulder girth, upper arm and calf for the golden proportions; nothing to
  // change, the bump only stops an older app from reading a file that uses them.
  10: (db) => db,
  // v12: optional target garment measurements (what clothes will measure at the target body).
  11: (db) => db,
  // v13: optional pelvis waist, relaxed arm and forearm measurements and a body composition
  // record (a smart-scale report); nothing to change.
  12: (db) => db,
  // v14: the body shape is worked out from the measurements (shared/profile/shape.ts), so the
  // stored one goes.
  13: (db) => {
    if (!isRecord(db.profile)) return db
    const { shape: _shape, ...profile } = db.profile
    return { ...db, profile }
  },
  // v15: goals are the owner's own words (goalNotes), so the goal chips go.
  14: (db) => {
    if (!isRecord(db.profile)) return db
    const { goals: _goals, ...profile } = db.profile
    return { ...db, profile }
  },
  // v16: optional target body composition; nothing to change.
  15: (db) => db,
  // v17: brands[].rank (the owner's S/A/B/C tier) and brands[].priceBand, both optional.
  16: (db) => db,
  // v18: trips[].days[].looks[].ideal, a stylist's no-budget pick for the look (optional).
  17: (db) => db,
  // v19: brand tiers D and E join S/A/B/C, and brands[].core (what the brand is at heart),
  // optional. No data change.
  18: (db) => db,
  // v20: brands[].logoId, a square logo stored with the photos in DATA_DIR/images (optional).
  19: (db) => db,
  // v21: brand tiers A+ (between S and A) and B+ (between A and B). No data change.
  20: (db) => db,
  // v22: bills (a shop's bill read by Claude Code, reviewed into the closet) join the file.
  21: (db) => ({ ...db, bills: Array.isArray(db.bills) ? db.bills : [] }),
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export class MigrationError extends Error {
  override name = 'MigrationError'
}

export type MigrateResult = { data: RawDb; from: number; to: number }

/**
 * Brings raw db.json contents up to `target`. Runs before Zod validation, so it must cope with
 * whatever the old shape was. Never mutates its input.
 */
export function migrate(
  raw: unknown,
  migrations: Readonly<Record<number, Migration>> = MIGRATIONS,
  target: number = SCHEMA_VERSION,
): MigrateResult {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new MigrationError('The file must contain a JSON object ({ "schemaVersion": … }).')
  }
  const from = (raw as RawDb).schemaVersion
  if (typeof from !== 'number' || !Number.isInteger(from) || from < 1) {
    throw new MigrationError(
      `"schemaVersion" must be a whole number ≥ 1 (the current version is ${target}).`,
    )
  }
  if (from > target) {
    throw new MigrationError(
      `The file has schemaVersion ${from}, but this app only understands up to ${target}. ` +
        'It was probably written by a newer version of the app.',
    )
  }

  let data = structuredClone(raw as RawDb)
  for (let version = from; version < target; version++) {
    const step = migrations[version]
    if (!step)
      throw new MigrationError(`No migration from schemaVersion ${version} to ${version + 1}.`)
    data = { ...step(data), schemaVersion: version + 1 }
  }
  return { data, from, to: target }
}
