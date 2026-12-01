import { resolve } from 'node:path'
import { serve } from '@hono/node-server'
import { createApp } from './app.ts'
import { DbFileError, openStore } from './db/store.ts'
import { cleanupOrphanImages } from './images.ts'
import { createResearchRunner } from './research/runner.ts'

const dataDir = resolve(process.env.DATA_DIR ?? 'data')
const port = Number(process.env.PORT ?? 3001)
// Localhost only. On the LAN, Vite (`npm run dev:lan`) proxies /api and /images to here.
const hostname = '127.0.0.1'

let opened
try {
  opened = await openStore(dataDir)
} catch (error) {
  if (!(error instanceof DbFileError)) throw error
  console.error(`\n${error.message}\n`)
  process.exit(1)
}

const { store, created, migratedFrom } = opened
if (created) console.log(`Created ${store.dbFile} with default categories and occasions`)
if (migratedFrom !== undefined) {
  console.log(
    `Upgraded ${store.dbFile} from schemaVersion ${migratedFrom} (backup saved in archive/)`,
  )
}

const orphans = await cleanupOrphanImages(store.imagesDir, store.data)
if (orphans > 0) console.log(`Removed ${orphans} unused image file(s)`)

const runner = createResearchRunner(store)
// Stop a running research with the server (a dev restart queues it again on the next start).
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    runner.stop()
    process.exit(0)
  })
}

serve({ fetch: createApp(store, runner).fetch, hostname, port }, (info) => {
  console.log(`API on http://${hostname}:${info.port} (data: ${dataDir})`)
})
