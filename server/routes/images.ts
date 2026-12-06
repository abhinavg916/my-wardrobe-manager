import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import type { UploadImageResponse } from '#shared/model/api.ts'
import type { Store } from '../db/store.ts'
import { ApiError } from '../http.ts'
import {
  IMAGE_FILE_RE,
  MAX_UPLOAD_BYTES,
  saveImage,
  squareLogo,
  UnsupportedImageError,
} from '../images.ts'

/**
 * POST /api/images: multipart upload with a single `file` field. With `kind=logo` the image is
 * made a square logo first (see squareLogo).
 */
export function imageUploadRoutes(store: Store) {
  return new Hono().post(
    '/',
    bodyLimit({
      maxSize: MAX_UPLOAD_BYTES,
      onError: () => {
        throw new ApiError(413, `Images must be under ${MAX_UPLOAD_BYTES / 1024 / 1024} MB`)
      },
    }),
    async (c) => {
      const body = await c.req.parseBody()
      const file = body['file']
      if (!(file instanceof File)) {
        throw new ApiError(400, 'Send the image as a multipart "file" field', {
          code: 'validation',
        })
      }
      try {
        const upload = Buffer.from(await file.arrayBuffer())
        const input = body['kind'] === 'logo' ? await squareLogo(upload) : upload
        const id = await saveImage(input, store.imagesDir)
        return c.json({ id } satisfies UploadImageResponse, 201)
      } catch (error) {
        if (error instanceof UnsupportedImageError) throw new ApiError(415, error.message)
        throw error
      }
    },
  )
}

/**
 * GET /images/{id}.webp and /images/{id}-thumb.webp. A new upload always gets a new id, so a URL's
 * content never changes and browsers may cache it forever.
 */
export function imageFileRoutes(store: Store) {
  return new Hono().get('/:file', async (c) => {
    const file = c.req.param('file')
    if (!IMAGE_FILE_RE.test(file)) return c.notFound()
    let data: Buffer
    try {
      data = await readFile(join(store.imagesDir, file))
    } catch {
      return c.notFound()
    }
    return c.body(new Uint8Array(data), 200, {
      'Content-Type': 'image/webp',
      'Cache-Control': 'public, max-age=31536000, immutable',
    })
  })
}
