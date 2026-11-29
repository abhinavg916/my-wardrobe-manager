import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { Layers, Search, SearchX } from 'lucide-react'
import { useMemo } from 'react'
import { EmptyState, Page } from '@/components/layout/page'
import { buttonClasses } from '@/components/ui/button'
import { ChipGroup } from '@/components/ui/choice'
import { Input } from '@/components/ui/field'
import type { Option } from '@/components/ui/option'
import { Select } from '@/components/ui/select'
import { plural } from '@/lib/format'
import { readOnly } from '@/lib/read-only'
import { sortOccasions } from '../items/options'
import { occasionLabel } from '../items/search'
import { useClosetData } from '../items/use-closet-data'
import { OutfitCard } from './outfit-card'
import type { OutfitSort, OutfitsSearch } from './outfit-utils'
import { filterOutfits } from './outfit-utils'

const sortOptions: Option<OutfitSort>[] = [
  { value: 'recent', label: 'Recently created' },
  { value: 'rating', label: 'Highest rated' },
  { value: 'most-worn', label: 'Most worn' },
  { value: 'least-worn', label: 'Least worn' },
]

function clean(search: OutfitsSearch): OutfitsSearch {
  return {
    q: search.q || undefined,
    occasion: search.occasion?.length ? search.occasion : undefined,
    sort: search.sort && search.sort !== 'recent' ? search.sort : undefined,
  }
}

export function OutfitsPage() {
  const data = useClosetData()
  const search = useSearch({ from: '/outfits/' })
  const navigate = useNavigate({ from: '/outfits/' })
  const update = (patch: Partial<OutfitsSearch>) =>
    void navigate({ search: (previous) => clean({ ...previous, ...patch }), replace: true })

  const visible = useMemo(() => filterOutfits(data.outfits, search, data), [data, search])

  const occasionOptions = useMemo(() => {
    const used = new Set(data.outfits.flatMap((outfit) => outfit.occasionIds))
    return sortOccasions(data.occasions)
      .filter((occasion) => used.has(occasion.id))
      .map((occasion) => ({ value: occasion.id, label: occasionLabel(occasion, data.lookups) }))
  }, [data])

  const filtering = Boolean(search.q) || Boolean(search.occasion?.length)

  return (
    <Page
      title="Outfits"
      subtitle={
        filtering
          ? `${visible.length} of ${plural(data.outfits.length, 'outfit')}`
          : plural(data.outfits.length, 'outfit')
      }
      actions={
        !readOnly && (
          <Link to="/outfits/new" className={buttonClasses('primary')}>
            New outfit
          </Link>
        )
      }
    >
      {data.outfits.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No outfits yet"
          description="Put pieces from your closet or wishlist together and save the looks you like."
          action={
            <Link to="/outfits/new" className={buttonClasses('primary')}>
              Build an outfit
            </Link>
          }
        />
      ) : (
        <>
          <div className="mb-5 flex items-center gap-3">
            <div className="w-96">
              <Input
                icon={Search}
                value={search.q ?? ''}
                onValueChange={(q) => update({ q })}
                placeholder="Search names, tags, pieces…"
                aria-label="Search outfits"
              />
            </div>
            <div className="ml-auto w-48">
              <Select
                options={sortOptions}
                value={search.sort ?? 'recent'}
                onValueChange={(sort) => update({ sort: sort ?? undefined })}
              />
            </div>
          </div>
          {occasionOptions.length > 0 && (
            <ChipGroup
              aria-label="Occasion"
              className="mb-8"
              options={occasionOptions}
              value={search.occasion ?? []}
              onValueChange={(occasion) => update({ occasion })}
            />
          )}
          {visible.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No outfits match"
              action={
                <button
                  type="button"
                  className={buttonClasses('secondary')}
                  onClick={() => update({ q: undefined, occasion: undefined })}
                >
                  Clear filters
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] gap-x-5 gap-y-12">
              {visible.map((outfit) => (
                <OutfitCard key={outfit.id} outfit={outfit} data={data} />
              ))}
            </div>
          )}
        </>
      )}
    </Page>
  )
}
