/**
 * Writes a read-only snapshot of DATA_DIR next to a static build (`npm run build:pages`):
 * `<outDir>/api/<collection>.json` for each list the client reads, plus the image files that
 * items reference. Validates the data the same way the server does at startup, and never
 * writes to DATA_DIR.
 *
 * usage: node server/export-static.ts <outDir>
 */
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import { DbSchema } from '#shared/model/schema.ts'
import { findIntegrityIssues } from './db/integrity.ts'
import { formatIssues } from './db/issues.ts'
import { migrate } from './db/migrate.ts'
import { imageFiles } from './images.ts'

const dataDir = resolve(process.env.DATA_DIR ?? 'data')
const outDir = resolve(process.argv[2] ?? 'dist-pages')

const raw: unknown = JSON.parse(await readFile(join(dataDir, 'db.json'), 'utf8'))
const migrated = migrate(raw).data
const parsed = DbSchema.safeParse(migrated)
if (!parsed.success) {
  console.error(`Can't export ${dataDir}/db.json\n${formatIssues(parsed.error.issues, migrated)}`)
  process.exit(1)
}
const db = parsed.data
const issues = findIntegrityIssues(db)
if (issues.length > 0) {
  console.error(`Can't export ${dataDir}/db.json\n${formatIssues(issues, db)}`)
  process.exit(1)
}

// Same paths as the API's GET routes: /api/items → api/items.json. Item requests and bills stay
// out: the copy is browse-only, and requesting or reading a bill needs the local server.
const collections = {
  categories: db.categories,
  occasions: db.occasions,
  brands: db.brands,
  items: db.items,
  outfits: db.outfits,
  'wear-logs': db.wearLogs,
  trips: db.trips,
  feedback: db.feedback,
  profile: db.profile,
}
await mkdir(join(outDir, 'api'), { recursive: true })
for (const [name, rows] of Object.entries(collections)) {
  await writeFile(join(outDir, 'api', `${name}.json`), JSON.stringify(rows))
}

const imagesDir = join(dataDir, 'images')
await mkdir(join(outDir, 'images'), { recursive: true })
const imageIds = new Set([
  ...db.items.flatMap((item) => item.imageIds),
  ...db.brands.flatMap((brand) => (brand.logoId ? [brand.logoId] : [])),
])
for (const id of imageIds) {
  for (const file of imageFiles(imagesDir, id)) {
    await copyFile(file, join(outDir, 'images', basename(file)))
  }
}

console.log(
  `Exported ${db.items.length} items, ${db.outfits.length} outfits and ${imageIds.size} photos and logos to ${outDir}`,
)
