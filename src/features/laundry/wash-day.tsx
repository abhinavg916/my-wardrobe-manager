import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { Check, WashingMachine } from 'lucide-react'
import type { Machine } from '#shared/fabrics/care.ts'
import { CARE_LEVEL_LABELS, TEXTILE_CARE } from '#shared/fabrics/care.ts'
import type { LoadClass, Shade, WashLoad } from '#shared/fabrics/wash-loads.ts'
import type { Textile } from '#shared/fabrics/taxonomy.ts'
import type { Item } from '#shared/model/schema.ts'
import { EmptyState } from '@/components/layout/page'
import { Button, IconButton } from '@/components/ui/button'
import { Combobox } from '@/components/ui/combobox'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/display'
import { readOnly } from '@/lib/read-only'
import { ItemVisual } from '@/common/item-visual'
import { useItemChanges } from '@/common/item-changes'
import { ProductLink, topPicks, WaterTemperature } from './care-parts'
import { FabricName } from './fabrics'

const shadeLabels: Record<Shade, string> = { darks: 'Darks', lights: 'Lights' }

const classLabels: Record<LoadClass, string | undefined> = {
  everyday: undefined,
  gentle: 'gentle',
  hand: 'hand wash',
  activewear: 'activewear',
}

const loadTitle = (shade: Shade, loadClass: LoadClass) =>
  [shadeLabels[shade], classLabels[loadClass]].filter(Boolean).join(' · ')

function Pieces({ items }: { items: readonly Item[] }) {
  const changes = useItemChanges()
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li key={item.id} className="group relative w-16">
          <Link to="/items/$itemId" params={{ itemId: item.id }} title={item.name}>
            <ItemVisual item={item} className="aspect-[2/3] rounded-md" />
          </Link>
          {!readOnly && (
            <IconButton
              icon={Check}
              size="sm"
              variant="soft"
              label={`${item.name} is washed`}
              title="Washed"
              className="absolute top-1 right-1 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
              onClick={() => changes.setStatus([item], 'active')}
            />
          )}
        </li>
      ))}
    </ul>
  )
}

function WashedButton({ items, label = 'Washed' }: { items: readonly Item[]; label?: string }) {
  const changes = useItemChanges()
  if (readOnly) return null
  return (
    <CardAction>
      <Button size="sm" icon={Check} onClick={() => changes.setStatus(items, 'active')}>
        {label}
      </Button>
    </CardAction>
  )
}

function Products({ picks }: { picks: ReturnType<typeof topPicks> }) {
  const [first, ...rest] = picks
  if (!first) return null
  return (
    <p className="text-sm">
      <span className="text-muted-foreground">Use </span>
      <ProductLink product={first} />
      {rest.map((product) => (
        <span key={product.name}>
          <span className="text-muted-foreground"> or </span>
          <ProductLink product={product} />
        </span>
      ))}
    </p>
  )
}

function LoadCard({
  load,
  machine,
  onOpenFabric,
}: {
  load: WashLoad
  machine: Machine
  onOpenFabric: (textile: Textile) => void
}) {
  if (load.kind === 'unknown') {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Fabric not known</CardTitle>
          <CardDescription>Follow each piece’s care label</CardDescription>
          <WashedButton items={load.items} />
        </CardHeader>
        <CardContent>
          <Pieces items={load.items} />
        </CardContent>
      </Card>
    )
  }

  if (load.kind === 'specialist') {
    const care = TEXTILE_CARE[load.textile]
    return (
      <Card>
        <CardHeader>
          <CardTitle>
            <FabricName textile={load.textile} onOpen={() => onOpenFabric(load.textile)} />
          </CardTitle>
          <CardDescription>{CARE_LEVEL_LABELS[care.level]}</CardDescription>
          <WashedButton items={load.items} label="Cleaned" />
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <Pieces items={load.items} />
          <dl className="grid grid-cols-[4rem_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Clean</dt>
            <dd>{care.wash}</dd>
            <dt className="text-muted-foreground">Dry</dt>
            <dd>{care.dry}</dd>
          </dl>
          {load.need && <Products picks={topPicks(load.need, machine)} />}
        </CardContent>
      </Card>
    )
  }

  const { settings } = load
  return (
    <Card>
      <CardHeader>
        <CardTitle>{loadTitle(load.shade, load.loadClass)}</CardTitle>
        <CardDescription className="flex flex-wrap items-center gap-x-2">
          {settings.cycle} cycle
          <span aria-hidden>·</span>
          <WaterTemperature water={settings.water} />
          <span aria-hidden>·</span>
          {settings.spin}
          {load.soak && (
            <>
              <span aria-hidden>·</span>
              Soak: {load.soak}
            </>
          )}
        </CardDescription>
        <WashedButton items={load.items} />
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <Pieces items={load.items} />
        <div className="grid grid-cols-[7rem_minmax(0,1fr)_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-sm">
          <span />
          <span className="text-xs text-muted-foreground">Wash</span>
          <span className="text-xs text-muted-foreground">Dry</span>
          {load.fabrics.map(({ textile, items }) => (
            <div key={textile} className="contents">
              <span className="flex items-baseline gap-1.5">
                <FabricName textile={textile} onOpen={() => onOpenFabric(textile)} />
                {load.fabrics.length > 1 && (
                  <span className="text-xs text-muted-foreground tabular-nums">{items.length}</span>
                )}
              </span>
              <span>{TEXTILE_CARE[textile].wash}</span>
              <span>{TEXTILE_CARE[textile].dry}</span>
            </div>
          ))}
        </div>
        {load.need !== 'detergent' && <Products picks={topPicks(load.need, machine)} />}
      </CardContent>
    </Card>
  )
}

export function WashDayControls({
  inTheWash,
  ready,
}: {
  inTheWash: readonly Item[]
  ready: readonly Item[]
}) {
  const changes = useItemChanges()
  const [pickerKey, setPickerKey] = useState(0)
  if (readOnly) return null
  const options = ready.map((item) => ({ value: item.id, label: item.name }))
  return (
    <div className="flex items-center gap-2">
      <div className="w-72">
        <Combobox
          key={pickerKey}
          options={options}
          value={null}
          placeholder="Add a piece to the wash…"
          onValueChange={(id) => {
            const item = ready.find((entry) => entry.id === id)
            if (!item) return
            changes.setStatus([item], 'laundry')
            setPickerKey((key) => key + 1)
          }}
        />
      </div>
      {inTheWash.length > 0 && (
        <Button
          variant="primary"
          icon={Check}
          disabled={changes.isPending}
          onClick={() => changes.setStatus(inTheWash, 'active')}
        >
          All washed
        </Button>
      )}
    </div>
  )
}

export function WashDay({
  loads,
  machine,
  onOpenFabric,
}: {
  loads: readonly WashLoad[]
  machine: Machine
  onOpenFabric: (textile: Textile) => void
}) {
  if (loads.length === 0) {
    return (
      <EmptyState
        icon={WashingMachine}
        title="Nothing in the wash"
        description={
          readOnly
            ? 'Pieces in the wash are sorted into loads here, with the settings for each.'
            : 'Add pieces as they go in the hamper, or send them from Today after wearing. They’re sorted into loads here, with the settings for each.'
        }
      />
    )
  }
  return (
    <div className="grid grid-cols-2 items-start gap-4">
      {loads.map((load) => (
        <LoadCard key={load.key} load={load} machine={machine} onOpenFabric={onOpenFabric} />
      ))}
    </div>
  )
}
