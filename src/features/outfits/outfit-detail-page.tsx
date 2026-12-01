import { Link, useCanGoBack, useNavigate, useRouter } from '@tanstack/react-router'
import { ArrowLeft, Copy, Ellipsis, Pencil, SearchX, Shirt, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { toLocalIsoDate } from '#shared/calendar/dates.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Button, buttonClasses, IconButton } from '@/components/ui/button'
import { Badge, Card } from '@/components/ui/display'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/menu'
import { Stars } from '@/components/ui/rating'
import { toast } from '@/components/ui/toast'
import { queryKeys, useSaveOutfit } from '@/lib/api/queries'
import { formatDate, formatRelativeDay, plural } from '@/lib/format'
import { useUndoableDelete } from '@/lib/undoable-delete'
import { readOnly } from '@/lib/read-only'
import { ItemVisual } from '../items/item-visual'
import { statusLabels, statusTones } from '../items/labels'
import type { ClosetData } from '../items/use-closet-data'
import { useClosetData } from '../items/use-closet-data'
import { useWearToday } from '../wear-log/use-wear-today'
import type { Outfit } from '#shared/model/schema.ts'
import { outfitItems, outfitOccasions, outfitTitle, outfitWear } from './outfit-utils'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="label-caps">{title}</h2>
      {children}
    </section>
  )
}

