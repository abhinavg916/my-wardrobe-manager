import { useNavigate, useSearch } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { MACHINE_LABELS, MACHINES } from '#shared/fabrics/care.ts'
import type { FabricProfile } from '#shared/fabrics/read-fabric.ts'
import { fabricOf, fibreSummary } from '#shared/fabrics/read-fabric.ts'
import type { Fibre, Textile } from '#shared/fabrics/taxonomy.ts'
import { isOwned } from '#shared/stats/wear-stats.ts'
import { Page } from '@/components/layout/page'
import { SegmentedControl } from '@/components/ui/choice'
import { useClosetData } from '@/common/closet-data'
import { Basics } from './basics'
import type { FabricPanel, OwnedFabric } from './fabrics'
import { FabricSheet, FabricTable } from './fabrics'
import type { LaundrySearch, LaundryView } from './search'
import { ProductsTable } from './products'

type ViewValue = LaundryView | 'fabrics'

const KIND_SHARE = 0.2

function pieceKinds(names: readonly string[]) {
  const counts = new Map<string, number>()
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1)
  const [first, second] = [...counts].sort((a, b) => b[1] - a[1])
  if (!first) return ''
  if (!second || second[1] < names.length * KIND_SHARE) return first[0]
  return `${first[0]} · ${second[0]}`
}

const machineOptions = MACHINES.map((machine) => ({
  value: machine,
  label: MACHINE_LABELS[machine],
}))

export function LaundryPage() {
  const { items, lookups } = useClosetData()
  const navigate = useNavigate()
  const search = useSearch({ from: '/laundry' })
  const machine = search.machine ?? 'front'
  const view: ViewValue = search.view ?? 'fabrics'
  const [panel, setPanel] = useState<FabricPanel>({ open: false })

  const update = (patch: Partial<LaundrySearch>) =>
    void navigate({ to: '/laundry', search: { ...search, ...patch }, replace: true })

  const owned = useMemo(() => {
    const byTextile = new Map<
      Textile,
      { fibres: Set<Fibre>; profiles: FabricProfile[]; categories: string[] }
    >()
    for (const item of items) {
      if (!isOwned(item)) continue
      const category = lookups.categories.get(item.categoryId)
      const fabric = fabricOf(item, category)
      if (!fabric) continue
      const entry = byTextile.get(fabric.textile) ?? {
        fibres: new Set<Fibre>(),
        profiles: [],
        categories: [],
      }
      entry.profiles.push(fabric)
      if (category) entry.categories.push(category.name)
      if (fabric.known) for (const share of fabric.fibres) entry.fibres.add(share.fibre)
      byTextile.set(fabric.textile, entry)
    }
    return [...byTextile]
      .map(([textile, entry]): OwnedFabric => ({
        textile,
        pieces: entry.profiles.length,
        fibres: entry.fibres,
        madeOf: fibreSummary(entry.profiles),
        kinds: pieceKinds(entry.categories),
      }))
      .sort((a, b) => b.pieces - a.pieces)
  }, [items, lookups])

  const viewOptions: { value: ViewValue; label: string }[] = [
    { value: 'fabrics', label: 'Fabrics' },
    { value: 'products', label: 'Products' },
    { value: 'basics', label: 'Basics' },
  ]

  const openFabric = (textile: Textile) => setPanel({ textile, open: true })

  return (
    <Page
      bare
      width="full"
      title="Laundry"
      toolbar={
        <div className="flex items-center justify-between gap-6">
          <SegmentedControl
            aria-label="View"
            options={viewOptions}
            value={view}
            onValueChange={(next) => update({ view: next === 'fabrics' ? undefined : next })}
          />
          <SegmentedControl
            aria-label="Washing machine"
            options={machineOptions}
            value={machine}
            onValueChange={(next) => update({ machine: next })}
          />
        </div>
      }
    >
      {view === 'fabrics' && <FabricTable owned={owned} machine={machine} onOpen={openFabric} />}
      {view === 'products' && <ProductsTable owned={owned} machine={machine} />}
      {view === 'basics' && <Basics machine={machine} />}
      <FabricSheet
        panel={panel}
        owned={owned}
        machine={machine}
        onClose={() => setPanel((current) => ({ ...current, open: false }))}
      />
    </Page>
  )
}
