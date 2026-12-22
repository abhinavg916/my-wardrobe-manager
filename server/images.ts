/**
 * Image files live in DATA_DIR/images as `{id}.webp` (max 1200px) and `{id}-thumb.webp`
 * (max 300px). db.json only ever holds the ids.
 */
import { randomUUID } from 'node:crypto'
import { readdir, rm, stat } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'
import type { Db } from '#shared/model/schema.ts'

export const FULL_SIZE = 1200
export const THUMB_SIZE = 300
export const LOGO_SIZE = 256
export const MAX_UPLOAD_BYTES = 30 * 1024 * 1024

/** Matches the files we create; anything else in the folder is left alone. */
export const IMAGE_FILE_RE =
  /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(-thumb)?\.webp$/

export const imageFiles = (imagesDir: string, id: string) => [
  join(imagesDir, `${id}.webp`),
  join(imagesDir, `${id}-thumb.webp`),
]

export class UnsupportedImageError extends Error {
  override name = 'UnsupportedImageError'
}

/**
 * Auto-rotates from EXIF, strips all metadata (sharp drops it unless asked to keep it, which also
 * removes GPS location from phone photos) and writes both sizes. Returns the new image id.
 */
export async function saveImage(input: Buffer, imagesDir: string): Promise<string> {
  const id = randomUUID()
  const [full, thumb] = imageFiles(imagesDir, id) as [string, string]
  const write = (file: string, size: number, quality: number) =>
    sharp(input, { failOn: 'error' })
      .autoOrient()
      .resize({ width: size, height: size, fit: 'inside', withoutEnlargement: true })
      .webp({ quality })
      .toFile(file)

  try {
    await Promise.all([write(full, FULL_SIZE, 82), write(thumb, THUMB_SIZE, 78)])
  } catch (error) {
    await deleteImageFiles(imagesDir, [id])
    throw new UnsupportedImageError(
      `Couldn't read that image${error instanceof Error ? ` (${error.message})` : ''}`,
    )
  }
  return id
}

/**
 * Turns a brand logo into an opaque square on white, so it reads the same on light and dark
 * screens. A full-bleed square icon (an app icon) fills the square; anything with transparency or
 * another shape (a wordmark, a favicon) is centred with a margin. Small sources are enlarged, so
 * pick ones at least 96px wide.
 */
export async function squareLogo(input: Buffer): Promise<Buffer> {
  try {
    const { width = 0, height = 0, hasAlpha } = await sharp(input, { failOn: 'error' }).metadata()
    const square = Math.abs(width - height) <= Math.max(width, height) * 0.05
    const inner = !hasAlpha && square ? LOGO_SIZE : Math.round(LOGO_SIZE * 0.8)
    const margin = Math.floor((LOGO_SIZE - inner) / 2)
    return await sharp(input, { failOn: 'error' })
      .autoOrient()
      .flatten({ background: '#ffffff' })
      .resize(inner, inner, { fit: 'contain', background: '#ffffff' })
      .extend({
        top: margin,
        left: margin,
        bottom: LOGO_SIZE - inner - margin,
        right: LOGO_SIZE - inner - margin,
        background: '#ffffff',
      })
      .png()
      .toBuffer()
  } catch (error) {
    throw new UnsupportedImageError(
      `Couldn't read that logo${error instanceof Error ? ` (${error.message})` : ''}`,
    )
  }
}

export async function deleteImageFiles(imagesDir: string, ids: Iterable<string>): Promise<void> {
  const files = [...ids].flatMap((id) => imageFiles(imagesDir, id))
  await Promise.all(files.map((file) => rm(file, { force: true })))
}

/**
 * Every image a stored record points at: item photos, brand logos, suggestions' photos and the
 * photos found for a bill's pieces.
 */
export function referencedImageIds(db: Db): Set<string> {
  return new Set([
    ...db.items.flatMap((item) => item.imageIds),
    ...db.brands.flatMap((brand) => (brand.logoId ? [brand.logoId] : [])),
    ...db.requests.flatMap((request) =>
      request.suggestions.flatMap((suggestion) => suggestion.imageIds),
    ),
    ...db.bills.flatMap((bill) => bill.lines.flatMap((line) => line.imageIds)),
  ])
}

/** Deletes the files for `ids` that nothing references any more. */
export async function deleteUnreferencedImages(
  imagesDir: string,
  ids: Iterable<string>,
  db: Db,
): Promise<void> {
  const referenced = referencedImageIds(db)
  await deleteImageFiles(
    imagesDir,
    [...ids].filter((id) => !referenced.has(id)),
  )
}

/**
 * Removes image files nothing references, e.g. a photo uploaded in a dialog that was then
 * cancelled. Only touches files older than `minAgeMs`, so a photo uploaded just before a dev
 * server restart (but not yet saved on an item) survives.
 */
export async function cleanupOrphanImages(
  imagesDir: string,
  db: Db,
  minAgeMs = 24 * 60 * 60 * 1000,
): Promise<number> {
  const referenced = referencedImageIds(db)
  const cutoff = Date.now() - minAgeMs
  let removed = 0
  for (const file of await readdir(imagesDir)) {
    const id = IMAGE_FILE_RE.exec(file)?.[1]
    if (!id || referenced.has(id)) continue
    const path = join(imagesDir, file)
    if ((await stat(path)).mtimeMs > cutoff) continue
    await rm(path, { force: true })
    removed++
  }
  return removed
}
