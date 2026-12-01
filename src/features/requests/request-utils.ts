import type { ItemRequest } from '#shared/model/schema.ts'
import { TEXTILE_TRAITS, TEXTILES } from '#shared/fabrics/taxonomy.ts'
import { formatPrice, plural } from '@/lib/format'
import type { ClosetData } from '@/common/closet-data'
import { colorFamilyLabels, seasonLabels } from '@/common/labels'

export const statusText: Record<ItemRequest['status'], string> = {
  queued: 'Waiting',
  researching: 'Researching',
  ready: 'Ready',
  failed: 'Failed',
}

export function requestTags(request: ItemRequest, data: ClosetData): string[] {
  const { filters } = request
  const category = filters.categoryId
    ? data.lookups.categories.get(filters.categoryId)?.name
    : undefined
  return [
    category,
    ...filters.occasionIds.flatMap((id) => data.lookups.occasions.get(id)?.name ?? []),
    ...filters.seasons.map((season) => seasonLabels[season]),
    ...filters.colors.map((family) => colorFamilyLabels[family]),
    ...filters.textiles.flatMap((id) =>
      (TEXTILES as readonly string[]).includes(id)
        ? [TEXTILE_TRAITS[id as (typeof TEXTILES)[number]].label]
        : [],
    ),
    filters.budget !== undefined ? `Under ${formatPrice(filters.budget)}` : undefined,
  ].filter((tag): tag is string => Boolean(tag))
}

export function requestProgress(request: ItemRequest): string | undefined {
  if (request.status !== 'ready') return undefined
  const added = request.suggestions.filter((entry) => entry.verdict === 'added').length
  const open = request.suggestions.filter((entry) => !entry.verdict).length
  return [
    plural(request.suggestions.length, 'idea'),
    added > 0 && `${added} added`,
    open > 0 && added + open < request.suggestions.length && `${open} to review`,
  ]
    .filter(Boolean)
    .join(' · ')
}

export const toReview = (requests: readonly ItemRequest[]) =>
  requests.filter(
    (request) =>
      request.status === 'ready' && request.suggestions.some((suggestion) => !suggestion.verdict),
  ).length
