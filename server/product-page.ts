/**
 * Reading a public product page the way a browser does: one plain GET, then the structured data
 * the page publishes for search engines and link previews (schema.org Product JSON-LD, Open
 * Graph). No private APIs and no made-up headers; when a retailer blocks automated visits the
 * read fails and the owner fills the form by hand. Used by "Fill from a link" in the item form and
 * by item research for its photo fallback.
 */
import { cleanProductLink } from '#shared/requests/research.ts'
import { saveImage } from './images.ts'

const PAGE_TIMEOUT_MS = 20 * 1000
const MAX_IMAGE_BYTES = 15 * 1024 * 1024
const MAX_PAGE_CHARS = 2_000_000
const MAX_PHOTOS = 4

export async function downloadImage(url: string, imagesDir: string): Promise<string | undefined> {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return undefined
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return undefined
  try {
    const response = await fetch(parsed, { signal: AbortSignal.timeout(PAGE_TIMEOUT_MS) })
    if (!response.ok) return undefined
    const type = response.headers.get('content-type') ?? ''
    if (type && !type.startsWith('image/')) return undefined
    const buffer = Buffer.from(await response.arrayBuffer())
    if (buffer.length < 2_000 || buffer.length > MAX_IMAGE_BYTES) return undefined
    return await saveImage(buffer, imagesDir)
  } catch {
    return undefined
  }
}

const meta = (html: string, key: string) => {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const patterns = [
    new RegExp(`<meta[^>]+(?:property|name)=["']${escaped}["'][^>]*content=["']([^"']+)["']`, 'i'),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${escaped}["']`, 'i'),
  ]
  const found = patterns.map((pattern) => pattern.exec(html)?.[1]).find(Boolean)
  return found ? decode(found) : undefined
}

const decode = (text: string) =>
  text
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .trim()

async function fetchPage(link: string): Promise<string | undefined> {
  try {
    const response = await fetch(link, { signal: AbortSignal.timeout(PAGE_TIMEOUT_MS) })
    if (!response.ok) return undefined
    return (await response.text()).slice(0, MAX_PAGE_CHARS)
  } catch {
    return undefined
  }
}

/**
 * The photo a product page publishes for link previews (og:image), for when Claude couldn't
 * open the page itself. It's the product's own photo, so there's no risk of a stand-in.
 */
export async function productPageImage(link: string): Promise<string | undefined> {
  const html = await fetchPage(link)
  if (!html) return undefined
  const found =
    meta(html, 'og:image:secure_url') ?? meta(html, 'og:image') ?? meta(html, 'twitter:image')
  return found ? new URL(found, link).toString() : undefined
}

type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue }
type JsonObject = { [key: string]: JsonValue }

const isObject = (value: JsonValue | undefined): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isProduct = (node: JsonObject) => {
  const type = node['@type']
  return type === 'Product' || (Array.isArray(type) && type.includes('Product'))
}

function findProduct(value: JsonValue | undefined): JsonObject | undefined {
  if (Array.isArray(value)) {
    for (const entry of value) {
      const found = findProduct(entry)
      if (found) return found
    }
    return undefined
  }
  if (!isObject(value)) return undefined
  if (isProduct(value)) return value
  return findProduct(value['@graph']) ?? findProduct(value['mainEntity'])
}

function jsonLdProduct(html: string): JsonObject | undefined {
  const blocks = html.matchAll(
    /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  )
  for (const [, body] of blocks) {
    try {
      const found = findProduct(JSON.parse(body ?? '') as JsonValue)
      if (found) return found
    } catch {
      continue
    }
  }
  return undefined
}

const text = (value: JsonValue | undefined): string | undefined => {
  if (typeof value === 'string') return decode(value) || undefined
  if (typeof value === 'number') return String(value)
  if (isObject(value)) return text(value['name'])
  if (Array.isArray(value)) return text(value[0])
  return undefined
}

const images = (value: JsonValue | undefined): string[] => {
  if (typeof value === 'string') return [value]
  if (Array.isArray(value)) return value.flatMap(images)
  if (isObject(value)) return images(value['url'] ?? value['contentUrl'])
  return []
}

function offerPrice(offers: JsonValue | undefined): number | undefined {
  const offer = Array.isArray(offers) ? offers[0] : offers
  if (!isObject(offer)) return undefined
  const raw =
    offer['price'] ??
    offer['lowPrice'] ??
    (isObject(offer['priceSpecification']) ? offer['priceSpecification']['price'] : undefined)
  const price =
    typeof raw === 'number'
      ? raw
      : typeof raw === 'string'
        ? Number(raw.replace(/[^\d.]/g, ''))
        : Number.NaN
  return Number.isFinite(price) && price > 0 ? Math.round(price) : undefined
}

export type ProductDraft = {
  link: string
  productName?: string
  brand?: string
  articleNo?: string
  price?: number
  color?: string
  materials: string[]
  imageIds: string[]
}

export class ProductPageError extends Error {}

/** Reads what a product page says about itself and downloads up to four of its photos. */
export async function readProductPage(link: string, imagesDir: string): Promise<ProductDraft> {
  const clean = cleanProductLink(link)
  if (!clean) throw new ProductPageError('That doesn’t look like a web link.')
  const html = await fetchPage(clean)
  if (!html) throw new ProductPageError('The shop didn’t let the page be read. Fill it in by hand.')

  const product = jsonLdProduct(html)
  const title = text(product?.['name']) ?? meta(html, 'og:title')
  const productName = title?.split(/\s+[|–—]\s+/)[0]?.trim()
  if (!productName) throw new ProductPageError('No product details found on that page.')

  const photoUrls = [
    ...images(product?.['image']),
    ...[meta(html, 'og:image:secure_url') ?? meta(html, 'og:image')].filter((url): url is string =>
      Boolean(url),
    ),
  ]
  const unique = [...new Set(photoUrls.map((url) => new URL(url, clean).toString()))]
  const imageIds: string[] = []
  for (const url of unique) {
    if (imageIds.length >= MAX_PHOTOS) break
    const id = await downloadImage(url, imagesDir)
    if (id) imageIds.push(id)
  }

  const materialText = text(product?.['material'])
  const priceMeta = Number(meta(html, 'product:price:amount') ?? meta(html, 'og:price:amount'))
  return {
    link: clean,
    productName,
    brand: text(product?.['brand']) ?? meta(html, 'og:site_name'),
    articleNo: text(product?.['sku']) ?? text(product?.['mpn']),
    price:
      offerPrice(product?.['offers']) ??
      (Number.isFinite(priceMeta) && priceMeta > 0 ? Math.round(priceMeta) : undefined),
    color: text(product?.['color']),
    materials: materialText
      ? materialText
          .split(/[,/]| and /)
          .map((part) => part.trim().toLowerCase())
          .filter(Boolean)
      : [],
    imageIds,
  }
}
