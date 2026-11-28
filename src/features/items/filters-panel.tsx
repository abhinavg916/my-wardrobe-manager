import {
  CloudRainIcon,
  CloudSunIcon,
  SlidersHorizontalIcon,
  SnowflakeIcon,
  SunIcon,
} from 'lucide-animated'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import type { ColorFamily, ItemStatus, Weather } from '#shared/schema.ts'
import { CATEGORY_GROUPS, COLOR_FAMILIES, FITS, PATTERNS, TIERS, WEATHERS } from '#shared/schema.ts'
import { isOwned } from '#shared/stats.ts'
import { Button } from '@/components/ui/button'
import { ChipGroup, SegmentedControl, Switch } from '@/components/ui/choice'
import type { Option } from '@/components/ui/option'
import { Sheet, SheetClose, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import { Swatch } from './colors'
import {
  colorFamilyLabels,
  fitLabels,
  groupLabels,
  patternLabels,
  tierLabels,
  weatherLabels,
} from './labels'
import { sortOccasions, usedValues } from './options'
import type { ActiveFilter, ClosetSearch, ListFilterKey } from './search'
import { activeFilters, countFilters, occasionLabel } from './search'
import type { ClosetData } from './use-closet-data'

const weatherIcons: Record<Weather, ReactNode> = {
  hot: <SunIcon size={15} className="flex" />,
  mild: <CloudSunIcon size={15} className="flex" />,
  cold: <SnowflakeIcon size={15} className="flex" />,
  rainy: <CloudRainIcon size={15} className="flex" />,
}

type StatusChoice = 'owned' | Exclude<ItemStatus, 'wishlist'>

const statusChoices: Option<StatusChoice>[] = [
  { value: 'owned', label: 'All owned' },
  { value: 'active', label: 'Active' },
  { value: 'laundry', label: 'Laundry' },
  { value: 'stored', label: 'Stored' },
  { value: 'retired', label: 'Retired' },
]

function FilterSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5 border-b border-line pb-5 last:border-b-0">
      <h3 className="text-xs font-semibold tracking-wide text-fg-subtle uppercase">{title}</h3>
      {children}
    </section>
  )
}

type FiltersProps = {
  data: ClosetData
  search: ClosetSearch
  update: (patch: Partial<ClosetSearch>) => void
  clearFilters: () => void
  resultCount: number
}

