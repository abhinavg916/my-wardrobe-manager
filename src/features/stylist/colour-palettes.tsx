import { useSuspenseQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { CircleDashed, Layers, Search, Shirt, WandSparkles } from 'lucide-react'
import type { ReactNode } from 'react'
import { useMemo, useState } from 'react'
import type { Category, Profile, Weather } from '#shared/model/schema.ts'
import { toLocalIsoDate } from '#shared/calendar/dates.ts'
import { seasonOf } from '#shared/calendar/seasons.ts'
import type { Score } from '#shared/scores/score.ts'
import type { PalettePiece } from '#shared/scores/palette-score.ts'
import { palettePieces, paletteScore } from '#shared/scores/palette-score.ts'
import type {
  ColourPalette,
  OccasionGroup,
  PaletteColour,
  PaletteSlot,
  PaletteStyle,
  PaletteTone,
} from '#shared/wardrobe/colour-palettes.ts'
import {
  COLOUR_PALETTES,
  OCCASION_GROUPS,
  OCCASION_GROUP_HINTS,
  OCCASION_GROUP_LABELS,
  PALETTE_SLOTS,
  PALETTE_STYLES,
  PALETTE_STYLE_LABELS,
  PALETTE_STYLE_NOTES,
  PALETTE_TONES,
  PALETTE_TONE_LABELS,
  occasionGroup,
  paletteStyles,
} from '#shared/wardrobe/colour-palettes.ts'
import { palettePrompt } from '#shared/wardrobe/palette-prompt.ts'
import { SEASON_WEATHER, paletteInWeather } from '#shared/wardrobe/palette-weather.ts'
import { Button, IconButton } from '@/components/ui/button'
import { Chip, SegmentedControl } from '@/components/ui/choice'
import { Select } from '@/components/ui/select'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  toneText,
} from '@/components/ui/display'
import { profileQuery } from '@/lib/api/queries'
import { readOnly } from '@/lib/read-only'
import { FacetFilter } from '@/common/facet-filter'
import type { RequestValues } from '@/common/request-item-dialog'
import { useClosetData } from '@/common/closet-data'
import { copyPrompt } from '@/common/image-prompt'
import { ScoreBadge } from '@/common/score-badge'
import { statusTones } from '@/common/labels'
import { weatherIcons } from '@/common/weather-icons'

const FIRST_PER_SHELF = 4

const slotLabels: Record<PaletteSlot, string> = {
  outerwear: 'Outerwear',
  upper: 'Upper',
  lower: 'Lower',
  footwear: 'Footwear',
}

type WeatherChoice = Weather | 'any'

const WEATHER_OPTIONS: { value: WeatherChoice; label: string; icon?: ReactNode }[] = [
  { value: 'hot', label: 'Hot day', icon: weatherIcons.hot },
  { value: 'mild', label: 'Mild day', icon: weatherIcons.mild },
  { value: 'cold', label: 'Cold day', icon: weatherIcons.cold },
  { value: 'rainy', label: 'Rainy day', icon: weatherIcons.rainy },
  { value: 'any', label: 'Any weather', icon: <CircleDashed size={15} /> },
]

const owns = (piece: PalettePiece) => piece.item !== undefined && piece.item.status !== 'wishlist'

function PieceSource({ piece }: { piece: PalettePiece }) {
  if (!piece.item) return piece.colour.brand
  if (piece.item.status === 'wishlist')
    return <span className={toneText[statusTones.wishlist]}>On your wishlist</span>
  return <span className="text-foreground">In your closet</span>
}

