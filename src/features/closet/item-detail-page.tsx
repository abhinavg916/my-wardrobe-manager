import { Link, useCanGoBack, useNavigate, useRouter } from '@tanstack/react-router'
import { SquarePenIcon } from '@/components/icons/animated-icons'
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ImagePlus,
  Layers,
  SearchX,
  Shirt,
  ShoppingBag,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { CategoryGroup, Item } from '#shared/model/schema.ts'
import { toLocalIsoDate } from '#shared/calendar/dates.ts'
import type { FabricPartners } from '#shared/fabrics/fabric-map.ts'
import type { Textile } from '#shared/fabrics/taxonomy.ts'
import { fabricPartners } from '#shared/fabrics/fabric-map.ts'
import { describeFabric, fabricOf } from '#shared/fabrics/read-fabric.ts'
import { lineOf } from '#shared/brands/labels.ts'
import { TEXTILE_TRAITS } from '#shared/fabrics/taxonomy.ts'
import { costPerWear, isOwned, wearStatsFor } from '#shared/stats/wear-stats.ts'
import { pairsWellWith } from '#shared/stylist/pairs-well-with.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Button, buttonClasses, IconButton } from '@/components/ui/button'
import { Badge, Card, CardHeader, CardTitle } from '@/components/ui/display'
import { cn } from '@/lib/utils'
import { formatDate, formatMonth, formatPrice, formatRelativeDay, plural } from '@/lib/format'
import { readOnly } from '@/lib/read-only'
import { useShortcut } from '@/lib/shortcuts'
import { LineLink } from '@/common/brand-lines'
import { OutfitCollage } from '@/common/outfit-collage'
import { outfitItems, outfitTitle } from '@/common/outfit-items'
import { useStylistContext } from '@/common/stylist-context'
import { useWearToday } from '@/common/use-wear-today'
import { colorLabel, Swatch } from '@/common/colors'
import { ItemMenu, useItemActions } from './item-actions'
import { ItemDialog } from './item-form/item-dialog'
import { ItemVisual } from '@/common/item-visual'
import {
  fitLabels,
  patternLabels,
  sleeveLabels,
  statusLabels,
  statusTones,
  tierLabels,
  seasonLabels,
  weatherLabels,
} from '@/common/labels'
import { occasionLabel } from '@/common/closet-lookups'
import type { ClosetData } from '@/common/closet-data'
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table'
import { useClosetData } from '@/common/closet-data'
import { usePhotoDrop } from '@/common/use-photo-drop'
import { useItemNeighbours } from './item-neighbours'
import { OccasionsEditor, SeasonsEditor, TagsEditor } from './item-quick-edit'

function Gallery({ item, photos }: { item: Item; photos: ReturnType<typeof usePhotoDrop> }) {
  const [selected, setSelected] = useState(0)
  const fileInput = useRef<HTMLInputElement>(null)
  const current = item.imageIds[selected] ?? item.imageIds[0]
  return (
    <div className="flex flex-col gap-3">
      <div className="relative" {...photos.dropProps}>
        <ItemVisual
          item={item}
          size="full"
          imageId={current}
          natural
          className={cn('rounded-xl', !current && 'aspect-[2/3]')}
        />
        {(photos.dragging || photos.uploading) && (
          <div className="absolute inset-0 grid place-items-center rounded-xl border-2 border-dashed border-muted-foreground/40 bg-background/80 text-sm font-medium">
            <span className="inline-flex items-center gap-2">
              <ImagePlus className="size-4" />
              {photos.uploading ? 'Adding photo…' : 'Drop to add photo'}
            </span>
          </div>
        )}
      </div>
      {item.imageIds.length > 1 && (
        <div className="grid grid-cols-5 gap-2">
          {item.imageIds.map((id, index) => (
            <button
              key={id}
              type="button"
              onClick={() => setSelected(index)}
              aria-label={`Show photo ${index + 1}`}
              aria-pressed={id === current}
              className={cn(
                'overflow-hidden rounded-md ring-1 transition',
                id === current
                  ? 'ring-foreground'
                  : 'ring-transparent opacity-70 hover:opacity-100',
              )}
            >
              <ItemVisual item={item} imageId={id} className="aspect-[2/3] rounded-none" />
            </button>
          ))}
        </div>
      )}
      {!readOnly && (
        <div className="flex items-center gap-3">
          <Button
            size="sm"
            variant="ghost"
            icon={ImagePlus}
            onClick={() => fileInput.current?.click()}
          >
            Add photo
          </Button>
          <span className="text-xs text-muted-foreground">or drop or paste one</span>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(event) => {
              void photos.addPhotos(event.target.files)
              event.target.value = ''
            }}
          />
        </div>
      )}
    </div>
  )
}

