import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, MapPin, Pencil, Replace, WandSparkles } from 'lucide-react'
import { toLocalIsoDate } from '#shared/calendar/dates.ts'
import type { Trip, TripDay, TripLook } from '#shared/model/schema.ts'
import type { Score } from '#shared/scores/score.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Button, buttonClasses, IconButton } from '@/components/ui/button'
import { tripsQuery } from '@/lib/api/queries'
import { readOnly } from '@/lib/read-only'
import { cn } from '@/lib/utils'
import { formatShortDate, formatWeekday } from '@/lib/format'
import type { ClosetData } from '@/common/closet-data'
import { useClosetData } from '@/common/closet-data'
import { OutfitCollage } from '@/common/outfit-collage'
import { outfitItems, outfitTitle } from '@/common/outfit-items'
import { copyPrompt } from '@/common/image-prompt'
import { formatScore, ScoreBadge } from '@/common/score-badge'
import { scoreTone } from '@/common/tones'
import { dayPrompt, idealPrompt, lookPrompt } from './look-prompt'
import type { TripDate } from './trip-utils'
import { lookAnchor, lookNote, lookOutfit, tripDays } from './trip-utils'
import type { TripScores } from './use-trip-scores'
import { useTripScores } from './use-trip-scores'
import type { TripUpgrades } from './use-trip-upgrades'
import { useTripUpgrades } from './use-trip-upgrades'
import { LookUpgradePanel } from './look-upgrade'
import type { IdealLookView } from './use-ideal-looks'
import {
  Badge,
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
  toneText,
} from '@/components/ui/display'
import { statusTones } from '@/common/labels'
import { useIdealLooks } from './use-ideal-looks'
import { DayDialog } from './day-dialog'
import { LookOutfitDialog } from './look-outfit-dialog'
import type { LookAt } from './trip-edits'
import { setLook, useChangeTrip } from './trip-edits'
import { LookNoteEditor } from './look-note'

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
    <DayView
      trip={trip}
      day={day}
      days={days}
      previous={days[index - 1]}
      next={days[index + 1]}
      back={back}
    />
  )
}

type DayViewProps = {
  trip: Trip
  day: TripDate
  days: readonly TripDate[]
  previous: TripDate | undefined
  next: TripDate | undefined
  back: ReactNode
}

function DayView({ trip, day, days, previous, next, back }: DayViewProps) {
  const data = useClosetData()
  const navigate = useNavigate()
  const scores = useTripScores(trip, data)
  const upgrades = useTripUpgrades(trip, data)
  const ideals = useIdealLooks(trip, data)
  const dayScore = scores.day(day.date)
  const tripId = trip.id
  const [editingDay, setEditingDay] = useState(false)
  const [picking, setPicking] = useState<LookAt | null>(null)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target
      if (target instanceof HTMLElement && target.closest('input, textarea, [role=combobox]'))
        return
      if (document.querySelector('[role=dialog]')) return
      const to =
        event.key === 'ArrowLeft' ? previous : event.key === 'ArrowRight' ? next : undefined
      if (to) {
        void navigate({
          to: '/trips/$tripId/$date',
          params: { tripId, date: to.date },
          replace: true,
        })
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [navigate, tripId, previous, next])
  const isToday = day.date === toLocalIsoDate()

  return (
    <Page
      width="full"
      title={`${formatWeekday(day.date)} ${formatShortDate(day.date)}`}
      subtitle={[trip.name, isToday && 'Today'].filter(Boolean).join(' · ')}
      leading={back}
      toolbar={<DayStrip trip={trip} days={days} current={day.date} scores={scores} />}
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
          {!readOnly && (
            <Button icon={Pencil} onClick={() => setEditingDay(true)}>
              Edit day
            </Button>
          )}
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
      <div className="flex flex-col">
        {day.rows.map((row, rowIndex) => (
          <section
            key={`${row.label ?? ''}-${rowIndex}`}
            className="flex flex-col gap-8 border-t py-10 first:border-t-0 first:pt-0"
          >
            <PartPlan row={row} />
            {row.looks.map((look, lookIndex) => (
              <LookComparison
                key={`${look.label}-${lookIndex}`}
                trip={trip}
                row={row}
                look={look}
                data={data}
                score={scores.look(look)}
                ideal={ideals(look)}
                upgrades={upgrades}
                onPick={() =>
                  setPicking({ row: trip.days.indexOf(row), look: row.looks.indexOf(look) })
                }
              />
            ))}
          </section>
        ))}
      </div>
      {!readOnly && (
        <>
          <DayDialog open={editingDay} trip={trip} date={day.date} onOpenChange={setEditingDay} />
          <LookOutfitDialog
            open={picking !== null}
            trip={trip}
            at={picking}
            data={data}
            onOpenChange={(open) => {
              if (!open) setPicking(null)
            }}
          />
        </>
      )}
    </Page>
  )
}

function DayStrip({
  trip,
  days,
  current,
  scores,
}: {
  trip: Trip
  days: readonly TripDate[]
  current: string
  scores: TripScores
}) {
  return (
    <nav aria-label="Days of the trip" className="flex flex-wrap gap-2">
      {days.map((entry) => {
        const score = scores.day(entry.date)
        const active = entry.date === current
        return (
          <Link
            key={entry.date}
            to="/trips/$tripId/$date"
            params={{ tripId: trip.id, date: entry.date }}
            replace
            aria-current={active ? 'page' : undefined}
            className={cn(buttonClasses('secondary', 'sm'), 'gap-2', active && 'bg-muted')}
          >
            {formatWeekday(entry.date)} {formatShortDate(entry.date)}
            {score && (
              <span className={cn('tabular-nums', toneText[scoreTone(score.value)])}>
                {formatScore(score.value)}
              </span>
            )}
          </Link>
        )
      })}
    </nav>
  )
}

