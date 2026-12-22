import { randomUUID } from 'node:crypto'
import type { Category, CategoryGroup, Db, Occasion } from '#shared/model/schema.ts'
import { SCHEMA_VERSION } from '#shared/model/schema.ts'

const CATEGORIES: Record<CategoryGroup, string[]> = {
  tops: ['T-shirts', 'Polos', 'Shirts', 'Sweaters & knits', 'Hoodies & sweatshirts', 'Kurtas'],
  bottoms: ['Jeans', 'Chinos & trousers', 'Cargos', 'Joggers & track pants', 'Shorts', 'Pyjamas'],
  outerwear: ['Jackets', 'Overshirts', 'Blazers'],
  footwear: [
    'Sneakers',
    'Sports shoes',
    'Formal shoes',
    'Loafers',
    'Boots',
    'Sandals & slides',
    'Juttis',
  ],
  innerwear: ['Underwear', 'Vests', 'Socks'],
  accessories: ['Caps & hats', 'Bags', 'Belts', 'Watches', 'Sunglasses'],
}

/** Top-level occasions; nested names become children (one level). */
const OCCASIONS: [string, string[]?][] = [
  ['Everyday'],
  ['Casual'],
  ['Office'],
  ['Formal'],
  ['Smart casual'],
  ['Date'],
  ['Party'],
  ['Events'],
  ['Ethnic'],
  ['Travel'],
  ['Beach'],
  ['Adventure'],
  ['Home'],
  ['Sleep'],
  ['Fitness', ['Gym', 'Running', 'Walking', 'Football', 'Powerlifting', 'Dance']],
]

/** A fresh db.json: default categories and occasions, everything else empty. */
export function createSeedDb(): Db {
  const categories: Category[] = Object.entries(CATEGORIES).flatMap(([group, names]) =>
    names.map((name, sortOrder) => ({
      id: randomUUID(),
      name,
      group: group as CategoryGroup,
      sortOrder,
    })),
  )

  const occasions: Occasion[] = []
  OCCASIONS.forEach(([name, children = []], sortOrder) => {
    const parent = { id: randomUUID(), name, sortOrder }
    occasions.push(parent)
    children.forEach((child, childOrder) =>
      occasions.push({ id: randomUUID(), name: child, parentId: parent.id, sortOrder: childOrder }),
    )
  })

  return {
    schemaVersion: SCHEMA_VERSION,
    categories,
    occasions,
    brands: [],
    items: [],
    outfits: [],
    wearLogs: [],
    trips: [],
    feedback: [],
    requests: [],
    bills: [],
    profile: {
      body: {},
      composition: {},
      goalComposition: {},
      garmentFit: {},
      targetGarmentFit: {},
      sizes: {},
      targetSizes: {},
      goalBody: {},
    },
  }
}
