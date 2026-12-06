import { Hono } from 'hono'
import * as z from 'zod'
import type { Store } from '../db/store.ts'
import { ApiError, parseBody } from '../http.ts'
import { ProductPageError, readProductPage } from '../product-page.ts'

const ProductLinkSchema = z.object({ url: z.string().min(1) })

/** "Fill from a link": reads a public product page into a draft for the item form. */
export function importRoutes(store: Store) {
  return new Hono().post('/product', async (c) => {
    const { url } = await parseBody(c, ProductLinkSchema)
    try {
      return c.json(await readProductPage(url, store.imagesDir))
    } catch (error) {
      if (error instanceof ProductPageError) {
        throw new ApiError(422, error.message, { code: 'unreadable_page' })
      }
      throw error
    }
  })
}
