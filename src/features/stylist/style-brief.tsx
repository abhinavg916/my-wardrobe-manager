import { useSuspenseQuery } from '@tanstack/react-query'
import { WandSparkles } from 'lucide-react'
import { useState } from 'react'
import type { Profile } from '#shared/model/schema.ts'
import type {
  ColourPalette,
  FootwearShade,
  PaletteOccasion,
  PaletteSlot,
  PaletteStyle,
  PaletteTone,
} from '#shared/wardrobe/colour-palettes.ts'
import {
  COLOUR_PALETTES,
  FOOTWEAR_SHADES,
  FOOTWEAR_SHADE_LABELS,
  PALETTE_OCCASIONS,
  PALETTE_SLOTS,
  PALETTE_STYLES,
  PALETTE_STYLE_LABELS,
  PALETTE_TONES,
  PALETTE_TONE_LABELS,
  footwearShade,
} from '#shared/wardrobe/colour-palettes.ts'
import { palettePrompt } from '#shared/wardrobe/palette-prompt.ts'
import type { ClothTip } from '#shared/wardrobe/style-brief.ts'
import { STYLE_BRIEF, clothTips } from '#shared/wardrobe/style-brief.ts'
import { Button, IconButton } from '@/components/ui/button'
import { ChipGroup, ChoiceChips } from '@/components/ui/choice'
import { Tooltip } from '@/components/ui/tooltip'
import { profileQuery } from '@/lib/api/queries'
import { cx } from '@/lib/cx'
import { copyPrompt } from '@/common/image-prompt'

function TipList({
  label,
  tips,
  muted = false,
}: {
  label: string
  tips: readonly string[]
  muted?: boolean
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[10px] tracking-[0.14em] text-fg-subtle uppercase">{label}</span>
      <ul
        className={cx(
          'flex flex-col gap-1.5 text-xs leading-5',
          muted ? 'text-fg-muted' : 'text-fg',
        )}
      >
        {tips.map((tip) => (
          <li key={tip}>{tip}</li>
        ))}
      </ul>
    </div>
  )
}

function Cloths({
  label,
  tips,
  muted = false,
}: {
  label: string
  tips: readonly ClothTip[]
  muted?: boolean
}) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs leading-5">
      <span className="w-12 text-[10px] tracking-[0.14em] text-fg-subtle uppercase">{label}</span>
      {tips.map((tip) => (
        <Tooltip key={tip.textile} content={tip.text}>
          <span
            className={cx(
              'underline decoration-line decoration-dotted underline-offset-4',
              muted && 'text-fg-muted',
            )}
          >
            {tip.label}
          </span>
        </Tooltip>
      ))}
    </p>
  )
}

function ClothRow({ title, where }: { title: string; where: 'upper' | 'lower' }) {
  const { best, worst } = clothTips(where)
  return (
    <div className="flex flex-col gap-2">
      <span className="label-caps text-fg-muted">{title}</span>
      <Cloths label="Wear" tips={best} />
      <Cloths label="Skip" tips={worst} muted />
    </div>
  )
}

const FIRST_PALETTES = 4

const slotLabels: Record<PaletteSlot, string> = {
  outerwear: 'Outerwear',
  upper: 'Upper',
  lower: 'Lower',
  footwear: 'Footwear',
}

