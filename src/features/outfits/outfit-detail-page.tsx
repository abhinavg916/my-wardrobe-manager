import { Link, useCanGoBack, useNavigate, useRouter } from '@tanstack/react-router'
import {
  ArrowLeft,
  Copy,
  Ellipsis,
  Pencil,
  SearchX,
  Shirt,
  ShoppingBag,
  Trash2,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { toLocalIsoDate } from '#shared/calendar/dates.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Button, buttonClasses, IconButton } from '@/components/ui/button'
import {
  Alert,
  AlertAction,
  AlertTitle,
  Badge,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/display'
import { useItemChanges } from '@/common/item-changes'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/menu'
import { Stars } from '@/components/ui/rating'
import { toast } from '@/components/ui/toast'
import { queryKeys, useSaveOutfit } from '@/lib/api/queries'
import { formatDate, formatRelativeDay, plural } from '@/lib/format'
import { useUndoableDelete } from '@/lib/undoable-delete'
import { readOnly } from '@/lib/read-only'
import { ItemVisual } from '@/common/item-visual'
import { statusLabels, statusTones } from '@/common/labels'
import type { ClosetData } from '@/common/closet-data'
import { useClosetData } from '@/common/closet-data'
import { useWearToday } from '@/common/use-wear-today'
import type { Outfit } from '#shared/model/schema.ts'
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table'
import { outfitItems, outfitOccasions, outfitTitle, outfitWear } from '@/common/outfit-items'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-heading text-base font-medium">{title}</h2>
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
  const changes = useItemChanges()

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
    else void navigate({ to: '/stylist', search: { view: 'saved' } })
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
      onRemoved: () => void navigate({ to: '/stylist', search: { view: 'saved' } }),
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
        <div className="grid grid-cols-3 gap-4">
          {items.map((item) => {
            const brand = item.brandId ? data.lookups.brands.get(item.brandId)?.name : undefined
            return (
              <Card key={item.id} size="sm" className="group relative pt-0">
                <div className="relative">
                  <ItemVisual item={item} swapOnHover className="aspect-[2/3] rounded-none" />
                  {item.status !== 'active' && (
                    <Badge tone={statusTones[item.status]} overlay>
                      {statusLabels[item.status]}
                    </Badge>
                  )}
                </div>
                <CardHeader>
                  <CardTitle className="truncate">{item.name}</CardTitle>
                  {brand && <CardDescription className="truncate">{brand}</CardDescription>}
                </CardHeader>
                <Link
                  to="/items/$itemId"
                  params={{ itemId: item.id }}
                  aria-label={item.name}
                  className="absolute inset-0 rounded-xl"
                />
                {!readOnly && item.status === 'wishlist' && (
                  <IconButton
                    icon={ShoppingBag}
                    label="Mark as bought"
                    title="Mark as bought"
                    variant="soft"
                    className="absolute top-2 right-2 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                    onClick={() => changes.setStatus([item], 'active')}
                  />
                )}
              </Card>
            )
          })}
        </div>

        <div className="flex flex-col gap-12">
          {(wear.count > 0 || outfit.rating) && (
            <div className="grid grid-cols-2 gap-8">
              {wear.count > 0 && (
                <div className="flex flex-col gap-1">
                  <span className="text-sm text-muted-foreground">Worn</span>
                  <span className="text-2xl font-semibold tracking-tight">{wear.count}×</span>
                  {wear.lastWorn && (
                    <span className="text-xs text-muted-foreground">
                      {formatRelativeDay(wear.lastWorn)}
                    </span>
                  )}
                </div>
              )}
              {outfit.rating && (
                <div className="flex flex-col gap-1">
                  <span className="text-sm text-muted-foreground">Rating</span>
                  <span className="pt-2">
                    <Stars value={outfit.rating} size={16} />
                  </span>
                </div>
              )}
            </div>
          )}

          {wishlistItems.length > 0 && (
            <Alert>
              <ShoppingBag />
              <AlertTitle>
                {plural(wishlistItems.length, 'piece')} still on your wishlist
              </AlertTitle>
              {!readOnly && (
                <AlertAction>
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={changes.isPending}
                    onClick={() => changes.setStatus(wishlistItems, 'active')}
                  >
                    {wishlistItems.length === 1 ? 'Mark as bought' : 'Mark all as bought'}
                  </Button>
                </AlertAction>
              )}
            </Alert>
          )}

          {outfit.tags.length > 0 && (
            <Section title="Tags">
              <div className="flex flex-wrap gap-1.5">
                {outfit.tags.map((tag) => (
                  <Badge key={tag}>{tag}</Badge>
                ))}
              </div>
            </Section>
          )}

          {outfit.notes && (
            <Section title="Notes">
              <p className="text-sm whitespace-pre-line text-muted-foreground">{outfit.notes}</p>
            </Section>
          )}

          {history.length > 0 && (
            <Section title="Wear history">
              <Table>
                <TableBody>
                  {history.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell>{formatDate(log.date)}</TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {formatRelativeDay(log.date)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Section>
          )}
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
            <Link to="/stylist" className={buttonClasses('secondary')}>
              All outfits
            </Link>
          }
        />
      </Page>
    )
  }
  return <OutfitDetail outfit={outfit} data={data} />
}
