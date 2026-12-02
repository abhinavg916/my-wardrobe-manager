import type { Brand, BrandRank, PriceBand } from '#shared/model/schema.ts'
import { BRAND_RANKS, PRICE_BANDS } from '#shared/model/schema.ts'
import type { Option } from '@/components/ui/option'

export const priceBandLabels: Record<PriceBand, string> = {
  value: 'Value',
  mid: 'Mid',
  premium: 'Premium',
  luxury: 'Luxury',
}

export const rankOptions: Option<BrandRank>[] = BRAND_RANKS.map((rank) => ({
  value: rank,
  label: rank,
}))

export const priceBandOptions: Option<PriceBand>[] = PRICE_BANDS.map((band) => ({
  value: band,
  label: priceBandLabels[band],
}))

export const SEGMENTS = [
  'Basics',
  'Casualwear',
  'Smart casual',
  'Officewear',
  'Denim',
  'Linen',
  'Knitwear',
  'Graphic tees',
  'Streetwear',
  'Partywear',
  'Ethnicwear',
  'Sportswear',
  'Gymwear',
  'Running',
  'Outdoor',
  'Footwear',
  'Innerwear',
  'Loungewear',
  'Travel',
] as const

export function segmentsIn(brands: readonly Brand[]): string[] {
  const used = new Set(brands.flatMap((brand) => brand.knownFor.map((entry) => entry.segment)))
  const known = SEGMENTS.filter((segment) => used.has(segment))
  const others = [...used].filter((segment) => !(SEGMENTS as readonly string[]).includes(segment))
  return [...known, ...others.sort((a, b) => a.localeCompare(b))]
}

export const specialtiesOf = (brand: Brand) =>
  brand.knownFor.map((entry) => entry.specialty ?? entry.segment)

export const hostOf = (url: string) => new URL(url).hostname.replace(/^www\d?\./, '')
