import { useNavigate, useSearch } from '@tanstack/react-router'
import type { ClosetSearch } from './search'

function clean(search: ClosetSearch): ClosetSearch {
  const entries = Object.entries(search).filter(([, value]) => {
    if (value === undefined || value === false || value === '') return false
    return !(Array.isArray(value) && value.length === 0)
  })
  return Object.fromEntries(entries)
}

export function useClosetSearch() {
  const search = useSearch({ from: '/closet' })
  const navigate = useNavigate({ from: '/closet' })

  const update = (patch: Partial<ClosetSearch>) =>
    void navigate({ search: (previous) => clean({ ...previous, ...patch }), replace: true })

  const clearFilters = () =>
    void navigate({
      search: (previous) =>
        clean({
          status: previous.status,
          sort: previous.sort,
          q: previous.q,
          density: previous.density,
          layout: previous.layout,
        }),
      replace: true,
    })

  const resetAll = () =>
    void navigate({
      search: (previous) =>
        clean({
          status: previous.status,
          sort: previous.sort,
          density: previous.density,
          layout: previous.layout,
        }),
      replace: true,
    })

  return { search, update, clearFilters, resetAll }
}
