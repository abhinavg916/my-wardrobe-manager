import { Link } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import type { FabricCare } from '#shared/fabrics/care.ts'
import {
  CARE_LEVEL_LABELS,
  FIBRE_CARE,
  LAUNDRY_BASICS,
  TEXTILE_CARE,
} from '#shared/fabrics/care.ts'
import { fabricOf } from '#shared/fabrics/read-fabric.ts'
import type { Fibre, Textile } from '#shared/fabrics/taxonomy.ts'
import { TEXTILE_TRAITS, TEXTILES } from '#shared/fabrics/taxonomy.ts'
import { isOwned } from '#shared/stats/wear-stats.ts'
import { Page } from '@/components/layout/page'
import { Button } from '@/components/ui/button'
import { plural } from '@/lib/format'
import { useClosetData } from '@/common/closet-data'

type OwnedFabric = { textile: Textile; pieces: number; fibres: Set<Fibre> }

const CARE_ROWS: readonly { key: keyof Omit<FabricCare, 'level' | 'tip'>; label: string }[] = [
  { key: 'wash', label: 'Wash' },
  { key: 'dry', label: 'Dry' },
  { key: 'iron', label: 'Iron' },
  { key: 'conditioner', label: 'Conditioner' },
]

function SectionHeader({ title, aside }: { title: string; aside?: string }) {
  return (
    <header className="flex items-baseline justify-between border-b border-fg pb-2">
      <h2 className="label-caps">{title}</h2>
      {aside && <span className="text-xs text-fg-muted">{aside}</span>}
    </header>
  )
}

function FabricCard({ textile, owned }: { textile: Textile; owned?: OwnedFabric }) {
  const care = TEXTILE_CARE[textile]
  const notes = owned
    ? [...owned.fibres].flatMap((fibre) => {
        const note = FIBRE_CARE[fibre]
        return note ? [note] : []
      })
    : []
  return (
    <article className="flex flex-col gap-4">
      <header className="flex items-baseline justify-between gap-3 border-b border-line pb-2">
        <div className="flex flex-col gap-1">
          <h3 className="text-[13px] font-medium tracking-[0.14em] uppercase">
            {TEXTILE_TRAITS[textile].label}
          </h3>
          <span className="text-[10px] tracking-[0.14em] text-fg-subtle uppercase">
            {CARE_LEVEL_LABELS[care.level]}
          </span>
        </div>
        {owned && (
          <Link
            to="/"
            search={{ fabric: [textile] }}
            className="shrink-0 text-xs text-fg-muted hover:text-fg hover:underline"
          >
            {plural(owned.pieces, 'piece')}
          </Link>
        )}
      </header>
      <dl className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-xs leading-5">
        {CARE_ROWS.map((row) => (
          <div key={row.key} className="contents">
            <dt className="text-[10px] leading-5 tracking-[0.14em] text-fg-subtle uppercase">
              {row.label}
            </dt>
            <dd>{care[row.key]}</dd>
          </div>
        ))}
      </dl>
      {care.tip && <p className="text-xs leading-5 text-fg-muted">{care.tip}</p>}
      {notes.map((note) => (
        <p key={note} className="border-l border-fg pl-3 text-xs leading-5">
          {note}
        </p>
      ))}
    </article>
  )
}

export function LaundryPage() {
  const { items, lookups } = useClosetData()
  const [showOthers, setShowOthers] = useState(false)

  const owned = useMemo(() => {
    const byTextile = new Map<Textile, OwnedFabric>()
    for (const item of items) {
      if (!isOwned(item)) continue
      const fabric = fabricOf(item, lookups.categories.get(item.categoryId))
      if (!fabric) continue
      const entry = byTextile.get(fabric.textile) ?? {
        textile: fabric.textile,
        pieces: 0,
        fibres: new Set<Fibre>(),
      }
      entry.pieces += 1
      if (fabric.known) for (const share of fabric.fibres) entry.fibres.add(share.fibre)
      byTextile.set(fabric.textile, entry)
    }
    return [...byTextile.values()].sort((a, b) => b.pieces - a.pieces)
  }, [items, lookups])

  const ownedTextiles = new Set(owned.map((entry) => entry.textile))
  const others = TEXTILES.filter((textile) => !ownedTextiles.has(textile))

  return (
    <Page bare width="full" title="Laundry">
      <div className="flex flex-col gap-16">
        <section className="flex flex-col gap-6">
          <SectionHeader title="The basics" aside="Habits that keep every piece looking new" />
          <ul className="grid grid-cols-4 gap-x-8 gap-y-8">
            {LAUNDRY_BASICS.map((basic) => (
              <li key={basic.title} className="flex flex-col gap-1.5">
                <span className="label-caps">{basic.title}</span>
                <p className="text-xs leading-5 text-fg-muted">{basic.text}</p>
              </li>
            ))}
          </ul>
        </section>

        {owned.length > 0 && (
          <section className="flex flex-col gap-6">
            <SectionHeader
              title="Your fabrics"
              aside={`${plural(owned.length, 'fabric')} in your closet, the most pieces first`}
            />
            <div className="grid grid-cols-3 gap-x-10 gap-y-12">
              {owned.map((entry) => (
                <FabricCard key={entry.textile} textile={entry.textile} owned={entry} />
              ))}
            </div>
          </section>
        )}

        {others.length > 0 && (
          <section className="flex flex-col gap-6">
            <SectionHeader title="Other fabrics" aside="For pieces you might buy" />
            {showOthers && (
              <div className="grid grid-cols-3 gap-x-10 gap-y-12">
                {others.map((textile) => (
                  <FabricCard key={textile} textile={textile} />
                ))}
              </div>
            )}
            <div>
              <Button size="sm" variant="ghost" onClick={() => setShowOthers((shown) => !shown)}>
                {showOthers ? 'Fewer fabrics' : `All ${plural(others.length, 'fabric')}`}
              </Button>
            </div>
          </section>
        )}
      </div>
    </Page>
  )
}
