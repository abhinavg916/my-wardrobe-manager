import { useNavigate, useSearch } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import type { CareNeed, Machine } from '#shared/fabrics/care.ts'
import {
  CARE_NEED_LABELS,
  CARE_NEEDS,
  LAUNDRY_BASICS,
  MACHINE_BASICS,
  MACHINE_LABELS,
  MACHINES,
  TEXTILE_CARE,
  productsFor,
} from '#shared/fabrics/care.ts'
import type { FabricProfile } from '#shared/fabrics/read-fabric.ts'
import { fabricOf, fibreSummary } from '#shared/fabrics/read-fabric.ts'
import type { Fibre, Textile } from '#shared/fabrics/taxonomy.ts'
import { planLoads } from '#shared/fabrics/wash-loads.ts'
import { isOwned } from '#shared/stats/wear-stats.ts'
import { Page } from '@/components/layout/page'
import { SegmentedControl } from '@/components/ui/choice'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/display'
import { useClosetData } from '@/common/closet-data'
import { ProductEntry, productName } from './care-parts'
import type { FabricPanel, OwnedFabric } from './fabrics'
import { FabricSheet, FabricTable } from './fabrics'
import type { LaundrySearch, LaundryView } from './search'
import { WashDay, WashDayControls } from './wash-day'

type ViewValue = LaundryView | 'wash'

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

function Shelf({ needs, machine }: { needs: readonly CareNeed[]; machine: Machine }) {
  return (
    <div className="grid grid-cols-4 items-start gap-4">
      {needs.map((need) => (
        <Card key={need} size="sm">
          <CardHeader>
            <CardTitle>{CARE_NEED_LABELS[need]}</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col divide-y text-sm">
              {productsFor(need, machine).map((product) => (
                <li key={productName(product)} className="py-2 first:pt-0 last:pb-0">
                  <ProductEntry product={product} withNote />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function Basics({ machine }: { machine: Machine }) {
  return (
    <div className="grid grid-cols-5 gap-4">
      {[...MACHINE_BASICS[machine], ...LAUNDRY_BASICS].map((basic) => (
        <Card key={basic.title} size="sm">
          <CardHeader>
            <CardTitle>{basic.title}</CardTitle>
            <CardDescription>{basic.text}</CardDescription>
          </CardHeader>
        </Card>
      ))}
    </div>
  )
}

export function LaundryPage() {
  const { items, lookups } = useClosetData()
  const navigate = useNavigate()
  const search = useSearch({ from: '/laundry' })
  const machine = search.machine ?? 'front'
  const view: ViewValue = search.view ?? 'wash'
  const [panel, setPanel] = useState<FabricPanel>({ open: false })
  const [showAllFabrics, setShowAllFabrics] = useState(false)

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

  const inTheWash = useMemo(() => items.filter((item) => item.status === 'laundry'), [items])
  const ready = useMemo(
    () =>
      items.filter((item) => item.status === 'active').sort((a, b) => a.name.localeCompare(b.name)),
    [items],
  )
  const loads = useMemo(
    () => planLoads(inTheWash, (item) => lookups.categories.get(item.categoryId), machine),
    [inTheWash, lookups, machine],
  )
  const shelfNeeds = CARE_NEEDS.filter((need) =>
    owned.some((entry) => TEXTILE_CARE[entry.textile].needs.includes(need)),
  )

  const viewOptions: { value: ViewValue; label: string; count?: number }[] = [
    { value: 'wash', label: 'Wash day', count: inTheWash.length || undefined },
    { value: 'fabrics', label: 'Fabrics' },
    { value: 'shelf', label: 'Shelf' },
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
            onValueChange={(next) => update({ view: next === 'wash' ? undefined : next })}
          />
          <div className="flex items-center gap-6">
            {view === 'wash' && <WashDayControls inTheWash={inTheWash} ready={ready} />}
            <SegmentedControl
              aria-label="Washing machine"
              options={machineOptions}
              value={machine}
              onValueChange={(next) => update({ machine: next })}
            />
          </div>
        </div>
      }
    >
      {view === 'wash' && <WashDay loads={loads} machine={machine} onOpenFabric={openFabric} />}
      {view === 'fabrics' && (
        <FabricTable
          owned={owned}
          machine={machine}
          showAll={showAllFabrics}
          onShowAll={setShowAllFabrics}
          onOpen={openFabric}
        />
      )}
      {view === 'shelf' && <Shelf needs={shelfNeeds} machine={machine} />}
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
