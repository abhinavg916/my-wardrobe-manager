import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { Check, RefreshCw, Shirt, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { useMemo, useState } from 'react'
import type { Feedback, Item, WearLog } from '#shared/model/schema.ts'
import { addDays } from '#shared/calendar/dates.ts'
import { seasonOf } from '#shared/calendar/seasons.ts'
import type { OutfitIdea } from '#shared/outfit-ideas/explore.ts'
import { exploreIdeas } from '#shared/outfit-ideas/explore.ts'
import { isOwned, wearStatsFor } from '#shared/stats/wear-stats.ts'
import type { StylistContext } from '#shared/stylist/context.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Button, buttonClasses } from '@/components/ui/button'
import { ChoiceChips } from '@/components/ui/choice'
import { Combobox } from '@/components/ui/combobox'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  SectionTitle,
} from '@/components/ui/display'
import type { Option } from '@/components/ui/option'
import { feedbackQuery } from '@/lib/api/queries'
import { formatWeekday, plural } from '@/lib/format'
import { lastResult } from '@/lib/memo'
import { readOnly } from '@/lib/read-only'
import { cn } from '@/lib/utils'
import type { ClosetData } from '@/common/closet-data'
import { useClosetData } from '@/common/closet-data'
import { ItemVisual } from '@/common/item-visual'
import { seasonLabels } from '@/common/labels'
import { OutfitCollage } from '@/common/outfit-collage'
import { outfitItems } from '@/common/outfit-items'
import { useStylistContext } from '@/common/stylist-context'
import { SeasonDot } from '@/common/tones'
import { useLookFeedback } from '@/common/use-look-feedback'
import { useLogWear, useWearToday } from '@/common/use-wear-today'
import { weatherIcons } from '@/common/weather-icons'
import type { TodaySearch } from './search'

const LOOKS = 8

const highlighted = new Set([
  'silhouette',
  'proportion',
  'fit',
  'fabric',
  'colour',
  'neckline',
  'footwear',
  'aesthetic',
  'history',
])
const LIKELY_PIECES = 8

const weatherOptions: Option<NonNullable<TodaySearch['weather']>>[] = [
  { value: 'hot', label: 'Hot day', icon: weatherIcons.hot },
  { value: 'cold', label: 'Cold day', icon: weatherIcons.cold },
  { value: 'rainy', label: 'Rainy day', icon: weatherIcons.rainy },
]

const longDay = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })

const isWeekend = (date: string) => ['Sat', 'Sun'].includes(formatWeekday(date))

const occasionTag = (date: string) => `occasion:${isWeekend(date) ? 'weekend' : 'everyday'}`

const seedOf = (date: string) => Number(date.replaceAll('-', ''))

const tagsFor = (date: string, weather: TodaySearch['weather']) => [
  occasionTag(date),
  ...(weather ? [`weather:${weather}`] : []),
]

function ideasFor(
  ctx: StylistContext,
  date: string,
  weather: TodaySearch['weather'],
  feedback: readonly Feedback[],
) {
  return exploreIdeas(ctx, {
    tags: tagsFor(date, weather),
    today: date,
    feedback,
    seed: seedOf(date),
    count: LOOKS,
  })
}

const todaysIdeas = lastResult(ideasFor)
const yesterdaysIdeas = lastResult(ideasFor)

const isAccessory = (item: Item, data: ClosetData) =>
  data.lookups.categories.get(item.categoryId)?.group === 'accessories'

function PieceList({ items }: { items: readonly Item[] }) {
  return (
    <ul className="flex flex-col gap-1">
      {items.map((item) => (
        <li key={item.id} className="min-w-0">
          <Link
            to="/items/$itemId"
            params={{ itemId: item.id }}
            className="block truncate underline-offset-4 hover:underline"
          >
            {item.name}
          </Link>
        </li>
      ))}
    </ul>
  )
}

function LookCard({
  items,
  title,
  description,
  children,
  footer,
  data,
}: {
  items: readonly Item[]
  title: string
  description?: string
  children?: ReactNode
  footer?: ReactNode
  data: ClosetData
}) {
  return (
    <Card className="grid grid-cols-[minmax(0,20rem)_minmax(0,1fr)] gap-0 py-0">
      <OutfitCollage
        items={items.filter((item) => !isAccessory(item, data))}
        className="size-full min-h-80 rounded-none"
      />
      <div className={cn('flex flex-col gap-6 pt-6', !footer && 'pb-6')}>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
        <CardContent className="flex flex-1 flex-col gap-4">
          <PieceList items={items} />
          {children}
        </CardContent>
        {footer && <CardFooter className="mt-auto gap-2">{footer}</CardFooter>}
      </div>
    </Card>
  )
}

