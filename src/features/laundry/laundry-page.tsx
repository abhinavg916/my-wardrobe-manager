import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { ExternalLink, Search, WashingMachine } from 'lucide-react'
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
import { Chip, SegmentedControl } from '@/components/ui/choice'
import { plural } from '@/lib/format'
import {
  Alert,
  AlertDescription,
  Badge,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  toneFill,
} from '@/components/ui/display'
import type { Tone } from '@/components/ui/display'
import { useClosetData } from '@/common/closet-data'
import { ItemVisual } from '@/common/item-visual'
import { useItemChanges } from '@/common/item-changes'
import { readOnly } from '@/lib/read-only'
import type { Item } from '#shared/model/schema.ts'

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
    <header className="flex items-baseline justify-between">
      <h2 className="font-heading text-base font-medium">{title}</h2>
      {aside && <span className="text-sm text-muted-foreground">{aside}</span>}
    </header>
  )
}

function waterTone(water: string): Tone {
  const degrees = Number(/(\d+)\s*°C/.exec(water)?.[1])
  if (!degrees) return 'info'
  if (degrees >= 60) return 'serious'
  if (degrees >= 40) return 'warning'
  return 'info'
}

function WaterTemperature({ water }: { water: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        aria-hidden
        className="size-2 shrink-0 rounded-full"
        style={{ backgroundColor: toneFill[waterTone(water)] }}
      />
      {water}
    </span>
  )
}

function MachineLine({ care, machine }: { care: FabricCare; machine: Machine }) {
  if (!care.method) return <p className="text-muted-foreground">{CARE_LEVEL_LABELS[care.level]}</p>
  const settings = care.method[machine]
  const cells = [
    { label: 'Cycle', value: settings.cycle, wide: false },
    { label: 'Water', value: <WaterTemperature water={settings.water} />, wide: false },
    { label: 'Spin', value: settings.spin, wide: false },
    { label: 'Soak', value: care.method.soak, wide: true },
  ]
  return (
    <dl className="grid grid-cols-3 gap-x-3 gap-y-2 rounded-lg border p-3">
      {cells.map((cell) => (
        <div key={cell.label} className={cell.wide ? 'col-span-3 flex gap-2' : 'flex flex-col'}>
          <dt className="text-xs leading-4 text-muted-foreground">{cell.label}</dt>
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
      className="underline decoration-muted-foreground/40 underline-offset-4 hover:decoration-foreground"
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
            className="inline-flex items-center gap-1 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            {link.label}
            <Icon className="size-3 shrink-0" />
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
        <span>
          <ProductLink product={product} />
        </span>
        <Badge tone={product.tier === 'premium' ? 'violet' : 'info'} className="shrink-0">
          {product.tier}
        </Badge>
      </span>
      {withNote && product.note && (
        <span className="text-xs text-muted-foreground">{product.note}</span>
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
    <section className="flex flex-col gap-4 border-t pt-4">
      <h4 className="font-medium">Products</h4>
      {needs.map((need) => (
        <div key={need} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-4">
          <span className="text-muted-foreground">{CARE_NEED_LABELS[need]}</span>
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
    <Card id={`fabric-${textile}`} className="scroll-mt-6">
      <CardHeader>
        <CardTitle>{TEXTILE_TRAITS[textile].label}</CardTitle>
        {care.method && <CardDescription>{CARE_LEVEL_LABELS[care.level]}</CardDescription>}
        {owned && (
          <CardAction>
            <Link
              to="/closet"
              search={{ fabric: [textile] }}
              className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              {plural(owned.pieces, 'piece')}
            </Link>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <MachineLine care={care} machine={machine} />
        <dl className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-4 gap-y-2.5">
          {CARE_ROWS.map((row) => (
            <div key={row.key} className="contents">
              <dt className="text-muted-foreground">{row.label}</dt>
              <dd>{care[row.key]}</dd>
            </div>
          ))}
        </dl>
        {care.needs.length > 0 && <CardProducts needs={care.needs} machine={machine} />}
        {care.tip && <p className="text-muted-foreground">{care.tip}</p>}
        {notes.map((note) => (
          <Alert key={note}>
            <AlertDescription>{note}</AlertDescription>
          </Alert>
        ))}
      </CardContent>
    </Card>
  )
}

function Shelf({ needs, machine }: { needs: readonly CareNeed[]; machine: Machine }) {
  return (
    <div className="grid grid-cols-4 gap-4">
      {needs.map((need) => (
        <Card key={need} size="sm">
          <CardHeader>
            <CardTitle>{CARE_NEED_LABELS[need]}</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col divide-y">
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

function WashBasket({ items }: { items: readonly Item[] }) {
  const changes = useItemChanges()
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <WashingMachine className="size-4" />
          In the wash
        </CardTitle>
        <CardDescription>
          {plural(items.length, 'piece')} out of rotation until washed
        </CardDescription>
        {!readOnly && (
          <CardAction>
            <Button
              size="sm"
              variant="primary"
              disabled={changes.isPending}
              onClick={() => changes.setStatus(items, 'active')}
            >
              All washed
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        <ul className="grid grid-cols-10 gap-3">
          {items.map((item) => (
            <li key={item.id} className="group relative flex flex-col gap-1.5">
              <Link
                to="/items/$itemId"
                params={{ itemId: item.id }}
                className="flex flex-col gap-1.5"
              >
                <ItemVisual item={item} className="aspect-[2/3] rounded-lg" />
                <span className="truncate text-xs">{item.name}</span>
              </Link>
              {!readOnly && (
                <Button
                  size="sm"
                  variant="soft"
                  className="absolute top-1.5 right-1.5 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                  onClick={() => changes.setStatus([item], 'active')}
                >
                  Washed
                </Button>
              )}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

const scrollToFabric = (textile: Textile) =>
  document
    .getElementById(`fabric-${textile}`)
    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })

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

  const inTheWash = items.filter((item) => item.status === 'laundry')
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
        {inTheWash.length > 0 && <WashBasket items={inTheWash} />}
        <section className="flex flex-col gap-6">
          <SectionHeader title="The basics" aside="Habits that keep every piece looking new" />
          <div className="grid grid-cols-5 gap-4">
            {basics.map((basic) => (
              <Card key={basic.title} size="sm">
                <CardHeader>
                  <CardTitle>{basic.title}</CardTitle>
                  <CardDescription>{basic.text}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>

        {owned.length > 0 && (
          <section className="flex flex-col gap-6">
            <SectionHeader
              title="Your fabrics"
              aside={`${plural(owned.length, 'fabric')} in your closet, the most pieces first`}
            />
            <div className="flex flex-wrap gap-2">
              {owned.map((entry) => (
                <Chip key={entry.textile} onClick={() => scrollToFabric(entry.textile)}>
                  {TEXTILE_TRAITS[entry.textile].label}
                  <span className="tabular-nums opacity-60">{entry.pieces}</span>
                </Chip>
              ))}
            </div>
            <div className="grid grid-cols-3 items-start gap-4">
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
              <div className="grid grid-cols-3 items-start gap-4">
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