function PaletteCard({ palette, profile }: { palette: ColourPalette; profile: Profile }) {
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
      </header>
      <div className="flex gap-4">
        <div aria-hidden className="flex w-14 shrink-0 flex-col gap-px border border-line bg-line">
          {PALETTE_SLOTS.map((slot) => (
            <span
              key={slot}
              className="h-11"
              style={{ backgroundColor: palette.colours[slot].hex }}
            />
          ))}
        </div>
        <dl className="flex min-w-0 flex-1 flex-col gap-px py-px">
          {PALETTE_SLOTS.map((slot) => {
            const colour = palette.colours[slot]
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

const filterLabel = 'text-[10px] leading-8 tracking-[0.14em] text-fg-subtle uppercase'

function ColourPalettes() {
  const { data: profile } = useSuspenseQuery(profileQuery)
  const [tone, setTone] = useState<PaletteTone | null>(null)
  const [occasions, setOccasions] = useState<PaletteOccasion[]>([])
  const [shoes, setShoes] = useState<FootwearShade[]>([])
  const [styles, setStyles] = useState<PaletteStyle[]>([])
  const [showAll, setShowAll] = useState(false)

  const hasTone = (palette: ColourPalette) => tone === null || palette.tones.includes(tone)
  const hasOccasion = (palette: ColourPalette) =>
    occasions.length === 0 || occasions.includes(palette.occasion)
  const hasShoes = (palette: ColourPalette) =>
    shoes.length === 0 || shoes.includes(footwearShade(palette))
  const hasStyle = (palette: ColourPalette) =>
    styles.length === 0 || styles.some((style) => palette.styles?.includes(style))
  const matching = COLOUR_PALETTES.filter(
    (palette) => hasStyle(palette) && hasTone(palette) && hasOccasion(palette) && hasShoes(palette),
  )
  const filtered = styles.length > 0 || tone !== null || occasions.length > 0 || shoes.length > 0
  const shown = filtered || showAll ? matching : matching.slice(0, FIRST_PALETTES)

  const countWhere = (test: (palette: ColourPalette) => boolean) =>
    COLOUR_PALETTES.filter(test).length
  const toneOptions = PALETTE_TONES.map((value) => ({
    value,
    label: PALETTE_TONE_LABELS[value],
    count: countWhere(
      (palette) =>
        palette.tones.includes(value) &&
        hasStyle(palette) &&
        hasOccasion(palette) &&
        hasShoes(palette),
    ),
  })).filter((option) => option.count > 0 || option.value === tone)
  const occasionOptions = PALETTE_OCCASIONS.map((value) => ({
    value,
    label: value,
    count: countWhere(
      (palette) =>
        palette.occasion === value && hasStyle(palette) && hasTone(palette) && hasShoes(palette),
    ),
  })).filter((option) => option.count > 0 || occasions.includes(option.value))
  const styleOptions = PALETTE_STYLES.map((value) => ({
    value,
    label: PALETTE_STYLE_LABELS[value],
    count: countWhere(
      (palette) =>
        Boolean(palette.styles?.includes(value)) &&
        hasTone(palette) &&
        hasOccasion(palette) &&
        hasShoes(palette),
    ),
  })).filter((option) => option.count > 0 || styles.includes(option.value))
  const shoeOptions = FOOTWEAR_SHADES.map((value) => ({
    value,
    label: FOOTWEAR_SHADE_LABELS[value],
    count: countWhere(
      (palette) =>
        footwearShade(palette) === value &&
        hasStyle(palette) &&
        hasTone(palette) &&
        hasOccasion(palette),
    ),
  })).filter((option) => option.count > 0 || shoes.includes(option.value))

  return (
    <div className="flex flex-col gap-6 border-t border-line pt-6">
      <div className="flex flex-col gap-4">
        <span className="label-caps text-fg-muted">Colour combinations</span>
        <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-start gap-x-4 gap-y-3">
          <span className={filterLabel}>Style</span>
          <ChipGroup
            aria-label="Style"
            options={styleOptions}
            value={styles}
            onValueChange={setStyles}
          />
          <span className={filterLabel}>Colour</span>
          <ChoiceChips
            aria-label="Colour"
            options={toneOptions}
            value={tone}
            onValueChange={setTone}
          />
          <span className={filterLabel}>Occasion</span>
          <ChipGroup
            aria-label="Occasion"
            options={occasionOptions}
            value={occasions}
            onValueChange={setOccasions}
          />
          <span className={filterLabel}>Shoes</span>
          <ChipGroup
            aria-label="Shoes"
            options={shoeOptions}
            value={shoes}
            onValueChange={setShoes}
          />
        </div>
      </div>
      {shown.length > 0 ? (
        <div className="grid grid-cols-4 gap-x-10 gap-y-12">
          {shown.map((palette) => (
            <PaletteCard key={palette.id} palette={palette} profile={profile} />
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

export function StyleBrief() {
  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-6 gap-8">
        {STYLE_BRIEF.map((entry) => (
          <article key={entry.id} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <span className="label-caps text-fg-muted">{entry.area}</span>
              <h3 className="text-[15px] leading-6">{entry.aim}</h3>
            </div>
            <TipList label="Wear" tips={entry.wear} />
            <TipList label="Skip" tips={entry.skip} muted />
          </article>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-8 border-t border-line pt-6">
        <ClothRow title="Cloth up top" where="upper" />
        <ClothRow title="Cloth below" where="lower" />
      </div>
      <ColourPalettes />
    </div>
  )
}