function TodaysLook({
  idea,
  position,
  count,
  tags,
  title,
  data,
  onAnother,
}: {
  idea: OutfitIdea
  position: number
  count: number
  tags: readonly string[]
  title: string
  data: ClosetData
  onAnother: () => void
}) {
  const wearToday = useWearToday()
  const { record, remove } = useLookFeedback(tags)
  const items = outfitItems({ itemIds: idea.itemIds }, data)
  const reasons = idea.reasons
    .filter((reason) => reason.score > 0.05 && highlighted.has(reason.parameter))
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)

  const wear = () => {
    let pending: Promise<Feedback> | undefined
    wearToday(title, idea.itemIds, idea.outfitId, {
      onLogged: () => {
        pending = record('worn', idea, idea.outfitId)
      },
      onUndone: () => {
        if (pending) remove(pending)
      },
    })
  }

  return (
    <LookCard
      items={items}
      title={title}
      description={count > 1 ? `${position} of ${count}` : undefined}
      data={data}
      footer={
        <>
          {!readOnly && (
            <Button variant="primary" icon={Shirt} onClick={wear}>
              Wear this
            </Button>
          )}
          {count > 1 && (
            <Button icon={RefreshCw} onClick={onAnother}>
              Another look
            </Button>
          )}
        </>
      }
    >
      {reasons.length > 0 && (
        <ul className="flex flex-col gap-1 border-t pt-4 text-sm text-muted-foreground">
          {reasons.map((reason) => (
            <li key={reason.parameter}>{reason.text}</li>
          ))}
        </ul>
      )}
    </LookCard>
  )
}

function WornToday({ logs, data }: { logs: readonly WearLog[]; data: ClosetData }) {
  const itemIds = [...new Set(logs.flatMap((log) => log.itemIds))]
  return (
    <LookCard
      items={outfitItems({ itemIds }, data)}
      title="Worn today"
      description="Logged. Tomorrow brings a new look."
      data={data}
    />
  )
}

function YesterdayPicker({
  likely,
  owned,
  date,
}: {
  likely: readonly Item[]
  owned: readonly Item[]
  date: string
}) {
  const { logWear, isPending } = useLogWear()
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set())
  const [extra, setExtra] = useState<readonly Item[]>([])
  const [dismissed, setDismissed] = useState(false)
  if (dismissed) return null

  const shown = [...likely, ...extra.filter((item) => !likely.includes(item))]
  const toggle = (id: string) =>
    setTicked((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  const addPiece = (id: string | null) => {
    const item = owned.find((entry) => entry.id === id)
    if (!item) return
    if (!shown.includes(item)) setExtra((current) => [...current, item])
    setTicked((current) => new Set(current).add(item.id))
  }
  const otherOptions = owned
    .filter((item) => !shown.includes(item))
    .map((item) => ({ value: item.id, label: item.name }))

  const log = () =>
    logWear(plural(ticked.size, 'piece'), { date, itemIds: [...ticked] }, () => {
      setTicked(new Set())
      setExtra([])
    })

  return (
    <section className="flex flex-col gap-4">
      <SectionTitle
        action={
          <Button size="sm" variant="ghost" icon={X} onClick={() => setDismissed(true)}>
            Not now
          </Button>
        }
      >
        What did you wear yesterday?
      </SectionTitle>
      <div className="flex flex-wrap gap-3">
        {shown.map((item) => {
          const on = ticked.has(item.id)
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(item.id)}
              className="group flex w-24 flex-col gap-1.5 text-left"
            >
              <span
                className={cn(
                  'relative block overflow-hidden rounded-lg ring-1 ring-foreground/10 transition',
                  on && 'ring-2 ring-primary',
                )}
              >
                <ItemVisual item={item} className="aspect-[2/3] rounded-none" />
                {on && (
                  <span className="absolute top-1.5 left-1.5 grid size-5 place-items-center rounded-md bg-primary text-primary-foreground">
                    <Check className="size-3.5" strokeWidth={3} />
                  </span>
                )}
              </span>
              <span className="truncate text-xs">{item.name}</span>
            </button>
          )
        })}
      </div>
      <div className="flex items-center gap-2">
        <div className="w-72">
          <Combobox
            options={otherOptions}
            value={null}
            onValueChange={addPiece}
            placeholder="Something else…"
          />
        </div>
        <Button
          variant="primary"
          disabled={ticked.size === 0 || isPending}
          onClick={log}
          className="ml-auto"
        >
          {ticked.size > 0 ? `Log ${plural(ticked.size, 'piece')}` : 'Log yesterday'}
        </Button>
      </div>
    </section>
  )
}