function PaletteCard({
  palette,
  profile,
  score,
  pieces,
  offInHeat,
  onBuild,
  find,
}: {
  palette: ColourPalette
  profile: Profile
  score: Score
  pieces: readonly PalettePiece[]
  offInHeat?: PaletteColour
  onBuild?: () => void
  find?: { label: string; onClick: () => void }
}) {
  const bySlot = new Map(pieces.map((piece) => [piece.slot, piece]))
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="truncate">{palette.name}</CardTitle>
        <CardDescription>{palette.occasion}</CardDescription>
        <CardAction className="flex items-center gap-2">
          <ScoreBadge score={score} label="Palette score" subject={palette.name} />
          <IconButton
            icon={WandSparkles}
            size="sm"
            label={`Copy an image prompt for ${palette.name}`}
            title="Copy an image prompt for ChatGPT"
            onClick={() =>
              void copyPrompt(
                palettePrompt(palette, profile),
                'Image prompt copied',
                'Paste it into ChatGPT to see this combination on you.',
              )
            }
          />
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex gap-3">
          <div
            aria-hidden
            className="flex w-14 shrink-0 flex-col gap-px overflow-hidden rounded-lg bg-border ring-1 ring-foreground/10"
          >
            {PALETTE_SLOTS.map((slot) => {
              const piece = bySlot.get(slot)
              return piece ? (
                <span key={slot} className="h-11" style={{ backgroundColor: piece.colour.hex }} />
              ) : (
                <span key={slot} className="h-11 bg-background p-1.5">
                  <span className="block size-full rounded-md border border-dashed border-muted-foreground/40" />
                </span>
              )
            })}
          </div>
          <dl className="flex min-w-0 flex-1 flex-col gap-px py-px">
            {PALETTE_SLOTS.map((slot) => {
              const piece = bySlot.get(slot)
              if (!piece)
                return (
                  <div key={slot} className="flex h-11 flex-col justify-center">
                    <dt className="text-xs leading-4 text-muted-foreground">{slotLabels[slot]}</dt>
                    <dd className="truncate text-xs leading-5 text-muted-foreground">
                      {offInHeat
                        ? `${offInHeat.name}: off in the heat`
                        : 'No layer: too hot for one'}
                    </dd>
                  </div>
                )
              return (
                <div key={slot} className="flex h-11 items-center gap-3">
                  <div className="flex min-w-0 flex-1 flex-col">
                    <dt className="truncate text-xs leading-4 text-muted-foreground">
                      {slotLabels[slot]} · <PieceSource piece={piece} />
                    </dt>
                    <dd className="truncate text-xs leading-5">{piece.colour.name}</dd>
                  </div>
                  <dd className="shrink-0 font-mono text-xs text-muted-foreground uppercase select-all">
                    {piece.colour.hex}
                  </dd>
                </div>
              )
            })}
          </dl>
        </div>
        <p className="text-muted-foreground">{palette.why}</p>
      </CardContent>
      {!readOnly && (onBuild || find) && (
        <CardFooter className="justify-end gap-1">
          {onBuild && (
            <Button size="sm" variant="ghost" icon={Layers} onClick={onBuild}>
              Build
            </Button>
          )}
          {find && (
            <Button
              size="sm"
              variant="ghost"
              icon={Search}
              title={`Ask Claude to find: ${find.label}`}
              onClick={find.onClick}
            >
              Find
            </Button>
          )}
        </CardFooter>
      )}
    </Card>
  )
}

