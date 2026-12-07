import type { Brand, BrandCore, BrandRank, PriceBand } from '#shared/model/schema.ts'
import { BRAND_CORES, BRAND_RANKS, PRICE_BANDS } from '#shared/model/schema.ts'
import { BRAND_CORE_LABELS } from '#shared/brands/tiers.ts'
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

export const coreOptions: Option<BrandCore>[] = BRAND_CORES.map((core) => ({
  value: core,
  label: BRAND_CORE_LABELS[core],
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

const BAND_RANGES: Record<'footwear' | 'ethnic' | 'clothing', Record<PriceBand, string>> = {
  footwear: {
    value: 'Shoes under ₹2,500',
    mid: 'Shoes ₹2,500–6,000',
    premium: 'Shoes ₹6,000–15,000',
    luxury: 'Shoes above ₹15,000',
  },
  ethnic: {
    value: 'Sets under ₹2,000',
    mid: 'Sets ₹2,000–6,000',
    premium: 'Sets ₹6,000–20,000',
    luxury: 'Sets above ₹20,000',
  },
  clothing: {
    value: 'Tees under ₹700',
    mid: 'Tees ₹700–1,500',
    premium: 'Tees ₹1,500–4,000',
    luxury: 'Tees above ₹4,000',
  },
}

export function priceBandRange(band: PriceBand, core: BrandCore | undefined) {
  const kind = core === 'footwear' || core === 'ethnic' ? core : 'clothing'
  return BAND_RANGES[kind][band]
}