export function TodayPage() {
  const data = useClosetData()
  const ctx = useStylistContext(data)
  const { data: feedback } = useSuspenseQuery(feedbackQuery)
  const search = useSearch({ from: '/' })
  const navigate = useNavigate({ from: '/' })
  const update = (patch: Partial<TodaySearch>) =>
    void navigate({ search: (previous) => ({ ...previous, ...patch }), replace: true })

  const today = ctx.today
  const yesterday = addDays(today, -1)
  const season = seasonOf(today)
  const tags = useMemo(() => tagsFor(today, search.weather), [today, search.weather])
  const ideas = todaysIdeas(ctx, today, search.weather, feedback)
  const owned = useMemo(
    () => data.items.filter(isOwned).sort((a, b) => a.name.localeCompare(b.name)),
    [data.items],
  )
  const wornToday = data.wearLogs.filter((log) => log.date === today)
  const loggedYesterday = data.wearLogs.some((log) => log.date === yesterday)

  const likelyYesterday = useMemo(() => {
    if (loggedYesterday) return []
    const suggested = yesterdaysIdeas(ctx, yesterday, undefined, feedback).looks[0]
    const mostWorn = owned
      .map((item) => ({ item, count: wearStatsFor(data.wearIndex, item.id).count }))
      .filter(({ count }) => count > 0)
      .sort((a, b) => b.count - a.count)
      .map(({ item }) => item.id)
    const ids = [...new Set([...(suggested?.itemIds ?? []), ...mostWorn])]
    return outfitItems({ itemIds: ids }, data).slice(0, LIKELY_PIECES)
  }, [ctx, data, feedback, loggedYesterday, owned, yesterday])

  const count = ideas.looks.length
  const position = count > 0 ? ((search.look ?? 1) - 1) % count : 0
  const idea = ideas.looks[position]
  const title = isWeekend(today) ? 'Weekend look' : 'Everyday look'

  return (
    <Page
      bare
      toolbar={
        <div className="flex items-center justify-between gap-6">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            {longDay.format(new Date(`${today}T00:00`))}
            <span aria-hidden>·</span>
            <SeasonDot season={season} />
            {seasonLabels[season]}
          </p>
          {wornToday.length === 0 && owned.length > 0 && (
            <ChoiceChips
              aria-label="Weather"
              options={weatherOptions}
              value={search.weather ?? null}
              onValueChange={(weather) =>
                update({ weather: weather ?? undefined, look: undefined })
              }
            />
          )}
        </div>
      }
    >
      <div className="flex flex-col gap-16">
        {owned.length === 0 ? (
          <EmptyState
            icon={Shirt}
            title="Your closet is empty"
            description="Add the clothes you own and a look for today appears here."
            action={
              <Link to="/closet" className={buttonClasses('primary')}>
                Open the closet
              </Link>
            }
          />
        ) : wornToday.length > 0 ? (
          <WornToday logs={wornToday} data={data} />
        ) : idea ? (
          <TodaysLook
            key={idea.key}
            idea={idea}
            position={position + 1}
            count={count}
            tags={tags}
            title={title}
            data={data}
            onAnother={() => update({ look: position + 1 < count ? position + 2 : undefined })}
          />
        ) : (
          <EmptyState
            icon={Shirt}
            title="No full look for today"
            description={
              ideas.missing.length > 0
                ? `Nothing for ${ideas.missing.join(', ')} in ${seasonLabels[ideas.season].toLowerCase()} is ready to wear.`
                : 'Pieces back from the wash or new ones will make one.'
            }
          />
        )}
        {!readOnly && !loggedYesterday && owned.length > 0 && (
          <YesterdayPicker likely={likelyYesterday} owned={owned} date={yesterday} />
        )}
      </div>
    </Page>
  )
}