function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-2xl font-semibold tracking-tight tabular-nums">{value}</span>
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </div>
  )
}

function Stats({ item, data }: { item: Item; data: ClosetData }) {
  if (item.status === 'wishlist') {
    const total = item.price !== undefined ? item.price * item.quantity : undefined
    return (
      <div className="grid grid-cols-3 gap-8">
        {item.price !== undefined && (
          <Stat
            label="Price"
            value={formatPrice(item.price)}
            hint={
              item.quantity > 1 && total !== undefined
                ? `× ${item.quantity}, ${formatPrice(total)} in all`
                : undefined
            }
          />
        )}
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
  if (stats.count === 0) {
    if (item.price === undefined) return null
    return (
      <div className="grid grid-cols-3 gap-8">
        <Stat label="Price" value={formatPrice(item.price * item.quantity)} />
      </div>
    )
  }
  return (
    <div className="grid grid-cols-3 gap-8">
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
      <dt className="pt-0.5 text-sm text-muted-foreground">{label}</dt>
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

const partnerRoles: Partial<Record<CategoryGroup, 'top' | 'bottom' | 'layer'>> = {
  tops: 'top',
  bottoms: 'bottom',
  outerwear: 'layer',
}

function nouns(textiles: readonly Textile[]) {
  const words = textiles.map((textile) => TEXTILE_TRAITS[textile].noun)
  return words.length <= 1
    ? (words[0] ?? '')
    : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`
}

function bestFabrics(partners: FabricPartners) {
  const best = partners.classic.length > 0 ? partners.classic : partners.good
  return best.length > 0 ? nouns(best.slice(0, 4)) : undefined
}

function Details({ item, data, editable }: { item: Item; data: ClosetData; editable: boolean }) {
  const category = data.lookups.categories.get(item.categoryId)
  const occasions = item.occasionIds.flatMap((id) => {
    const occasion = data.lookups.occasions.get(id)
    return occasion ? [occasionLabel(occasion, data.lookups)] : []
  })
  const rows: [string, ReactNode][] = []
  const add = (label: string, value: ReactNode) => {
    if (value !== undefined && value !== null && value !== false) rows.push([label, value])
  }

  add(
    'Colour',
    item.colors.length > 0 && (
      <div className="flex flex-wrap gap-1.5">
        {item.colors.map((color, index) => (
          <Badge key={index} tone="outline">
            <Swatch color={color} size={12} />
            {colorLabel(color)}
          </Badge>
        ))}
      </div>
    ),
  )
  add('Product', item.productName)
  const bareCode = (code?: string) => code?.replace(/[^a-z0-9]/gi, '').toLowerCase()
  add('Article no.', bareCode(item.articleNo) !== bareCode(item.productName) && item.articleNo)
  add('Size', item.size)
  add('Fit', item.fit && fitLabels[item.fit])
  add('Sleeve', item.sleeve && sleeveLabels[item.sleeve])
  add('Pattern', item.pattern && item.pattern !== 'solid' && patternLabels[item.pattern])
  const fabric = fabricOf(item, category)
  const role = category && partnerRoles[category.group]
  const partners = fabric && role ? fabricPartners(fabric.textile, role) : undefined
  add('Fabric', fabric && describeFabric(fabric))
  if (!fabric?.known)
    add('Materials', item.materials.length > 0 && <Chips values={item.materials} />)
  const brand = item.brandId ? data.lookups.brands.get(item.brandId) : undefined
  const line = lineOf(item, brand)
  add('Line', line && brand && <LineLink line={line} brandId={brand.id} />)
  add('Pairs best with', partners && bestFabrics(partners))
  add(
    'Occasions',
    editable ? (
      <OccasionsEditor item={item} data={data} />
    ) : (
      occasions.length > 0 && <Chips values={occasions} />
    ),
  )
  add(
    'Weather',
    item.weather.length > 0 && <Chips values={item.weather.map((w) => weatherLabels[w])} />,
  )
  add(
    'Seasons',
    editable ? (
      <SeasonsEditor item={item} />
    ) : (
      item.seasons.length > 0 && <Chips values={item.seasons.map((s) => seasonLabels[s])} />
    ),
  )
  add(
    'Tags',
    editable ? (
      <TagsEditor item={item} data={data} />
    ) : (
      item.tags.length > 0 && <Chips values={item.tags} />
    ),
  )
  add('Bought', item.purchasedAt && formatMonth(item.purchasedAt))
  add(
    'Link',
    item.link && (
      <a
        href={item.link}
        target="_blank"
        rel="noreferrer"
        className="inline-flex max-w-full items-center gap-1 underline decoration-1 underline-offset-4 hover:no-underline"
      >
        <span className="truncate">{new URL(item.link).hostname.replace(/^www\d?\./, '')}</span>
        <ExternalLink size={13} className="shrink-0" />
      </a>
    ),
  )
  for (const [label, value] of Object.entries(item.attributes)) {
    if (!rows.some(([shown]) => shown.toLowerCase() === label.toLowerCase()))
      add(label, value || '—')
  }

  return (
    <dl className="divide-y divide-border">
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
        <h2 className="font-heading text-base font-medium">{title}</h2>
        {aside && <span className="text-xs text-muted-foreground">{aside}</span>}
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
  if (logs.length === 0) return null
  return (
    <Section title="Wear history">
      <Table>
        <TableBody>
          {logs.map((log) => {
            const outfit = log.outfitId
              ? data.outfits.find((o) => o.id === log.outfitId)
              : undefined
            return (
              <TableRow key={log.id}>
                <TableCell>{formatDate(log.date)}</TableCell>
                <TableCell className="max-w-48 truncate">
                  {outfit && (
                    <Link
                      to="/outfits/$outfitId"
                      params={{ outfitId: outfit.id }}
                      className="underline-offset-4 hover:underline"
                    >
                      {outfitTitle(outfit)}
                    </Link>
                  )}
                </TableCell>
                <TableCell className="text-right text-muted-foreground">
                  {formatRelativeDay(log.date, today)}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </Section>
  )
}

function GoesWellWith({ item, data }: { item: Item; data: ClosetData }) {
  const ctx = useStylistContext(data)
  const pairs = useMemo(() => pairsWellWith(ctx, item.id), [ctx, item.id])
  if (pairs.length === 0) return null
  return (
    <Section title="Goes well with">
      <div className="grid grid-cols-5 gap-3">
        {pairs.map(({ item: other }) => (
          <Card key={other.id} size="sm" className="relative pt-0">
            <div className="relative">
              <ItemVisual item={other} className="aspect-[2/3] rounded-none" />
              {other.status === 'wishlist' && (
                <Badge tone="violet" overlay>
                  Wishlist
                </Badge>
              )}
            </div>
            <CardHeader>
              <CardTitle className="truncate">{other.name}</CardTitle>
            </CardHeader>
            <Link
              to="/items/$itemId"
              params={{ itemId: other.id }}
              aria-label={other.name}
              className="absolute inset-0 rounded-xl"
            />
          </Card>
        ))}
      </div>
    </Section>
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
  const wearToday = useWearToday()
  const wornToday = data.wearLogs.some(
    (log) => log.date === toLocalIsoDate() && log.itemIds.includes(item.id),
  )

  const neighbours = useItemNeighbours(item, data)
  const photos = usePhotoDrop(item)
  const editable = !readOnly && item.status !== 'retired'

  const goBack = () => {
    if (canGoBack) router.history.back()
    else
      void navigate({
        to: '/closet',
        search: item.status === 'wishlist' ? { status: 'wishlist' } : {},
      })
  }

  const goTo = (target: Item | undefined) => {
    if (target)
      void navigate({ to: '/items/$itemId', params: { itemId: target.id }, replace: true })
  }

  const { previous, next } = neighbours
  const { addPhotos } = photos
  useShortcut(
    'arrowleft',
    () => {
      if (previous) goTo(previous)
    },
    { outsideDialogs: true },
  )
  useShortcut(
    'arrowright',
    () => {
      if (next) goTo(next)
    },
    { outsideDialogs: true },
  )
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      if (readOnly || document.querySelector('[role=dialog]')) return
      const files = event.clipboardData?.files
      if (files && files.length > 0) void addPhotos(files)
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  })

  return (
    <Page
      title={item.name}
      subtitle={[brand, category].filter(Boolean).join(' · ')}
      leading={<IconButton icon={ArrowLeft} label="Back" onClick={goBack} />}
      actions={
        <>
          {neighbours.total > 1 && (
            <span className="mr-2 flex items-center gap-1">
              <IconButton
                icon={ChevronLeft}
                label="Previous piece (←)"
                disabled={!previous}
                onClick={() => goTo(previous)}
              />
              <span className="min-w-14 text-center text-xs text-muted-foreground tabular-nums">
                {neighbours.position} of {neighbours.total}
              </span>
              <IconButton
                icon={ChevronRight}
                label="Next piece (→)"
                disabled={!next}
                onClick={() => goTo(next)}
              />
            </span>
          )}
          {!readOnly && (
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
              {isOwned(item) && (
                <Button
                  variant="primary"
                  icon={Shirt}
                  onClick={() => wearToday(item.name, [item.id])}
                >
                  {wornToday ? 'Wear again today' : 'Wear today'}
                </Button>
              )}
              {item.status !== 'retired' && (
                <Link
                  to="/outfits/new"
                  search={{ item: item.id }}
                  className={buttonClasses('secondary')}
                >
                  <Layers />
                  Create outfit
                </Link>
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
          )}
        </>
      }
    >
      <div className="grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-start gap-10">
        <div className="sticky top-10">
          <Gallery item={item} photos={photos} />
        </div>
        <div className="flex flex-col gap-10">
          {(item.status !== 'active' || item.tier) && (
            <div className="flex flex-wrap items-center gap-2">
              {item.status !== 'active' && (
                <Badge tone={statusTones[item.status]}>{statusLabels[item.status]}</Badge>
              )}
              {item.tier && <Badge>{tierLabels[item.tier]}</Badge>}
            </div>
          )}

          <Stats item={item} data={data} />

          {(item.pairsWith || item.notes) && (
            <div className="grid grid-cols-2 gap-8">
              {item.pairsWith && (
                <div className="flex flex-col gap-1.5">
                  <span className="text-sm text-muted-foreground">Pairs with</span>
                  <p className="text-sm whitespace-pre-line">{item.pairsWith}</p>
                </div>
              )}
              {item.notes && (
                <div className={cn('flex flex-col gap-1.5', !item.pairsWith && 'col-span-2')}>
                  <span className="text-sm text-muted-foreground">Notes</span>
                  <p className="text-sm whitespace-pre-line">{item.notes}</p>
                </div>
              )}
            </div>
          )}

          <Section title="Details">
            <Details item={item} data={data} editable={editable} />
          </Section>

          {outfits.length > 0 && (
            <Section title={`In ${plural(outfits.length, 'outfit')}`}>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-3">
                {outfits.map((outfit) => (
                  <Link
                    key={outfit.id}
                    to="/outfits/$outfitId"
                    params={{ outfitId: outfit.id }}
                    className="group flex flex-col gap-2"
                  >
                    <OutfitCollage
                      items={outfitItems(outfit, data)}
                      className="aspect-[4/5] outline-1 outline-transparent transition-[outline-color] group-hover:outline-foreground"
                    />
                    <span className="truncate text-sm group-hover:underline">
                      {outfitTitle(outfit)}
                    </span>
                  </Link>
                ))}
              </div>
            </Section>
          )}

          {item.status !== 'retired' && <GoesWellWith item={item} data={data} />}

          <WearHistory item={item} data={data} />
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
            <Link
              to="/closet"
              className="text-sm font-medium underline decoration-1 underline-offset-4"
            >
              Back to your closet
            </Link>
          }
        />
      </Page>
    )
  }
  return <ItemDetail item={item} data={data} />
}
