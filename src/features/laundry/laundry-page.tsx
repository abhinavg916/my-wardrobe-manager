import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { ExternalLink, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { CareNeed, CareProduct, FabricCare, Machine } from '#shared/fabrics/care.ts'
import {
  CARE_LEVEL_LABELS,
  CARE_NEED_LABELS,
  CARE_NEEDS,
  FIBRE_CARE,
  LAUNDRY_BASICS,
  MACHINE_BASICS,
  MACHINE_LABELS,
  MACHINES,
  TEXTILE_CARE,
  productsFor,
  shopLinks,
} from '#shared/fabrics/care.ts'
import { fabricOf } from '#shared/fabrics/read-fabric.ts'
import type { Fibre, Textile } from '#shared/fabrics/taxonomy.ts'
import { TEXTILE_TRAITS, TEXTILES } from '#shared/fabrics/taxonomy.ts'
import { isOwned } from '#shared/stats/wear-stats.ts'
import { Page } from '@/components/layout/page'
import { Button } from '@/components/ui/button'
import { SegmentedControl } from '@/components/ui/choice'
import { plural } from '@/lib/format'
import { useClosetData } from '@/common/closet-data'

type OwnedFabric = { textile: Textile; pieces: number; fibres: Set<Fibre> }

const CARE_ROWS: readonly { key: 'wash' | 'dry' | 'iron' | 'conditioner'; label: string }[] = [
  { key: 'wash', label: 'Wash' },
  { key: 'dry', label: 'Dry' },
  { key: 'iron', label: 'Iron' },
  { key: 'conditioner', label: 'Conditioner' },
]

const machineOptions = MACHINES.map((machine) => ({
  value: machine,
  label: MACHINE_LABELS[machine],
}))

const productName = (product: CareProduct) => `${product.brand} ${product.name}`

function SectionHeader({ title, aside }: { title: string; aside?: string }) {
  return (
    <header className="flex items-baseline justify-between border-b border-fg pb-2">
      <h2 className="label-caps">{title}</h2>
      {aside && <span className="text-xs text-fg-muted">{aside}</span>}
    </header>
  )
}

function MachineLine({ care, machine }: { care: FabricCare; machine: Machine }) {
  if (!care.method)
    return (
      <p className="text-[10px] tracking-[0.14em] text-fg-subtle uppercase">
        {CARE_LEVEL_LABELS[care.level]}
      </p>
    )
  const settings = care.method[machine]
  const cells = [
    { label: 'Cycle', value: settings.cycle, wide: false },
    { label: 'Water', value: settings.water, wide: false },
    { label: 'Spin', value: settings.spin, wide: false },
    { label: 'Soak', value: care.method.soak, wide: true },
  ]
  return (
    <dl className="grid grid-cols-3 gap-x-3 gap-y-2 border border-line px-3 py-2">
      {cells.map((cell) => (
        <div key={cell.label} className={cell.wide ? 'col-span-3 flex gap-2' : 'flex flex-col'}>
          <dt className="text-[10px] leading-4 tracking-[0.14em] text-fg-subtle uppercase">
            {cell.label}
          </dt>
          <dd className="text-xs leading-4">{cell.value}</dd>
        </div>
      ))}
    </dl>
  )
}

function ProductLink({ product }: { product: CareProduct }) {
  const links = shopLinks(product)
  const best = links.find((link) => !link.search) ?? links[0]
  if (!best) return productName(product)
  return (
    <a
      href={best.url}
      target="_blank"
      rel="noreferrer"
      title={best.search ? `Search ${best.label}` : `Open on ${best.label}`}
      className="underline decoration-line-strong underline-offset-4 hover:decoration-fg"
    >
      {productName(product)}
    </a>
  )
}

function ShopLinks({ product }: { product: CareProduct }) {
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1 pt-1">
      {shopLinks(product).map((link) => {
        const Icon = link.search ? Search : ExternalLink
        return (
          <a
            key={link.label}
            href={link.url}
            target="_blank"
            rel="noreferrer"
            title={link.search ? `Search ${link.label}` : `Open on ${link.label}`}
            className="inline-flex items-center gap-1 text-[11px] leading-4 text-fg-muted hover:text-fg hover:underline"
          >
            {link.label}
            <Icon size={10} className="shrink-0" />
          </a>
        )
      })}
    </span>
  )
}

