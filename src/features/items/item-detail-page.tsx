import { Link, useCanGoBack, useNavigate, useRouter } from '@tanstack/react-router'
import { SquarePenIcon } from 'lucide-animated'
import { ArrowLeft, ExternalLink, SearchX, ShoppingBag } from 'lucide-react'
import type { ReactNode } from 'react'
import { useState } from 'react'
import type { Item } from '#shared/schema.ts'
import { toLocalIsoDate } from '#shared/dates.ts'
import { costPerWear, wearStatsFor } from '#shared/stats.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Button, IconButton } from '@/components/ui/button'
import { Badge, Card } from '@/components/ui/display'
import { cx } from '@/lib/cx'
import { formatDate, formatPrice, formatRelativeDay, plural } from '@/lib/format'
import { colorLabel, Swatch } from './colors'
import { ItemMenu, useItemActions } from './item-actions'
import { ItemDialog } from './item-form/item-dialog'
import { ItemVisual } from './item-visual'
import {
  fitLabels,
  groupLabels,
  patternLabels,
  sleeveLabels,
  statusLabels,
  statusTones,
  tierLabels,
  weatherLabels,
} from './labels'
import { occasionLabel } from './search'
import type { ClosetData } from './use-closet-data'
import { useClosetData } from './use-closet-data'

