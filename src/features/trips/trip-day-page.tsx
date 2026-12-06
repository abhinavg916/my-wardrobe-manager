import type { ReactNode } from 'react'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, ChevronLeft, ChevronRight, MapPin, WandSparkles } from 'lucide-react'
import type { Trip, TripDay, TripLook } from '#shared/model/schema.ts'
import type { Score } from '#shared/scores/score.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Button, buttonClasses, IconButton } from '@/components/ui/button'
import { tripsQuery } from '@/lib/api/queries'
import { cn } from '@/lib/utils'
import { formatShortDate, formatWeekday, plural } from '@/lib/format'
import type { ClosetData } from '@/common/closet-data'
import { useClosetData } from '@/common/closet-data'
import { OutfitCollage } from '@/common/outfit-collage'
import { outfitItems, outfitTitle } from '@/common/outfit-items'
import { copyPrompt } from '@/common/image-prompt'
import { ScoreBadge } from '@/common/score-badge'
import { dayPrompt, idealPrompt, lookPrompt } from './look-prompt'
import type { TripDate } from './trip-utils'
import { lookOutfit, tripDays } from './trip-utils'
import { useTripScores } from './use-trip-scores'
import type { TripUpgrades } from './use-trip-upgrades'
import { useTripUpgrades } from './use-trip-upgrades'
import { LookUpgradePanel } from './look-upgrade'
import type { IdealLookView } from './use-ideal-looks'
import { useIdealLooks } from './use-ideal-looks'

export function TripDayPage({ tripId, date }: { tripId: string; date: string }) {
  const navigate = useNavigate()
  const { data: trips } = useSuspenseQuery(tripsQuery)
  const trip = trips.find((entry) => entry.id === tripId)
  const days = trip ? tripDays(trip) : []
  const index = days.findIndex((day) => day.date === date)
  const day = days[index]
  const back = (
    <IconButton
      icon={ArrowLeft}
      label={trip ? `Back to ${trip.name}` : 'All trips'}
      onClick={() =>
        void (trip
          ? navigate({ to: '/trips/$tripId', params: { tripId } })
          : navigate({ to: '/trips' }))
      }
    />
  )

  if (!trip || !day) {
    return (
      <Page title="Day not found" leading={back}>
        <EmptyState
          icon={MapPin}
          title="Day not found"
          description="This date isn't part of the trip."
          action={
            <Link to="/trips" className={buttonClasses('secondary')}>
              All trips
            </Link>
          }
        />
      </Page>
    )
  }

  return (
    <DayView trip={trip} day={day} previous={days[index - 1]} next={days[index + 1]} back={back} />
  )
}

type DayViewProps = {
  trip: Trip
  day: TripDate
  previous: TripDate | undefined
  next: TripDate | undefined
  back: ReactNode
}