function PartPlan({ row }: { row: TripDay }) {
  if (!row.places && !row.dressCode && !row.vibe) return null
  return (
    <div className="grid max-w-5xl grid-cols-[6rem_minmax(0,1fr)] gap-x-8">
      <span className="pt-0.5 text-sm font-medium text-muted-foreground">
        {row.label ?? 'All day'}
      </span>
      <div className="flex flex-col gap-1">
        {row.places && <p className="text-sm leading-6">{row.places}</p>}
        {(row.dressCode || row.vibe) && (
          <p className="text-xs leading-5 text-muted-foreground">
            {row.dressCode && <span className="text-foreground">{row.dressCode}</span>}
            {row.dressCode && row.vibe && ' · '}
            {row.vibe}
          </p>
        )}
      </div>
    </div>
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
  onPick: () => void
}

function LookComparison({
  trip,
  row,
  look,
  data,
  score,
  ideal,
  upgrades,
  onPick,
}: LookComparisonProps) {
  const lookName = [row.label !== look.label ? row.label : undefined, look.label]
    .filter(Boolean)
    .join(' · ')
  const namedByPart = row.looks.length === 1 && row.label === look.label
  return (
    <article id={lookAnchor(trip, row, look)} className="flex scroll-mt-6 flex-col gap-4">
      {!namedByPart && <h3 className="font-heading text-base font-medium">{look.label}</h3>}
      <div className="grid grid-cols-2 items-start gap-6">
        <ClosetLook
          trip={trip}
          row={row}
          look={look}
          data={data}
          score={score}
          upgrades={upgrades}
          lookName={lookName}
          onPick={onPick}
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
    <CardHeader>
      <CardTitle>{title}</CardTitle>
      <CardAction className="flex items-center gap-2">{children}</CardAction>
    </CardHeader>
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
    <Card>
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
      <CardContent className="flex flex-col gap-4">
        {pieces.length > 0 ? (
          <ul className="flex flex-col divide-y">
            {pieces.map((piece, index) => {
              const colour = piece.colors[0]
              return (
                <li key={`${piece.name}-${index}`} className="flex items-center gap-4 py-2">
                  <span
                    aria-hidden
                    className="size-10 shrink-0 rounded-md border"
                    style={{ backgroundColor: colour?.hex }}
                  />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate">{piece.name}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {piece.brand}
                      {piece.materials.length > 0 && ` · ${piece.materials.join(', ')}`}
                    </span>
                  </div>
                  {colour?.hex && (
                    <span className="shrink-0 font-mono text-xs text-muted-foreground uppercase select-all">
                      {colour.hex}
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="text-muted-foreground">No stylist’s pick for this look yet.</p>
        )}
        {look.ideal?.notes && <p className="text-muted-foreground">{look.ideal.notes}</p>}
      </CardContent>
    </Card>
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
  onPick: () => void
}

function ClosetLook({ trip, row, look, data, score, upgrades, lookName, onPick }: ClosetLookProps) {
  const outfit = lookOutfit(look.outfitId, data)
  const items = outfit ? outfitItems(outfit, data) : []
  const upgrade = upgrades.of(look)
  const changeTrip = useChangeTrip()
  const [editingNote, setEditingNote] = useState(false)
  const at = { row: trip.days.indexOf(row), look: row.looks.indexOf(look) }
  return (
    <div className="flex flex-col gap-4">
      <Card>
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
        <CardContent className="grid grid-cols-[13rem_minmax(0,1fr)] gap-5">
          {outfit ? (
            <Link
              to="/outfits/$outfitId"
              params={{ outfitId: outfit.id }}
              aria-label={outfitTitle(outfit)}
              className="block rounded-lg"
            >
              <OutfitCollage items={items} className="aspect-[4/5]" />
            </Link>
          ) : (
            <div className="flex aspect-[4/5] flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-muted-foreground/40 text-muted-foreground">
              No outfit yet
              {!readOnly && (
                <Button size="sm" onClick={onPick}>
                  Pick an outfit
                </Button>
              )}
            </div>
          )}
          <div className="flex min-w-0 flex-col gap-3">
            {items.length > 0 && (
              <ul className="flex flex-col divide-y">
                {items.map((item) => (
                  <li key={item.id} className="flex items-center gap-2 py-1.5">
                    <Link
                      to="/items/$itemId"
                      params={{ itemId: item.id }}
                      title={item.name}
                      className="min-w-0 truncate underline-offset-4 hover:underline"
                    >
                      {item.name}
                    </Link>
                    {item.status === 'wishlist' && (
                      <Badge tone={statusTones.wishlist} className="shrink-0">
                        Wishlist
                      </Badge>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {editingNote ? (
              <LookNoteEditor
                note={look.notes ?? ''}
                written={lookNote(outfit?.itemIds ?? [], score, data)}
                onSave={(notes) => {
                  changeTrip(
                    trip,
                    setLook(trip, at, { notes: notes || undefined }),
                    notes ? 'Note saved' : 'Note removed',
                  )
                  setEditingNote(false)
                }}
                onCancel={() => setEditingNote(false)}
              />
            ) : (
              look.notes && <p className="text-muted-foreground">{look.notes}</p>
            )}
            {!readOnly && !editingNote && (
              <div className="mt-auto flex flex-wrap gap-2">
                {outfit && (
                  <Button size="sm" variant="ghost" icon={Replace} onClick={onPick}>
                    Change outfit
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  icon={Pencil}
                  onClick={() => setEditingNote(true)}
                >
                  {look.notes ? 'Edit note' : 'Add a note'}
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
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