function Gallery({ item }: { item: Item }) {
  const [selected, setSelected] = useState(0)
  const current = item.imageIds[selected] ?? item.imageIds[0]
  return (
    <div className="flex flex-col gap-3">
      <ItemVisual
        item={item}
        size="full"
        imageId={current}
        className="aspect-[4/5] rounded-2xl border border-line"
      />
      {item.imageIds.length > 1 && (
        <div className="grid grid-cols-5 gap-2">
          {item.imageIds.map((id, index) => (
            <button
              key={id}
              type="button"
              onClick={() => setSelected(index)}
              aria-label={`Show photo ${index + 1}`}
              aria-pressed={id === current}
              className={cx(
                'overflow-hidden rounded-lg border transition',
                id === current
                  ? 'border-accent ring-2 ring-accent/30'
                  : 'border-line opacity-70 hover:opacity-100',
              )}
            >
              <ItemVisual item={item} imageId={id} className="aspect-[4/5]" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <Card className="flex flex-col gap-1">
      <span className="text-xs font-medium text-fg-muted">{label}</span>
      <span className="text-xl font-semibold tracking-tight tabular-nums">{value}</span>
      {hint && <span className="text-xs text-fg-subtle">{hint}</span>}
    </Card>
  )
}

function Stats({ item, data }: { item: Item; data: ClosetData }) {
  if (item.status === 'wishlist') {
    const total = item.price !== undefined ? item.price * item.quantity : undefined
    return (
      <div className="grid grid-cols-3 gap-3">
        <Stat
          label="Price"
          value={item.price !== undefined ? formatPrice(item.price) : '—'}
          hint="per piece"
        />
        <Stat
          label="Quantity"
          value={item.quantity}
          hint={total !== undefined ? `${formatPrice(total)} in all` : undefined}
        />
        <Stat
          label="On wishlist since"
          value={formatRelativeDay(item.createdAt.slice(0, 10))}
          hint={formatDate(item.createdAt.slice(0, 10))}
        />
      </div>
    )
  }
  const stats = wearStatsFor(data.wearIndex, item.id)
  const perWear = costPerWear(item, stats.count)
  return (
    <div className="grid grid-cols-3 gap-3">
      <Stat
        label="Worn"
        value={stats.count === 0 ? 'Not yet' : `${stats.count}×`}
        hint={stats.count > 0 ? 'distinct days' : undefined}
      />
      <Stat
        label="Last worn"
        value={stats.lastWorn ? formatRelativeDay(stats.lastWorn) : '—'}
        hint={stats.lastWorn ? formatDate(stats.lastWorn) : undefined}
      />
      <Stat
        label="Cost per wear"
        value={perWear !== undefined ? formatPrice(perWear) : '—'}
        hint={
          item.price === undefined
            ? 'Add a price to see this'
            : stats.count === 0
              ? `${formatPrice(item.price * item.quantity)} so far, no wears`
              : `${formatPrice(item.price * item.quantity)} ÷ ${plural(stats.count, 'wear')}`
        }
      />
    </div>
  )
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[9rem_1fr] gap-4 py-2.5">
      <dt className="text-sm text-fg-muted">{label}</dt>
      <dd className="min-w-0 text-sm">{children}</dd>
    </div>
  )
}

function Chips({ values }: { values: readonly string[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {values.map((value) => (
        <Badge key={value}>{value}</Badge>
      ))}
    </div>
  )
}

function Details({ item, data }: { item: Item; data: ClosetData }) {
  const category = data.lookups.categories.get(item.categoryId)
  const brand = item.brandId ? data.lookups.brands.get(item.brandId) : undefined
  const occasions = item.occasionIds.flatMap((id) => {
    const occasion = data.lookups.occasions.get(id)
    return occasion ? [occasionLabel(occasion, data.lookups)] : []
  })
  const rows: [string, ReactNode][] = []
  const add = (label: string, value: ReactNode) => {
    if (value !== undefined && value !== null && value !== false) rows.push([label, value])
  }

  add('Category', category && `${category.name} · ${groupLabels[category.group]}`)
  add(
    'Brand',
    brand &&
      (brand.website ? (
        <a
          href={brand.website}
          target="_blank"
          rel="noreferrer"
          className="text-accent-ink hover:underline"
        >
          {brand.name}
        </a>
      ) : (
        brand.name
      )),
  )
  add('Product', item.productName)
  add('Article no.', item.articleNo)
  add('Size', item.size)
  add('Fit', item.fit && fitLabels[item.fit])
  add('Sleeve', item.sleeve && sleeveLabels[item.sleeve])
  add('Pattern', item.pattern && patternLabels[item.pattern])
  add('Materials', item.materials.length > 0 && <Chips values={item.materials} />)
  add('Occasions', occasions.length > 0 && <Chips values={occasions} />)
  add(
    'Weather',
    item.weather.length > 0 && <Chips values={item.weather.map((w) => weatherLabels[w])} />,
  )
  add('Tags', item.tags.length > 0 && <Chips values={item.tags} />)
  add(
    'Price',
    item.price !== undefined &&
      `${formatPrice(item.price)}${item.quantity > 1 ? ` × ${item.quantity}` : ''}`,
  )
  add('Bought', item.purchasedAt && formatDate(item.purchasedAt))
  add(
    'Link',
    item.link && (
      <a
        href={item.link}
        target="_blank"
        rel="noreferrer"
        className="inline-flex max-w-full items-center gap-1 text-accent-ink hover:underline"
      >
        <span className="truncate">{new URL(item.link).hostname.replace(/^www\d?\./, '')}</span>
        <ExternalLink size={13} className="shrink-0" />
      </a>
    ),
  )
  for (const [label, value] of Object.entries(item.attributes)) add(label, value || '—')
  add('Added', formatDate(item.createdAt.slice(0, 10)))

  return (
    <dl className="divide-y divide-line">
      {rows.map(([label, value]) => (
        <DetailRow key={label} label={label}>
          {value}
        </DetailRow>
      ))}
    </dl>
  )
}

function Section({
  title,
  children,
  aside,
}: {
  title: string
  children: ReactNode
  aside?: ReactNode
}) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h2 className="text-sm font-semibold">{title}</h2>
        {aside && <span className="text-xs text-fg-subtle">{aside}</span>}
      </div>
      {children}
    </section>
  )
}

function WearHistory({ item, data }: { item: Item; data: ClosetData }) {
  const logs = data.wearLogs
    .filter((log) => log.itemIds.includes(item.id))
    .sort((a, b) => b.date.localeCompare(a.date))
  const today = toLocalIsoDate()
  if (logs.length === 0) {
    return (
      <p className="text-sm text-fg-subtle">
        {item.status === 'wishlist' ? 'You can log wears once you own it.' : 'Not worn yet.'}
      </p>
    )
  }
  return (
    <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
      {logs.map((log) => {
        const outfit = log.outfitId ? data.outfits.find((o) => o.id === log.outfitId) : undefined
        return (
          <li key={log.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
            <span>{formatDate(log.date)}</span>
            <span className="text-fg-muted">
              {[outfit?.name, formatRelativeDay(log.date, today)].filter(Boolean).join(' · ')}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

function ItemDetail({ item, data }: { item: Item; data: ClosetData }) {
  const actions = useItemActions(data)
  const navigate = useNavigate()
  const router = useRouter()
  const canGoBack = useCanGoBack()
  const [editing, setEditing] = useState(false)
  const brand = item.brandId ? data.lookups.brands.get(item.brandId)?.name : undefined
  const category = data.lookups.categories.get(item.categoryId)?.name
  const outfits = data.outfits.filter((outfit) => outfit.itemIds.includes(item.id))

  const goBack = () => {
    if (canGoBack) router.history.back()
    else
      void navigate({ to: '/', search: item.status === 'wishlist' ? { status: 'wishlist' } : {} })
  }

  return (
    <Page
      title={item.name}
      subtitle={[brand, category].filter(Boolean).join(' · ')}
      leading={<IconButton icon={ArrowLeft} label="Back" onClick={goBack} />}
      actions={
        <>
          {item.status === 'wishlist' && (
            <Button
              variant="primary"
              icon={ShoppingBag}
              onClick={() => actions.setStatus(item, 'active')}
            >
              Mark as bought
            </Button>
          )}
          <Button animatedIcon={SquarePenIcon} onClick={() => setEditing(true)}>
            Edit
          </Button>
          <ItemMenu
            item={item}
            actions={actions}
            onEdit={() => setEditing(true)}
            onRemoved={goBack}
          />
        </>
      }
    >
      <div className="grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-start gap-10">
        <div className="sticky top-24">
          <Gallery item={item} />
        </div>
        <div className="flex flex-col gap-8">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={statusTones[item.status]}>{statusLabels[item.status]}</Badge>
            {item.tier && <Badge tone="accent">{tierLabels[item.tier]}</Badge>}
            {item.colors.map((color, index) => (
              <span
                key={index}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface py-0.5 pr-2.5 pl-1 text-xs"
              >
                <Swatch color={color} size={16} />
                {colorLabel(color)}
                {color.hex && (
                  <span className="font-mono text-[10px] text-fg-subtle uppercase">
                    {color.hex}
                  </span>
                )}
              </span>
            ))}
          </div>

          <Stats item={item} data={data} />

          {(item.pairsWith || item.notes) && (
            <div className="grid grid-cols-2 gap-3">
              {item.pairsWith && (
                <Card className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-fg-muted">Pairs with</span>
                  <p className="text-sm whitespace-pre-line">{item.pairsWith}</p>
                </Card>
              )}
              {item.notes && (
                <Card className={cx('flex flex-col gap-1.5', !item.pairsWith && 'col-span-2')}>
                  <span className="text-xs font-medium text-fg-muted">Notes</span>
                  <p className="text-sm whitespace-pre-line">{item.notes}</p>
                </Card>
              )}
            </div>
          )}

          <Section title="Details">
            <Details item={item} data={data} />
          </Section>

          <Section title="In outfits" aside={plural(outfits.length, 'outfit')}>
            {outfits.length === 0 ? (
              <p className="text-sm text-fg-subtle">Not in any outfit yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {outfits.map((outfit) => (
                  <Badge key={outfit.id} tone="neutral" className="h-7 px-3 text-[13px]">
                    {outfit.name ?? 'Untitled outfit'}
                  </Badge>
                ))}
              </div>
            )}
          </Section>

          <Section title="Wear history">
            <WearHistory item={item} data={data} />
          </Section>
        </div>
      </div>

      <ItemDialog open={editing} onOpenChange={setEditing} item={item} data={data} />
    </Page>
  )
}

export function ItemDetailPage({ itemId }: { itemId: string }) {
  const data = useClosetData()
  const item = data.items.find((candidate) => candidate.id === itemId)
  if (!item) {
    return (
      <Page title="Item not found">
        <EmptyState
          icon={SearchX}
          title="This item doesn't exist"
          description="It may have been deleted."
          action={
            <Link to="/" className="text-sm font-medium text-accent-ink hover:underline">
              Back to your closet
            </Link>
          }
        />
      </Page>
    )
  }
  return <ItemDetail item={item} data={data} />
}
