import { useNavigate, useSearch } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight, Shuffle } from 'lucide-react'
import { useMemo } from 'react'
import { addDays, startOfWeek } from '#shared/calendar/dates.ts'
import type { Weather } from '#shared/model/schema.ts'
import { WEATHERS } from '#shared/model/schema.ts'
import { findGaps } from '#shared/stylist/gaps.ts'
import { planWeek } from '#shared/stylist/week-plan.ts'
import { Page } from '@/components/layout/page'
import { Button, IconButton } from '@/components/ui/button'
import { ChoiceChips, Switch } from '@/components/ui/choice'
import { capitalize, formatDateRange, plural } from '@/lib/format'
import { weatherLabels } from '../items/labels'
import { useClosetData } from '../items/use-closet-data'
import { weatherIcons } from '../items/weather-icons'
import { DayCard } from './day-card'
import { GapsList } from './gaps-list'
import { LookDetail } from './look-detail'
import type { StylistSearch } from './stylist-context'
import { useStylistContext } from './stylist-context'

const weatherOptions = WEATHERS.map((weather) => ({
  value: weather,
  label: weatherLabels[weather],
  icon: weatherIcons[weather],
}))

export function StylistPage() {
  const data = useClosetData()
  const ctx = useStylistContext(data)
  const search = useSearch({ from: '/stylist' })
  const navigate = useNavigate({ from: '/stylist' })
  const thisWeek = startOfWeek(ctx.today)
  const weekStart = search.week ? startOfWeek(search.week) : thisWeek

  const update = (patch: Partial<StylistSearch>) =>
    void navigate({
      search: (previous) => {
        const next = { ...previous, ...patch }
        const week = next.week ? startOfWeek(next.week) : undefined
        return {
          week: week && week !== thisWeek ? week : undefined,
          day: next.day,
          wishlist: next.wishlist || undefined,
          weather: next.weather,
          seed: next.seed,
        }
      },
      replace: true,
    })

  const includeWishlist = search.wishlist ?? false
  const plan = useMemo(
    () =>
      planWeek(ctx, {
        weekStart,
        includeWishlist,
        weather: search.weather,
        seed: search.seed,
      }),
    [ctx, weekStart, includeWishlist, search.weather, search.seed],
  )
  const gaps = useMemo(() => [...plan.gaps, ...findGaps(ctx)], [plan.gaps, ctx])

  const dates = plan.days.map((day) => day.date)
  const selectedDate =
    search.day && dates.includes(search.day)
      ? search.day
      : dates.includes(ctx.today)
        ? ctx.today
        : weekStart
  const selected = plan.days.find((day) => day.date === selectedDate)
  const seasons = [...new Set(plan.days.map((day) => day.season))].map(capitalize)
  const empty = plan.days.filter((day) => !day.look).length
  const summary = [
    formatDateRange(weekStart, addDays(weekStart, 6)),
    search.weather ? `${weatherLabels[search.weather]} weather` : seasons.join(' into '),
    `planned from ${plural(plan.available, 'piece')}${includeWishlist ? ', wishlist included' : ' you own'}`,
  ].join(' · ')

  return (
    <Page
      bare
      width="full"
      actions={
        <Button
          size="sm"
          icon={Shuffle}
          onClick={() => update({ seed: Math.floor(Math.random() * 2 ** 31) + 1 })}
        >
          Shuffle week
        </Button>
      }
    >
      <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <p className="text-xs text-fg-muted">{summary}</p>
        <div className="ml-auto flex items-center gap-6">
          <div className="flex items-center gap-1">
            <IconButton
              icon={ChevronLeft}
              label="Previous week"
              onClick={() => update({ week: addDays(weekStart, -7), day: undefined })}
            />
            <Button
              size="sm"
              variant={weekStart === thisWeek ? 'primary' : 'secondary'}
              onClick={() => update({ week: undefined, day: undefined })}
            >
              This week
            </Button>
            <IconButton
              icon={ChevronRight}
              label="Next week"
              onClick={() => update({ week: addDays(weekStart, 7), day: undefined })}
            />
          </div>
          <ChoiceChips
            aria-label="Weather"
            options={weatherOptions}
            value={search.weather ?? null}
            onValueChange={(weather: Weather | null) => update({ weather: weather ?? undefined })}
          />
          <Switch
            label="Include wishlist"
            checked={includeWishlist}
            onCheckedChange={(wishlist) => update({ wishlist })}
          />
        </div>
      </div>

      {empty > 0 && !includeWishlist && (
        <div className="mb-6 flex items-center justify-between gap-6 border border-line px-4 py-3">
          <p className="text-xs text-fg-muted">
            The pieces you own can’t dress {plural(empty, 'day')} this week.
          </p>
          <Button size="sm" onClick={() => update({ wishlist: true })}>
            Plan with the wishlist
          </Button>
        </div>
      )}

      <div className="grid grid-cols-7 gap-4">
        {plan.days.map((day) => (
          <DayCard
            key={day.date}
            day={day}
            data={data}
            selected={day.date === selectedDate}
            today={ctx.today}
            onSelect={() => update({ day: day.date })}
          />
        ))}
      </div>

      {selected && (
        <LookDetail
          key={selected.look?.key ?? selected.date}
          day={selected}
          data={data}
          today={ctx.today}
        />
      )}

      <section className="mt-16 flex flex-col gap-4">
        <header className="flex items-baseline justify-between border-b border-fg pb-2">
          <h2 className="label-caps">Wardrobe gaps</h2>
          <span className="text-xs text-fg-muted">What would make the week work harder</span>
        </header>
        <GapsList gaps={gaps} data={data} />
      </section>
    </Page>
  )
}