function DayView({ trip, day, previous, next, back }: DayViewProps) {
  const data = useClosetData()
  const navigate = useNavigate()
  const scores = useTripScores(trip, data)
  const upgrades = useTripUpgrades(trip, data)
  const ideals = useIdealLooks(trip, data)
  const dayScore = scores.day(day.date)
  const tripId = trip.id
  const go = (target: string) =>
    void navigate({ to: '/trips/$tripId/$date', params: { tripId, date: target } })
  const dressCodes = [...new Set(day.rows.flatMap((row) => (row.dressCode ? [row.dressCode] : [])))]

  return (
    <Page
      width="full"
      title={`${formatWeekday(day.date)} ${formatShortDate(day.date)}`}
      subtitle={[trip.name, ...dressCodes, plural(day.looks.length, 'look')].join(' · ')}
      leading={back}
      actions={
        <>
          {dayScore && (
            <span className="mr-4 flex items-baseline gap-3">
              <span className="text-sm font-medium text-muted-foreground">Day score</span>
              <ScoreBadge
                score={dayScore}
                label="Day score"
                subject={`${trip.name} · ${formatWeekday(day.date)} ${formatShortDate(day.date)}`}
                size="lg"
              />
            </span>
          )}
          <IconButton
            icon={ChevronLeft}
            variant="secondary"
            label="Previous day"
            title="Previous day"
            disabled={!previous}
            onClick={() => previous && go(previous.date)}
          />
          <IconButton
            icon={ChevronRight}
            variant="secondary"
            label="Next day"
            title="Next day"
            disabled={!next}
            onClick={() => next && go(next.date)}
          />
          <Button
            icon={WandSparkles}
            onClick={() =>
              void copyPrompt(
                dayPrompt(trip, day, data),
                'Day prompt copied',
                'Paste it into ChatGPT to picture this day’s looks beside the stylist’s picks.',
              )
            }
          >
            Copy day prompt
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-14">
        <DayHighlights rows={day.rows} />
        <section className="flex flex-col gap-8">
          <header className="flex items-baseline justify-between border-b border-foreground pb-2">
            <h2 className="font-heading text-base font-medium">Looks</h2>
            <span className="text-xs text-muted-foreground">
              From your closet, beside a top stylist’s pick with no budget
            </span>
          </header>
          {day.looks.map(({ row, look }, lookIndex) => (
            <LookComparison
              key={`${row.label ?? ''}-${look.label}-${lookIndex}`}
              trip={trip}
              row={row}
              look={look}
              data={data}
              score={scores.look(look)}
              ideal={ideals(look)}
              upgrades={upgrades}
            />
          ))}
        </section>
      </div>
    </Page>
  )
}

function DayHighlights({ rows }: { rows: readonly TripDay[] }) {
  const shown = rows.filter((row) => row.places || row.dressCode || row.vibe)
  if (shown.length === 0) return null
  return (
    <section className="flex flex-col gap-5">
      <header className="border-b border-foreground pb-2">
        <h2 className="font-heading text-base font-medium">The day</h2>
      </header>
      <dl className="grid max-w-5xl grid-cols-[6rem_minmax(0,1fr)] gap-x-8 gap-y-5">
        {shown.map((row, index) => (
          <div key={`${row.label ?? ''}-${index}`} className="contents">
            <dt className="text-sm font-medium pt-0.5 text-muted-foreground">
              {row.label ?? 'All day'}
            </dt>
            <dd className="flex flex-col gap-1">
              {row.places && <p className="text-sm leading-6">{row.places}</p>}
              {(row.dressCode || row.vibe) && (
                <p className="text-xs leading-5 text-muted-foreground">
                  {row.dressCode && <span className="text-foreground">{row.dressCode}</span>}
                  {row.dressCode && row.vibe && ' · '}
                  {row.vibe}
                </p>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

type LookComparisonProps = {
  trip: Trip
  row: TripDay
  look: TripLook
  data: ClosetData
  score: Score | undefined
  ideal: IdealLookView | undefined
  upgrades: TripUpgrades
}

function LookComparison({ trip, row, look, data, score, ideal, upgrades }: LookComparisonProps) {
  const lookName = [row.label !== look.label ? row.label : undefined, look.label]
    .filter(Boolean)
    .join(' · ')
  return (
    <article className="flex flex-col gap-5 border-t border-border pt-8 first-of-type:border-t-0 first-of-type:pt-0">
      <h3 className="text-[15px] leading-6">{lookName}</h3>
      <div className="grid grid-cols-2 gap-14">
        <ClosetLook
          trip={trip}
          row={row}
          look={look}
          data={data}
          score={score}
          upgrades={upgrades}
          lookName={lookName}
        />
        <StylistLook
          trip={trip}
          row={row}
          look={look}
          data={data}
          ideal={ideal}
          lookName={lookName}
        />
      </div>
    </article>
  )
}

function SideHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex items-center gap-3 border-b border-border pb-2">
      <span className="text-sm font-medium">{title}</span>
      <span className="ml-auto" />
      {children}
    </div>
  )
}

function StylistLook({
  trip,
  row,
  look,
  data,
  ideal,
  lookName,
}: {
  trip: Trip
  row: TripDay
  look: TripLook
  data: ClosetData
  ideal: IdealLookView | undefined
  lookName: string
}) {
  const pieces = look.ideal?.pieces ?? []
  return (
    <div className="flex flex-col gap-4">
      <SideHeader title="Stylist’s pick">
        {ideal && <ScoreBadge score={ideal.score} label="Stylist’s pick" subject={lookName} />}
        {ideal && (
          <IconButton
            icon={WandSparkles}
            size="sm"
            label={`Copy an image prompt for the stylist’s ${look.label} look`}
            title="Copy an image prompt for ChatGPT"
            onClick={() =>
              void copyPrompt(
                idealPrompt({ trip, day: row, look, items: ideal.items, data }),
                'Image prompt copied',
                'Paste it into ChatGPT to picture the stylist’s pick.',
              )
            }
          />
        )}
      </SideHeader>
      {pieces.length > 0 ? (
        <ul className="flex flex-col divide-y divide-border border-b border-border">
          {pieces.map((piece, index) => {
            const colour = piece.colors[0]
            return (
              <li key={`${piece.name}-${index}`} className="flex items-center gap-4 py-2">
                <span
                  aria-hidden
                  className="size-10 shrink-0 border border-border"
                  style={{ backgroundColor: colour?.hex }}
                />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[13px] leading-4">{piece.name}</span>
                  <span className="truncate text-[11px] leading-4 text-muted-foreground">
                    {piece.brand}
                    {piece.materials.length > 0 && ` · ${piece.materials.join(', ')}`}
                  </span>
                </div>
                {colour?.hex && (
                  <span className="shrink-0 text-[11px] text-muted-foreground uppercase tabular-nums select-all">
                    {colour.hex}
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="text-xs text-muted-foreground">No stylist’s pick for this look yet.</p>
      )}
      {look.ideal?.notes && (
        <p className="text-xs leading-5 text-muted-foreground">{look.ideal.notes}</p>
      )}
    </div>
  )
}

type ClosetLookProps = {
  trip: Trip
  row: TripDay
  look: TripLook
  data: ClosetData
  score: Score | undefined
  upgrades: TripUpgrades
  lookName: string
}

function ClosetLook({ trip, row, look, data, score, upgrades, lookName }: ClosetLookProps) {
  const outfit = lookOutfit(look.outfitId, data)
  const items = outfit ? outfitItems(outfit, data) : []
  const upgrade = upgrades.of(look)
  return (
    <div className="flex flex-col gap-4">
      <SideHeader title="From your closet">
        {score && <ScoreBadge score={score} label="Look score" subject={lookName} />}
        {outfit && (
          <IconButton
            icon={WandSparkles}
            size="sm"
            label={`Copy an image prompt for ${look.label}`}
            title="Copy an image prompt for ChatGPT"
            onClick={() =>
              void copyPrompt(
                lookPrompt({ trip, day: row, look, outfit, data }),
                'Image prompt copied',
                'Paste it into ChatGPT to picture this look.',
              )
            }
          />
        )}
      </SideHeader>
      <div className="grid grid-cols-[13rem_minmax(0,1fr)] gap-5">
        {outfit ? (
          <Link
            to="/outfits/$outfitId"
            params={{ outfitId: outfit.id }}
            aria-label={outfitTitle(outfit)}
            className="group block outline-offset-4"
          >
            <OutfitCollage
              items={items}
              className="aspect-[4/5] outline-1 outline-transparent transition-[outline-color] group-hover:outline-foreground"
            />
          </Link>
        ) : (
          <div className="grid aspect-[4/5] place-items-center border border-dashed border-muted-foreground/40 text-xs text-muted-foreground">
            No outfit picked
          </div>
        )}
        <div className="flex min-w-0 flex-col gap-3">
          {items.length > 0 && (
            <ul className="flex flex-col divide-y divide-border border-b border-border">
              {items.map((item) => (
                <li key={item.id}>
                  <Link
                    to="/items/$itemId"
                    params={{ itemId: item.id }}
                    title={
                      item.status === 'wishlist' ? `${item.name} (on the wishlist)` : item.name
                    }
                    className={cn(
                      'block truncate py-1.5 text-[13px] leading-4 hover:underline',
                      item.status === 'wishlist' ? 'text-muted-foreground' : 'text-foreground',
                    )}
                  >
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {look.notes && <p className="text-xs leading-5 text-muted-foreground">{look.notes}</p>}
        </div>
      </div>
      {upgrade && (
        <LookUpgradePanel
          upgrade={upgrade}
          current={items}
          subject={lookName}
          data={data}
          onApply={() => upgrades.apply([look])}
        />
      )}
    </div>
  )
}
