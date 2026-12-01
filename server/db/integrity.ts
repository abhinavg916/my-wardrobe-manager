/**
 * Cross-reference rules Zod can't express on its own. Checked when the server starts and before
 * every write, so the data on disk is always consistent.
 */
import type { CollectionName, Db } from '#shared/model/schema.ts'
import type { Issue } from './issues.ts'

export class IntegrityError extends Error {
  override name = 'IntegrityError'
  readonly issues: Issue[]
  constructor(issues: Issue[]) {
    super(issues.map((i) => i.message).join('; '))
    this.issues = issues
  }
}

export function findIntegrityIssues(db: Db): Issue[] {
  const issues: Issue[] = []
  const add = (path: PropertyKey[], message: string) => issues.push({ path, message })

  const ids = {} as Record<CollectionName, Set<string>>
  for (const name of [
    'categories',
    'occasions',
    'brands',
    'items',
    'outfits',
    'wearLogs',
    'trips',
    'feedback',
  ] as const) {
    const seen = new Set<string>()
    db[name].forEach((entry, i) => {
      if (seen.has(entry.id)) add([name, i, 'id'], `Duplicate id "${entry.id}"`)
      seen.add(entry.id)
    })
    ids[name] = seen
  }

  for (const name of ['categories', 'occasions', 'brands'] as const) {
    const seen = new Map<string, number>()
    db[name].forEach((entry, i) => {
      const key = entry.name.toLowerCase()
      const first = seen.get(key)
      if (first !== undefined) {
        add([name, i, 'name'], `"${entry.name}" already exists (${name}[${first}])`)
      } else seen.set(key, i)
    })
  }

  const ref = (
    path: PropertyKey[],
    id: string | undefined,
    target: CollectionName,
    what: string,
  ) => {
    if (id !== undefined && !ids[target].has(id)) add(path, `No ${what} with id "${id}"`)
  }

  const occasionsById = new Map(db.occasions.map((o) => [o.id, o]))
  db.occasions.forEach((occasion, i) => {
    if (occasion.parentId === undefined) return
    const path = ['occasions', i, 'parentId']
    const parent = occasionsById.get(occasion.parentId)
    if (occasion.parentId === occasion.id) add(path, 'An occasion cannot be its own parent')
    else if (!parent) add(path, `No occasion with id "${occasion.parentId}"`)
    else if (parent.parentId !== undefined)
      add(path, `"${parent.name}" is itself nested; occasions only go one level deep`)
  })

  const itemsById = new Map(db.items.map((item) => [item.id, item]))
  db.items.forEach((item, i) => {
    ref(['items', i, 'categoryId'], item.categoryId, 'categories', 'category')
    ref(['items', i, 'brandId'], item.brandId, 'brands', 'brand')
    item.occasionIds.forEach((id, j) =>
      ref(['items', i, 'occasionIds', j], id, 'occasions', 'occasion'),
    )
  })

  db.outfits.forEach((outfit, i) => {
    outfit.itemIds.forEach((id, j) => ref(['outfits', i, 'itemIds', j], id, 'items', 'item'))
    outfit.occasionIds.forEach((id, j) =>
      ref(['outfits', i, 'occasionIds', j], id, 'occasions', 'occasion'),
    )
  })

  db.wearLogs.forEach((log, i) => {
    ref(['wearLogs', i, 'outfitId'], log.outfitId, 'outfits', 'outfit')
    log.itemIds.forEach((id, j) => {
      const item = itemsById.get(id)
      if (!item) add(['wearLogs', i, 'itemIds', j], `No item with id "${id}"`)
      else if (item.status === 'wishlist')
        add(
          ['wearLogs', i, 'itemIds', j],
          `"${item.name}" is on the wishlist; only items you own can be logged as worn`,
        )
    })
  })

  db.trips.forEach((trip, i) => {
    trip.days.forEach((day, j) => {
      day.looks.forEach((look, k) =>
        ref(['trips', i, 'days', j, 'looks', k, 'outfitId'], look.outfitId, 'outfits', 'outfit'),
      )
    })
  })

  db.feedback.forEach((entry, i) => {
    ref(['feedback', i, 'outfitId'], entry.outfitId, 'outfits', 'outfit')
    entry.itemIds.forEach((id, j) => ref(['feedback', i, 'itemIds', j], id, 'items', 'item'))
  })

  return issues
}
