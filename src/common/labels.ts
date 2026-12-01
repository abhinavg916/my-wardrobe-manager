import type {
  CategoryGroup,
  ColorFamily,
  Fit,
  ItemStatus,
  Pattern,
  Season,
  Sleeve,
  Tier,
  Weather,
} from '#shared/model/schema.ts'
import type { Tone } from '@/components/ui/display'
import type { Option } from '@/components/ui/option'

export const groupLabels: Record<CategoryGroup, string> = {
  tops: 'Tops',
  bottoms: 'Bottoms',
  outerwear: 'Outerwear',
  footwear: 'Footwear',
  innerwear: 'Innerwear',
  accessories: 'Accessories',
}

export const statusLabels: Record<ItemStatus, string> = {
  wishlist: 'Wishlist',
  active: 'Active',
  laundry: 'In laundry',
  stored: 'Stored',
  retired: 'Retired',
}

export const statusTones: Record<ItemStatus, Tone> = {
  wishlist: 'accent',
  active: 'success',
  laundry: 'info',
  stored: 'warning',
  retired: 'neutral',
}

export const fitLabels: Record<Fit, string> = {
  slim: 'Slim',
  regular: 'Regular',
  straight: 'Straight',
  relaxed: 'Relaxed',
  oversized: 'Oversized',
  boxy: 'Boxy',
}

export const sleeveLabels: Record<Sleeve, string> = {
  sleeveless: 'Sleeveless',
  half: 'Half sleeve',
  full: 'Full sleeve',
}

export const patternLabels: Record<Pattern, string> = {
  solid: 'Solid',
  striped: 'Striped',
  checked: 'Checked',
  printed: 'Printed',
  graphic: 'Graphic',
  textured: 'Textured',
}

export const tierLabels: Record<Tier, string> = {
  plain: 'Plain',
  comfort: 'Comfort',
  premium: 'Premium',
}

export const weatherLabels: Record<Weather, string> = {
  hot: 'Hot',
  mild: 'Mild',
  cold: 'Cold',
  rainy: 'Rainy',
}

export const seasonLabels: Record<Season, string> = {
  spring: 'Spring',
  summer: 'Summer',
  monsoon: 'Monsoon',
  autumn: 'Autumn',
  winter: 'Winter',
}

export const seasonMonths =
  'Spring Feb–Mar · Summer Apr–Jun · Monsoon Jul–Sep · Autumn Oct–Nov · Winter Dec–Jan'

export const colorFamilyLabels: Record<ColorFamily, string> = {
  black: 'Black',
  grey: 'Grey',
  white: 'White',
  cream: 'Cream',
  beige: 'Beige',
  brown: 'Brown',
  navy: 'Navy',
  blue: 'Blue',
  green: 'Green',
  olive: 'Olive',
  red: 'Red',
  pink: 'Pink',
  orange: 'Orange',
  yellow: 'Yellow',
  purple: 'Purple',
  multi: 'Multicolour',
}

export function toOptions<V extends string>(
  values: readonly V[],
  labels: Record<V, string>,
): Option<V>[] {
  return values.map((value) => ({ value, label: labels[value] }))
}

export const commonMaterials = [
  'cotton',
  'linen',
  'denim',
  'wool',
  'polyester',
  'viscose',
  'silk',
  'knit',
  'fleece',
  'suede',
  'leather',
  'faux leather',
  'canvas',
  'rubber',
]
