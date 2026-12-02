import { useSuspenseQuery } from '@tanstack/react-query'
import { WandSparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Profile } from '#shared/model/schema.ts'
import type { Score } from '#shared/scores/score.ts'
import { paletteScore } from '#shared/scores/palette-score.ts'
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
import { ChipGroup, ChoiceChips } from '@/components/ui/choice'
import { profileQuery } from '@/lib/api/queries'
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
}: {
  palette: ColourPalette
  profile: Profile
  score: Score
}) {
  return (
    <article className="flex flex-col gap-4">
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="truncate text-[13px] font-medium tracking-[0.14em] uppercase">
            {palette.name}
          </h3>
          <span className="text-[10px] tracking-[0.14em] text-fg-subtle uppercase">
            {palette.occasion}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-3">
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
        </div>
      </header>
      <div className="flex gap-4">
        <div aria-hidden className="flex w-14 shrink-0 flex-col gap-px border border-line bg-line">
          {PALETTE_SLOTS.map((slot) => (
            <span
              key={slot}
              className="h-11 bg-canvas"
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
                  <dt className="text-[10px] leading-4 tracking-[0.14em] text-fg-subtle uppercase">
                    {slotLabels[slot]}
                  </dt>
                  <dd className="text-xs leading-5 text-fg-muted">No layer: too hot for one</dd>
                </div>
              )
            return (
              <div key={slot} className="flex h-11 items-center gap-3">
                <div className="flex min-w-0 flex-1 flex-col">
                  <dt className="text-[10px] leading-4 tracking-[0.14em] text-fg-subtle uppercase">
                    {slotLabels[slot]}
                    <span className="text-fg-muted"> · {colour.brand}</span>
                  </dt>
                  <dd className="truncate text-xs leading-5">{colour.name}</dd>
                </div>
                <dd className="shrink-0 text-[11px] text-fg-muted uppercase tabular-nums select-all">
                  {colour.hex}
                </dd>
              </div>
            )
          })}
        </dl>
      </div>
      <p className="text-xs leading-5 text-fg-muted">{palette.why}</p>
    </article>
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
            <dt className="text-[10px] tracking-[0.14em] text-canvas/60 uppercase">{label}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

const filterLabel = 'text-[10px] leading-8 tracking-[0.14em] text-fg-subtle uppercase'

export function ColourPalettes() {
  const { data: profile } = useSuspenseQuery(profileQuery)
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
  const [tone, setTone] = useState<PaletteTone | null>(null)
  const [groups, setGroups] = useState<OccasionGroup[]>([])
  const [showAll, setShowAll] = useState(false)

  const isStyled = (palette: ColourPalette, style: PaletteStyle) =>
    stylesOf.get(palette.id)?.includes(style) ?? false
  const hasStyle = (palette: ColourPalette) =>
    styles.length === 0 || styles.some((style) => isStyled(palette, style))
  const hasTone = (palette: ColourPalette) => tone === null || palette.tones.includes(tone)
  const hasGroup = (palette: ColourPalette) =>
    groups.length === 0 || groups.includes(occasionGroup(palette))
  const matching = ranked.filter(
    (palette) => hasStyle(palette) && hasTone(palette) && hasGroup(palette),
  )
  const filtered = styles.length > 0 || tone !== null || groups.length > 0
  const shown = filtered || showAll ? matching : matching.slice(0, FIRST_PALETTES)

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
  })).filter((option) => option.count > 0 || option.value === tone)
  const groupOptions = OCCASION_GROUPS.map((value) => ({
    value,
    label: OCCASION_GROUP_LABELS[value],
    hint: OCCASION_GROUP_HINTS[value],
    count: countWhere(
      (palette) => occasionGroup(palette) === value && hasStyle(palette) && hasTone(palette),
    ),
  })).filter((option) => option.count > 0 || groups.includes(option.value))

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-start gap-x-4 gap-y-3">
          {styleOptions.length > 0 && (
            <>
              <span className={filterLabel}>Style</span>
              <ChipGroup
                aria-label="Style"
                options={styleOptions}
                value={styles}
                onValueChange={setStyles}
              />
            </>
          )}
          {toneOptions.length > 0 && (
            <>
              <span className={filterLabel}>Colour</span>
              <ChoiceChips
                aria-label="Colour"
                options={toneOptions}
                value={tone}
                onValueChange={setTone}
              />
            </>
          )}
          {groupOptions.length > 0 && (
            <>
              <span className={filterLabel}>Occasion</span>
              <ChipGroup
                aria-label="Occasion"
                options={groupOptions}
                value={groups}
                onValueChange={setGroups}
              />
            </>
          )}
        </div>
      </div>
      {shown.length > 0 ? (
        <div className="grid grid-cols-4 gap-x-10 gap-y-12">
          {shown.map((palette) => (
            <PaletteCard
              key={palette.id}
              palette={palette}
              profile={profile}
              score={scores.get(palette.id) ?? paletteScore(palette, { items, categories })}
            />
          ))}
        </div>
      ) : (
        <p className="text-sm text-fg-muted">No combinations for these picks.</p>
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
