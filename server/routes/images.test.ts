import { readdir, utimes, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { ApiErrorBody, UploadImageResponse } from '#shared/api.ts'
import { cleanupOrphanImages, imageFiles } from '../images.ts'
import type { TestApp } from '../test-utils.ts'
import { createTestApp } from '../test-utils.ts'

let t: TestApp
beforeEach(async () => {
  t = await createTestApp()
})
afterEach(() => t.cleanup())

/** A JPEG like a phone camera produces: landscape pixels + EXIF saying "rotate 90°" + GPS-ish metadata. */
function phonePhoto(width: number, height: number, orientation = 1) {
  return sharp({ create: { width, height, channels: 3, background: '#7a5538' } })
    .jpeg()
    .withMetadata({ orientation, exif: { IFD0: { Make: 'TestPhone', Model: 'X' } } })
    .toBuffer()
}

async function upload(data: Uint8Array, type = 'image/jpeg', field = 'file') {
  const form = new FormData()
  form.append(field, new File([new Uint8Array(data)], 'photo', { type }))
  const res = await t.app.request('/api/images', { method: 'POST', body: form })
  return { status: res.status, body: (await res.json()) as UploadImageResponse & ApiErrorBody }
}

describe('POST /api/images', () => {
  it('auto-rotates from EXIF, strips metadata and writes both sizes as webp', async () => {
    const input = await phonePhoto(2400, 1600, 6) // stored sideways; EXIF says rotate 90°
    expect((await sharp(input).metadata()).exif).toBeDefined()

    const { status, body } = await upload(input)
    expect(status).toBe(201)
    expect(body.id).toMatch(/^[0-9a-f-]{36}$/)

    const [full, thumb] = imageFiles(t.store.imagesDir, body.id) as [string, string]
    const fullMeta = await sharp(full).metadata()
    expect(fullMeta).toMatchObject({ format: 'webp', width: 800, height: 1200 })
    expect(fullMeta.exif).toBeUndefined()
    expect(fullMeta.orientation).toBeUndefined()

    const thumbMeta = await sharp(thumb).metadata()
    expect(thumbMeta).toMatchObject({ format: 'webp', width: 200, height: 300 })
    expect(thumbMeta.exif).toBeUndefined()
  })

  it('never enlarges small images', async () => {
    const { body } = await upload(await phonePhoto(250, 100))
    const [full, thumb] = imageFiles(t.store.imagesDir, body.id) as [string, string]
    expect(await sharp(full).metadata()).toMatchObject({ width: 250, height: 100 })
    expect(await sharp(thumb).metadata()).toMatchObject({ width: 250, height: 100 })
  })

  it('rejects files that are not images, leaving nothing behind', async () => {
    const { status } = await upload(
      new TextEncoder().encode('definitely not a photo'),
      'image/jpeg',
    )
    expect(status).toBe(415)
    expect(await readdir(t.store.imagesDir)).toEqual([])
  })

  it('needs a multipart "file" field', async () => {
    expect((await upload(await phonePhoto(10, 10), 'image/jpeg', 'photo')).status).toBe(400)
  })
})

describe('GET /images/:file', () => {
  it('serves uploaded files with long-lived cache headers', async () => {
    const { body } = await upload(await phonePhoto(400, 300))
    for (const name of [`${body.id}.webp`, `${body.id}-thumb.webp`]) {
      const res = await t.app.request(`/images/${name}`)
      expect(res.status).toBe(200)
      expect(res.headers.get('content-type')).toBe('image/webp')
      expect(res.headers.get('cache-control')).toBe('public, max-age=31536000, immutable')
      expect((await sharp(Buffer.from(await res.arrayBuffer())).metadata()).format).toBe('webp')
    }
  })

  it('only serves image files, never anything else in the data folder', async () => {
    for (const path of [
      '/images/..%2Fdb.json',
      '/images/db.json',
      `/images/${crypto.randomUUID()}.webp`,
      '/images/not-a-uuid.webp',
    ]) {
      expect((await t.app.request(path)).status, path).toBe(404)
    }
  })
})

describe('cleanupOrphanImages', () => {
  it('removes old files no item uses, keeping used, recent and unrelated files', async () => {
    const used = (await upload(await phonePhoto(20, 20))).body.id
    const orphan = (await upload(await phonePhoto(20, 20))).body.id
    const recentOrphan = (await upload(await phonePhoto(20, 20))).body.id
    await t.api.post('/api/items', t.itemBody({ imageIds: [used] }))
    await writeFile(join(t.store.imagesDir, 'notes.txt'), 'keep me')

    const longAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
    for (const id of [used, orphan]) {
      for (const file of imageFiles(t.store.imagesDir, id)) await utimes(file, longAgo, longAgo)
    }

    expect(await cleanupOrphanImages(t.store.imagesDir, t.store.data)).toBe(2)
    expect((await readdir(t.store.imagesDir)).sort()).toEqual(
      [
        `${used}.webp`,
        `${used}-thumb.webp`,
        `${recentOrphan}.webp`,
        `${recentOrphan}-thumb.webp`,
        'notes.txt',
      ].sort(),
    )
  })
})
