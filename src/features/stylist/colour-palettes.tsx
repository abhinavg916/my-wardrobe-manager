import { useSuspenseQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Layers, Search, WandSparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Category, Profile } from '#shared/model/schema.ts'
import type { Score } from '#shared/scores/score.ts'
import type { PalettePiece } from '#shared/scores/palette-score.ts'
import { palettePieces, paletteScore } from '#shared/scores/palette-score.ts'
import type {
  ColourPalette,
  OccasionGroup,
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
import { Button, IconButton } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/display'
import { profileQuery } from '@/lib/api/queries'
import { readOnly } from '@/lib/read-only'
import { FacetFilter } from '@/common/facet-filter'
import type { RequestValues } from '@/common/request-item-dialog'
import { useClosetData } from '@/common/closet-data'
import { copyPrompt } from '@/common/image-prompt'
import { ScoreBadge } from '@/common/score-badge'

const FIRST_PALETTES = 4

const slotLabels: Record<PaletteSlot, string> = {
  outerwear: 'Outerwear',
  upper: 'Upper',
  lower: 'Lower',
  footwear: 'Footwear',
}

function PaletteCard({
  palette,
  profile,
  score,
  owned,
  total,
  onBuild,
  find,
}: {
  palette: ColourPalette
  profile: Profile
  score: Score
  owned: number
  total: number
  onBuild?: () => void
  find?: { label: string; onClick: () => void }
}) {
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
            {PALETTE_SLOTS.map((slot) => (
              <span
                key={slot}
                className="h-11 bg-background"
                style={{ backgroundColor: palette.colours[slot]?.hex }}
              />
            ))}
          </div>
          <dl className="flex min-w-0 flex-1 flex-col gap-px py-px">
            {PALETTE_SLOTS.map((slot) => {
              const colour = palette.colours[slot]
              if (!colour)
                return (
                  <div key={slot} className="flex h-11 flex-col justify-center">
                    <dt className="text-xs leading-4 text-muted-foreground">{slotLabels[slot]}</dt>
                    <dd className="text-xs leading-5 text-muted-foreground">
                      No layer: too hot for one
                    </dd>
                  </div>
                )
              return (
                <div key={slot} className="flex h-11 items-center gap-3">
                  <div className="flex min-w-0 flex-1 flex-col">
                    <dt className="text-xs leading-4 text-muted-foreground">
                      {slotLabels[slot]}
                      <span className="text-muted-foreground"> · {colour.brand}</span>
                    </dt>
                    <dd className="truncate text-xs leading-5">{colour.name}</dd>
                  </div>
                  <dd className="shrink-0 font-mono text-xs text-muted-foreground uppercase select-all">
                    {colour.hex}
                  </dd>
                </div>
              )
            })}
          </dl>
        </div>
        <p className="text-muted-foreground">{palette.why}</p>
      </CardContent>
      {!readOnly && (onBuild || find) && (
        <CardFooter className="gap-1">
          <span className="mr-auto text-xs text-muted-foreground tabular-nums">
            {owned}/{total} in your closet
          </span>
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

export function usePaletteFilters() {
  const { items, categories } = useClosetData()
  const scores = useMemo(
    () =>
      new Map(
        COLOUR_PALETTES.map((palette) => [
          palette.id,
          paletteScore(palette, { items, categories }),
        ]),
      ),
    [items, categories],
  )
  const ranked = useMemo(
    () =>
      [...COLOUR_PALETTES].sort(
        (a, b) => (scores.get(b.id)?.value ?? 0) - (scores.get(a.id)?.value ?? 0),
      ),
    [scores],
  )
  const stylesOf = useMemo(
    () => new Map(COLOUR_PALETTES.map((palette) => [palette.id, paletteStyles(palette)])),
    [],
  )
  const [styles, setStyles] = useState<PaletteStyle[]>([])
  const [tones, setTones] = useState<PaletteTone[]>([])
  const [groups, setGroups] = useState<OccasionGroup[]>([])

  const isStyled = (palette: ColourPalette, style: PaletteStyle) =>
    stylesOf.get(palette.id)?.includes(style) ?? false
  const hasStyle = (palette: ColourPalette) =>
    styles.length === 0 || styles.some((style) => isStyled(palette, style))
  const hasTone = (palette: ColourPalette) =>
    tones.length === 0 || tones.some((tone) => palette.tones.includes(tone))
  const hasGroup = (palette: ColourPalette) =>
    groups.length === 0 || groups.includes(occasionGroup(palette))
  const matching = ranked.filter(
    (palette) => hasStyle(palette) && hasTone(palette) && hasGroup(palette),
  )

  const countWhere = (test: (palette: ColourPalette) => boolean) =>
    COLOUR_PALETTES.filter(test).length
  const styleOptions = PALETTE_STYLES.map((value) => ({
    value,
    label: PALETTE_STYLE_LABELS[value],
    hint: <StyleHint style={value} />,
    count: countWhere(
      (palette) => isStyled(palette, value) && hasTone(palette) && hasGroup(palette),
    ),
  })).filter((option) => option.count > 0 || styles.includes(option.value))
  const toneOptions = PALETTE_TONES.map((value) => ({
    value,
    label: PALETTE_TONE_LABELS[value],
    count: countWhere(
      (palette) => palette.tones.includes(value) && hasStyle(palette) && hasGroup(palette),
    ),
  })).filter((option) => option.count > 0 || tones.includes(option.value))
  const groupOptions = OCCASION_GROUPS.map((value) => ({
    value,
    label: OCCASION_GROUP_LABELS[value],
    hint: OCCASION_GROUP_HINTS[value],
    count: countWhere(
      (palette) => occasionGroup(palette) === value && hasStyle(palette) && hasTone(palette),
    ),
  })).filter((option) => option.count > 0 || groups.includes(option.value))

  return {
    scores,
    matching,
    filtered: styles.length > 0 || tones.length > 0 || groups.length > 0,
    styles,
    setStyles,
    tones,
    setTones,
    groups,
    setGroups,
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
      <FacetFilter
        label="Occasion"
        options={filters.groupOptions}
        value={filters.groups}
        onValueChange={filters.setGroups}
      />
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
  const { items, categories } = useClosetData()
  const navigate = useNavigate()
  const [showAll, setShowAll] = useState(false)
  const { matching, filtered, scores } = filters
  const shown = filtered || showAll ? matching : matching.slice(0, FIRST_PALETTES)

  return (
    <div className="flex flex-col gap-6">
      {shown.length > 0 ? (
        <div className="grid grid-cols-4 gap-4">
          {shown.map((palette) => {
            const pieces = palettePieces(palette, { items, categories })
            const found = pieces.flatMap((entry) => entry.item ?? [])
            const missing = pieces.find((entry) => !entry.item)
            return (
              <PaletteCard
                key={palette.id}
                palette={palette}
                profile={profile}
                score={scores.get(palette.id) ?? paletteScore(palette, { items, categories })}
                owned={found.length}
                total={pieces.length}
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
          })}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No combinations for these picks.</p>
      )}
      {!filtered && COLOUR_PALETTES.length > FIRST_PALETTES && (
        <div>
          <Button size="sm" variant="ghost" onClick={() => setShowAll((all) => !all)}>
            {showAll ? 'Fewer combinations' : `All ${COLOUR_PALETTES.length} combinations`}
          </Button>
        </div>
      )}
    </div>
  )
}
