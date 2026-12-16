import { Fragment } from 'react'
import type { Brand, BrandCore, BrandStrength } from '#shared/model/schema.ts'
import { BRAND_CORE_LABELS, brandCore, coreNamedBy, segmentCore } from '#shared/brands/tiers.ts'
import type { Option } from '@/components/ui/option'
import { cn } from '@/lib/utils'
import { segmentsIn } from './brand-labels'
import { CoreSwatch } from './core-tag'
import type { BrandsSearch } from './search'

const CORE_ORDER: readonly BrandCore[] = [
  'formal',
  'smart',
  'casual',
  'street',
  'active',
  'basics',
  'ethnic',
  'footwear',
  'accessories',
]

export type KnownForSelection = {
  cores: ReadonlySet<BrandCore>
  segments: ReadonlySet<string>
}

export type EntryMatch = (entry: BrandStrength) => boolean

type FilterValue = `core:${BrandCore}` | `segment:${string}`

const nothing: KnownForSelection = { cores: new Set(), segments: new Set() }

export function knownForSelection(
  search: Pick<BrandsSearch, 'core' | 'segment'>,
): KnownForSelection {
  const cores = new Set<BrandCore>(search.core ?? [])
  const segments = new Set<string>()
  for (const segment of search.segment ?? []) {
    const core = coreNamedBy(segment)
    if (core) cores.add(core)
    else segments.add(segment)
  }
  return { cores, segments }
}

export const isEmptySelection = (selection: KnownForSelection) =>
  selection.cores.size === 0 && selection.segments.size === 0

export function entryMatches(entry: BrandStrength, selection: KnownForSelection) {
  if (selection.segments.has(entry.segment)) return true
  const core = segmentCore(entry.segment)
  return core !== undefined && selection.cores.has(core)
}

export function brandMatches(brand: Brand, selection: KnownForSelection) {
  if (isEmptySelection(selection)) return true
  if (brand.knownFor.some((entry) => entryMatches(entry, selection))) return true
  const own = brandCore(brand)
  return own !== undefined && selection.cores.has(own)
}

export const selectionValues = (selection: KnownForSelection): FilterValue[] => [
  ...[...selection.cores].map((core): FilterValue => `core:${core}`),
  ...[...selection.segments].map((segment): FilterValue => `segment:${segment}`),
]

export function searchFromValues(values: readonly FilterValue[]) {
  const cores = values.flatMap((value) =>
    value.startsWith('core:') ? [value.slice(5) as BrandCore] : [],
  )
  const segments = values.flatMap((value) => (value.startsWith('segment:') ? [value.slice(8)] : []))
  return {
    core: cores.length > 0 ? cores : undefined,
    segment: segments.length > 0 ? segments : undefined,
  }
}

export function knownForOptions(
  brands: readonly Brand[],
  inScope: (brand: Brand) => boolean,
): Option<FilterValue>[] {
  const count = (selection: KnownForSelection) =>
    brands.filter((brand) => inScope(brand) && brandMatches(brand, selection)).length
  const segments = segmentsIn(brands).filter((segment) => !coreNamedBy(segment))
  const segmentOption = (segment: string, nested: boolean): Option<FilterValue> => ({
    value: `segment:${segment}`,
    label: segment,
    nested,
    count: count({ ...nothing, segments: new Set([segment]) }),
  })

  const options = CORE_ORDER.filter((core) =>
    brands.some((brand) => brandMatches(brand, { ...nothing, cores: new Set([core]) })),
  ).flatMap((core) => [
    {
      value: `core:${core}` as const,
      label: BRAND_CORE_LABELS[core],
      icon: <CoreSwatch core={core} />,
      count: count({ ...nothing, cores: new Set([core]) }),
    },
    ...segments
      .filter((segment) => segmentCore(segment) === core)
      .map((segment) => segmentOption(segment, true)),
  ])
  const unsorted = segments
    .filter((segment) => !segmentCore(segment))
    .map((segment) => segmentOption(segment, false))
  return [...options, ...unsorted]
}

export function orderedEntries(brand: Brand, match: EntryMatch | undefined) {
  if (!match) return brand.knownFor
  return [...brand.knownFor.filter(match), ...brand.knownFor.filter((entry) => !match(entry))]
}

export const entryText = (entry: BrandStrength) => entry.specialty ?? entry.segment

export function KnownForLine({ brand, match }: { brand: Brand; match?: EntryMatch }) {
  return (
    <span>
      {orderedEntries(brand, match).map((entry, index) => (
        <Fragment key={`${entry.segment}-${entry.specialty ?? ''}-${index}`}>
          {index > 0 && <span className="text-muted-foreground"> · </span>}
          <span className={cn(match && !match(entry) && 'text-muted-foreground')}>
            {entryText(entry)}
          </span>
        </Fragment>
      ))}
    </span>
  )
}