export function FiltersPanel({ data, search, update, clearFilters, resultCount }: FiltersProps) {
  const isWishlist = search.status === 'wishlist'
  const scope = data.items.filter((item) =>
    search.status ? item.status === search.status : isOwned(item),
  )
  const count = countFilters(search) + (search.status && !isWishlist ? 1 : 0)

  const present = <K extends ListFilterKey>(key: K, values: readonly string[]) =>
    new Set([...values, ...(search[key] ?? [])])

  const usedCategories = present(
    'category',
    scope.map((item) => item.categoryId),
  )
  const usedBrands = present(
    'brand',
    scope.flatMap((item) => (item.brandId ? [item.brandId] : [])),
  )
  const usedColors = present(
    'color',
    scope.flatMap((item) => item.colors.map((c) => c.family)),
  )
  const usedOccasionIds = new Set([
    ...scope.flatMap((item) => item.occasionIds),
    ...(search.occasion ?? []),
  ])
  for (const id of [...usedOccasionIds]) {
    const parent = data.lookups.occasions.get(id)?.parentId
    if (parent) usedOccasionIds.add(parent)
  }
  const usedFits = present(
    'fit',
    scope.flatMap((item) => (item.fit ? [item.fit] : [])),
  )
  const usedPatterns = present(
    'pattern',
    scope.flatMap((item) => (item.pattern ? [item.pattern] : [])),
  )
  const usedTiers = present(
    'tier',
    scope.flatMap((item) => (item.tier ? [item.tier] : [])),
  )
  const materials = [
    ...present(
      'material',
      usedValues(scope, (item) => item.materials),
    ),
  ].sort()
  const tags = [
    ...present(
      'tag',
      usedValues(scope, (item) => item.tags),
    ),
  ].sort()

  const list = <K extends ListFilterKey>(key: K) => ({
    value: search[key] ?? [],
    onValueChange: (next: string[]) => update({ [key]: next }),
  })

  const brandOptions = data.brands
    .filter((brand) => usedBrands.has(brand.id))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((brand) => ({ value: brand.id, label: brand.name }))

  const colorOptions: Option<ColorFamily>[] = COLOR_FAMILIES.filter((family) =>
    usedColors.has(family),
  ).map((family) => ({
    value: family,
    label: colorFamilyLabels[family],
    icon: <Swatch color={{ family }} size={14} />,
  }))

  const occasionOptions = sortOccasions(data.occasions)
    .filter((occasion) => usedOccasionIds.has(occasion.id))
    .map((occasion) => ({ value: occasion.id, label: occasionLabel(occasion, data.lookups) }))

  const enumOptions = <V extends string>(
    values: readonly V[],
    used: ReadonlySet<string>,
    labels: Record<V, string>,
  ) => values.filter((value) => used.has(value)).map((value) => ({ value, label: labels[value] }))

  return (
    <Sheet>
      <SheetTrigger render={<Button animatedIcon={SlidersHorizontalIcon} />}>
        Filters
        {count > 0 && (
          <span className="grid min-w-5 place-items-center rounded-full bg-accent px-1.5 text-[11px] leading-5 font-semibold text-accent-fg">
            {count}
          </span>
        )}
      </SheetTrigger>
      <SheetContent
        title="Filters"
        description="Within a group any match counts; across groups, all must match."
        footer={
          <>
            <Button variant="ghost" onClick={clearFilters} disabled={count === 0}>
              Clear all
            </Button>
            <SheetClose render={<Button variant="primary" className="ml-auto" />}>
              Show {resultCount} {resultCount === 1 ? 'item' : 'items'}
            </SheetClose>
          </>
        }
      >
        <div className="flex flex-col gap-5">
          {!isWishlist && (
            <FilterSection title="Status">
              <SegmentedControl
                aria-label="Status"
                fullWidth
                options={statusChoices}
                value={(search.status ?? 'owned') as StatusChoice}
                onValueChange={(next) => update({ status: next === 'owned' ? undefined : next })}
              />
            </FilterSection>
          )}

          <FilterSection title="Category">
            {CATEGORY_GROUPS.map((group) => {
              const options = data.categories
                .filter((category) => category.group === group && usedCategories.has(category.id))
                .map((category) => ({ value: category.id, label: category.name }))
              if (options.length === 0) return null
              return (
                <div key={group} className="flex flex-col gap-1.5">
                  <span className="text-xs text-fg-muted">{groupLabels[group]}</span>
                  <ChipGroup
                    aria-label={groupLabels[group]}
                    options={options}
                    {...list('category')}
                  />
                </div>
              )
            })}
          </FilterSection>

          {brandOptions.length > 0 && (
            <FilterSection title="Brand">
              <ChipGroup aria-label="Brand" options={brandOptions} {...list('brand')} />
            </FilterSection>
          )}

          {colorOptions.length > 0 && (
            <FilterSection title="Colour">
              <ChipGroup aria-label="Colour" options={colorOptions} {...list('color')} />
            </FilterSection>
          )}

          {occasionOptions.length > 0 && (
            <FilterSection title="Occasion">
              <ChipGroup aria-label="Occasion" options={occasionOptions} {...list('occasion')} />
            </FilterSection>
          )}

          <FilterSection title="Weather">
            <ChipGroup
              aria-label="Weather"
              options={WEATHERS.map((weather) => ({
                value: weather,
                label: weatherLabels[weather],
                icon: weatherIcons[weather],
              }))}
              {...list('weather')}
            />
          </FilterSection>

          {[
            { key: 'fit' as const, title: 'Fit', options: enumOptions(FITS, usedFits, fitLabels) },
            {
              key: 'pattern' as const,
              title: 'Pattern',
              options: enumOptions(PATTERNS, usedPatterns, patternLabels),
            },
            {
              key: 'tier' as const,
              title: 'Tier',
              options: enumOptions(TIERS, usedTiers, tierLabels),
            },
          ].map(
            (section) =>
              section.options.length > 0 && (
                <FilterSection key={section.key} title={section.title}>
                  <ChipGroup
                    aria-label={section.title}
                    options={section.options}
                    {...list(section.key)}
                  />
                </FilterSection>
              ),
          )}

          {materials.length > 0 && (
            <FilterSection title="Material">
              <ChipGroup
                aria-label="Material"
                options={materials.map((value) => ({ value, label: value }))}
                {...list('material')}
              />
            </FilterSection>
          )}

          {tags.length > 0 && (
            <FilterSection title="Tags">
              <ChipGroup
                aria-label="Tags"
                options={tags.map((value) => ({ value, label: value }))}
                {...list('tag')}
              />
            </FilterSection>
          )}

          <FilterSection title="Photos">
            <Switch
              label="Only items without a photo"
              checked={search.noPhoto ?? false}
              onCheckedChange={(checked) => update({ noPhoto: checked || undefined })}
            />
          </FilterSection>
        </div>
      </SheetContent>
    </Sheet>
  )
}

export function ActiveFilterChips({
  data,
  search,
  update,
  clearFilters,
}: Omit<FiltersProps, 'resultCount'>) {
  const filters = activeFilters(search, data.lookups)
  if (filters.length === 0 && !search.noPhoto) return null

  const removeFilter = (filter: ActiveFilter) =>
    update({
      [filter.key]: (search[filter.key] ?? []).filter((value) => value !== filter.value),
    })

  const chipClass =
    'inline-flex h-7 items-center gap-1 rounded-full bg-accent-soft pr-1.5 pl-3 text-xs font-medium text-accent-ink transition-colors hover:brightness-95'

  return (
    <div className="mb-5 flex flex-wrap items-center gap-2">
      {filters.map((filter) => (
        <button
          key={`${filter.key}-${filter.value}`}
          type="button"
          onClick={() => removeFilter(filter)}
          className={chipClass}
          aria-label={`Remove filter ${filter.label}`}
        >
          {filter.label}
          <X size={13} />
        </button>
      ))}
      {search.noPhoto && (
        <button type="button" onClick={() => update({ noPhoto: undefined })} className={chipClass}>
          No photo
          <X size={13} />
        </button>
      )}
      <Button size="sm" variant="ghost" onClick={clearFilters}>
        Clear all
      </Button>
    </div>
  )
}