function StyleHint({ style }: { style: PaletteStyle }) {
  const note = PALETTE_STYLE_NOTES[style]
  const rows = [
    ['Looks', note.looks],
    ['Emphasis', note.emphasis],
    ['Wear for', note.when],
  ] as const
  return (
    <div className="flex flex-col gap-2 py-1 font-normal">
      <p className="leading-5">{note.meaning}</p>
      <dl className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-2 gap-y-1 leading-4">
        {rows.map(([label, text]) => (
          <div key={label} className="contents">
            <dt className="text-xs text-background/60">{label}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export type RequestHandler = (initial: RequestValues) => void

type OccasionTab = OccasionGroup | 'all'

export function usePaletteFilters() {
  const { items, categories } = useClosetData()
  const [weather, setWeather] = useState<WeatherChoice>(
    () => SEASON_WEATHER[seasonOf(toLocalIsoDate())],
  )
  const details = useMemo(() => {
    const closet = { items, categories }
    return new Map(
      COLOUR_PALETTES.flatMap((curated) => {
        const worn = weather === 'any' ? { palette: curated } : paletteInWeather(curated, weather)
        if (!worn) return []
        const { palette } = worn
        return [
          [
            palette.id,
            {
              ...worn,
              score: paletteScore(palette, closet, weather === 'any' ? undefined : weather),
              pieces: palettePieces(palette, closet),
              styles: paletteStyles(palette),
            },
          ] as const,
        ]
      }),
    )
  }, [items, categories, weather])
  const palettes = useMemo(() => [...details.values()].map((entry) => entry.palette), [details])
  const ranked = useMemo(
    () =>
      [...palettes].sort(
        (a, b) => (details.get(b.id)?.score.value ?? 0) - (details.get(a.id)?.score.value ?? 0),
      ),
    [palettes, details],
  )
  const [styles, setStyles] = useState<PaletteStyle[]>([])
  const [tones, setTones] = useState<PaletteTone[]>([])
  const [group, setGroup] = useState<OccasionGroup>()
  const [readyOnly, setReadyOnly] = useState(false)

  const isStyled = (palette: ColourPalette, style: PaletteStyle) =>
    details.get(palette.id)?.styles.includes(style) ?? false
  const isReady = (palette: ColourPalette) => details.get(palette.id)?.pieces.every(owns) ?? false
  const hasStyle = (palette: ColourPalette) =>
    styles.length === 0 || styles.some((style) => isStyled(palette, style))
  const hasTone = (palette: ColourPalette) =>
    tones.length === 0 || tones.some((tone) => palette.tones.includes(tone))
  const hasGroup = (palette: ColourPalette) =>
    group === undefined || occasionGroup(palette) === group
  const hasReady = (palette: ColourPalette) => !readyOnly || isReady(palette)
  const matching = ranked.filter(
    (palette) => hasStyle(palette) && hasTone(palette) && hasGroup(palette) && hasReady(palette),
  )

  const countWhere = (test: (palette: ColourPalette) => boolean) => palettes.filter(test).length
  const styleOptions = PALETTE_STYLES.map((value) => ({
    value,
    label: PALETTE_STYLE_LABELS[value],
    hint: <StyleHint style={value} />,
    count: countWhere(
      (palette) =>
        isStyled(palette, value) && hasTone(palette) && hasGroup(palette) && hasReady(palette),
    ),
  })).filter((option) => option.count > 0 || styles.includes(option.value))
  const toneOptions = PALETTE_TONES.map((value) => ({
    value,
    label: PALETTE_TONE_LABELS[value],
    count: countWhere(
      (palette) =>
        palette.tones.includes(value) &&
        hasStyle(palette) &&
        hasGroup(palette) &&
        hasReady(palette),
    ),
  })).filter((option) => option.count > 0 || tones.includes(option.value))
  const unscoped = (palette: ColourPalette) =>
    hasStyle(palette) && hasTone(palette) && hasReady(palette)
  const groupOptions: { value: OccasionTab; label: string; count: number }[] = [
    { value: 'all', label: 'All', count: countWhere(unscoped) },
    ...OCCASION_GROUPS.map((value) => ({
      value,
      label: OCCASION_GROUP_LABELS[value],
      count: countWhere((palette) => occasionGroup(palette) === value && unscoped(palette)),
    })).filter((option) => option.count > 0 || option.value === group),
  ]
  const readyCount = countWhere(
    (palette) => isReady(palette) && hasStyle(palette) && hasTone(palette) && hasGroup(palette),
  )

  return {
    details,
    matching,
    weather,
    setWeather,
    styles,
    setStyles,
    tones,
    setTones,
    group,
    setGroup,
    readyOnly,
    setReadyOnly,
    readyCount,
    styleOptions,
    toneOptions,
    groupOptions,
  }
}

export type PaletteFilterState = ReturnType<typeof usePaletteFilters>

export function PaletteFilters({ filters }: { filters: PaletteFilterState }) {
  return (
    <div className="flex items-center gap-1">
      <FacetFilter
        label="Style"
        options={filters.styleOptions}
        value={filters.styles}
        onValueChange={filters.setStyles}
      />
      <FacetFilter
        label="Colour"
        options={filters.toneOptions}
        value={filters.tones}
        onValueChange={filters.setTones}
      />
      <Select
        options={WEATHER_OPTIONS}
        value={filters.weather}
        onValueChange={(next) => {
          if (next) filters.setWeather(next)
        }}
      />
    </div>
  )
}

export function PaletteOccasions({ filters }: { filters: PaletteFilterState }) {
  return (
    <div className="flex items-center justify-between gap-6">
      <SegmentedControl
        aria-label="Occasion"
        options={filters.groupOptions}
        value={filters.group ?? 'all'}
        onValueChange={(next) => filters.setGroup(next === 'all' ? undefined : next)}
      />
      {(filters.readyCount > 0 || filters.readyOnly) && (
        <Chip
          pressed={filters.readyOnly}
          icon={<Shirt />}
          title="Every piece is already in your closet"
          onClick={() => filters.setReadyOnly((ready) => !ready)}
        >
          Ready to wear
          <span className="tabular-nums opacity-60">{filters.readyCount}</span>
        </Chip>
      )}
    </div>
  )
}

function requestFor(
  palette: ColourPalette,
  missing: PalettePiece,
  pieces: readonly PalettePiece[],
  categories: readonly Category[],
): RequestValues {
  const category = categories.find((entry) => missing.categoryNames.includes(entry.name))
  return {
    text: `${missing.colour.name}, close to ${missing.colour.hex}, for ${palette.occasion} (the “${palette.name}” combination). ${missing.colour.brand} is a good place to start.`,
    filters: {
      categoryId: category?.id,
      colors: [missing.colour.family],
      pairsWith: pieces.flatMap((entry) => (entry.item ? [entry.item.id] : [])),
    },
  }
}

export function ColourPalettes({
  filters,
  onRequest,
}: {
  filters: PaletteFilterState
  onRequest: RequestHandler
}) {
  const { data: profile } = useSuspenseQuery(profileQuery)
  const { categories } = useClosetData()
  const navigate = useNavigate()
  const { matching, details, group, setGroup } = filters
  const shelves = group
    ? [{ group, palettes: matching }]
    : OCCASION_GROUPS.map((entry) => ({
        group: entry,
        palettes: matching.filter((palette) => occasionGroup(palette) === entry),
      })).filter((shelf) => shelf.palettes.length > 0)

  const card = (palette: ColourPalette) => {
    const pieces = details.get(palette.id)?.pieces ?? []
    const found = pieces.flatMap((entry) => entry.item ?? [])
    const missing = pieces.find((entry) => !entry.item)
    const entry = details.get(palette.id)
    if (!entry) return null
    return (
      <PaletteCard
        key={palette.id}
        palette={palette}
        profile={profile}
        score={entry.score}
        pieces={pieces}
        offInHeat={entry.offInHeat}
        onBuild={
          found.length >= 2
            ? () =>
                void navigate({
                  to: '/outfits/new',
                  search: { item: found.map((item) => item.id) },
                })
            : undefined
        }
        find={
          missing && {
            label: missing.colour.name,
            onClick: () => onRequest(requestFor(palette, missing, pieces, categories)),
          }
        }
      />
    )
  }

  if (matching.length === 0)
    return <p className="text-sm text-muted-foreground">No combinations for these picks.</p>

  return (
    <div className="flex flex-col gap-12">
      {shelves.map((shelf) => (
        <section key={shelf.group} className="flex flex-col gap-4">
          {!group && (
            <header className="flex items-center gap-6">
              <h2 className="flex min-w-0 items-baseline gap-2">
                <span className="font-heading text-base font-medium">
                  {OCCASION_GROUP_LABELS[shelf.group]}
                </span>
                <span className="truncate text-sm text-muted-foreground">
                  <span className="tabular-nums">{shelf.palettes.length}</span> ·{' '}
                  {OCCASION_GROUP_HINTS[shelf.group]}
                </span>
              </h2>
              {shelf.palettes.length > FIRST_PER_SHELF && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="ml-auto"
                  onClick={(event) => {
                    event.currentTarget.closest('main')?.scrollTo({ top: 0 })
                    setGroup(shelf.group)
                  }}
                >
                  All {shelf.palettes.length}
                </Button>
              )}
            </header>
          )}
          <div className="grid grid-cols-4 gap-4">
            {(group ? shelf.palettes : shelf.palettes.slice(0, FIRST_PER_SHELF)).map(card)}
          </div>
        </section>
      ))}
    </div>
  )
}