function OutfitDetail({ outfit, data }: { outfit: Outfit; data: ClosetData }) {
  const navigate = useNavigate()
  const router = useRouter()
  const canGoBack = useCanGoBack()
  const saveOutfit = useSaveOutfit()
  const undoableDelete = useUndoableDelete()
  const wearToday = useWearToday()

  const items = outfitItems(outfit, data)
  const occasions = outfitOccasions(outfit, data.lookups)
  const wear = outfitWear(outfit.id, data.wearLogs)
  const wishlistItems = items.filter((item) => item.status === 'wishlist')
  const loggedToday = data.wearLogs.some(
    (log) => log.outfitId === outfit.id && log.date === toLocalIsoDate(),
  )
  const history = data.wearLogs
    .filter((log) => log.outfitId === outfit.id)
    .sort((a, b) => b.date.localeCompare(a.date))
  const title = outfitTitle(outfit)

  const goBack = () => {
    if (canGoBack) router.history.back()
    else void navigate({ to: '/outfits' })
  }

  const duplicate = () => {
    const { id: _id, createdAt: _createdAt, ...input } = outfit
    saveOutfit.mutate(
      { input: { ...input, name: `${title} (copy)` } },
      {
        onSuccess: (copy) => {
          toast.success('Duplicated')
          void navigate({ to: '/outfits/$outfitId/edit', params: { outfitId: copy.id } })
        },
      },
    )
  }

  const remove = () =>
    undoableDelete({
      id: outfit.id,
      path: `/outfits/${outfit.id}`,
      title: `Deleted “${title}”`,
      description: history.length > 0 ? 'Your wear history keeps the pieces.' : undefined,
      invalidate: [queryKeys.outfits, queryKeys.wearLogs, queryKeys.trips],
      onRemoved: () => void navigate({ to: '/outfits' }),
    })

  return (
    <Page
      title={title}
      subtitle={[plural(items.length, 'piece'), ...occasions].join(' · ')}
      leading={<IconButton icon={ArrowLeft} label="Back" onClick={goBack} />}
      actions={
        !readOnly && (
          <>
            <Button
              variant="primary"
              icon={Shirt}
              disabled={wishlistItems.length > 0 || items.length === 0}
              focusableWhenDisabled
              title={
                wishlistItems.length > 0
                  ? 'Buy the wishlist pieces first: only pieces you own can be logged'
                  : undefined
              }
              onClick={() =>
                wearToday(
                  title,
                  items.map((item) => item.id),
                  outfit.id,
                )
              }
            >
              {loggedToday ? 'Wear again today' : 'Wear today'}
            </Button>
            <Link
              to="/outfits/$outfitId/edit"
              params={{ outfitId: outfit.id }}
              className={buttonClasses('secondary')}
            >
              <Pencil size={15} />
              Edit
            </Link>
            <Menu>
              <MenuTrigger
                render={<IconButton icon={Ellipsis} label="More actions" variant="secondary" />}
              />
              <MenuContent>
                <MenuItem icon={Copy} onClick={duplicate}>
                  Duplicate
                </MenuItem>
                <MenuSeparator />
                <MenuItem icon={Trash2} tone="danger" onClick={remove}>
                  Delete
                </MenuItem>
              </MenuContent>
            </Menu>
          </>
        )
      }
    >
      <div className="grid grid-cols-[minmax(0,7fr)_minmax(0,4fr)] items-start gap-12">
        <div className="grid grid-cols-3 gap-x-4 gap-y-10">
          {items.map((item) => {
            const brand = item.brandId ? data.lookups.brands.get(item.brandId)?.name : undefined
            const category = data.lookups.categories.get(item.categoryId)?.name
            return (
              <Link
                key={item.id}
                to="/items/$itemId"
                params={{ itemId: item.id }}
                className="group flex flex-col gap-3"
              >
                <span className="relative block">
                  <ItemVisual item={item} swapOnHover className="aspect-[2/3]" />
                  {item.status !== 'active' && (
                    <Badge tone={statusTones[item.status]} className="absolute top-3 left-3">
                      {statusLabels[item.status]}
                    </Badge>
                  )}
                </span>
                <span className="flex flex-col gap-1">
                  <span className="truncate text-[11px] leading-4 tracking-[0.08em] uppercase group-hover:underline">
                    {item.name}
                  </span>
                  <span className="truncate text-[11px] leading-4 text-fg-muted">
                    {[brand, category].filter(Boolean).join(' · ')}
                  </span>
                </span>
              </Link>
            )
          })}
        </div>

        <div className="flex flex-col gap-8">
          <div className="grid grid-cols-2 gap-3">
            <Card className="flex flex-col gap-1">
              <span className="label-caps text-fg-muted">Worn</span>
              <span className="text-2xl font-light">
                {wear.count === 0 ? 'Not yet' : `${wear.count}×`}
              </span>
              {wear.lastWorn && (
                <span className="text-xs text-fg-subtle">{formatRelativeDay(wear.lastWorn)}</span>
              )}
            </Card>
            <Card className="flex flex-col gap-1">
              <span className="label-caps text-fg-muted">Rating</span>
              {outfit.rating ? (
                <span className="pt-2">
                  <Stars value={outfit.rating} size={16} />
                </span>
              ) : (
                <span className="text-2xl font-light">—</span>
              )}
            </Card>
          </div>

          {wishlistItems.length > 0 && (
            <p className="border border-line-strong p-4 text-sm text-fg-muted">
              {plural(wishlistItems.length, 'piece')} in this outfit{' '}
              {wishlistItems.length === 1 ? 'is' : 'are'} still on your wishlist.
              {!readOnly &&
                ` Mark ${wishlistItems.length === 1 ? 'it' : 'them'} as bought to log this outfit.`}
            </p>
          )}

          {(occasions.length > 0 || outfit.tags.length > 0) && (
            <Section title="Occasions & tags">
              <div className="flex flex-wrap gap-1.5">
                {occasions.map((occasion) => (
                  <Badge key={occasion} tone="accent">
                    {occasion}
                  </Badge>
                ))}
                {outfit.tags.map((tag) => (
                  <Badge key={tag}>{tag}</Badge>
                ))}
              </div>
            </Section>
          )}

          {outfit.notes && (
            <Section title="Notes">
              <p className="text-sm whitespace-pre-line text-fg-muted">{outfit.notes}</p>
            </Section>
          )}

          <Section title="Wear history">
            {history.length === 0 ? (
              <p className="text-sm text-fg-subtle">Not worn yet.</p>
            ) : (
              <ul className="divide-y divide-line border-y border-line">
                {history.map((log) => (
                  <li key={log.id} className="flex justify-between py-2.5 text-sm">
                    <span>{formatDate(log.date)}</span>
                    <span className="text-fg-muted">{formatRelativeDay(log.date)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <p className="text-xs text-fg-subtle">
            Created {formatDate(outfit.createdAt.slice(0, 10))}
          </p>
        </div>
      </div>
    </Page>
  )
}

export function OutfitDetailPage({ outfitId }: { outfitId: string }) {
  const data = useClosetData()
  const outfit = data.outfits.find((candidate) => candidate.id === outfitId)
  if (!outfit) {
    return (
      <Page title="Outfit not found">
        <EmptyState
          icon={SearchX}
          title="This outfit doesn't exist"
          description="It may have been deleted."
          action={
            <Link to="/outfits" className={buttonClasses('secondary')}>
              All outfits
            </Link>
          }
        />
      </Page>
    )
  }
  return <OutfitDetail outfit={outfit} data={data} />
}