function ProductEntry({ product, withNote = false }: { product: CareProduct; withNote?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="flex items-baseline justify-between gap-3">
        <span className="text-xs leading-5">
          <ProductLink product={product} />
        </span>
        <span className="shrink-0 text-[10px] tracking-[0.14em] text-fg-subtle uppercase">
          {product.tier}
        </span>
      </span>
      {withNote && product.note && (
        <span className="text-[11px] leading-4 text-fg-muted">{product.note}</span>
      )}
      <ShopLinks product={product} />
    </div>
  )
}

function topPicks(need: CareNeed, machine: Machine) {
  const products = productsFor(need, machine)
  return (['budget', 'premium'] as const).flatMap((tier) => {
    const pick = products.find((product) => product.tier === tier)
    return pick ? [pick] : []
  })
}

function CardProducts({ needs, machine }: { needs: readonly CareNeed[]; machine: Machine }) {
  return (
    <section className="flex flex-col gap-4 border-t border-line pt-4">
      <h4 className="text-[10px] leading-4 tracking-[0.14em] text-fg-subtle uppercase">Products</h4>
      {needs.map((need) => (
        <div key={need} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-4">
          <span className="text-xs leading-5 text-fg-muted">{CARE_NEED_LABELS[need]}</span>
          <div className="flex flex-col gap-2.5">
            {topPicks(need, machine).map((product) => (
              <ProductEntry key={productName(product)} product={product} />
            ))}
          </div>
        </div>
      ))}
    </section>
  )
}

function FabricCard({
  textile,
  machine,
  owned,
}: {
  textile: Textile
  machine: Machine
  owned?: OwnedFabric
}) {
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
          {care.method && (
            <span className="text-[10px] tracking-[0.14em] text-fg-subtle uppercase">
              {CARE_LEVEL_LABELS[care.level]}
            </span>
          )}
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
      <MachineLine care={care} machine={machine} />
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
      {care.needs.length > 0 && <CardProducts needs={care.needs} machine={machine} />}
      {care.tip && <p className="text-xs leading-5 text-fg-muted">{care.tip}</p>}
      {notes.map((note) => (
        <p key={note} className="border-l border-fg pl-3 text-xs leading-5">
          {note}
        </p>
      ))}
    </article>
  )
}

function Shelf({ needs, machine }: { needs: readonly CareNeed[]; machine: Machine }) {
  return (
    <div className="grid grid-cols-4 gap-x-8 gap-y-10">
      {needs.map((need) => (
        <div key={need} className="flex flex-col gap-3">
          <span className="label-caps">{CARE_NEED_LABELS[need]}</span>
          <ul className="flex flex-col divide-y divide-line border-y border-line">
            {productsFor(need, machine).map((product) => (
              <li key={productName(product)} className="py-2">
                <ProductEntry product={product} withNote />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

export function LaundryPage() {
  const { items, lookups } = useClosetData()
  const navigate = useNavigate()
  const search = useSearch({ from: '/laundry' })
  const machine = search.machine ?? 'front'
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
  const shelfNeeds = CARE_NEEDS.filter((need) =>
    owned.some((entry) => TEXTILE_CARE[entry.textile].needs.includes(need)),
  )
  const basics = [...MACHINE_BASICS[machine], ...LAUNDRY_BASICS]

  return (
    <Page
      bare
      width="full"
      title="Laundry"
      toolbar={
        <SegmentedControl
          aria-label="Washing machine"
          options={machineOptions}
          value={machine}
          onValueChange={(next) =>
            void navigate({ to: '/laundry', search: { machine: next }, replace: true })
          }
        />
      }
    >
      <div className="flex flex-col gap-16">
        <section className="flex flex-col gap-6">
          <SectionHeader title="The basics" aside="Habits that keep every piece looking new" />
          <ul className="grid grid-cols-5 gap-x-8 gap-y-8">
            {basics.map((basic) => (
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
                <FabricCard
                  key={entry.textile}
                  textile={entry.textile}
                  machine={machine}
                  owned={entry}
                />
              ))}
            </div>
          </section>
        )}

        {shelfNeeds.length > 0 && (
          <section className="flex flex-col gap-6">
            <SectionHeader
              title="Your laundry shelf"
              aside="What your fabrics need, sold in India: budget and premium picks, with where to buy"
            />
            <Shelf needs={shelfNeeds} machine={machine} />
          </section>
        )}

        {others.length > 0 && (
          <section className="flex flex-col gap-6">
            <SectionHeader title="Other fabrics" aside="For pieces you might buy" />
            {showOthers && (
              <div className="grid grid-cols-3 gap-x-10 gap-y-12">
                {others.map((textile) => (
                  <FabricCard key={textile} textile={textile} machine={machine} />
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
