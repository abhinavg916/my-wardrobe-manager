import { Hono } from 'hono'
import type { ApiErrorBody } from '#shared/model/api.ts'
import type { Store } from './db/store.ts'
import { errorHandler } from './http.ts'
import { billRoutes } from './routes/bills.ts'
import { brandRoutes } from './routes/brands.ts'
import { categoryRoutes } from './routes/categories.ts'
import { feedbackRoutes } from './routes/feedback.ts'
import { imageFileRoutes, imageUploadRoutes } from './routes/images.ts'
import { importRoutes } from './routes/imports.ts'
import { itemRoutes } from './routes/items.ts'
import { occasionRoutes } from './routes/occasions.ts'
import { outfitRoutes } from './routes/outfits.ts'
import { profileRoutes } from './routes/profile.ts'
import { requestRoutes } from './routes/requests.ts'
import type { ResearchRunner } from './research/runner.ts'
import { tripRoutes } from './routes/trips.ts'
import { wearLogRoutes } from './routes/wear-logs.ts'

export function createApp(store: Store, runner: ResearchRunner) {
  return new Hono()
    .onError(errorHandler)
    .notFound((c) => c.json({ error: 'Not found', code: 'not_found' } satisfies ApiErrorBody, 404))
    .route('/api/categories', categoryRoutes(store))
    .route('/api/occasions', occasionRoutes(store))
    .route('/api/brands', brandRoutes(store))
    .route('/api/items', itemRoutes(store))
    .route('/api/outfits', outfitRoutes(store))
    .route('/api/wear-logs', wearLogRoutes(store))
    .route('/api/trips', tripRoutes(store))
    .route('/api/feedback', feedbackRoutes(store))
    .route('/api/requests', requestRoutes(store, runner))
    .route('/api/bills', billRoutes(store, runner))
    .route('/api/profile', profileRoutes(store))
    .route('/api/imports', importRoutes(store))
    .route('/api/images', imageUploadRoutes(store))
    .route('/images', imageFileRoutes(store))
}
